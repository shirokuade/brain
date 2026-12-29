---
title: Stakeholder management and steering committees
group: practice
summary: How to keep sponsors, users, finance, vendors and engineers pulling the same way. Power-interest mapping, RACI, steering-committee reporting, and adapting to consensus-driven Nordic organisations.
order: 16
tags: stakeholder management, raci, power interest grid, steering committee, communication plan, sponsor, change management, adkar, consensus
links: project-management-pmp, risk-management, procurement-vendor-management, project-bcp-chargeback, service-ownership-lifecycle
---

Getting finance to accept chargeback ([[project-bcp-chargeback]]) or 300 engineers to switch to a new ERP platform ([[project-erp-migration]]) was never a technical problem first. It was a stakeholder problem.

## Map them: power and interest

```mermaid
quadrantChart
  title Stakeholder map
  x-axis Low interest --> High interest
  y-axis Low power --> High power
  quadrant-1 Manage closely
  quadrant-2 Keep satisfied
  quadrant-3 Monitor
  quadrant-4 Keep informed
  Sponsor: [0.85, 0.9]
  Finance: [0.55, 0.8]
  App owners: [0.8, 0.6]
  End users: [0.75, 0.3]
  Vendors: [0.6, 0.45]
  Audit: [0.3, 0.7]
```

## Clarify roles: RACI

| Activity | Sponsor | PM | Infra lead | App owner | Vendor |
|---|---|---|---|---|---|
| Approve budget | **A** | R | C | C | – |
| Design architecture | I | A | **R** | C | C |
| Cutover go/no-go | **A** | R | C | C | I |
| User acceptance | I | A | C | **R** | – |

**R** responsible (does it), **A** accountable (one person, owns the outcome), **C** consulted, **I** informed.

::: remember One A per row
If a row has two A's, nobody is accountable. If it has none, the task will be forgotten.
:::

## Steering-committee reporting that works (typical practice)

1. **One page**: status (RAG), the three decisions needed, top risks with owners, budget and schedule vs baseline.
2. **Ask for decisions, not applause.** Send options with a recommendation beforehand.
3. **Bad news early.** A yellow reported honestly beats a red discovered late.
4. **Same format every time** so trends are visible.

## Change on the people side

Prosci's **ADKAR** model is a common way to plan user adoption: **A**wareness, **D**esire, **K**nowledge, **A**bility, **R**einforcement. Training (knowledge) is useless without awareness of *why* and desire to change.

## Nordic adjustment

Nordic organisations value **consensus and anchoring (förankring)**. Expect more people consulted before a decision, fewer top-down mandates, and decisions that stick once made. Map more stakeholders as "C", meet them early, and avoid surprising anyone in a meeting.

::: gap Interview the copy of me
Who was the hardest stakeholder on the chargeback or ERP project, and what changed their mind?
:::

```flashcards
Power-interest: high power, high interest? | Manage closely.
What does the A in RACI mean? | Accountable: the single owner of the outcome.
ADKAR stands for? | Awareness, desire, knowledge, ability, reinforcement.
Golden rule of steering-committee reports? | Ask for decisions; one page; bad news early.
What is förankring? | Anchoring a decision with stakeholders before it is made.
```

## References

- PMI, *PMBOK Guide*, stakeholder performance domain: [pmi.org](https://www.pmi.org/standards/pmbok)
- Prosci, *The ADKAR Model*: [prosci.com](https://www.prosci.com/methodology/adkar)
- Mendelow, A. (1981). *Environmental scanning: the impact of the stakeholder concept.* Proceedings of the 2nd International Conference on Information Systems (origin of the power-interest grid).
