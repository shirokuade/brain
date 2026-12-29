---
title: AI governance: EU AI Act, NIST AI RMF, ISO/IEC 42001
group: cloud
summary: The rules and frameworks that decide how enterprise AI is built and run in Europe, translated into platform controls I can design.
order: 8
tags: ai governance, eu ai act, nist ai rmf, iso 42001, responsible ai, risk, owasp llm top 10, data protection, gdpr
links: ai-platform-architecture, rag-and-agents, era-ai-platform, itil4-service-management, enterprise-architecture
---

Running an AI platform in an energy company means governance is not optional, and the rules increasingly come from Europe: the **EU AI Act** applies to anyone placing AI systems on the EU market. I have worked on AI platform governance topics (use-case classification, risk-based assessment) in my current role ([[era-ai-platform]]).

## The three references to know

| Framework | Type | Core idea |
|---|---|---|
| **EU AI Act** (Regulation (EU) 2024/1689) | **Law** in the EU | Risk-based obligations: prohibited, high-risk, limited (transparency), minimal |
| **NIST AI RMF 1.0** (2023) + Generative AI Profile (2024) | Voluntary framework (US) | Four functions: **Govern, Map, Measure, Manage** |
| **ISO/IEC 42001:2023** | Certifiable management-system standard | An "ISO 27001 for AI": policies, roles, risk, controls, continual improvement |

## EU AI Act risk pyramid

```mermaid
flowchart TB
  A["Unacceptable risk: prohibited<br/>e.g. social scoring, manipulative AI"]
  B["High risk: strict obligations<br/>e.g. critical infrastructure safety components, HR screening"]
  C["Limited risk: transparency<br/>e.g. chatbots must disclose they are AI"]
  D["Minimal risk: no new obligations<br/>e.g. spam filters"]
  A --> B --> C --> D
```

**Timeline:** in force 1 August 2024; prohibitions apply from 2 February 2025; obligations for general-purpose AI models from 2 August 2025; most remaining obligations, including many high-risk requirements, from 2 August 2026 and 2027. In late 2025 the European Commission proposed a "digital omnibus" that would postpone some high-risk deadlines, so check the current status before quoting dates in an interview.

::: remember NIST AI RMF: "Good Maps Measure Management"
**Govern** (culture, roles) → **Map** (context, risks) → **Measure** (test, evaluate) → **Manage** (prioritise, respond).
:::

## Turning governance into platform controls

| Governance need | Platform control (where it lives) |
|---|---|
| Know which AI use cases exist and their risk class | Use-case register + intake classification |
| Only authorised users and data | SSO, RBAC, document-level ACLs in RAG ([[rag-and-agents]]) |
| Transparency to users | UI disclosure, citations |
| Traceability and audit | Gateway logs + Langfuse traces, retention policy |
| Quality and safety | Evaluation sets, red-teaming, guardrails, human-in-the-loop |
| Security of LLM apps | **OWASP Top 10 for LLM Applications**: prompt injection, sensitive data disclosure, excessive agency… |
| Cost control | Budgets and quotas per team at the gateway |
| Data protection (GDPR) | Data minimisation, no personal data in prompts without basis, DPIA where required |

```flashcards
Four NIST AI RMF functions? | Govern, Map, Measure, Manage.
EU AI Act regulation number? | Regulation (EU) 2024/1689.
When did EU AI Act prohibitions start applying? | 2 February 2025.
Certifiable AI management standard? | ISO/IEC 42001:2023.
Top risk in OWASP LLM Top 10? | Prompt injection (LLM01).
```

## References

- Regulation (EU) 2024/1689 (AI Act), EUR-Lex: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- European Commission, AI Act overview and timeline: [digital-strategy.ec.europa.eu](https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai)
- NIST AI Risk Management Framework 1.0 (NIST AI 100-1): [doi:10.6028/NIST.AI.100-1](https://doi.org/10.6028/NIST.AI.100-1)
- ISO/IEC 42001:2023: [iso.org](https://www.iso.org/standard/81230.html)
- OWASP Top 10 for LLM Applications: [genai.owasp.org](https://genai.owasp.org/llm-top-10/)
