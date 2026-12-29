---
title: Procurement and vendor management, end to end
group: practice
summary: From market assessment and PoC to terms of reference, RFP/RFQ, evaluation, contract (SOW/SLA) and service reviews. How public-sector-style procurement shaped my delivery.
order: 3
tags: procurement, vendor management, tor, rfp, rfq, rfi, evaluation, tco, poc, sow, sla, contract, supplier management, lcc
links: project-nonerp-platform, project-erp-migration, era-service-delivery, project-management-pmp, itil4-service-management, oracle-licensing, hpe-blade-fujitsu
---

I **ran formal vendor market assessments on nearly all projects**, **led proofs of concept** (backup platforms, VDI, end-user devices), wrote **terms of reference and technical specifications**, ran **RFP/RFQ** processes, **budget estimates, vendor evaluation and selection**, and later **drafted SOW/SLA terms and chaired service reviews**. In a state-owned company this is a formal, audited process, much like public procurement in the EU.

## The end-to-end flow

```mermaid
flowchart LR
  N[Need & business case] --> MA[Market assessment<br/>RFI, vendor briefings]
  MA --> POC[Proof of concept<br/>test claims on our workload]
  POC --> TOR[Terms of reference<br/>+ technical specification]
  TOR --> EST[Owner's estimate<br/>budget]
  EST --> RFP[RFP / RFQ / tender]
  RFP --> EV[Evaluation<br/>technical + commercial]
  EV --> AW[Award & contract<br/>SOW, SLA, penalties]
  AW --> DEL[Delivery & acceptance]
  DEL --> SR[Service reviews<br/>SLA, escalation, renewal]
```

## Documents and what goes in them

| Document | Purpose | Contents |
|---|---|---|
| **RFI** | Learn the market | Capabilities, roadmap, indicative price |
| **Terms of Reference (ToR)** | Define the work | Background, scope, deliverables, timeline, roles, acceptance |
| **Technical specification** | Define the solution requirements | Functional/non-functional, compliance, "must/should" |
| **RFP / RFQ** | Invite bids | RFP for solutions (evaluated on merit + price), RFQ for well-defined items (price-led) |
| **Evaluation matrix** | Decide fairly | Weighted criteria, pass/fail gates, scoring by a panel |
| **SOW** | What the vendor will do | Tasks, deliverables, milestones, payment |
| **SLA** | How well | Availability, response/resolution times, reporting, service credits |

## Evaluating fairly (typical practice)

- **Weighted scoring**: e.g. technical 60–70%, commercial 30–40%, with must-have pass/fail gates first.
- **Total cost of ownership (TCO)** over 5 years: hardware, licences, support, power/cooling, people, migration, exit costs. Licence models can dominate ([[oracle-licensing]]).
- **PoC on real workloads** with success criteria written *before* testing.
- **Conflict-of-interest declarations** and documented decisions: essential in state-owned and EU public procurement.

::: remember The vendor lifecycle: "Find, Prove, Bind, Mind"
**Find** (market assessment) → **Prove** (PoC) → **Bind** (contract with measurable SLAs) → **Mind** (service reviews, escalation, renewal data).
:::

## Why this travels well to Europe

EU public procurement (Directive 2014/24/EU) and the Swedish *Lagen om offentlig upphandling* (LOU) follow similar principles: transparency, equal treatment, documented evaluation. Many Nordic energy and infrastructure companies are state-owned (Vattenfall, Statkraft, Equinor's majority owner is the Norwegian state) and run structured procurement, so this experience translates directly.

::: gap Interview the copy of me
- A tender where the cheapest bid did not win: why, and how did I defend it?
- A PoC that changed the decision.
- One SLA I wrote and how it was measured.
:::

```flashcards
RFP vs RFQ? | RFP for solutions evaluated on merit and price; RFQ for clearly specified items, price-led.
What should a PoC have before it starts? | Written success criteria.
What does TCO include beyond purchase price? | Licences, support, facilities, people, migration and exit costs over the life.
EU public procurement directive? | Directive 2014/24/EU.
```

## References

- Directive 2014/24/EU on public procurement, EUR-Lex: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/24/oj)
- Upphandlingsmyndigheten (Swedish National Agency for Public Procurement): [upphandlingsmyndigheten.se/en](https://www.upphandlingsmyndigheten.se/en/)
- CIPS (Chartered Institute of Procurement & Supply), procurement cycle: [cips.org](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)
