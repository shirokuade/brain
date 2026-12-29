---
title: Procurement and vendor management, end to end
group: practice
summary: Buying infrastructure and living with the supplier afterwards. Market assessment, fair proofs of concept, five-year cost, contract terms that work, and service reviews that change something.
order: 3
tags: procurement, vendor management, tor, rfp, rfq, rfi, evaluation, tco, poc, sow, sla, contract, supplier management, lcc
links: proof-of-concept, contract-negotiation-exit, project-nonerp-platform, project-erp-migration, era-service-delivery, project-management-pmp, itil4-service-management, oracle-licensing, hpe-blade-fujitsu
---

*This page is the overview. Two deep dives follow: [[proof-of-concept|a proof of concept that decides]] and [[contract-negotiation-exit|negotiation, contracts and the way out]].*

A purchase takes months, and the supplier relationship then lasts for years. Good procurement therefore has two halves: choosing well, and managing what you chose. The second half usually gets less attention and causes most of the pain.

I have worked on both. I ran formal market assessments on nearly all of my projects, and led proofs of concept for backup platforms, VDI and end-user devices. My work covered technical documents, requests for proposal and quotation, budget forecasting and estimation, and the evaluation and selection of vendors. Later I drafted SOW and SLA terms, chaired supplier service reviews, escalated missed service levels until they were fixed, and gave procurement the performance data for renewals ([[era-service-delivery]]).

::: gap Interview the copy of me
- A tender where the cheapest bid did not win: why, and how did I defend it?
- A PoC that changed the decision.
- One SLA I wrote and how it was measured.
:::

## The whole life of a supplier

```mermaid
flowchart LR
  N[Need] --> M[Market<br/>assessment] --> P[Proof of<br/>concept] --> T[Tender and<br/>evaluation] --> C[Contract] --> D[Delivery and<br/>acceptance] --> S[Service<br/>reviews] --> R{Renew,<br/>change, exit}
  R -->|evidence| N
```

::: remember Find, Prove, Bind, Mind
**Find** the options, **prove** the claims, **bind** them in a contract, and **mind** the service afterwards.
:::

## Find: describe the need, not the product

"We need an all-flash array" already contains the answer. "Month-end batch must finish by 06:00, and it now ends at 09:00" is a need, and it leaves room for a better solution.

A market assessment should end with one page: three to five realistic options, what separates them, a rough price range, and the questions that only a test can answer. Give every vendor the same questions in the same order.

## Prove: a test that can fail

A demonstration shows what the vendor prepared. A **proof of concept** tests your workload on their product. Agree on these points in writing before it starts:

| Point | Example for a backup platform |
|---|---|
| The question | Can we restore our largest database within 4 hours? |
| The pass mark | 4 hours or less, twice in a row, by our own staff |
| The data | A masked copy of a real system, not a synthetic file |
| The failure test | Remove one node during a backup |
| The end | A fixed date, and what happens to the equipment |

If the pass mark is written afterwards, every test succeeds. Also ask your own engineers to do the work. If only the vendor's specialist can make it run, you have learned something important.

## Bind: compare the whole life, not the price tag

An invented example, over five years with support from year two:

| Cost | Vendor A | Vendor B |
|---|---|---|
| Purchase | $1,000,000 | $1,250,000 |
| Support, 4 years | 4 × $150,000 = $600,000 | 4 × $80,000 = $320,000 |
| Power and cooling, 5 years | $200,000 | $125,000 |
| Migration | $100,000 | $100,000 |
| **Five-year total** | **$1,900,000** | **$1,795,000** |

A is $250,000 cheaper to buy and $105,000 more expensive to own. Ask for the support price of later years *in the tender*, because nobody can negotiate it once the equipment is installed. Per-core software can outweigh everything in this table ([[oracle-licensing]]).

### Contract terms worth fighting for

| Term | Why |
|---|---|
| **Scope with exclusions** | Disputes are about what was not written |
| **Acceptance test** linked to payment | It ties the money to a working result |
| **Service levels that can be measured** | "Prompt response" cannot be measured. "Priority 1 answered within 15 minutes, all hours" can |
| **Service credits** | They signal importance and rarely cover the damage, so keep the right to terminate for repeated failure |
| **Named roles** | The people in the presentation should be the people on the project |
| **Exit** | Data return, format, assistance and price, agreed while everyone is still friendly |

Response time and *resolution* time are different promises. Many contracts guarantee only the first.

## Mind: service reviews that change something

A review in which someone reads out last month's tickets is a waste of an hour. A better agenda takes four items:

1. **Actions from last time.** Done or not done.
2. **Results against the targets**, including the worst incident and what users felt.
3. **Causes.** One recurring problem, examined properly.
4. **What is coming:** end-of-support dates, capacity, staff changes, the renewal date.

When a target is missed, escalate in agreed steps: the service manager, then the account manager, then the director, each with a date. Escalation is a process and not an insult, so describe it to the supplier before you need it. Keep the results. Two years of measurements are the strongest argument at renewal.

Treat suppliers according to what they mean to you. A single-source supplier of a critical system deserves a relationship and a plan B. A supplier of cables deserves a good price.

## Buying in Europe

Many large Nordic energy companies are owned wholly or mainly by the state, among them Vattenfall, Statkraft and Equinor. Procurement by public bodies and by utilities follows EU rules in which transparency, equal treatment and written justification are law ([[tender-rfp-evaluation]]). Supplier security has also become a legal topic ([[nis2-dora-compliance]]).

```flashcards
What separates a proof of concept from a demonstration? | A PoC tests your workload against a pass mark written beforehand.
Why ask your own engineers to run the PoC? | It shows whether you can operate the product without the vendor's specialist.
Which costs belong in a five-year comparison? | Purchase, licences, support, power and cooling, migration, people and exit.
Response time or resolution time? | Response is when work starts; resolution is when service is back. Many contracts promise only the first.
Why are service credits not enough? | They rarely cover the damage. Keep a right to terminate for repeated failure.
When should exit terms be agreed? | Before signing.
First item in a service review? | The actions from the previous review.
```

## References

- Directive 2014/24/EU on public procurement: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/24/oj)
- Upphandlingsmyndigheten, the Swedish National Agency for Public Procurement: [upphandlingsmyndigheten.se](https://www.upphandlingsmyndigheten.se/en/)
- CIPS, *Procurement and Supply Cycle*: [cips.org](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)
- Kraljic, P. (1983). *Purchasing Must Become Supply Management.* Harvard Business Review: [hbr.org](https://hbr.org/1983/09/purchasing-must-become-supply-management)
