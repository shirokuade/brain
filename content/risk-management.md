---
title: Project and operational risk management
group: practice
summary: How to find, size and treat risk on big infrastructure projects. Risk registers, probability-impact scoring, response strategies, contingency reserves, and the risks that actually bit on migrations.
order: 15
tags: risk management, risk register, pmp, pmbok, iso 31000, probability impact, contingency, reserve, issue, assumption, migration risk
links: project-management-pmp, data-center-migration-playbook, project-erp-migration, procurement-vendor-management, bcp-dr-fundamentals
---

On a $13.6M ERP migration ([[project-erp-migration]]) risk management is not a template; it decides whether cutover weekend ends on Sunday night or on Wednesday. This page combines the PMP view ([[project-management-pmp]]) with ISO 31000 and practitioner habits.

## The loop

```mermaid
flowchart LR
  I[Identify] --> A[Analyse<br/>probability × impact]
  A --> P[Plan response<br/>owner + action]
  P --> M[Monitor<br/>triggers, reviews]
  M --> I
```

## Risk, issue, assumption: don't mix them

| | Definition | Example |
|---|---|---|
| **Risk** | Uncertain future event that would affect objectives | Vendor may deliver servers late |
| **Issue** | It has happened | Servers stuck in customs |
| **Assumption** | Treated as true for planning; must be validated | Network link will be ready by week 10 |
| **Constraint** | Fixed limit | Cutover only on a long-weekend window |

::: remember "A risk is a future issue; an assumption is a risk you haven't admitted yet"
Review the assumption log as seriously as the risk register.
:::

## Scoring and responses

A 5×5 probability-impact grid is the common tool; quantitative methods (expected monetary value, Monte Carlo on the schedule) are used for big-ticket items.

| Threat response | Opportunity response | Example |
|---|---|---|
| **Avoid** | Exploit | Change the plan so the risk can't happen (e.g. stay on a supported OS) |
| **Transfer** | Share | Fixed-price contract or penalty clauses with the vendor |
| **Mitigate** | Enhance | Rehearse cutover twice; pre-stage data |
| **Accept** (active: reserve; passive: none) | Accept | Keep a contingency budget and a rollback plan |
| **Escalate** | Escalate | Outside the project's authority: send to the sponsor |

**Contingency reserve** (for known risks) sits in the project budget; **management reserve** (for unknown unknowns) is held by the sponsor.

## Risks that typically bite on infrastructure migrations (typical practice)

1. **Hidden dependencies** (a forgotten interface, a hard-coded IP). Mitigation: dependency discovery tools plus application-owner interviews.
2. **Supply-chain delays** for hardware. Mitigation: order early, track lead times weekly.
3. **Data transfer takes longer than modelled.** Mitigation: measure real throughput in a rehearsal.
4. **Key-person risk** in vendor or internal teams. Mitigation: pairing and runbooks.
5. **No tested rollback.** Mitigation: go/no-go criteria with a timed rollback point.

See [[data-center-migration-playbook]] for the full cutover method.

::: gap Interview the copy of me
What were the top three risks on the ERP migration, and which one actually happened? How was it handled? (This is a ready-made STAR story for story bank.)
:::

```flashcards
Risk vs issue? | A risk may happen; an issue has happened.
Five threat responses (PMBOK)? | Avoid, transfer, mitigate, accept, escalate.
Contingency vs management reserve? | Contingency for identified risks (in budget); management reserve for unknowns (sponsor-held).
ISO standard for risk management? | ISO 31000.
Best mitigation for cutover risk? | Rehearsals plus timed go/no-go and a tested rollback.
```

## References

- ISO 31000:2018, *Risk management — Guidelines*: [iso.org](https://www.iso.org/standard/65694.html)
- PMI, *The Standard for Risk Management in Portfolios, Programs, and Projects* (2019; updated in 2024 as a practice guide): [pmi.org](https://www.pmi.org/standards/risk-management)
- PMI, *PMBOK Guide*: [pmi.org](https://www.pmi.org/standards/pmbok)
