---
title: ITIL 4 service management (and what ITIL Version 5 changes)
group: practice
summary: The service value system, guiding principles, four dimensions, the value chain and the practices I ran daily: incident, problem, change, service level.
order: 2
tags: itil, itil 4, itil 5, itsm, incident, problem, change enablement, service level, value chain, guiding principles, bmc
links: era-service-delivery, service-ownership-lifecycle, project-itsm-private-cloud, procurement-vendor-management, sre-bridge, certifications, ai-governance
---

I hold **ITIL 4 Foundation (2025)**, ran incident, problem and change management on **BMC Remedy/Helix** as a service owner ([[era-service-delivery]]), and was project manager for a **$2.4M BMC ITSM platform for 50,000 users** ([[project-itsm-private-cloud]]). My GitHub also has an `itilv4` study repository.

## The ITIL 4 service value system

```mermaid
flowchart LR
  OD[Opportunity<br/>& demand] --> SVS
  subgraph SVS[Service value system]
    GP[Guiding principles] --- GOV[Governance]
    GOV --- SVC[Service value chain]
    SVC --- PR[Practices]
    PR --- CI[Continual improvement]
  end
  SVS --> V[Value]
```

### Seven guiding principles

::: remember "Focus Start Progress, Collaborate Holistically, Simply Optimise"
1. **Focus** on value · 2. **Start** where you are · 3. **Progress** iteratively with feedback · 4. **Collaborate** and promote visibility · 5. Think and work **holistically** · 6. Keep it **simple** and practical · 7. **Optimise** and automate
:::

### Four dimensions
**Organisations & people · Information & technology · Partners & suppliers · Value streams & processes.** A service fails if any one is ignored (for example, a great tool with no trained people).

### Service value chain: six activities
**Plan · Improve · Engage · Design & transition · Obtain/build · Deliver & support.**

## The practices I used most (of 34)

| Practice | Purpose | Key idea |
|---|---|---|
| **Incident management** | Restore normal service fast | Priority = impact × urgency; SLA per priority |
| **Problem management** | Reduce likelihood and impact of incidents | Root cause, known errors, workarounds |
| **Change enablement** | Maximise successful changes | Standard (pre-approved), normal (assessed), emergency |
| **Service level management** | Set and track targets | SLAs, plus experience measures, reviewed with customers |
| **Service request management** | Handle standard requests | Catalogue + fulfilment (my vRealize portal) |
| **Supplier management** | Get value from suppliers | Contracts, performance reviews ([[procurement-vendor-management]]) |
| **Service continuity** | Keep services available in disasters | BCP/DR ([[bcp-dr-fundamentals]]) |

```mermaid
flowchart LR
  E[Event / alert] --> INC[Incident<br/>restore service]
  INC -->|recurring or major| PRB[Problem<br/>find root cause]
  PRB --> KE[Known error<br/>+ workaround]
  KE --> CHG[Change<br/>permanent fix]
  CHG --> DEP[Deploy & verify]
```

## ITIL Version 5 (2026)

PeopleCert launched **ITIL (Version 5)** in early 2026. Reported changes: a shift from service management to **digital product and service management**, a product and service lifecycle, separate design and transition activities, new emphasis on **experience** and **AI (including an AI governance publication)**, while the **34 practices, guiding principles and four dimensions carry over**. ITIL 4 knowledge remains the foundation.

```flashcards
Seven ITIL 4 guiding principles? | Focus on value; start where you are; progress iteratively; collaborate & promote visibility; think holistically; keep it simple; optimise & automate.
Four dimensions? | Organisations & people; information & technology; partners & suppliers; value streams & processes.
Six value chain activities? | Plan, improve, engage, design & transition, obtain/build, deliver & support.
Incident vs problem? | Incident restores service; problem removes the cause.
Three change types? | Standard, normal, emergency.
How many ITIL 4 practices? | 34.
```

## References

- AXELOS (2019). *ITIL Foundation: ITIL 4 Edition.* TSO. ISBN 9780113316076.
- PeopleCert, ITIL certifications and news: [peoplecert.org](https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1)
- ITSM.tools, *ITIL (Version 5) explained* (Feb 2026): [itsm.tools](https://itsm.tools/itil-version-5-explained/)
