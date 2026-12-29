---
title: DR deep dive 1: business impact analysis and choosing a DR strategy
group: practice
summary: How to turn "we need zero downtime" into numbers that someone will sign. Running a business impact analysis, deriving recovery targets, calculating what an hour costs, and choosing the strategy that is worth its price.
order: 5.1
tags: bcm, bia, business impact analysis, mtpd, mbco, rto, rpo, dependency mapping, cost of downtime, dr strategy, iso 22301, iso 22317, pdca, governance
links: bcp-dr-fundamentals, dr-test-playbook, dr-patterns-ransomware, dr-interview, project-bcp-chargeback, sap-ha-dr, data-guard-design, srm-deep-dive, nis2-dora-compliance, stakeholder-management
---

*Part 1 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Next: [[dr-test-playbook|planning and running a test]].*

Ask a business owner how long their system may be away, and the answer is "never". Ask who will pay for "never", and the room becomes quiet. A **business impact analysis (BIA)** closes the distance between those two moments. It replaces opinion with a table that the business has filled in and signed.

I designed an SAP recovery site ([[project-erp-migration]]) and led the continuity plan for a secondary data center ([[project-bcp-chargeback]]). The method below is standard practice from ISO and NIST guidance. The numbers are invented.

::: gap Interview the copy of me
- Was there a formal BIA behind the ERP DR site and the secondary data-centre BCP, and who owned it?
- What RTO/RPO targets did the business set for SAP and for the tier-1 non-ERP systems?
- Any case where the business accepted a longer RTO to save cost?
:::

## 1. What the analysis must answer

For each business process, not for each server:

| Output | Question | Example: paying suppliers |
|---|---|---|
| **Impact over time** | How bad is it after 1 hour, 4 hours, 1 day, 3 days? | Annoying, annoying, serious, critical |
| **MTPD** | When does it become unacceptable? | 2 days |
| **MBCO** | What is the smallest useful service? | Urgent payments only |
| **RTO** | When must the service return? | 8 hours |
| **RPO** | How much work can be entered again? | 15 minutes |
| **Dependencies** | What and whom does it need? | ERP, bank connection, sign-in, two approvers |

**MBCO**, the minimum business continuity objective, is the most neglected of these and often the most valuable. If "urgent payments only" is enough for two days, recovery can be smaller, faster and cheaper than a copy of everything.

::: remember The business sets the pain, IT sets the price
**MTPD, MBCO and RPO** describe pain, so they come from the business. IT answers with what each target **costs** and with **evidence** that it can be met. If the price is too high, a named business owner accepts a longer target in writing.
:::

## 2. Running it

1. **Find a sponsor** above the departments. Without one, every process is "critical".
2. **Define the scale before the interviews.** "Critical" needs a meaning, such as *more than $1 million, or a breach of law, or danger to people*.
3. **Interview process owners**, not system owners. Ask about the worst moment of the month or year, because a payroll system matters on one day and hardly at all on another.
4. **Follow the dependencies downwards**: process, application, database, storage, network, sign-in. IT does this part.
5. **Challenge.** Ask "what did you do last time?" A department that survived a two-day outage last year has already shown its real tolerance.
6. **Sign and date.** Repeat every year, and after any large change.

### Good questions

- What would people do in the first hour? On the second day?
- Which deadline would you miss first, and who would notice?
- Could you work on paper? How long would it take to enter it all afterwards?
- If you could keep only one function, which one?

## 3. From pain to targets

```mermaid
flowchart LR
  P[Process<br/>MTPD 2 days] --> S[Subtract time to<br/>check and catch up] --> R[RTO for the service<br/>8 hours]
  R --> A[Application<br/>after the database]
  A --> D[Database<br/>after storage and network]
  D --> F[Foundation: network,<br/>names, sign-in<br/>1 hour]
```

The targets become **stricter** as you go down. If the service must return in 8 hours, the application needs 3 of them and the database 2, then network and sign-in have to be ready within the first hours. A directory service with a target of 24 hours, listed as "not business critical", makes every other target in the plan impossible. This is the most common mistake in such tables.

Then group applications into a few **tiers**. Three or four are enough. Twenty individual targets cannot be operated.

| Tier | RTO | RPO | Example |
|---|---|---|---|
| 0, foundation | 1 hour | Minutes | Network, names, sign-in |
| 1 | 4 to 8 hours | 15 minutes | ERP |
| 2 | 24 hours | 4 hours | Document systems |
| 3 | 5 days | 24 hours | Internal tools |

