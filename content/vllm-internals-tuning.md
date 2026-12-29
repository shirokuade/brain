---
title: AI platform deep dive 1: vLLM internals, sizing and tuning
group: cloud
summary: Sizing and tuning an inference server with numbers: a memory budget, why two small servers can beat one large, long prompts that block others, the few settings that matter, what to watch, and how to measure without fooling yourself.
order: 6.1
tags: vllm, inference, llm serving, prefill, decode, kv cache, pagedattention, continuous batching, prefix caching, chunked prefill, tensor parallel, quantization, awq, fp8, speculative decoding, ttft, tpot, throughput, benchmark, qwen
links: llm-serving-vllm, ai-platform-architecture, llm-gateway-observability, ai-platform-kubernetes, ai-use-cases-interview, gpu-infrastructure, era-ai-platform, capacity-planning
---

*Part 1 of the [[ai-platform-architecture|AI platform chapter]]. Next: [[llm-gateway-observability|gateway and observation]].*

[[llm-serving-vllm]] explains the ideas: prefill, decode, the KV cache and its small blocks. This page is for the person who must answer: *how many people can use it, and what do I change if it is slow?*

::: gap Interview the copy of me
- Which Qwen models and sizes did the PoC serve, at what precision, on how many GPUs per model? (Keep internal details off the public site; describe in interviews at the level allowed.)
- What TTFT and tokens/s did we measure for coding vs chat?
:::

## 1. The memory budget

GPU memory has three users: weights, working space, and conversations. Only the third brings answers to people.

A model such as Qwen3-32B needs 256 KiB of cache per token (the calculation is on the page above). Take GPUs with 80 GB, and conversations of 8,000 tokens:

| | A: one server over 2 GPUs, 16-bit | B: one server on 1 GPU, 8-bit |
|---|---|---|
| Memory allowed (90%) | 144 GB | 72 GB |
| Weights | − 64 | − 33 |
| Working space, estimate | − 6 | − 3 |
| **For conversations** | **74 GB** | **36 GB** |
| Tokens | 282,000 | 137,000 |
| **Conversations** | **35** | **17** |

With two GPUs you can build A once, or B **twice**. Twice B gives 34 conversations, practically the same. But B has two independent servers: one can fail, or be updated, while the other works. A dies completely if one GPU dies.

So before splitting a model over GPUs, ask if it fits on *one* in 8 bits. Check the quality with your test set. For many tasks the difference is small, but it must be measured and not assumed.

::: remember Weights decide if, cache decides how many
If the weights do not fit, nothing works. If they fit exactly, nobody can use it.
:::

## 2. Long prompts block others

Reading the prompt (prefill) and writing (decode) share the GPU. An invented server reads 5,000 tokens a second. Somebody sends a contract of 20,000 tokens: that is **4 seconds** of reading. Without care, everybody else would wait.

vLLM therefore cuts long prompts into pieces and continues writing for others in between. This is **chunked prefill**, on by default. The setting `--max-num-batched-tokens` controls the size of the pieces:

- **small**, for example 2,048: even writing for all, the long prompt waits longer
- **large**, over 8,192: more total work, small interruptions

**Prefix caching** helps even more. If 15,000 of the 20,000 tokens are the same handbook as in the last question, they are not read again, and reading takes 1 second and not 4. The condition: the shared text comes *first and unchanged*. A date and time at the beginning of the instructions ("Today is Tuesday, 10:42:17") destroys the effect for everybody. This is one of the cheapest improvements that exist.

## 3. The settings that matter

```bash
vllm serve Qwen/Qwen3-32B-FP8 \
  --served-model-name chat-default \
  --max-model-len 16384 \
  --max-num-seqs 64 \
  --max-num-batched-tokens 8192
```

| Setting | If you raise it | If you lower it |
|---|---|---|
| `--max-model-len` | Longer documents, fewer people | More people, long requests are refused |
| `--max-num-seqs` | More total work, each person slower | A queue, but steady speed |
| `--gpu-memory-utilization` | More conversations | Safety for other programs. The default differs by version, so set it if you share a GPU |
| `--tensor-parallel-size` | Larger models | |
| `--data-parallel-size` | More copies of the same model | |

