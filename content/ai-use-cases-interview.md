---
title: AI platform deep dive 5: use-case framework, platform evaluation and interview questions
group: cloud
summary: How to decide which AI use cases to build and on which platform. A use-case classification framework, evaluating Azure AI, AWS Bedrock, Databricks and Dataiku against on-prem, the business case and TCO arithmetic, a worked example of ticket classification, and senior interview questions with full answers.
order: 6.5
tags: ai use cases, classification framework, prioritisation, azure ai, aws bedrock, databricks, dataiku, build vs buy, tco, token cost, ticket classification, interview, ai platform, eu ai act
links: ai-platform-architecture, vllm-internals-tuning, llm-gateway-observability, ai-platform-kubernetes, rag-deep-dive, era-ai-platform, ai-governance, enterprise-architecture, tender-rfp-evaluation
---

*Part 5 of the [[ai-platform-architecture|AI platform chapter]]. Previous: [[rag-deep-dive|RAG deep dive]].*

From my CV: I **evaluated enterprise AI platforms (Azure AI, AWS Bedrock, Databricks, Dataiku)**, **defined a use-case classification framework**, and **applied Azure AI to incident ticket classification** ([[era-ai-platform]]). This page turns that into a reusable method, with the framework labelled as typical practice where my own details aren't public.

## 1. A use-case classification framework

Before choosing technology, classify each use case on a few axes. The combination decides the platform, the controls and the priority.

| Axis | Options | Why it matters |
|---|---|---|
| **Pattern** | Generate/assist · Retrieve and answer (RAG) · Classify/extract · Agent with actions · Predict (classic ML) | Different architectures and evaluation |
| **Data sensitivity** | Public · Internal · Confidential · Restricted/personal | Decides on-prem vs cloud and logging rules |
| **Risk to people / decisions** | Low (drafting help) → high (affects employment, safety, credit) | EU AI Act category, human oversight needed ([[ai-governance]]) |
| **Value** | Hours saved × users, error reduction, revenue | Business case |
| **Feasibility** | Data available and clean? Clear success metric? | Avoids pilots that never finish |

A simple 2×2 of **value vs feasibility** picks the first wave; sensitivity and risk then decide **where** it runs and **which controls** apply.

::: remember PDRVF
**Pattern, Data, Risk, Value, Feasibility.** Classify first, choose tools second.
:::

## 2. Evaluating platforms

| Option | Strengths | Watch-outs |
|---|---|---|
| **Azure AI Foundry / Azure OpenAI** | Frontier models, Entra ID integration, enterprise agreements, EU data zones | Data leaves the premises; token costs scale with use |
| **AWS Bedrock** | Many model vendors behind one API, guardrails, AWS-native | Same as above; second cloud skill set if the company is Azure-first |
| **Databricks** | Data + ML + model serving on the lakehouse, strong for data-heavy use cases | Platform cost; best when the data is already there |
| **Dataiku** | Low-code for analysts, governance workflows | Less suited to high-volume LLM serving |
| **On-prem open models** (vLLM + gateway) | Data stays in-house; fixed cost at high volume; full control | GPU capex, skills, model quality below frontier for some tasks ([[vllm-internals-tuning]]) |

The common result in regulated industries is **hybrid**: on-prem open models for confidential, high-volume work (coding assistants, internal document chat), cloud frontier models for low-sensitivity tasks that need top quality, both behind **one gateway** so applications don't care ([[llm-gateway-observability]]). The evaluation itself follows the same weighted-scoring discipline as any tender ([[tender-rfp-evaluation]]).

## 3. The cost arithmetic (illustrative numbers)

```text
Cloud:   tokens per month × price per token
         e.g. 500 developers × 200 requests/day × 3,000 tokens × 22 days
              = 6.6 billion tokens/month → cost scales linearly with adoption
On-prem: (GPU servers + power + support) / depreciation period + platform team time
         → roughly fixed; cost per token falls as adoption grows
```

The crossover point depends entirely on current prices, utilisation and model size, so compute it with real quotes. The non-financial factor, **data sovereignty**, often decides before the numbers do.

## 4. Worked example: incident ticket classification

