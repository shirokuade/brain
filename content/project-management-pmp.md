---
title: Project management the PMP way (and how I actually run projects)
group: practice
summary: How I run projects, and what the PMP adds: the 2026 exam and the current PMBOK Guide, choosing an approach, a schedule and a budget read through earned value, risk reserves, and evidence on why IT projects overrun.
order: 1
tags: pmp, pmi, pmbok, project management, hybrid, agile, risk, stakeholder, earned value, governance, steering committee
links: software-delivery-flow, software-team-lead, pm-schedule, pm-money-change, pm-difficult-situations, project-nonerp-platform, project-erp-migration, project-itsm-private-cloud, procurement-vendor-management, data-center-migration-playbook, certifications, era-ai-platform
---

*This page is the overview. Three deep dives follow: [[pm-schedule|schedules]], [[pm-money-change|money, contracts and change]], and [[pm-difficult-situations|difficult situations and interview questions]].*

I have led projects since 2016 and earned the **PMP in 2025**. The order matters: I recognised most of the theory from things that had already gone right or wrong.

## The work in five verbs

```mermaid
flowchart LR
  I[Initiate<br/>why, who decides,<br/>what is success] --> P[Plan<br/>scope, time, money,<br/>risk, buying]
  P --> E[Execute]
  E <--> M[Monitor<br/>and control]
  M --> C[Close<br/>accept, hand over,<br/>learn]
  M -->|change| P
```

In the [[project-erp-migration|ERP programme]] these were visible things. *Initiate*: finance and supply chain must keep running. *Plan*: sizing, market assessments, proofs of concept, and the recovery site before the primary. *Execute*: vendors, network, application and SAP Basis teams. *Monitor*: progress and risk reports to management. *Close*: a go-live with about 300 engineers and more than 2,000 users.

## Choosing an approach

The question isn't which method is modern. It is **how expensive it is to change your mind**.

| | Changing late is expensive | Changing late is cheap |
|---|---|---|
| **We know what we need** | Predictive: data centres, hardware | Either; keep it simple |
| **We are still finding out** | Prove it small first, then predictive | Agile: applications, AI use cases |

A server order can't be refactored. A screen can. Most of my work today is **hybrid**: a fixed frame for budget, security and go-live dates, with short iterations inside. How the software half works is described in [[software-delivery-flow|from a wish to a release]] and [[software-team-lead|leading a development team]].

## Earned value, read like a doctor

A project has a budget of 1,000,000 over 10 months. After month 4, the plan said 40% should be finished. In reality 30% is, and 360,000 has been spent.

```text
Planned value  PV = 400,000
Earned value   EV = 300,000
Actual cost    AC = 360,000

CPI = EV ÷ AC = 0.83   each 1.00 spent produced 0.83 of work
SPI = EV ÷ PV = 0.75   three quarters of the planned progress
Forecast  1,000,000 ÷ 0.83 = 1,200,000 if nothing changes
```

The accountant's view says "360,000 of 400,000 spent: 40,000 *under* budget". Earned value says the project is late **and** expensive. The same data gives opposite conclusions, and that is the reason to learn it.

Two cautions. SPI returns to 1.0 at the end of every project, however late, because all the work is finally earned. And "30% finished" must be counted in accepted pieces of work, not in feelings. A task reported as "90% done" may stay there for months.

## Risk with numbers

| Risk | Probability | Cost if it happens | Expected |
|---|---|---|---|
| Hardware arrives six weeks late | 30% | 200,000 | 60,000 |
| Interface to a bank fails in test | 40% | 50,000 | 20,000 |
| Key person leaves | 10% | 150,000 | 15,000 |
| **Reserve to ask for** | | | **95,000** |

The reserve isn't padding: it is the price of known uncertainty, and it can be defended line by line. It also has a limit. Expected value works for many small risks. One that could end the project needs a *plan*, not 10% of a number ([[risk-management]]).

### What the evidence says

Flyvbjerg and colleagues studied **5,392 IT projects** and found that cost overruns follow a **power law**, not the bell curve managers assume. Most overruns are small, and a few are enormous. The likely cause is dependency: one component's problem sets off others ([2022](https://ora.ox.ac.uk/objects/uuid:a6ea9269-366c-4c7a-8b05-782f5fa3b0d2)). For a project manager this means *average* overrun is a useless comfort. Reduce dependencies, deliver in separable pieces, and watch for the chain reaction.

## Papers worth writing

- **One-page charter:** why, success criteria, limits, who decides.
- **RAID log:** risks, assumptions, issues, dependencies, each with an owner and a date.
- **Decision log:** what was decided, by whom, and what was rejected. It is the document you will be happiest to have a year later.
- **Status on one page:** what changed, what worries me, **what I need from you**.

If a steering group leaves without a decision, the meeting was a presentation ([[stakeholder-management]]).

## The standards today

**The exam changed on 9 July 2026.** I passed the earlier version, so learn from the new outline if you are preparing now. The weights moved clearly towards business value:

| Domain | Before | Since 9 July 2026 |
|---|---|---|
| People | 42% | 33% |
| Process | 50% | 41% |
| Business environment | 8% | **26%** |

It still has 180 questions, now in 240 minutes, with artificial intelligence and sustainability added ([PMI](https://www.pmi.org/certifications/project-management-pmp/new-exam)).

**The PMBOK Guide** also moved. The sixth edition described 49 processes in ten knowledge areas. The seventh (2021) replaced them with principles and performance domains, which many practitioners found hard to use at a desk. The eighth (2025) keeps principles and domains, and brings practical processes back.

::: remember Three questions for any status report
**What did we finish? What will hurt us next? What do you need to decide?**
:::

::: gap Interview the copy of me
- A project that went off track: what signal did I see first and what did I do?
- A stakeholder conflict I resolved (SAP Basis vs infrastructure? vendor vs finance?).
- How I report to a steering committee: format, frequency, decisions asked.
:::

```flashcards
CPI and SPI formulas? | CPI = EV ÷ AC. SPI = EV ÷ PV. Below 1 is unfavourable.
Why can a project be "under budget" and in trouble? | Less was spent because less was done. Earned value shows it.
Weakness of SPI near the end? | It returns to 1.0 even if the project is late.
PMP domain weights since July 2026? | People 33%, Process 41%, Business environment 26%.
How are IT cost overruns distributed? | A power law: mostly small, a few extreme.
What should decide predictive or agile? | How well the need is known and how expensive late change is.
```

## References

- PMI, *Updated PMP exam (2026)*: [pmi.org](https://www.pmi.org/certifications/project-management-pmp/new-exam)
- PMI, *PMBOK Guide*: [pmi.org](https://www.pmi.org/standards/pmbok)
- Flyvbjerg, B. et al. (2022). *The Empirical Reality of IT Project Cost Overruns: Discovering a Power-Law Distribution.* Journal of Management Information Systems 39(3), 607–639: [ora.ox.ac.uk](https://ora.ox.ac.uk/objects/uuid:a6ea9269-366c-4c7a-8b05-782f5fa3b0d2)
- Flyvbjerg, B., Gardner, D. (2023). *How Big Things Get Done.* Currency.
