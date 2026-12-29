---
title: Service ownership and the service lifecycle
group: practice
summary: What it means to be accountable for a service rather than a system. The one-page service definition, how promises chain from vendor to customer with real arithmetic, a yearly rhythm, retiring a service without drama, and how the role compares with a product owner.
order: 4
tags: service owner, service lifecycle, service catalogue, sla, ola, underpinning contract, kpi, roadmap, retirement, end of life, product owner, service review
links: service-owner-year, service-owner-decisions, era-service-delivery, itil4-service-management, chargeback-finops, project-bcp-chargeback, procurement-vendor-management, sla-slo-kpi, stakeholder-management, risk-management, sre-bridge
---

*This page is the overview. Two deep dives follow: [[service-owner-year|one service, one year]] and [[service-owner-decisions|difficult decisions and interview questions]].*

I have carried several services through their lives: private cloud and VDI as an architect, then **CCTV, multimedia and office networks** as service owner across eleven offices ([[era-service-delivery]]).

A system owner asks "is it running?" A **service owner** asks "is it worth what it costs, to the people who depend on it, and will that still be true in three years?"

## The page every service needs

If this fits on one page and people agree with it, the service has an owner. If nobody can fill it in, it has only administrators.

| Line | Example (illustrative) |
|---|---|
| **For whom, to do what** | Meeting rooms for all office staff: start a video call in under a minute |
| **Included** | Room equipment, remote support, yearly check |
| **Not included** | Events, home equipment |
| **Promise** | Rooms usable 99% of office hours; a broken room answered in 1 hour, fixed in 1 working day |
| **Cost** | Per room per month ([[chargeback-finops]]) |
| **Depends on** | Office network, identity, one hardware vendor |
| **Main risk** | Room controllers lose vendor support next year |
| **Owner and deputy** | Two names |

## Promises form a chain

```mermaid
flowchart LR
  C[Customer] -->|"SLA: fixed in 8 h"| SO((Service<br/>owner))
  SO -->|"OLA: service desk routes in 30 min"| SD[Service desk]
  SO -->|"OLA: network team, 2 h"| NW[Network team]
  SO -->|"Contract: vendor on site in 4 h"| V[Vendor]
```

An **SLA** faces the customer, an **OLA** faces an internal team, and an **underpinning contract** faces a supplier. Two calculations keep the promise honest.

**Time adds up.** Routing takes 0.5 hours, network diagnosis 2, the vendor's arrival 4, and the repair 1.5. That is 8 hours with **nothing left over**. An 8-hour SLA will be missed whenever any step is late. Either buy a faster contract or promise next working day.

**Availability multiplies.** A service that needs the network (99.9%), identity (99.9%) and a vendor platform (99.5%) can reach at best 0.999 × 0.999 × 0.995 = **99.3%**, before its own faults. Promising 99.9% on top of those would be a hope, not a commitment ([[sla-slo-kpi]]).

Check the clock as well. A contract measured in *business hours* can't support a promise measured round the clock.

## The lifecycle

```mermaid
stateDiagram-v2
  [*] --> Idea
  Idea --> Design: business case accepted
  Design --> Build: scope, promise, cost agreed
  Build --> Live: operations accept it
  Live --> Live: review and improve
  Live --> Retiring: replaced or no longer worth it
  Retiring --> [*]: data, contracts and access closed
```

Two gates deserve strictness.

**Into live.** Operations should be able to refuse. A short acceptance list: monitoring in place, a restore tested, known faults written down, support contract active, access documented, and the people on call trained. Projects are measured on delivery dates, so without this gate the unfinished work moves quietly to the night shift.

**Out of live.** Retirement is a project with its own plan:

1. Find out who really uses it. Ask the logs, not only the owners.
2. Offer the alternative **before** announcing the end.
3. Decide what must be kept by law, and move it somewhere readable.
4. Switch off, but don't delete, for a month. Someone always appears.
5. End contracts, licences, certificates, firewall rules, accounts and backups.
6. Report the saving. It pays for the next improvement.

## The yearly rhythm

| When | What | Result |
|---|---|---|
| Monthly | Service review with vendors: performance, open risks | Actions with names and dates |
| Quarterly | Talk with customers about value, not only incidents | Changes to the roadmap |
| Every half year | Cost, capacity and end-of-support dates | Budget request with reasons |
| Yearly | Continue, change or retire? | A decision, written down |

**Watch for the watermelon:** green outside, red inside. Every SLA is met and the users are unhappy. It usually means that the measure is easy rather than important. "Tickets closed in time" is a favourite, since a ticket can be closed without the problem being solved. Keep one measure that comes from the users themselves.

## Service owner or product owner?

| | Service owner | Product owner |
|---|---|---|
| Starts from | A running promise | A user problem |
| Main tool | SLA, contracts, reviews | Backlog, experiments |
| Horizon | Whole life, including the end | Next most valuable change |
| Typical blind spot | Improving what nobody needs | Forgetting operations and retirement |

Internal platforms need both. ITIL now describes product and service management together ([[itil4-service-management]]).

::: remember Promise, price, partner, plan
**What we promise, what it costs, who we depend on, and where it goes next.** If you can answer those four without looking them up, you own the service.
:::

```flashcards
SLA, OLA, underpinning contract: who does each face? | Customer, internal team, external supplier.
Best possible availability on top of 99.9%, 99.9% and 99.5%? | About 99.3%.
Why check the clock in a vendor contract? | Business hours can't support a round-the-clock promise.
What gives operations the right to refuse a new service? | An acceptance gate before going live.
First step in retiring a service? | Find out from the logs who really uses it.
What is a watermelon SLA? | Green in the report, red for the users.
```

## References

- AXELOS (2019). *ITIL Foundation, ITIL 4 Edition.* TSO. ISBN 9780113316076.
- ISO/IEC 20000-1:2018, *Service management system requirements*: [iso.org](https://www.iso.org/standard/70636.html)
- Kim, G. et al. (2021). *The DevOps Handbook*, 2nd ed. IT Revolution Press. ISBN 9781950508402.
