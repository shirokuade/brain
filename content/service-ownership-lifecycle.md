---
title: Service ownership and the service lifecycle
group: practice
summary: What a service owner is accountable for, how a service moves from idea to retirement, and the catalogue, SLA and cost model that make it real.
order: 4
tags: service owner, service lifecycle, service catalogue, sla, ola, kpi, product management, retirement, end of life
links: era-service-delivery, itil4-service-management, chargeback-finops, project-bcp-chargeback, procurement-vendor-management, sre-bridge
---

Across my career I handled the **lifecycle of several services**: the private cloud and VDI as an architect, then CCTV, multimedia and network services as **service owner for 11 offices** ([[era-service-delivery]]). Service ownership is where engineering, money and customers meet.

## The lifecycle

```mermaid
stateDiagram-v2
  [*] --> Pipeline: idea / demand
  Pipeline --> Design: approved business case
  Design --> Transition: build, test, procure
  Transition --> Live: handover to operations
  Live --> Live: operate & improve
  Live --> Retire: end of support / replaced
  Retire --> [*]
```

## What the service owner owns

| Area | Concretely |
|---|---|
| **Definition** | Service description and catalogue entry: what is in and out |
| **Levels** | SLA with customers, OLAs with internal teams, underpinning contracts with vendors |
| **Money** | Cost model, pricing / chargeback ([[chargeback-finops]]) |
| **Suppliers** | Vendor performance and renewals ([[procurement-vendor-management]]) |
| **Risk & continuity** | DR plans, security, end-of-support deadlines |
| **Improvement** | KPIs, reviews, roadmap |
| **Lifecycle** | Refresh and retirement plans |

```mermaid
flowchart LR
  C[Customer] -- SLA --> SO((Service owner))
  SO -- OLA --> T1[Internal team: network]
  SO -- OLA --> T2[Internal team: servers]
  SO -- underpinning contract --> V[Vendor]
```

::: remember SLA, OLA, UC
**SLA** faces the customer, **OLA** faces internal teams, **UC** (underpinning contract) faces the vendor. The SLA can only be as strong as the weakest OLA or UC behind it.
:::

## Service owner vs product owner

The modern equivalent in product organisations is the **product owner / product manager** of an internal platform: same accountability for value, roadmap and users, with more emphasis on discovery and iteration. ITIL Version 5's shift to "product and service management" reflects this ([[itil4-service-management]]). Useful when applying for "Product Owner, IT platforms" roles.

::: gap Interview the copy of me
- A service I retired or replaced: how did I manage users and data?
- KPIs I reported monthly, and one I changed because it drove the wrong behaviour.
:::

```flashcards
SLA vs OLA vs UC? | SLA with customer; OLA between internal teams; UC with an external supplier.
What limits SLA strength? | The weakest OLA or underpinning contract behind it.
Service owner's money question? | What does the service cost and how is it recovered (pricing/chargeback)?
```

## References

- AXELOS (2020). *ITIL 4: Service Level Management* practice guide.
- Kim, G. et al. (2016). *The DevOps Handbook.* IT Revolution (services and ownership in DevOps organisations).
