---
title: Project manager, technical lead & solution architect (today)
group: career
summary: Leading 11 engineers on finance and procurement applications, designing full stacks on Azure and on-prem, and building an on-prem AI platform that keeps company data in-house.
order: 9
years: 2026–present
tags: solution architect, azure, app service, entra id, devops, dotnet, sql server, vllm, litellm, keycloak, langfuse, grafana, ai platform, team lead
links: ai-use-cases-interview, career-journey, era-kth, azure-architecture, azure-app-service, cross-tenant-migration, ai-platform-architecture, llm-serving-vllm, rag-and-agents, ai-governance, kubernetes, enterprise-architecture, project-management-pmp
---

After KTH I returned to Pertamina in the **IT System Solution** function, now on the **application** side. The role combines three hats: **project manager, technical lead and solution architect**.

```mermaid
flowchart LR
  PM[Project manager<br/>scope, plan, risks,<br/>stakeholders] --- ME((Me)) --- TL[Technical lead<br/>11 engineers,<br/>reviews, standards]
  ME --- SA[Solution architect<br/>app + infra + Azure<br/>+ on-prem + AI]
```

## What I do (from my CV)

- **Lead 11 engineers** delivering **finance and procurement applications** from requirements and architecture to go-live.
- **Design the full stack** with the development team: application, infrastructure, Azure and on-prem hosting, to meet performance and availability targets.
- **Design and run a proof of concept for an on-prem AI platform** for **developer coding assistants and business chatbots**, keeping company data in-house: **vLLM** serving **Qwen** models, a **LiteLLM** gateway, **Keycloak** SSO, and **Langfuse** and **Grafana** observability.
- **Designed a cross-tenant Azure migration** for a multi-tenant document-generation platform, including storage and backup/DR.
- Evaluated enterprise AI platforms (**Azure AI, AWS Bedrock, Databricks, Dataiku**), defined a use-case classification framework, and applied Azure AI to incident ticket classification.

**Environment:** Azure App Service, Entra ID, Azure DevOps, .NET, SQL Server, vLLM, LiteLLM, Keycloak, Langfuse, Grafana.

## The AI platform in one picture

```mermaid
flowchart TB
  U[Developers · business users] --> UI[Chat UI · IDE coding assistant]
  UI --> GW[LLM gateway: LiteLLM<br/>keys, quotas, routing, logging]
  GW --> SSO[Keycloak SSO / OIDC]
  GW --> VLLM[vLLM inference<br/>Qwen models on on-prem GPUs]
  GW --> RAG[RAG & agents<br/>retrieval, tools, MCP]
  RAG --> KB[(Company knowledge<br/>vector store)]
  GW --> OBS[Langfuse traces · Grafana metrics]
  classDef k fill:#e8f0fe,stroke:#1f6feb,color:#1d2330;
  class GW,VLLM,RAG k;
```

Why on-prem: **data sovereignty**. Prompts and documents never leave the company network, and cost per token is predictable once GPUs are owned. Deep dives: [[ai-platform-architecture]] · [[llm-serving-vllm]] · [[rag-and-agents]] · [[ai-governance]].

::: remember The AI platform in five layers
**Users → Gateway → Models → Knowledge → Observability**, with identity across all of them.
:::

::: story STAR: "Why did you build on-prem instead of using a cloud API?"
**S:** Developers and business teams wanted LLM assistants, but company data could not be sent to external services.
**T:** Prove that an in-house platform could give useful assistants with enterprise controls.
**A:** Designed a PoC with vLLM serving open-weight Qwen models, LiteLLM as the single gateway for keys, quotas and routing, Keycloak for SSO, and Langfuse plus Grafana for traces, cost and latency.
**R:** *(fill in: users onboarded, use cases live, latency/throughput, decision taken).*
:::

::: gap Interview the copy of me
- PoC results: number of users, tokens/day, latency, which Qwen models and sizes?
- What did the evaluation of Azure AI, Bedrock, Databricks and Dataiku conclude?
- One hard trade-off in the cross-tenant Azure migration (downtime, DNS, identities?).
- How do I run a team of 11: rituals, code review, how I grow people?
:::

```flashcards
Four components of my on-prem AI PoC? | vLLM (serving), LiteLLM (gateway), Keycloak (SSO), Langfuse + Grafana (observability).
Why a gateway in front of the models? | One place for auth, quotas, routing, cost tracking and logging, so apps don't talk to models directly.
Main reason for on-prem LLMs here? | Data sovereignty: company data stays in-house.
Team I lead today? | 11 engineers on finance and procurement applications.
```

## References

- Kwon, W. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention* (vLLM). SOSP '23. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- LiteLLM documentation: [docs.litellm.ai](https://docs.litellm.ai/)
- Keycloak documentation: [keycloak.org/documentation](https://www.keycloak.org/documentation)
- Langfuse documentation: [langfuse.com/docs](https://langfuse.com/docs)
- Qwen model family: [github.com/QwenLM](https://github.com/QwenLM)
