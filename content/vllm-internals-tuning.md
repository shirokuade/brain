---
title: AI platform deep dive 1: vLLM internals, sizing and tuning
group: cloud
summary: What happens inside an LLM inference server and how to size and tune one. Prefill vs decode, the KV cache and how to calculate it, PagedAttention, continuous batching, prefix caching, parallelism, quantisation, the key vLLM flags, the latency metrics that matter, and a benchmarking method.
order: 6.1
tags: vllm, inference, llm serving, prefill, decode, kv cache, pagedattention, continuous batching, prefix caching, chunked prefill, tensor parallel, quantization, awq, fp8, speculative decoding, ttft, tpot, throughput, benchmark, qwen
links: llm-serving-vllm, ai-platform-architecture, llm-gateway-observability, ai-platform-kubernetes, ai-use-cases-interview, gpu-infrastructure, era-ai-platform, capacity-planning
---

*Part 1 of the [[ai-platform-architecture|AI platform chapter]]. Next: [[llm-gateway-observability|gateway, SSO and observability]].*

The on-prem AI platform proof of concept I designed serves **Qwen** models with **vLLM** ([[era-ai-platform]]). For an infrastructure person, an inference server is a new kind of workload: memory-bound, bursty and sensitive to batch size. This page explains it from first principles, so capacity and latency questions can be answered with numbers.

## 1. Two phases: prefill and decode

Generating a response has two phases with very different behaviour:

| Phase | What happens | Bound by | User feels it as |
|---|---|---|---|
| **Prefill** | The whole prompt is processed in parallel, filling the KV cache | **Compute** (big matrix multiplications) | **Time to first token (TTFT)** |
| **Decode** | Tokens are generated one at a time, each reading all weights and the KV cache | **Memory bandwidth** | **Time per output token (TPOT)**, or inter-token latency |

Long prompts (RAG with many documents, coding assistants with large files) make prefill heavy. Long answers make decode heavy. A coding assistant and a chatbot stress the same GPU differently.

## 2. The KV cache: where the memory goes

For every token in every active sequence, each transformer layer stores a **key** and a **value** vector so it doesn't have to recompute them. The size per token:

```text
KV bytes per token = 2 (K and V) × layers × KV heads × head dimension × bytes per value
```

**Worked example** (illustrative architecture, similar in shape to many 30B-class models with grouped-query attention): 64 layers, 8 KV heads, head dimension 128, FP16 (2 bytes):

```text
2 × 64 × 8 × 128 × 2 = 262,144 bytes ≈ 256 KB per token
One 32,000-token conversation ≈ 8 GB of KV cache
```

So on an 80 GB GPU holding ~64 GB of FP16 weights for a 32B model, there are only a few gigabytes left for KV cache: **a handful of long conversations at once**. Two GPUs with tensor parallelism, FP8 weights, or an FP8 KV cache change that picture dramatically. This calculation, not the model's parameter count, decides concurrency ([[gpu-infrastructure]]).

::: remember Weights decide whether it runs; KV cache decides how many users
**Weights = parameters × bytes. KV cache = 2 × layers × KV heads × head dim × bytes × tokens.** Do both before buying GPUs.
:::

## 3. What makes vLLM fast

| Technique | Problem it solves | How |
|---|---|---|
| **PagedAttention** | Naively reserving max-length KV memory per request wastes most of it (fragmentation) | KV cache stored in fixed-size **blocks**, allocated on demand like virtual-memory pages; the vLLM paper reports near-zero waste and 2–4× throughput over prior systems at the same latency |
| **Continuous batching** | Static batches wait for the slowest request | New requests join the running batch at every decoding step; finished ones leave |
| **Prefix caching** | The same system prompt or document is re-processed for every request | KV blocks for shared prefixes are reused across requests |
| **Chunked prefill** | One huge prompt stalls everyone's decoding | Prefill split into chunks interleaved with decode steps |
| **Tensor / pipeline parallelism** | Model doesn't fit one GPU | Split layers' matrices across GPUs (tensor) or layers across GPUs/nodes (pipeline) |
| **Quantisation** (AWQ, GPTQ, FP8) | Weights too big, memory bandwidth limits decode | Fewer bytes per weight; FP8 on recent GPUs keeps quality close to FP16 |
| **Speculative decoding** | Decode is sequential | A small draft model proposes tokens that the big model verifies in parallel |

## 4. The flags that matter (teaching example)

```bash
vllm serve Qwen/Qwen2.5-32B-Instruct \
  --tensor-parallel-size 2 \
  --max-model-len 32768 \
  --gpu-memory-utilization 0.90 \
  --max-num-seqs 128 \
  --enable-prefix-caching \
  --served-model-name qwen-chat
```

