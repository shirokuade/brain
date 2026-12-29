---
title: Running a tender (RFI, RFP, evaluation, award)
group: practice
summary: A step-by-step guide to buying infrastructure fairly and well. Requirements, RFI vs RFP vs RFQ, weighted evaluation (MEAT), total cost of ownership, negotiation, and EU public procurement rules.
order: 17
tags: tender, rfp, rfi, rfq, procurement, evaluation criteria, weighted scoring, meat, tco, negotiation, eu procurement directive, lou
links: procurement-vendor-management, oracle-licensing, risk-management, sla-slo-kpi, project-nonerp-platform, nis2-dora-compliance
---

I ran procurement end to end for multi-million-dollar platforms ([[procurement-vendor-management]], [[project-nonerp-platform]]). This page is the detailed method, including how EU public buyers (many Nordic utilities are publicly owned) must do it.

## The flow

```mermaid
flowchart LR
  N[Need +<br/>business case] --> RFI[RFI<br/>market scan]
  RFI --> REQ[Requirements<br/>must / should]
  REQ --> RFP[RFP / tender<br/>docs + criteria]
  RFP --> Q[Clarification Q&A<br/>shared with all]
  Q --> EV[Evaluation<br/>technical + commercial]
  EV --> NEG[Negotiation /<br/>BAFO]
  NEG --> AW[Award +<br/>standstill]
  AW --> CON[Contract +<br/>SLAs]
```

| Document | Purpose |
|---|---|
| **RFI** (request for information) | Learn what the market offers; no commitment |
| **RFP** (request for proposal) | Ask for solutions to a defined need; evaluated on quality and price |
| **RFQ** (request for quotation) | Price for a precisely specified item |
| **BAFO** | Best and final offer after negotiation |

## Evaluation: decide the weights before you open the bids

| Criterion | Weight (example) | How scored |
|---|---|---|
| Mandatory requirements | Pass/fail | Any fail = disqualified |
| Technical solution | 40% | Scored 0–5 against the requirement list |
| Support and SLA | 15% | Response times, local presence, references |
| Risk and vendor viability | 10% | Financials, roadmap, security posture |
| **5-year TCO** | 35% | Lowest TCO gets full points; others pro rata |

::: remember Weights first, envelopes second
Fix the criteria and weights **before** bids arrive, and record every score with a reason. This is what makes the award defensible to audit, and to losing bidders.
:::

## TCO, not purchase price

Include hardware, software, support for 5 years, licences (watch per-core rules: [[oracle-licensing]]), power and cooling, rack space, migration services, training, and exit costs. The cheapest box often has the most expensive support renewal.

## EU public procurement in one paragraph

Public bodies and many utilities follow **Directive 2014/24/EU** (and 2014/25/EU for utilities in energy, water and transport). Above EU thresholds, tenders are published EU-wide, criteria must be stated in advance, the award is based on the **most economically advantageous tender (MEAT)**, which may weigh quality as well as price, and losing bidders get a **standstill period** to challenge before contract signing. In Sweden this is the *Lag om offentlig upphandling (LOU)*, with guidance from Upphandlingsmyndigheten.

::: tip Typical practice: negotiation levers
Multi-year price holds, capped support uplift (e.g. ≤3%/year), included professional services days, swap rights for licences, defined exit assistance, and penalty/credit regimes tied to the SLA ([[sla-slo-kpi]]).
:::

```flashcards
RFI vs RFP? | RFI scans the market without commitment; RFP asks for proposals to be evaluated.
What is MEAT? | Most economically advantageous tender: price plus quality criteria.
When must evaluation weights be fixed? | Before bids are opened (and stated in tender documents for public buyers).
EU directive for utilities procurement? | Directive 2014/25/EU.
Why compare 5-year TCO? | Support, licences, power and exit costs often exceed purchase price.
```

## References

- Directive 2014/24/EU on public procurement: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/24/oj)
- Directive 2014/25/EU on procurement by entities in water, energy, transport and postal services: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/25/oj)
- Upphandlingsmyndigheten (Swedish National Agency for Public Procurement): [upphandlingsmyndigheten.se](https://www.upphandlingsmyndigheten.se/en/)
- CIPS, *Procurement and Supply Cycle*: [cips.org](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)
