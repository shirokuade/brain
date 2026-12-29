---
title: SLAs, SLOs, KPIs and error budgets
group: practice
summary: How to write service levels people can actually manage. Availability math (the nines), SLA vs SLO vs SLI, error budgets, OLAs and underpinning contracts, and the watermelon effect.
order: 12
tags: sla, slo, sli, kpi, ola, availability, nines, error budget, underpinning contract, watermelon, service level management
links: itil-incident-problem-change, service-ownership-lifecycle, sre-bridge, procurement-vendor-management, bcp-dr-fundamentals, itil4-service-management, chargeback-finops
---

As a service owner I signed SLAs with the business and underpinning contracts with vendors ([[procurement-vendor-management]]). SRE added a sharper vocabulary. This page puts both together.

## The vocabulary

| Term | Who for | Example |
|---|---|---|
| **SLI** (indicator) | Engineers | % of requests served in < 300 ms |
| **SLO** (objective) | Team target | 99.9% of requests < 300 ms over 28 days |
| **SLA** (agreement) | Customer contract | 99.5% availability, service credits if missed |
| **OLA** (operational level agreement) | Internal teams | Database team responds to P1 in 15 min |
| **UC** (underpinning contract) | Vendors | Storage vendor replaces a failed part in 4 hours |
| **KPI** | Management | Customer satisfaction, cost per user, change success rate |

::: remember SLO is tighter than SLA
Set the **SLO stricter than the SLA** so you see trouble before you owe credits. And make sure the **OLAs and UCs underneath add up** to the SLA, or you have promised something nobody can deliver.
:::

## The nines

| Availability | Downtime per year | Per 30 days |
|---|---|---|
| 99% | 3.65 days | 7.2 hours |
| 99.5% | 1.83 days | 3.6 hours |
| 99.9% | 8.77 hours | 43.2 minutes |
| 99.95% | 4.38 hours | 21.6 minutes |
| 99.99% | 52.6 minutes | 4.3 minutes |

**Serial dependencies multiply**: an app at 99.9% on a database at 99.9% on a network at 99.9% gives about 99.7%. **Redundancy helps**: two independent 99% components in parallel give 1 − 0.01² = 99.99% (if failures are truly independent, which they rarely are).

## Error budgets

If the SLO is 99.9%, the **error budget** is the 0.1% you are allowed to fail: about 43 minutes per 30 days. The SRE rule: while budget remains, ship features; when it's spent, focus on reliability. It turns the argument between "move fast" and "keep it stable" into a number both sides agreed on.

```numbers
43 min | error budget per 30 days at 99.9%
4.3 min | per 30 days at 99.99%
99.7% | three 99.9% components in series
```

## The watermelon effect

Green on the outside, red inside: every SLA metric is met, yet users are unhappy. It happens when SLAs measure what is easy (ticket response time, server uptime) rather than what users feel (can they post an invoice?). Fixes practitioners use: **measure end-to-end user journeys**, add **experience metrics** (ITIL 4 and Version 5 put more weight on experience), and review SLAs with users, not just reports.

```flashcards
SLI vs SLO vs SLA? | Indicator (measurement) / objective (target) / agreement (contract with consequences).
Downtime per year at 99.9%? | About 8.77 hours.
What is an error budget? | 1 − SLO: the amount of unreliability allowed in the window.
What is an underpinning contract? | A contract with an external supplier that supports an SLA.
What is the watermelon effect? | SLA reports green while users experience red.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 4, *Service Level Objectives*: [sre.google](https://sre.google/sre-book/service-level-objectives/)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 3, *Embracing Risk*: [sre.google](https://sre.google/sre-book/embracing-risk/)
- AXELOS/PeopleCert, *ITIL 4 Service Level Management practice*: [peoplecert.org](https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1)
