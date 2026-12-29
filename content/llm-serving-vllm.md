---
title: LLM serving with vLLM (and a LiteLLM gateway)
group: cloud
summary: Why LLM inference is memory-bound, how PagedAttention and continuous batching work, how to size GPUs, and what the gateway adds.
order: 6
tags: vllm, pagedattention, continuous batching, kv cache, tensor parallelism, quantization, qwen, litellm, openai api, gpu, ttft
links: vllm-internals-tuning, ai-platform-architecture, era-ai-platform, kubernetes, gpu-cuda-raytracer, rag-and-agents, splunk-observability
---

**vLLM** is the open-source inference engine at the heart of my AI platform PoC, serving **Qwen** models behind a **LiteLLM** gateway ([[era-ai-platform]]). It came out of UC Berkeley's 2023 paper on **PagedAttention**.

## Why LLM serving is hard

Generating text happens one token at a time. For every token the model reads the attention **keys and values (KV cache)** of all previous tokens. The KV cache is large, grows during the request, and its final size is unknown in advance. Before vLLM, systems reserved contiguous memory for the maximum length, wasting a large share of GPU memory through fragmentation and over-reservation; the vLLM paper reports that existing systems used only about 20–40% of KV-cache memory for actual token states.

## PagedAttention: virtual memory for the KV cache

```mermaid
flowchart LR
  subgraph Logical[Request's logical KV blocks]
    B0[Block 0] --> B1[Block 1] --> B2[Block 2]
  end
  subgraph Physical[GPU memory: fixed-size physical blocks]
    P7[7] 
    P2[2]
    P9[9]
    PF[free…]
  end
  B0 -. block table .-> P7
  B1 -.-> P2
  B2 -.-> P9
```

Like an OS paging virtual memory, vLLM splits the KV cache into **fixed-size blocks** mapped through a **block table**. Blocks need not be contiguous, are allocated on demand, and can be **shared** (e.g. a common system prompt via prefix caching). The paper reports **2–4× higher throughput** than the previous state of the art at the same latency.

::: remember The OS analogy
**Pages → blocks, page table → block table, processes → requests.** If you understand virtual memory, you understand vLLM. (My Solaris/Linux background pays off here.)
:::

## Other features to know

| Feature | What it does |
|---|---|
| **Continuous batching** | New requests join the running batch at every step instead of waiting for a whole batch to finish |
| **Tensor parallelism** | Splits one model across several GPUs (`--tensor-parallel-size 2`) |
| **Quantisation** | FP8, AWQ, GPTQ etc. shrink weights so bigger models or more users fit |
| **Prefix caching** | Reuses KV blocks for shared prompt prefixes |
| **OpenAI-compatible API** | `/v1/chat/completions`, so tools and gateways plug in directly |

## Sizing a deployment (typical practice)

```text
GPU memory  ≈  weights  +  KV cache  +  activations/overhead
weights     ≈  parameters × bytes/param        (FP16 = 2, FP8 = 1, 4-bit ≈ 0.5)
KV per token ≈ 2 × layers × kv_heads × head_dim × bytes
```

Then load-test: concurrency vs **TTFT** (time to first token) and **inter-token latency**, at the context lengths users really send.

## The gateway: LiteLLM

LiteLLM is an **OpenAI-compatible proxy** in front of many model providers (vLLM, Azure OpenAI, Bedrock…). It provides **virtual keys per team, budgets, rate limits, routing and fallbacks**, and logging callbacks (e.g. to **Langfuse**) for traces and cost.

```mermaid
sequenceDiagram
  participant App
  participant GW as LiteLLM gateway
  participant V as vLLM (Qwen)
  participant L as Langfuse
  App->>GW: POST /v1/chat/completions (virtual key)
  GW->>GW: auth, budget, rate limit, route
  GW->>V: forward request
  V-->>GW: streamed tokens
  GW-->>App: streamed tokens
  GW->>L: trace: prompt, tokens, latency, cost
```

```flashcards
What problem does PagedAttention solve? | KV-cache memory waste from fragmentation and over-reservation.
Reported vLLM throughput gain? | 2–4× vs previous systems at the same latency (Kwon et al., 2023).
Continuous batching? | Requests join and leave the batch at each decoding step.
Flag to split a model over 2 GPUs? | --tensor-parallel-size 2.
TTFT? | Time to first token: the latency users feel before text starts streaming.
```

## References

- Kwon, W., Li, Z., Zhuang, S. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* SOSP '23. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- vLLM documentation: [docs.vllm.ai](https://docs.vllm.ai/)
- Yu, G.-I. et al. (2022). *Orca: A Distributed Serving System for Transformer-Based Generative Models* (iteration-level scheduling). OSDI '22. [usenix.org](https://www.usenix.org/conference/osdi22/presentation/yu)
- LiteLLM documentation: [docs.litellm.ai](https://docs.litellm.ai/)