| Flag | Meaning |
|---|---|
| `--tensor-parallel-size 2` | Split the model across 2 GPUs (NVLink gives the best results) |
| `--max-model-len 32768` | Longest context accepted; caps KV cache per sequence |
| `--gpu-memory-utilization 0.90` | Share of GPU memory vLLM may use for weights plus KV cache |
| `--max-num-seqs 128` | Maximum concurrent sequences in a batch |
| `--enable-prefix-caching` | Reuse shared prompt prefixes (on by default in recent versions) |
| `--served-model-name qwen-chat` | The name clients and the gateway use |

vLLM exposes an **OpenAI-compatible API** (`/v1/chat/completions`, `/v1/completions`, `/v1/embeddings`), which is why gateways and client tools can treat it like a hosted model. At start-up the log reports how many KV-cache blocks fit: the most useful single number for capacity.

Tuning trade-offs:

- Lower `--max-model-len` → more concurrent sequences, but long-document use cases fail.
- Higher `--max-num-seqs` → more throughput, higher per-user latency once the GPU is saturated.
- Separate deployments for **chat** (short prompts, latency-sensitive) and **coding/RAG** (long prompts) often beat one shared server.

## 5. Metrics and SLOs

| Metric | Meaning | Typical SLO framing |
|---|---|---|
| **TTFT** (time to first token) | Prefill + queueing | p95 < 1–2 s for chat |
| **TPOT / ITL** (time per output token) | Decode speed per user | Faster than reading speed (e.g. > 15–20 tokens/s per user) |
| **Throughput** | Total output tokens/s per GPU | Capacity planning |
| **Queue depth** | Requests waiting (`vllm:num_requests_waiting`) | Scale-out trigger |
| **KV cache usage** | Share of KV blocks in use | Near 100% means preemption and latency spikes |

vLLM publishes these as **Prometheus metrics** on `/metrics`, scraped into Grafana ([[llm-gateway-observability]]).

## 6. Benchmarking method (typical practice)

1. Build a **realistic prompt set** from the actual use cases (prompt and output length distribution), not a single synthetic prompt.
2. Use vLLM's serving benchmark (the `vllm bench serve` command in recent versions, `benchmark_serving.py` in older ones) at increasing request rates.
3. Plot **TTFT p95 and TPOT p95 against request rate**; find the knee where latency explodes.
4. Capacity per GPU = the highest rate that still meets the SLO. Divide peak demand by that and add N+1 ([[capacity-planning]]).
5. Repeat after changing model, quantisation or flags; it's the regression test for performance.

::: gap Interview the copy of me
- Which Qwen models and sizes did the PoC serve, at what precision, on how many GPUs per model? (Keep internal details off the public site; describe in interviews at the level allowed.)
- What TTFT and tokens/s did we measure for coding vs chat?
:::

```flashcards
Prefill vs decode bottleneck? | Prefill is compute-bound; decode is memory-bandwidth-bound.
User-facing metric for prefill? | Time to first token (TTFT).
KV cache per token formula? | 2 × layers × KV heads × head dim × bytes per value.
What does PagedAttention do? | Stores KV cache in on-demand fixed-size blocks, eliminating most fragmentation.
What is continuous batching? | Requests join and leave the batch at every decode step.
vLLM flag that caps context length? | --max-model-len.
vLLM flag for splitting a model across GPUs? | --tensor-parallel-size.
Metric that triggers scale-out? | Requests waiting in queue (and KV cache usage).
```

## References

- Kwon, W. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* SOSP '23. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- Yu, G.-I. et al. (2022). *Orca: A Distributed Serving System for Transformer-Based Generative Models* (iteration-level scheduling, the origin of continuous batching). OSDI '22. [usenix.org](https://www.usenix.org/conference/osdi22/presentation/yu)
- Leviathan, Y., Kalman, M., Matias, Y. (2023). *Fast Inference from Transformers via Speculative Decoding.* ICML 2023. [arXiv:2211.17192](https://arxiv.org/abs/2211.17192)
- vLLM documentation (serving, engine arguments, metrics, benchmarks): [docs.vllm.ai](https://docs.vllm.ai/)
- vLLM, *vllm bench serve* CLI reference: [docs.vllm.ai](https://docs.vllm.ai/en/v0.20.1/cli/bench/serve/)
- Ainslie, J. et al. (2023). *GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints.* [arXiv:2305.13245](https://arxiv.org/abs/2305.13245)