Problem (typical of large IT organisations): service desk tickets are routed by hand to resolver groups; mis-routing adds hours to resolution.

1. **Data**: historical tickets with their final resolver group as labels; clean duplicates and garbage categories.
2. **Approach options**: a classic text classifier trained on history, or an LLM with the category list and examples in the prompt, or both (LLM for the long tail).
3. **Metric**: accuracy and **per-class precision/recall** against held-out tickets, plus business metrics: reassignment rate and mean time to resolve ([[itil-incident-problem-change]]).
4. **Rollout**: suggest-only first (agent sees the suggestion), measure agreement, then auto-route high-confidence cases.
5. **Controls**: personal data in ticket text, human override, monitoring for drift when new services appear.

::: gap Interview the copy of me
- Which approach did we use for ticket classification in Azure AI, and what accuracy or reassignment improvement did we see?
- Which criteria and weights did the platform evaluation use, and what was the recommendation?
- Which use cases made the first wave?
:::

## 5. Senior interview questions, with full answers

**Q1. "How would you build an AI platform for a company that can't send data to the cloud?"**
Start from use cases and data classes, not models. Architecture: open-weight models served with vLLM on in-house GPUs, sized from KV-cache arithmetic and benchmarked with real prompts; a gateway (LiteLLM) for one API, team keys, budgets, routing and logging; SSO with OIDC; RAG with permission-aware retrieval for documents; Langfuse traces and Grafana metrics against SLOs such as time to first token; governance controls mapped to the EU AI Act and ISO/IEC 42001. I ran a proof of concept on exactly this pattern.

**Q2. "How do you know an LLM application is good enough for production?"**
A golden evaluation set agreed with the business, measured on every change: task accuracy or faithfulness for RAG, plus safety tests. Latency and cost within SLO. A pilot group with feedback capture. Clear human oversight for risky outputs. Production is a quality threshold and an operating model, not a demo.

**Q3. "Build or buy?"**
Classify by sensitivity and volume. High-volume, confidential work favours on-prem open models with predictable cost; low-volume or top-quality needs favour cloud APIs. A gateway lets you mix them and switch later, which reduces lock-in risk. I evaluated Azure AI, Bedrock, Databricks and Dataiku with that lens.

**Q4. "How do you stop a chatbot leaking confidential documents?"**
Enforce access control in retrieval, filtering chunks by the user's groups from the identity token before the model sees them; no internet egress for model servers; logging policy approved by privacy; red-team tests for prompt injection. Instructions in the prompt are not a control.

**Q5. "What's the hardest part of an enterprise AI platform?"**
Not the GPUs. It's adoption with control: onboarding teams, evaluation discipline, data quality for RAG, and the governance that lets legal and security say yes. That's the same service-ownership job I did for infrastructure, applied to a new kind of service ([[service-ownership-lifecycle]]).

```flashcards
Five axes of the use-case framework? | Pattern, Data sensitivity, Risk, Value, Feasibility (PDRVF).
Typical regulated-industry platform outcome? | Hybrid: on-prem open models for confidential/high-volume, cloud for low-sensitivity top quality, one gateway.
How does on-prem cost behave vs cloud? | Roughly fixed, cost per token falls with adoption; cloud scales linearly with tokens.
Safe rollout for ticket classification? | Suggest-only first, measure agreement, then auto-route high-confidence cases.
Key metric beyond accuracy for routing? | Reassignment rate and mean time to resolve.
```

## References

- European Union, *Regulation (EU) 2024/1689 (AI Act)*: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- ISO/IEC 42001:2023, *AI management systems*: [iso.org](https://www.iso.org/standard/81230.html)
- NIST, *AI Risk Management Framework 1.0* (AI 100-1): [nist.gov](https://www.nist.gov/itl/ai-risk-management-framework)
- Microsoft Learn, *Azure AI Foundry documentation*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/ai-foundry/)
- AWS, *Amazon Bedrock documentation*: [docs.aws.amazon.com](https://docs.aws.amazon.com/bedrock/)
- Sculley, D. et al. (2015). *Hidden Technical Debt in Machine Learning Systems.* NeurIPS 2015. [papers.nips.cc](https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems)
