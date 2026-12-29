---
title: LLMOps and evaluating AI systems
group: cloud
summary: How to run LLM applications like any other production service. The LLMOps lifecycle, offline and online evaluation, RAG metrics, guardrails, model versioning, cost control and the human in the loop.
order: 13
tags: llmops, mlops, evaluation, ragas, llm as judge, guardrails, prompt versioning, model registry, langfuse, cost, red teaming
links: rag-and-agents, llm-serving-vllm, ai-governance, ai-platform-architecture, observability-opentelemetry, gpu-infrastructure, era-ai-platform
---

Building an enterprise AI platform ([[era-ai-platform]]) taught a lesson every infrastructure person already knows: **the demo is 10% of the work; running it reliably is the other 90%**. LLMOps is that 90%.

## The lifecycle

```mermaid
flowchart LR
  D[Define use case<br/>+ success metric] --> B[Build<br/>prompt, RAG, tools]
  B --> E[Evaluate offline<br/>test set + judges]
  E --> G{Quality gate}
  G -- pass --> R[Release<br/>versioned]
  G -- fail --> B
  R --> M[Monitor online<br/>traces, feedback, cost]
  M --> D
```

## Evaluation: the part people skip

| Level | What | How |
|---|---|---|
| **Unit tests** | Format, refusals, tool calls behave | Assertions on outputs |
| **Golden test set** | 50–500 real questions with reference answers | Score every release against it |
| **RAG metrics** | Faithfulness, answer relevance, context precision and recall | RAGAS-style metrics |
| **LLM-as-judge** | A strong model grades answers against a rubric | Calibrate against human ratings |
| **Human review** | Domain experts sample outputs | Weekly sampling, especially for high-risk uses |
| **Online** | Thumbs up/down, escalation rate, task completion | Traces in Langfuse / OTel |

::: remember No eval, no release
Treat the golden test set like a regression suite: **every change to the prompt, model, retriever or chunking runs it**. Changes that look harmless (a new embedding model) often move scores the most.
:::

## Guardrails and safety

- **Input**: prompt-injection detection, PII redaction, topic limits.
- **Output**: groundedness checks against retrieved sources, toxicity filters, schema validation.
- **Access**: retrieval respects the user's document permissions (the most common enterprise RAG failure).
- **Red teaming** before launch, using the **OWASP Top 10 for LLM Applications** as a checklist.
These tie to [[ai-governance]] (EU AI Act, NIST AI RMF).

## Operations

| Concern | Practice |
|---|---|
| Versioning | Prompts, model versions, embedding models and indexes all versioned together |
| Rollout | Shadow or canary new models; compare eval scores and latency |
| Cost | Token budgets per team, caching, smaller models for simple tasks (routing via a gateway like LiteLLM) |
| Latency | Track time to first token and tokens/s; see [[llm-serving-vllm]] |
| Capacity | GPU memory for KV cache sets concurrency; see [[gpu-infrastructure]] |

```flashcards
Four common RAG evaluation metrics? | Faithfulness, answer relevance, context precision, context recall.
What is LLM-as-judge? | A model grading outputs against a rubric, calibrated with human ratings.
Most common enterprise RAG security failure? | Retrieval ignoring the user's document permissions.
What should trigger re-running evals? | Any change to prompt, model, retriever, chunking or embeddings.
Checklist for LLM red teaming? | OWASP Top 10 for LLM Applications.
```

## References

- Es, S. et al. (2023). *RAGAS: Automated Evaluation of Retrieval Augmented Generation.* [arXiv:2309.15217](https://arxiv.org/abs/2309.15217)
- Zheng, L. et al. (2023). *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena.* NeurIPS 2023 Datasets and Benchmarks. [arXiv:2306.05685](https://arxiv.org/abs/2306.05685)
- OWASP, *Top 10 for LLM Applications*: [genai.owasp.org](https://genai.owasp.org/llm-top-10/)
- Langfuse documentation: [langfuse.com](https://langfuse.com/docs)
- NIST AI 600-1, *Generative AI Profile* (2024): [nist.gov](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence)