**Change one at a time, and measure.** Most "tuning" that I read about consists of five changes at once and a good feeling.

Two further tools: **speculative decoding** lets a small model guess the next words, and the large one checks several at once. It makes single answers faster, and helps less on a full server. **Separate servers** for different uses often help more: chat has short questions and impatient people, code completion very short answers, and document analysis long prompts and patient people.

## 4. What to watch

All values are at `/metrics`:

| Metric | What it says | Act when |
|---|---|---|
| `vllm:num_requests_waiting` | The queue | Above 0 for minutes |
| `vllm:kv_cache_usage_perc` | Share of cache in use (1 = full) | Often above 0.9 |
| `vllm:num_preemptions` | Requests that were pushed out and calculated again | It rises at all |
| `vllm:time_to_first_token_seconds` | How long people see nothing | Your target is missed |
| `vllm:inter_token_latency_seconds` | Speed of writing | Slower than people read |
| `vllm:prefix_cache_hits` / `_queries` | Use of shared beginnings | Low although prompts are similar |

`nvidia-smi` shows 100% during nearly all of this. That number does not tell you if it is well or badly used ([[gpu-infrastructure]]).

**Reading them together:**

- Queue grows, cache is **full**: memory is short. Shorter maximum length, 8-bit weights, another server.
- Queue grows, cache has **space**: the limit `max-num-seqs` is reached, or computing is short.
- No queue, but a slow first token: long prompts. Look at prefix caching.
- Everything is fine here, and users complain: look at the search, the gateway or the network.

## 5. Measuring without fooling yourself

```bash
vllm bench serve --model chat-default --tokenizer Qwen/Qwen3-32B-FP8 \
  --dataset-name random --random-input-len 3000 --random-output-len 400 \
  --request-rate 4 --num-prompts 500
```

1. Take **lengths from reality**. A test with 100-token prompts says nothing about 6,000-token prompts.
2. Increase the *rate* in steps: 1, 2, 4, 8 requests a second.
3. Record the **95th percentile** and not the average.
4. Find the last step that meets your target, for example first token under 2 seconds. That is the capacity.
5. Plan with about 70% of it, and keep one server in reserve.

An invented result: the target holds until 4 requests a second. The peak hour brings 9. Then 9 ÷ (4 × 0.7) = 3.2, so 4 servers, and **5 with the reserve**.

**Three ways to fool yourself:** random text hides the benefit of prefix caching, and the same prompt repeated 500 times exaggerates it. A test that waits for each answer before the next question never creates a queue. And "2,000 tokens per second" is the sum for all people, while each of them may see 15.

```flashcards
Three users of GPU memory? | Weights, working space, and conversations (KV cache).
Two GPUs: why prefer two 8-bit servers to one 16-bit server? | About the same capacity, and one can fail or be updated.
What does chunked prefill do? | It cuts long prompts so that others continue to receive tokens.
What destroys prefix caching? | Changing text at the beginning, such as the current time.
Queue grows and the cache is full? | Memory is short: shorter length, smaller weights or more servers.
Queue grows and the cache has space? | The limit of simultaneous requests or computing power.
Why test with a request rate and not one after another? | Otherwise no queue appears, and the queue is what users feel.
```

## References

- vLLM, *Optimization and tuning*: [docs.vllm.ai](https://docs.vllm.ai/en/latest/configuration/optimization.html)
- vLLM, *Metrics*: [docs.vllm.ai](https://docs.vllm.ai/en/latest/usage/metrics.html)
- vLLM, *bench serve*: [docs.vllm.ai](https://docs.vllm.ai/en/v0.20.1/cli/bench/serve/)
- Kwon, W. et al. (2023), *PagedAttention*, SOSP: [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- Yu, G.-I. et al. (2022), *Orca*, OSDI: [usenix.org](https://www.usenix.org/conference/osdi22/presentation/yu)
- Leviathan, Y. et al. (2023), *Speculative decoding*, ICML: [arXiv:2211.17192](https://arxiv.org/abs/2211.17192)
