---
title: Project management the PMP way (and how I actually run projects)
group: practice
summary: The PMBOK structure, predictive vs agile vs hybrid, the artefacts that matter, and how my infrastructure projects map onto them.
order: 1
tags: pmp, pmi, pmbok, project management, hybrid, agile, risk, stakeholder, earned value, governance, steering committee
links: project-nonerp-platform, project-erp-migration, project-itsm-private-cloud, procurement-vendor-management, data-center-migration-playbook, certifications, era-ai-platform
---

I have led projects since 2016 and earned the **PMP (Project Management Professional) in 2025**. The PMP is PMI's flagship credential and requires documented experience leading projects plus 35 hours of education before the exam.

## How my projects map to the life cycle

```mermaid
flowchart LR
  I[Initiate<br/>charter, business case,<br/>stakeholders] --> P[Plan<br/>scope/WBS, schedule,<br/>budget, risks, procurement]
  P --> E[Execute<br/>build, vendors,<br/>team, communication]
  E --> M[Monitor & control<br/>progress, change control,<br/>risks, quality]
  M --> E
  M --> C[Close<br/>handover, acceptance,<br/>lessons learned]
```

| Phase | What I did in the ERP programme ([[project-erp-migration]]) |
|---|---|
| Initiate | Business need: refresh and move SAP infrastructure without disrupting finance and supply chain |
| Plan | Sizing to SAP requirements, market assessments, PoCs, procurement documents, phased plan (DR → primary → migration) |
| Execute | Vendor delivery, team of engineers, coordination with SAP Basis, network, application teams |
| Monitor | Progress and risk reports to management; change control |
| Close | Go-live with ~300 engineers and 2,000+ users, hypercare, handover to operations |

## PMBOK today

PMI's standard moved from process-heavy (PMBOK 6, with 10 knowledge areas and 49 processes) to **principles and performance domains** in PMBOK 7 (2021). **PMBOK 8 (2025)** keeps the principle-based approach, consolidates it into a smaller set of principles and performance domains, and brings back practical process guidance organised by focus areas (initiating, planning, executing, monitoring and controlling, closing). Check the current edition on PMI's site before quoting exact counts in an interview.

The PMP exam itself (since 2021) covers three domains: **People, Process, Business Environment**, with roughly half of questions on agile or hybrid approaches.

::: remember PMP exam domains: "PPB"
**People** (lead the team), **Process** (deliver the work), **Business environment** (value, compliance, change).
:::

## Predictive, agile, hybrid

| Approach | Fits | My example |
|---|---|---|
| **Predictive** (waterfall) | Fixed scope, long-lead hardware, regulated procurement | Data-center builds, ERP infrastructure |
| **Agile** (Scrum/Kanban) | Evolving requirements, software | Finance and procurement apps today ([[era-ai-platform]]) |
| **Hybrid** | Predictive frame + agile delivery inside | AI platform PoC: fixed governance gates, iterative build |

## The artefacts that actually matter

- **Charter** (why, who, success criteria) and a **one-page plan** management can read.
- **RAID log**: risks, assumptions, issues, dependencies, reviewed weekly.
- **RACI** for cross-team work (who is responsible, accountable, consulted, informed).
- **Change control** with impact on scope, time, cost.
- **Status report**: RAG status, milestones, top risks, decisions needed.
- **Lessons learned**, which I documented after execution.

### Earned value in one minute
*Typical practice.* **CPI = EV / AC** (cost efficiency), **SPI = EV / PV** (schedule efficiency). Below 1.0 means over budget or behind schedule.

::: gap Interview the copy of me
- A project that went off track: what signal did I see first and what did I do?
- A stakeholder conflict I resolved (SAP Basis vs infrastructure? vendor vs finance?).
- How I report to a steering committee: format, frequency, decisions asked.
:::

```flashcards
PMP exam domains? | People, Process, Business Environment.
CPI formula? | EV / AC. Below 1 = over budget.
SPI formula? | EV / PV. Below 1 = behind schedule.
What is a RAID log? | Risks, Assumptions, Issues, Dependencies.
RACI "A"? | Accountable: exactly one person owns the outcome.
```

## References

- PMI, *A Guide to the Project Management Body of Knowledge (PMBOK Guide)*, current edition: [pmi.org/standards/pmbok](https://www.pmi.org/standards/pmbok)
- PMI, PMP Examination Content Outline: [pmi.org/certifications/project-management-pmp](https://www.pmi.org/certifications/project-management-pmp)
- Flyvbjerg, B. & Gardner, D. (2023). *How Big Things Get Done.* Currency. (Evidence on why large projects overrun: "think slow, act fast".)
