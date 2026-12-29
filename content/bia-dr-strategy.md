---
title: DR deep dive 1: business impact analysis and choosing a DR strategy
group: practice
summary: How to get from "the business wants zero downtime" to defensible RTOs, RPOs and a funded DR design. Running a BIA, impact over time, MTPD and MBCO, dependency mapping, cost-of-downtime math, the cost curve of DR options, and the ISO 22301 management system around it.
order: 5.1
tags: bcm, bia, business impact analysis, mtpd, mbco, rto, rpo, dependency mapping, cost of downtime, dr strategy, iso 22301, iso 22317, pdca, governance
links: bcp-dr-fundamentals, dr-test-playbook, dr-patterns-ransomware, dr-interview, project-bcp-chargeback, sap-ha-dr, data-guard-design, srm-deep-dive, nis2-dora-compliance, stakeholder-management
---

*Part 1 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Next: [[dr-test-playbook|planning and running a DR test]].*

Every DR design I worked on, from the SAP ERP DR site to the secondary data centre's BCP ([[project-erp-migration]], [[project-bcp-chargeback]]), started with the same tension: the business asks for "zero downtime, zero data loss" and finance asks why DR costs so much. A **business impact analysis (BIA)** is how you resolve that tension with evidence.

## 1. What a BIA produces

ISO 22301 (clause 8.2.2) requires organisations to analyse the impact of disrupting their activities over time. ISO/TS 22317 gives detailed guidance. A good BIA delivers, for each business process:

| Output | Meaning | Example (finance, month-end close) |
|---|---|---|
| **Impact over time** | Financial, legal/regulatory, customer, reputational, safety impact at 1 h, 4 h, 1 day, 3 days, 1 week | Day 1: late reporting; day 3: regulatory breach |
| **MTPD** (maximum tolerable period of disruption) | When impact becomes unacceptable | 2 days |
| **MBCO** (minimum business continuity objective) | The reduced level of service acceptable during disruption | Post invoices and payments; no reporting |
| **RTO** | Target time to resume, set safely below MTPD | 8 hours |
| **RPO** | Maximum tolerable data loss | 15 minutes of postings |
| **Dependencies** | People, sites, IT systems, suppliers, data | SAP FI, banking interface, AD, network, two key staff |

::: remember Business sets the numbers, IT proves them
**MTPD and MBCO come from the business. RTO and RPO are derived from them and must be achievable by IT.** If IT can't meet them, that's a funding or risk-acceptance decision for the business, not a technical footnote.
:::

## 2. Running a BIA in practice (typical practice)

1. **Scope and sponsor**: an executive sponsor and a list of in-scope business units.
2. **Process inventory**: workshops or questionnaires with process owners (finance, procurement, supply chain, HR, operations).
3. **Impact rating**: a consistent scale (e.g. 1–5) per impact type, per time interval. The same scale for every department, or results can't be compared.
4. **Dependency mapping**: for each critical process, the applications, infrastructure, data, people and suppliers it needs. This is where IT joins: map processes to **applications**, then applications to **infrastructure services** (database, storage, network, identity).
5. **Validate**: challenge outliers ("everything is critical" is the usual first answer) and get sign-off from business leadership.
6. **Translate to IT tiers**: group applications into recovery tiers with RTO/RPO targets.

```mermaid
flowchart LR
  BP[Business process<br/>month-end close] --> APP[Applications<br/>SAP FI, bank interface]
  APP --> INF[Infrastructure<br/>Oracle DB, SAP app servers,<br/>NetApp, network, AD, DNS]
  INF --> T[Recovery tier<br/>RTO 8 h, RPO 15 min]
  T --> TECH[Technology<br/>Data Guard, SnapMirror, SRM]
```

## 3. The cost of downtime, roughly

A simple model to make the trade-off concrete:

```text
Cost per hour of outage ≈ lost revenue or margin per hour
                        + idle staff cost per hour
                        + penalties / regulatory exposure
                        + recovery overtime and vendor costs
                        (+ reputational impact, usually qualitative)
```

**Illustrative example:** if an ERP outage stops invoicing worth 2 million per day of cash flow (financing cost of delay), idles 1,500 staff, and risks penalties after 24 hours, the BIA may show that an RTO of 4 hours instead of 24 hours avoids far more exposure than the extra DR cost. Or it may show the opposite: then the business should consciously accept a longer RTO.

## 4. The DR cost curve

Shorter RTO and RPO cost more, and the curve is steep near zero:

| Strategy | RPO | RTO | Relative cost |
|---|---|---|---|
| Backup and restore (offsite copies) | Hours to a day | Days | Low |
| Cold site / cloud backup restore | Hours | 1–3 days | Low–medium |
| Warm standby (replicated data, infrastructure partly running) | Minutes | Hours | Medium |
| Hot standby (replicated, running, orchestrated) | Seconds–minutes | Minutes–hours | High |
| Active-active / synchronous | ~0 | ~0 | Highest; also application changes |

The architect's job is to place **each tier** at the right point on that curve, not to put everything at the top ([[data-guard-design]], [[srm-deep-dive]]).

## 5. The management system around it: ISO 22301

ISO 22301:2019 is a management-system standard with the familiar **Plan-Do-Check-Act** structure:

| Clause | Content |
|---|---|
| 4 Context | Scope, interested parties, legal and regulatory requirements |
| 5 Leadership | Top-management commitment, policy, roles |
| 6 Planning | Risks and opportunities, BC objectives |
| 7 Support | Resources, competence, awareness, communication, documentation |
| 8 Operation | **BIA and risk assessment**, strategies and solutions, plans and procedures, **exercise programme** |
| 9 Performance evaluation | Monitoring, internal audit, management review |
| 10 Improvement | Nonconformities, corrective action, continual improvement |

For European employers, regulations add teeth: NIS2 (energy and other critical sectors) requires business continuity and crisis management; DORA requires financial entities to test ICT resilience regularly ([[nis2-dora-compliance]]).

::: gap Interview the copy of me
- Was there a formal BIA behind the ERP DR site and the secondary data-centre BCP, and who owned it?
- What RTO/RPO targets did the business set for SAP and for the tier-1 non-ERP systems?
- Any case where the business accepted a longer RTO to save cost?
:::

```flashcards
What does a BIA produce? | Impact over time, MTPD, MBCO, RTO, RPO and dependencies per process.
MTPD vs RTO? | MTPD is when disruption becomes unacceptable; RTO is the target, set below MTPD.
What is MBCO? | Minimum business continuity objective: acceptable reduced service level during disruption.
ISO clause containing BIA and exercising? | Clause 8 (Operation) of ISO 22301.
ISO guidance document for BIA? | ISO/TS 22317.
Why tier applications? | To place each on the right point of the DR cost curve instead of making everything hot.
```

## References

- ISO 22301:2019, *Business continuity management systems: Requirements*: [iso.org](https://www.iso.org/standard/75106.html)
- ISO/TS 22317:2021, *Guidelines for business impact analysis*: [iso.org](https://www.iso.org/standard/79000.html)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems* (BIA process): [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
