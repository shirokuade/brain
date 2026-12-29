---
title: LLM serving with vLLM (and a LiteLLM gateway)
group: cloud
summary: What happens between a prompt and an answer, why memory for conversations is the bottleneck, how vLLM manages it, how many users one GPU can serve, and what the LiteLLM gateway adds.
order: 6
tags: vllm, pagedattention, continuous batching, kv cache, tensor parallelism, quantization, qwen, litellm, openai api, gpu, ttft
links: vllm-internals-tuning, ai-platform-architecture, era-ai-platform, kubernetes, gpu-cuda-raytracer, rag-and-agents, splunk-observability
---

A language model writes one token at a time, and for every token it looks back at everything written before. Serving a model to many people is therefore mainly a **memory management** problem. Someone who has worked with operating systems will recognise the solution.

In the proof of concept that I run, **vLLM** serves **Qwen** models behind a **LiteLLM** gateway, with Keycloak for sign-on and Langfuse and Grafana for observability ([[era-ai-platform]]).

## Two phases with different characters

```mermaid
flowchart LR
  P[Prompt] --> A[Prefill<br/>read everything at once<br/>limited by computing] --> T1[First token] --> B[Decode<br/>one token at a time<br/>limited by memory bandwidth] --> E[Answer]
```

Users feel both. **Time to first token** depends on the queue and on prefill, so long documents make it worse. **Time between tokens** depends on decoding, and on how many others share the GPU.

## The KV cache

To avoid reading the whole text again for every token, the model stores two vectors per layer for each token, the *keys* and *values*. The size follows from the model:

**bytes per token = 2 × layers × KV heads × head size × bytes per number**

For Qwen3-32B with 16-bit cache values: 2 × 64 × 8 × 128 × 2 = 262,144 bytes, or **256 KiB for each token**. A conversation of 8,000 tokens takes about 2.1 GB.

### How many users fit?

Take a GPU with 96 GB and the model in 8 bits:

| Step | GB |
|---|---|
| Memory that vLLM may use, 90% | 86 |
| Weights | − 33 |
| Working space, an estimate | − 3 |
| **Left for conversations** | **50** |

50 GB ÷ 256 KiB ≈ 190,000 tokens. At 8,000 tokens each, that is about **23 full conversations** at the same time. At 2,000 tokens, it is about 95. The length of the conversations decides more than any other setting.

## What vLLM does differently

Earlier systems reserved one contiguous piece of memory for each request, large enough for the *longest possible* answer. According to the vLLM paper, only 20% to 38% of that memory held real data.

**PagedAttention** borrows from virtual memory. The cache is cut into small blocks that may lie anywhere, a table records where they are, and new blocks are given out only when needed.

::: remember An operating system for tokens
**Page = block. Page table = block table. Process = request. Swapping = preemption.** Two requests with the same beginning can even share blocks, as two processes share a library.
:::

**Continuous batching** is the second idea, from the Orca paper. Without it, a group of requests starts and ends together, and short answers wait for the longest. With it, a finished request leaves after any token and a waiting one takes its place.

The paper reports 2 to 4 times the throughput of the best earlier systems at the same latency. Other engines have adopted these ideas since 2023, so test today's alternatives instead of quoting that number as a current advantage.

## A first start

```bash
vllm serve Qwen/Qwen3-32B-FP8 \
  --max-model-len 16384 \
  --gpu-memory-utilization 0.90 \
  --max-num-seqs 64

curl http://localhost:8000/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model": "Qwen/Qwen3-32B-FP8",
       "messages": [{"role": "user", "content": "Explain RPO in one sentence."}]}'
```

| Setting | Effect |
|---|---|
| `--max-model-len` | Longest conversation accepted. Do not allow 128,000 tokens because the model can |
| `--gpu-memory-utilization` | Share of memory that vLLM claims. Lower it if anything else uses the card |
| `--max-num-seqs` | Upper limit of requests handled together |
| `--tensor-parallel-size 2` | Splits the model over two GPUs |

Prefix caching, which reuses the memory of a shared beginning, is on by default in current versions. Put the fixed instructions *first* and the changing part last to benefit from it. vLLM releases a new version about every two weeks, so pin the version, and test before you upgrade.

## When it gets crowded

If the cache fills up, vLLM pushes a request out and calculates it again later. Users see a pause in the middle of an answer. This is **preemption**, and it is a sign to act: shorten the maximum length, lower the number of simultaneous requests, or add a GPU. Watch the number of waiting requests and the cache usage at `/metrics` ([[llm-gateway-observability]]).

## Why a gateway in front

LiteLLM offers one interface, compatible with the OpenAI API, in front of many models.

```mermaid
sequenceDiagram
  participant A as Application
  participant G as LiteLLM gateway
  participant V as vLLM
  participant L as Langfuse
  A->>G: request with the team's key
  G->>G: check key, budget and rate, choose the model
  G->>V: forward
  V-->>A: answer, streamed through the gateway
  G->>L: trace: tokens, time, cost
```

Applications ask for a name such as `chat-default`. The platform team can replace the model behind that name without touching the applications. Budgets and limits per team stop one runaway script from using all the capacity.

Two cautions. The gateway becomes a single point of failure, so run at least two copies. And traces contain what people typed, so treat them as sensitive data ([[ai-governance]]).

[[vllm-internals-tuning]] continues with tuning flags, service targets and benchmark method.

```flashcards
Which phase is limited by memory bandwidth? | Decode, one token at a time. Prefill is limited by computing.
KV cache per token for Qwen3-32B at 16 bits? | 2 × 64 × 8 × 128 × 2 bytes = 256 KiB.
96 GB card, 33 GB of weights, 8,000-token conversations: how many at once? | About 23.
What did earlier systems waste memory on? | Reserving contiguous space for the longest possible answer.
What is continuous batching? | Requests join and leave the group after any token, instead of all waiting for the longest.
What does preemption look like to a user? | A pause in the middle of an answer.
Why put fixed instructions first in a prompt? | Prefix caching can reuse the shared beginning.
Why should applications use a model alias? | The platform can change the model without changing the applications.
```

## References

- Kwon, W. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* SOSP. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- Yu, G.-I. et al. (2022). *Orca: A Distributed Serving System for Transformer-Based Generative Models.* OSDI: [usenix.org](https://www.usenix.org/conference/osdi22/presentation/yu)
- vLLM documentation: [docs.vllm.ai](https://docs.vllm.ai/)
- vLLM releases: [github.com](https://github.com/vllm-project/vllm/releases)
- Raschka, S., *Qwen3 32B architecture*: [sebastianraschka.com](https://sebastianraschka.com/llm-architecture-gallery/models/qwen3-32b.md)
- LiteLLM documentation: [docs.litellm.ai](https://docs.litellm.ai/)
