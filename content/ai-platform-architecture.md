---
title: Enterprise AI platform architecture (on-prem, data-sovereign)
group: cloud
summary: Chapter hub. An AI platform inside the company as five layers, one request followed through all of them, what the gateway really decides, make or buy with an honest table, and the order in which to build.
order: 5
tags: ai platform, llm, on-prem, data sovereignty, reference architecture, gateway, vllm, litellm, keycloak, rag, mcp, langfuse, gpu, build vs buy
links: single-sign-on-keycloak, vllm-internals-tuning, llm-gateway-observability, ai-platform-kubernetes, rag-deep-dive, ai-use-cases-interview, era-ai-platform, llm-serving-vllm, rag-and-agents, ai-governance, kubernetes, splunk-observability, enterprise-architecture, azure-architecture, linux-rhel, object-storage-s3
---

I design and run the proof of concept for an **on-premises AI platform**, with coding assistants for developers and chatbots for the business ([[era-ai-platform]]). This chapter explains such a platform in general terms. Numbers and configurations are examples, and not those of my employer.

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[vllm-internals-tuning|Inside vLLM]] | Memory calculation, one large or two small servers, tuning, measuring |
| 2 | [[llm-gateway-observability|Gateway, sign-on, observation]] | Keys, limits, fallbacks, what to log and what not |
| 3 | [[ai-platform-kubernetes|Inference on Kubernetes]] | Slow starts, scaling, updates without spare GPUs |
| 4 | [[rag-deep-dive|Answers from documents]] | Finding the right passage, permissions, testing |
| 5 | [[ai-use-cases-interview|Use cases and interview]] | Choosing what to build, business case, questions |
| 6 | [[single-sign-on-keycloak|Single sign-on with Keycloak]] | Tokens, groups, sessions, running it, four faults |

## Five layers

```mermaid
flowchart TB
  U[People and applications] --> G[Gateway<br/>who, how much, which model]
  I[Identity<br/>single sign-on] --- G
  G --> M[Models<br/>vLLM on GPUs]
  G --> K[Knowledge<br/>documents, search]
  K --> M
  G --> O[Observation<br/>traces and metrics]
```

| Layer | Question that it answers | Example |
|---|---|---|
| **Identity** | Who are you? | Keycloak, Entra ID |
| **Gateway** | What may you use, and how much? | LiteLLM |
| **Models** | What is the next word? | vLLM with Qwen |
| **Knowledge** | What does *our company* say about it? | Search in documents |
| **Observation** | Was it good, fast and allowed? | Langfuse, Grafana |

::: remember Who, door, brain, memory, eyes
**Who** (identity), **door** (gateway), **brain** (model), **memory** (knowledge), **eyes** (observation). A demonstration needs only the brain. A service needs all five.
:::

## One question on its way

An employee asks: *"How many days in advance must I request travel?"*

1. The chat page sends the person to the **sign-on**, which returns name and groups.
2. The page asks the **gateway** with a key. The gateway checks limits and chooses a model.
3. The **search** finds five passages from the travel policy, *only from documents that this person may open*.
4. The **model** receives question and passages, and writes an answer with a source.
5. The **trace** records who asked what, which passages were used, and how long each step took.

If the answer is wrong, step 5 shows whether the search or the model failed. Without the trace, people argue about "the AI".

## Why the gateway decides so much

Without it, twenty applications know the address of the model. If you replace the model, twenty teams must change something. With it, they ask for a name such as `chat-default`, and you decide what stands behind it.

It is also the only place where rules can be *enforced*. A document that says "please do not send personal data to external models" is a hope. A gateway that does not offer the external model to this team is a control.

## Make or buy?

I evaluated Azure AI, AWS Bedrock, Databricks and Dataiku as alternatives. The table is a general comparison and not the result of that evaluation.

| | Cloud models | Data platforms | Own servers |
|---|---|---|---|
| Quality | The best available | Through connections | Open models, good for many tasks |
| Data | Leaves the building, under contract | Depends | Stays |
| Cost | Per use | Licence and use | Mostly fixed |
| First result | Days | Weeks | Months |
| You must be able to | Integrate | Manage data | Operate GPUs |

Often the honest answer is *both, behind one gateway*: own models for confidential and frequent work, and cloud models for difficult tasks with harmless data. The calculation of when own servers pay off is in [[era-ai-platform]], and often surprises people.

## The order in which to build

A typical mistake is to begin with the largest model. A better order:

1. **One use case** with an owner who can say what a good answer is.
2. **Sign-on and gateway,** even for ten users. Adding them later means changing every client.
3. **A model** that is good enough, not the best.
4. **A test set** of 50 real questions, before the first improvement ([[llmops-evaluation]]).
5. **Knowledge,** if the use case needs it.
6. **A second server,** before anybody depends on the first.

Step 6 is familiar from infrastructure. People get used to a tool in weeks. The day when a "pilot" stops and forty people complain is the day when you learn that it was in production.

::: gap Interview the copy of me
- Which use cases went first (coding assistant, HR/policy chatbot, procurement)?
- Which Qwen models and quantisation? How many GPUs, concurrent users, TTFT?
- How do we handle documents with different confidentiality levels in RAG?
:::

```flashcards
Five layers of the platform? | Identity, gateway, models, knowledge, observation.
Why do applications ask for a name and not for a model? | The platform team can replace the model without changing them.
Where can rules be enforced? | In the gateway, because every request passes it.
Which layer shows if search or model failed? | Observation, through the trace.
What is needed before the first improvement? | A test set of real questions.
```

## References

- Kwon, W. et al. (2023), *Efficient Memory Management for LLM Serving with PagedAttention*, SOSP: [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- LiteLLM, *Proxy documentation*: [docs.litellm.ai](https://docs.litellm.ai/docs/simple_proxy)
- Keycloak, *Documentation*: [keycloak.org](https://www.keycloak.org/documentation)
- NIST AI 600-1 (2024), *Generative AI Profile*: [nist.gov](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence)
