---
title: SLAs, SLOs, KPIs and error budgets
group: practice
summary: How to promise a service level you can keep. Choosing what to measure, the arithmetic of nines, targets that add up through suppliers, error budgets with burn rates, and reports that tell the truth.
order: 12
tags: sla, slo, sli, kpi, ola, availability, nines, error budget, underpinning contract, watermelon, service level management
links: service-level-negotiation, itil-incident-problem-change, service-ownership-lifecycle, sre-bridge, procurement-vendor-management, bcp-dr-fundamentals, itil4-service-management, chargeback-finops
---

*This page is the overview. A deep dive follows: [[service-level-negotiation|agreeing on a number and measuring it honestly]].*

A service level is a promise with a number in it. Two things go wrong with such promises. The number may measure something that users do not care about, or nobody checked whether the parts underneath can support it.

As a service delivery lead I tracked supplier performance against SLAs, escalated missed ones until they were fixed, and gave procurement the data for renewals. I have also drafted SOW and SLA terms ([[era-service-delivery]]). The reliability-engineering vocabulary below comes from Google's published practice.

## Six words, one picture

```mermaid
flowchart TB
  SLI[SLI: what we measure<br/>share of invoices posted in 3 s] --> SLO[SLO: our own target<br/>99.9%]
  SLO --> SLA[SLA: promise to the customer<br/>99.5%, with consequences]
  OLA[OLA: promise between<br/>internal teams] --> SLA
  UC[Supplier contract] --> SLA
  SLA --> KPI[KPI: is the service<br/>worth its cost?]
```

| Term | Ask |
|---|---|
| **SLI**, indicator | What do we count? |
| **SLO**, objective | What do we aim for? |
| **SLA**, agreement | What did we promise, and what happens if we miss it? |
| **OLA**, operational agreement | What do our own teams promise each other? |
| **Underpinning contract** | What did the supplier promise us? |
| **KPI** | Does this help the business? |

Keep the SLO **stricter** than the SLA. The space between them is your warning time.

## Choose what to measure

Measure where the user stands. "Server up" is easy to collect and says little. "Share of invoice postings that finish within 3 seconds" is what the finance team feels.

A good indicator is a ratio: **good events ÷ all events**. It works for speed, errors and freshness alike, and it always reads as a percentage where higher is better. Use percentiles for time and not averages, because an average hides the slow tenth of the users.

## The arithmetic

| Availability | Downtime in 30 days | In a year |
|---|---|---|
| 99% | 7.2 hours | 3.65 days |
| 99.5% | 3.6 hours | 1.83 days |
| 99.9% | 43 minutes | 8.8 hours |
| 99.95% | 22 minutes | 4.4 hours |
| 99.99% | 4.3 minutes | 53 minutes |

**A chain multiplies.** An application, a database and a network at 99.9% each give 0.999³ = **99.7%**, or 2.2 hours a month. Promising 99.9% on top of them is a promise already broken.

**Redundancy helps, if failures are independent.** Two servers at 99% give 1 − 0.01² = 99.99%. A shared power feed, a shared switch or the same faulty patch on both removes most of that gain.

**Repair time counts as much as failure rate.** Availability = time between failures ÷ (time between failures + time to repair). One failure per 1,000 hours that takes 4 hours to fix gives 99.6%. Halve the repair time and you get 99.8%, with no better hardware. Runbooks are availability.

### Does the promise add up?

Suppose the business wants priority-1 incidents fixed within **4 hours**. Add the pieces underneath:

| Step | Promise | Time used |
|---|---|---|
| Service desk recognises and assigns | OLA: 15 minutes | 0:15 |
| Infrastructure team diagnoses | OLA: 45 minutes | 1:00 |
| Supplier brings the part | Contract: 4 hours | **5:00** |

The promise fails before the repair begins. Shorten the supplier contract, keep spare parts on site, or make the service survive the failed part. Discover this on paper and not during an outage.

::: remember Add it up before you sign
Times in sequence **add**. Availabilities in sequence **multiply**. If the parts do not support the promise, change the parts or change the promise.
:::

## Error budgets

With an SLO of 99.9%, one request in a thousand may fail. That is a **budget** of 43 minutes in 30 days, and it can be spent on purpose, for example on releases and maintenance. While budget remains, change is welcome. When it is gone, reliability work comes first. The argument between "faster" and "safer" becomes a number that both sides agreed on earlier.

**Burn rate** makes the budget useful for alerts. A burn rate of 1 uses the budget exactly by the end of the period. At a rate of 14.4, one hour consumes 14.4 ÷ 720 = **2%** of a 30-day budget. Google's workbook suggests waking someone at that rate, and opening an ordinary ticket for a slow burn over days. The result is fewer alarms that mean more.

## The watermelon report

Green outside and red inside: every target was met and the users are unhappy. The usual reasons are these:

- The target covers response time, while users wait for the *solution*.
- The clock stops whenever a ticket is "waiting for user".
- Planned maintenance is excluded, and there is a lot of it.
- One average covers every office, and one of them is suffering.

Three habits keep a report honest. Show the **worst** site beside the average. Include one user's story each month. Ask the customer what they would remove from the report.

There is also a law about it. Goodhart's observation is usually quoted as: *when a measure becomes a target, it ceases to be a good measure*. A desk that is judged on closed tickets will close tickets. Pair every speed measure with a quality measure, such as tickets reopened.

## Writing one well

1. Name the **service in the user's words**.
2. Define what is measured, where, and by whom.
3. Set the target from data. Look at the last six months first.
4. State the hours, the exclusions and the maintenance windows.
5. Agree on what happens after a miss. An improvement plan is often more useful than a credit.
6. Set a review date. A target that has never been missed or discussed is probably too low, or unread.

```flashcards
SLI, SLO and SLA in one line? | What we measure, what we aim for, and what we promised with consequences.
Why is the SLO stricter than the SLA? | The gap warns you before the promise is broken.
Three components at 99.9% in sequence? | About 99.7%.
Downtime allowed at 99.9% in 30 days? | 43 minutes.
One failure per 1,000 hours, repaired in 4 hours? | 99.6%. Halving the repair time gives 99.8%.
What does a burn rate of 14.4 mean over one hour? | 2% of a 30-day error budget is gone.
How should you express an indicator? | Good events divided by all events.
Goodhart's law? | When a measure becomes a target, it ceases to be a good measure.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 4, *Service Level Objectives*: [sre.google](https://sre.google/sre-book/service-level-objectives/)
- Beyer, B. et al. (2018). *The Site Reliability Workbook*, chapter 5, *Alerting on SLOs*: [sre.google](https://sre.google/workbook/alerting-on-slos/)
- AXELOS (2019). *ITIL Foundation: ITIL 4 Edition.* TSO.
- Strathern, M. (1997). *"Improving ratings": audit in the British University system.* European Review 5(3), the usual source of the wording of Goodhart's law.
