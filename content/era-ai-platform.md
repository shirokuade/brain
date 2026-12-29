---
title: Project manager, technical lead & solution architect (today)
group: career
summary: Leading 11 engineers on finance and procurement applications, designing for Azure and on-premises, and running the proof of concept for an AI platform that keeps company data in-house.
order: 9
years: 2026–present
tags: solution architect, azure, app service, entra id, devops, dotnet, sql server, vllm, litellm, keycloak, langfuse, grafana, ai platform, team lead
links: software-delivery-flow, software-team-lead, ai-use-cases-interview, career-journey, era-kth, azure-architecture, azure-app-service, cross-tenant-migration, ai-platform-architecture, llm-serving-vllm, rag-and-agents, ai-governance, kubernetes, enterprise-architecture, project-management-pmp
---

After KTH I returned to Pertamina, to **IT System Solution**. The main subject is now **applications**, the part that infrastructure carries. I work as **project manager, technical lead and solution architect**, and **11 engineers** report to me.

## What I do

- **Lead delivery** of finance and procurement applications, from requirements and architecture to go-live.
- **Design the full stack** with the development team: application, infrastructure, Azure and on-premises hosting.
- **Design and run the proof of concept** for an on-premises AI platform with two uses: coding assistants for developers and chatbots for the business.
- **Designed a cross-tenant Azure migration** for a multi-tenant document platform, with storage, backup and recovery ([[cross-tenant-migration]]).
- **Evaluated enterprise AI platforms** (Azure AI, AWS Bedrock, Databricks, Dataiku) and defined a way to classify use cases.

**Environment:** Azure App Service, Entra ID, Azure DevOps, .NET, SQL Server, vLLM, LiteLLM, Keycloak, Langfuse, Grafana.

## The AI platform in one picture

```mermaid
flowchart TB
  U[Developers and<br/>business users] --> UI[Coding assistant, chat]
  UI --> GW[LiteLLM gateway<br/>keys, limits, routing]
  SSO[Keycloak<br/>single sign-on] --- UI
  SSO --- GW
  GW --> V[vLLM<br/>serving Qwen models]
  GW --> OBS[Langfuse: what was asked<br/>Grafana: how it runs]
  classDef k fill:#e8f0fe,stroke:#1f6feb,color:#1d2330;
  class GW,V k;
```

Each part answers a question that a manager will ask:

| Question | Part | Chapter |
|---|---|---|
| Does our data leave the company? | Open-weight models on our own servers | [[llm-serving-vllm]] |
| Who used it, and how much? | Gateway | [[llm-gateway-observability]] |
| Can a former employee still log in? | Single sign-on | [[ai-platform-architecture]] |
| Was the answer any good? | Traces and evaluation | [[llmops-evaluation]] |
| What may it be used for? | Rules and classification | [[ai-governance]] |

## When does running your own model make sense?

*Reasoning with invented figures, to show the method.* Assume servers and operation cost 20,000 a month, and an external service costs 2 per million tokens.

```text
Break-even   20,000 ÷ 2 = 10,000 million tokens a month

A developer using 1.5 million tokens a working day × 21 days
             ≈ 32 million a month
Needed       10,000 ÷ 32 ≈ 320 active developers
```

Below that, an own platform is more expensive per answer. So **cost is rarely the first honest argument** for a small start. The stronger reasons are control: where data goes, which model version runs, and whether it can still be used if a contract or a border changes. Say this openly in the business case. A reviewer will do the arithmetic anyway.

Utilisation then decides everything. The server costs the same at 03:00, when nobody asks. That is an old problem with a new name: it is the [[chargeback-finops|rate-card question]] again.

## Classifying use cases

*Typical practice.* Two questions sort most ideas faster than any scoring model. **How bad is a wrong answer?** And **who checks it before it matters?**

| | A person checks | Nobody checks |
|---|---|---|
| **Mistake is cheap** | Start here: drafting, code suggestions, search | Later: sorting tickets, tagging |
| **Mistake is expensive** | With care: contract review, finance answers with sources | Not now |

## Coming from infrastructure

Three habits transfer directly. Ask for the **recovery plan** before the demonstration. Look at **the cost per something**, not only the total. And assume that people who like a pilot will start to depend on it, so identity and logging belong in the first version, not the second.

The new part is judgement of software work: when to accept a shortcut, how small a release should be, and how to review without becoming the bottleneck. A sound rule is to spend review time where a mistake is hard to undo, such as data models, interfaces and access rights, and to trust the team with the rest.

::: remember Five layers and one key
**Users, gateway, models, knowledge, observation.** Identity is the key that opens every one.
:::

::: story STAR: "Why did you build on-prem instead of using a cloud API?"
**S:** Developers and business teams wanted AI assistants, and company data should stay in-house.
**T:** Show that an internal platform can offer this with proper controls.
**A:** Designed a proof of concept with vLLM and Qwen models, a LiteLLM gateway, Keycloak sign-on, and Langfuse and Grafana for observation.
**R:** *(fill in: users onboarded, use cases live, latency/throughput, decision taken).*
:::

::: gap Interview the copy of me
- PoC results: number of users, tokens/day, latency, which Qwen models and sizes?
- What did the evaluation of Azure AI, Bedrock, Databricks and Dataiku conclude?
- One hard trade-off in the cross-tenant Azure migration (downtime, DNS, identities?).
- How do I run a team of 11: rituals, code review, how I grow people?
:::

```flashcards
Parts of the AI proof of concept? | vLLM with Qwen, LiteLLM, Keycloak, Langfuse, Grafana.
Why a gateway in front of the models? | One place for keys, limits, routing, cost and logs.
Strongest argument for running your own models at small scale? | Control of data and versions, not cost.
What decides the cost per token on your own servers? | Utilisation: they cost the same when idle.
Two questions to classify an AI use case? | How bad is a wrong answer, and who checks it?
```

## References

- Kwon, W. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* SOSP '23. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- LiteLLM documentation: [docs.litellm.ai](https://docs.litellm.ai/)
- Keycloak documentation: [keycloak.org](https://www.keycloak.org/documentation)
- Langfuse documentation: [langfuse.com](https://langfuse.com/docs)
- Qwen models: [github.com/QwenLM](https://github.com/QwenLM)
