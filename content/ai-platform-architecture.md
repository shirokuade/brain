---
title: Enterprise AI platform architecture (on-prem, data-sovereign)
group: cloud
summary: Chapter hub and quick recall. A layered reference architecture for an in-house LLM platform: users, gateway, identity, model serving, knowledge, agents, observability and governance. Plus build-vs-buy.
order: 5
tags: ai platform, llm, on-prem, data sovereignty, reference architecture, gateway, vllm, litellm, keycloak, rag, mcp, langfuse, gpu, build vs buy
links: vllm-internals-tuning, llm-gateway-observability, ai-platform-kubernetes, rag-deep-dive, ai-use-cases-interview, era-ai-platform, llm-serving-vllm, rag-and-agents, ai-governance, kubernetes, splunk-observability, enterprise-architecture, azure-architecture, linux-rhel, object-storage-s3
---

I design and run the proof of concept for Pertamina's **on-prem AI platform**: developer coding assistants and business chatbots, keeping company data in-house ([[era-ai-platform]]). This page explains such a layered stack in public, generic terms.

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[vllm-internals-tuning|vLLM internals, sizing and tuning]] | Prefill vs decode, KV-cache arithmetic, PagedAttention, flags, benchmarking |
| 2 | [[llm-gateway-observability|Gateway, SSO and observability]] | LiteLLM config, virtual keys, Keycloak OIDC, Langfuse, Grafana, logging policy |
| 3 | [[ai-platform-kubernetes|Running inference on Kubernetes]] | GPU scheduling, probes, autoscaling, model rollout, security, DR |
| 4 | [[rag-deep-dive|RAG that answers correctly]] | Ingestion, chunking, HNSW, hybrid search, re-ranking, ACLs, evaluation |
| 5 | [[ai-use-cases-interview|Use cases, platform evaluation, interview]] | Classification framework, build vs buy, TCO, ticket classification, Q&A |

## The reference stack

```mermaid
flowchart TB
  L1["1 · Experience<br/>chat UI, IDE assistant, app integrations"]
  L2["2 · Access & identity<br/>SSO (Keycloak / Entra ID), RBAC, API keys"]
  L3["3 · Gateway<br/>LiteLLM: routing, quotas, budgets, fallbacks, logging"]
  L4["4 · Orchestration<br/>agents & workflows (LangGraph), tools via MCP"]
  L5["5 · Knowledge<br/>RAG: ingestion, chunking, embeddings, vector store"]
  L6["6 · Model serving<br/>vLLM on GPUs: Qwen, embedding & rerank models"]
  L7["7 · Infrastructure & ops<br/>GPU servers, Kubernetes, storage, Langfuse + Grafana"]
  L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7
  G[[Governance across all layers:<br/>policy, risk, evaluation, audit]] -.- L3 & L4 & L5 & L6
```

| Layer | Purpose | Example components | Deep dive |
|---|---|---|---|
| Experience | Where users meet AI | Open WebUI-style chat, IDE plugins | — |
| Identity | Who may use what | **Keycloak** (OIDC/SAML), Entra ID | [[windows-server-ad]] |
| Gateway | One door to every model | **LiteLLM** (OpenAI-compatible proxy) | [[llm-serving-vllm]] |
| Orchestration | Multi-step reasoning, tool use | LangGraph, MCP servers | [[rag-and-agents]] |
| Knowledge | Ground answers in company documents | Ingestion pipelines, pgvector or a vector DB | [[rag-and-agents]] |
| Serving | Run open-weight models efficiently | **vLLM** serving **Qwen** | [[llm-serving-vllm]] |
| Infra & ops | Run, measure, pay | GPUs, [[kubernetes]], **Langfuse**, **Grafana** | [[splunk-observability]] |

::: remember Five words for five core layers
**Who (identity) → Door (gateway) → Brain (model) → Memory (knowledge) → Eyes (observability).**
:::

## Why a gateway is the most important box

Without a gateway every app integrates with every model separately. With one, you get **one place for authentication, per-team budgets, rate limits, model routing and fallback, prompt/response logging and cost reporting**, and you can swap models without touching apps. It is the AI equivalent of an API gateway, and it is where governance controls attach.

## Build vs buy (how I evaluated options)

My CV lists an evaluation of **Azure AI, AWS Bedrock, Databricks and Dataiku**. A neutral framing:

| Criterion | Cloud AI services (Azure AI, Bedrock) | Data/AI platforms (Databricks, Dataiku) | Self-hosted open models (vLLM) |
|---|---|---|---|
| Data residency / sovereignty | Region choice, contractual | Depends on deployment | **Full control** |
| Model quality (frontier) | **Highest** | Via integrations | Strong open-weight models, slightly behind frontier |
| Cost model | Per token | Platform licence + compute | **Capex GPUs**, low marginal cost |
| Time to value | **Fast** | Medium | Slower (you run it) |
| Skills needed | App + cloud | Data engineering | **Platform, GPU, MLOps** |

Many enterprises end up **hybrid**: sensitive workloads on-prem, frontier tasks via a governed cloud endpoint, all behind the same gateway.

## Capacity planning for LLM serving (typical practice)

- GPU memory must hold **model weights + KV cache**. A model's weights take about *parameters × bytes per parameter* (e.g. a 32B model in FP16 ≈ 64 GB; in 4-bit ≈ 16–20 GB).
- The **KV cache** grows with concurrent users × context length; it often limits concurrency more than compute does.
- Measure **time to first token (TTFT)**, **tokens per second**, concurrency at target latency, and GPU utilisation.

::: gap Interview the copy of me
- Which use cases went first (coding assistant, HR/policy chatbot, procurement)?
- Which Qwen models and quantisation? How many GPUs, concurrent users, TTFT?
- How do we handle documents with different confidentiality levels in RAG?
:::

```flashcards
Why put a gateway in front of LLMs? | One place for auth, quotas, budgets, routing/fallback, logging and cost.
What fills GPU memory besides weights? | The KV cache, which grows with concurrency × context length.
Weights size for a 32B model in FP16? | About 64 GB (2 bytes per parameter).
Main reason for self-hosting here? | Data sovereignty: prompts and documents stay in-house.
```

## References

- Kwon, W. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* SOSP '23. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- LiteLLM proxy documentation: [docs.litellm.ai](https://docs.litellm.ai/docs/simple_proxy)
- NIST AI 600-1, *Generative AI Profile* of the AI RMF (2024): [nist.gov](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence)