## 4. What does an hour cost?

An invented calculation for an ERP outage:

| Part | Calculation | Per hour |
|---|---|---|
| Idle staff | 1,500 people × 40% unable to work × $20 | $12,000 |
| Lost margin | Sales that do not come back | $15,000 |
| Overtime to catch up | | $5,000 |
| **Total** | | **$32,000** |

Be strict with "lost revenue". Most delayed invoices are still sent the next day, so the loss is the financing cost and not the amount. An exaggerated figure is found by finance in a minute, and then nobody believes the rest.

For comparison, Uptime Institute's 2025 survey found that 57% of respondents' latest major outage cost more than $100,000, and one in five more than $1 million. Power problems remained the leading cause.

### Is the better solution worth it?

Assume a serious site outage once in ten years.

| Option | Recovery | Loss each time | Expected loss per year | Yearly cost | Total per year |
|---|---|---|---|---|---|
| Restore from backup | 72 h | $2,304,000 | $230,400 | $40,000 | **$270,400** |
| Warm standby | 8 h | $256,000 | $25,600 | $150,000 | **$175,600** |
| Hot standby | 1 h | $32,000 | $3,200 | $400,000 | **$403,200** |

Warm standby has the lowest total. Hot standby would cost $250,000 more each year to avoid about $22,000 of expected loss. It may still be right where lives, law or reputation are at stake, but then those are the reasons, and they should be written down.

The weak point is "once in ten years". Nobody knows it. Calculate with once in five and once in twenty years as well, and see if the choice changes. At once in five years, the totals are about $501,000, $201,000 and $406,000, and warm standby still wins. At once in twenty years, restoring from backup becomes slightly cheaper. The choice is therefore sensitive to an optimistic view of risk, and the board should know that.

## 5. The strategies

| Strategy | RPO | RTO | Hidden cost |
|---|---|---|---|
| **Backup and restore** | Hours to a day | Days | Equipment that must be found first |
| **Warm standby** | Minutes | Hours | Keeping the second site identical |
| **Hot standby** | Seconds | Under an hour | Double licences and skilled people |
| **Active at both sites** | Near zero | Near zero | The application must be built for it |

Place each *tier* on this list, not the whole company. Technology for each layer is discussed in [[dr-patterns-ransomware]], [[data-guard-design]] and [[srm-deep-dive]].

## 6. The system around it

ISO 22301 describes how to keep all of this alive: context, leadership, planning, support, operation, evaluation and improvement. The analysis, the strategies and the exercises are in the *operation* clause. **ISO/TS 22317** gives detailed guidance for the impact analysis itself, and an organisation can follow the method without seeking certification.

In the EU, continuity is a legal duty for many sectors under NIS2, and for finance under DORA ([[nis2-dora-compliance]]). A signed and dated impact analysis is one of the first documents that a supervisor will ask to see.

## Common misunderstandings

| Belief | Better |
|---|---|
| "IT should set the RTO" | IT can only say what is possible and what it costs |
| "All systems of a department belong to one tier" | One process may need three systems, and another none |
| "We did the analysis in 2021" | Processes, owners and systems have changed since |
| "RTO is what we will achieve" | It is a wish until a test has measured it ([[dr-test-playbook]]) |

```flashcards
What does a BIA analyse: servers or processes? | Business processes and how their impact grows over time.
What is MBCO? | The minimum business continuity objective: the smallest service that is acceptable during a disruption.
Why must sign-in and network have stricter targets than the ERP? | The ERP cannot return before the services it depends on.
Who accepts a longer recovery target? | A named business owner, in writing.
How do you compare recovery options fairly? | Expected yearly loss plus yearly cost of each option.
Why is delayed invoicing not the same as lost revenue? | Most invoices are sent later, so the loss is mainly the cost of the delay.
Which ISO document guides the impact analysis? | ISO/TS 22317.
```

## References

- ISO 22301:2019, *Business continuity management systems*: [iso.org](https://www.iso.org/standard/75106.html)
- ISO/TS 22317:2021, *Guidelines for business impact analysis*: [iso.org](https://www.iso.org/standard/79000.html)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- Uptime Institute (May 2026), *Annual Outage Analysis 2026*: [businesswire.com](https://www.businesswire.com/news/home/20260513289344/en/Uptime-Announces-Annual-Outage-Analysis-Report-2026)
