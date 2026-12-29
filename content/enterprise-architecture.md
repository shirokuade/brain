---
title: Enterprise and solution architecture
group: practice
summary: TOGAF's ADM, the four architecture domains, architecture decision records and how I move from business requirement to target architecture and roadmap.
order: 9
tags: enterprise architecture, solution architecture, togaf, adm, archimate, adr, c4 model, roadmap, target state, principles, non-functional requirements
links: era-ai-platform, ai-platform-architecture, azure-architecture, project-erp-migration, service-ownership-lifecycle
---

My current role includes **solution architecture** across application, infrastructure, Azure and on-prem, and tailored CVs describe defining **target architectures and roadmaps** for an internal business platform and the AI platform ([[era-ai-platform]]).

## Solution vs enterprise architecture

| | Solution architect | Enterprise architect |
|---|---|---|
| Scope | One solution or programme | The whole landscape |
| Horizon | Months | Years |
| Output | Solution design, NFRs, integration, build decisions | Principles, target state, roadmaps, portfolio decisions |
| Question | "How do we build this well?" | "What should we build, and what should we stop?" |

## TOGAF in one picture

```mermaid
flowchart TB
  P[Preliminary<br/>principles, governance] --> A[A · Architecture vision]
  A --> B[B · Business architecture]
  B --> C[C · Information systems<br/>data + application]
  C --> D[D · Technology architecture]
  D --> E[E · Opportunities & solutions]
  E --> F[F · Migration planning]
  F --> G[G · Implementation governance]
  G --> H[H · Architecture change management]
  H --> A
  R((Requirements<br/>management)) --- A & B & C & D & E & F & G & H
```

The four domains: **Business, Data, Application, Technology** ("BDAT").

::: remember BDAT
**B**usiness → **D**ata → **A**pplication → **T**echnology. Start from the business, end at the servers. My career went the other way, which is exactly why I can check whether a target architecture is buildable.
:::

## My working method (from requirement to roadmap)

1. **Context and drivers**: business goal, constraints (data sovereignty, budget, skills), stakeholders.
2. **Non-functional requirements** written down early: availability, RTO/RPO, performance, security, compliance, cost.
3. **Options** with trade-offs (at least two), e.g. cloud API vs self-hosted for AI ([[ai-platform-architecture]]).
4. **Decision** recorded as an **ADR**.
5. **Target state** + **transition states** + **roadmap**, with reuse of shared capabilities (identity, integration, messaging, document generation, digital signatures).
6. **Governance**: design reviews so delivery teams follow the standards.

## Architecture Decision Records

An ADR is a short document: **Title · Context · Decision · Consequences · Status**. Proposed by Michael Nygard (2011), now standard practice; it makes decisions reviewable years later.

## Diagrams that communicate

The **C4 model** (Context → Containers → Components → Code) gives each audience the right zoom level. Executives get Context; developers get Containers and Components.

```flashcards
TOGAF's four domains? | Business, data, application, technology.
What is an ADR? | Architecture Decision Record: context, decision, consequences, status.
C4 levels? | Context, Containers, Components, Code.
Solution vs enterprise architect in one line? | Solution: build this well. Enterprise: decide what to build and what to stop.
```

## References

- The Open Group, *TOGAF Standard, 10th Edition*: [opengroup.org/togaf](https://www.opengroup.org/togaf)
- Nygard, M. (2011). *Documenting Architecture Decisions.* [cognitect.com](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
- Brown, S. *The C4 model for visualising software architecture*: [c4model.com](https://c4model.com/)
