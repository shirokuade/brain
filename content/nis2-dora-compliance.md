---
title: NIS2 and DORA for infrastructure leaders
group: practice
summary: The two EU laws that shape infrastructure work at Nordic energy companies and banks. Who is in scope, what they require (risk management, incident reporting, supply chain, resilience testing) and how my experience maps.
order: 13
tags: nis2, dora, eu regulation, cybersecurity, incident reporting, supply chain, ict risk, resilience testing, energy, banking, compliance
links: bcp-dr-fundamentals, procurement-vendor-management, ai-governance, itil-incident-problem-change, zero-trust-security
---

Nordic employers on my target list (energy: Vattenfall, Ørsted, Statkraft; finance: Nordea, Nordnet) live under two EU laws that make infrastructure resilience a **legal duty**, not just good practice. Knowing them lets me talk in their language.

## At a glance

| | NIS2 | DORA |
|---|---|---|
| Full name | Directive (EU) 2022/2555 | Regulation (EU) 2022/2554, *Digital Operational Resilience Act* |
| Type | Directive (each country writes its own law) | Regulation (applies directly) |
| Applies from | Transposition deadline 17 October 2024 | 17 January 2025 |
| Who | "Essential" and "important" entities in 18 sectors, incl. **energy**, transport, banking, health, digital infrastructure | Financial entities (banks, insurers, investment firms) **and their critical ICT providers** |
| Core asks | Risk management, incident reporting, supply-chain security, management accountability | ICT risk management, incident reporting, resilience testing, third-party risk, information sharing |

## NIS2 incident reporting timeline

```mermaid
timeline
  title Significant incident under NIS2
  0 h : Incident becomes known
  24 h : Early warning to CSIRT / authority
  72 h : Incident notification with initial assessment
  1 month : Final report
```

::: remember 24 · 72 · 30
NIS2 reporting: **24 hours** early warning, **72 hours** notification, **one month** final report. Practise it in your major-incident runbook ([[itil-incident-problem-change]]).
:::

## What the laws ask, and where I have practised it

| Requirement | NIS2 / DORA | My related experience |
|---|---|---|
| Business continuity and DR | NIS2 Art. 21; DORA resilience testing | DR tests, BCP ([[bcp-dr-fundamentals]], [[project-bcp-chargeback]]) |
| Supply-chain / third-party risk | NIS2 Art. 21; DORA register of ICT third-party arrangements | Tendering, vendor contracts, SLAs ([[procurement-vendor-management]]) |
| Incident handling and reporting | Both | Major-incident process as service owner |
| Backup and recovery | Both | NetBackup, RMAN, Data Guard |
| Access control, MFA, cryptography | NIS2 Art. 21 | AD, identity design ([[zero-trust-security]]) |
| Management accountability | NIS2 Art. 20 (management bodies approve and oversee measures) | Steering-committee reporting as PM |

Penalties are significant: under NIS2, up to €10 million or 2% of worldwide turnover for essential entities, and up to €7 million or 1.4% for important entities, whichever is higher.

::: tip Interview angle
When a Nordic utility asks about DR, add one sentence: "and I'd map the test evidence to NIS2 Article 21 so it doubles as compliance evidence." It shows you understand their world.
:::

```flashcards
NIS2 legal reference? | Directive (EU) 2022/2555.
DORA applies from? | 17 January 2025.
NIS2 reporting timeline? | 24 h early warning, 72 h notification, 1 month final report.
Is energy in NIS2 scope? | Yes, as a sector of high criticality.
Maximum NIS2 fine for essential entities? | €10M or 2% of worldwide annual turnover, whichever is higher.
```

## References

- Directive (EU) 2022/2555 (NIS2): [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2022/2555/oj)
- Regulation (EU) 2022/2554 (DORA): [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2022/2554/oj)
- ENISA, *NIS2 Directive* resources: [enisa.europa.eu](https://www.enisa.europa.eu/topics/cybersecurity-policy/nis-directive-new)
- EIOPA, *Digital Operational Resilience Act (DORA)*: [eiopa.europa.eu](https://www.eiopa.europa.eu/digital-operational-resilience-act-dora_en)
