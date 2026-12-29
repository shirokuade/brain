---
title: NIS2 and DORA for infrastructure leaders
group: practice
summary: The two EU laws that turn infrastructure resilience into a legal duty. Who is covered, how the reporting clocks differ, where each Nordic country stands, and how ordinary infrastructure work becomes evidence.
order: 13
tags: nis2, dora, eu regulation, cybersecurity, incident reporting, supply chain, ict risk, resilience testing, energy, banking, compliance
links: nis2-dora-in-practice, bcp-dr-fundamentals, procurement-vendor-management, ai-governance, itil-incident-problem-change, zero-trust-security
---

*This page is the overview. A deep dive follows: [[nis2-dora-in-practice|the first year, seen from the server room]].*

Backup tests, patching and supplier reviews used to be good practice. For energy companies and banks in the EU they are now legal duties, and management is answerable for them. **NIS2** covers essential services in general. **DORA** covers finance.

None of my projects was run under these laws. The value of this page is translation: which familiar infrastructure work answers which legal requirement.

## Side by side

| | NIS2 | DORA |
|---|---|---|
| Legal form | Directive (EU) 2022/2555: each country passes its own law | Regulation (EU) 2022/2554: applies directly |
| Applies | Countries had until 17 October 2024; many were late | Since 17 January 2025 |
| Covers | "Essential" and "important" entities in 18 sectors, including energy, transport, health and digital infrastructure | Banks, insurers, investment firms and other financial entities |
| Suppliers | Reached through the customer's supply-chain duty | Same, plus direct EU oversight of designated critical ICT providers since November 2025 |
| Size rule | Generally 50 or more staff, or more than €10 million in turnover or balance sheet, with exceptions | Nearly all financial entities, with lighter rules for the smallest |

For a bank, DORA takes the place of the overlapping NIS2 rules on ICT risk and incident reporting.

## Where the Nordic countries stand

Because NIS2 is a directive, "are we compliant with NIS2?" really means "are we compliant with the national law?"

| Country | Status in 2026 |
|---|---|
| **Sweden** | Cybersecurity Act (2025:1506) in force since 15 January 2026. Covered entities register, train management and report significant incidents |
| **Denmark** | Implemented. The general act has applied since 1 July 2025, and the energy sector has its own act and rules under the Danish Energy Agency |
| **Finland** | Cybersecurity Act in force since 8 April 2025 |
| **Norway** | Not an EU member. Its Digital Security Act, in force since 1 October 2025, implements the *older* NIS directive. NIS2 is expected later |

## Two reporting clocks

They look alike and are not the same.

| Step | NIS2 | DORA (Delegated Regulation 2025/301) |
|---|---|---|
| First warning | Within **24 hours** of becoming aware | Within **4 hours** of classifying the incident as major, and at most 24 hours after becoming aware |
| Second report | Within **72 hours** of becoming aware | Within 72 hours of the *first notification* |
| Final report | Within **one month** of the second report | Within one month of the intermediate report |

```mermaid
flowchart LR
  A[Incident noticed<br/>Fri 22:00] --> B[NIS2 early warning<br/>by Sat 22:00]
  B --> C[NIS2 notification<br/>by Mon 22:00]
  C --> D[Final report<br/>one month later]
```

The example starts on a Friday night on purpose. The warning is due on Saturday, so someone on call at the weekend must know who decides that an incident is significant and how to reach the authority. Put that in the major-incident runbook ([[itil-incident-problem-change]]) and practise it.

::: remember 24, 72, one month
**NIS2** counts from *awareness*. **DORA** adds a faster clock: 4 hours from *classification*.
:::

## What the laws ask for, in infrastructure terms

NIS2 Article 21 lists the minimum measures. Most of them are things infrastructure teams already do. What changes is that you must be able to show it.

| Legal requirement | Work that answers it | Evidence |
|---|---|---|
| Business continuity, backup, recovery | Disaster recovery test, restore test ([[dr-test-playbook]]) | Signed report with measured times |
| Supply-chain security | Requirements in tenders, supplier reviews ([[procurement-vendor-management]]) | Supplier register, review minutes |
| Incident handling | Major-incident process | Timeline and review for each incident |
| Vulnerability handling | Patch cycle ([[linux-security-patching]]) | Age of open critical patches |
| Access control, multi-factor sign-in, encryption | Identity design ([[zero-trust-security]]) | Access reviews |
| Checking that measures work | Control tests | Results and follow-up |
| Management approval and training (Art. 20) | Risk reports to management | Minutes, attendance |

DORA goes further on three points. Firms keep a **register** of all ICT supplier contracts. Contracts must contain specific clauses, such as audit and exit rights. Selected firms must run **threat-led penetration tests** on live systems at least every three years.

### Where my experience connects

I led the business continuity plan for the secondary data center and a 17-hour disaster recovery test ([[project-bcp-chargeback]]), ran incident, problem and change management, drafted SOW and SLA terms, and chaired supplier service reviews ([[era-service-delivery]]). Those are the first three rows of the table. The legal mapping is what I add through study.

## Make one test count twice

A recovery test usually ends with "it worked". Written slightly differently, it is also compliance evidence:

1. **Scope:** which services, and which legal requirement the test supports.
2. **Target and result:** for example, a target of 4 hours and a measured 5 hours 10 minutes.
3. **Gaps:** each with an owner and a date.
4. **Management sign-off.**

A missed target that is recorded, owned and retested is stronger evidence than a perfect report nobody believes.

## Penalties

NIS2 requires maximum fines of at least €10 million or 2% of worldwide turnover for essential entities, and €7 million or 1.4% for important ones, whichever is higher. For a company with €2 billion in turnover, 2% is €40 million, so the percentage decides. DORA leaves penalties for financial firms to national authorities.

## Common misunderstandings

| Belief | Better |
|---|---|
| "ISO 27001 means NIS2 compliant" | It covers much of the ground. Registration, reporting deadlines and management duties are separate |
| "Our cloud provider handles it" | Responsibility stays with the regulated entity |
| "It is an IT matter" | Management must approve and oversee the measures, and be trained |
| "We are too small" | A larger customer can pass the requirements to you by contract |

```flashcards
Directive or regulation: NIS2 and DORA? | NIS2 is a directive (national laws). DORA is a regulation (applies directly).
NIS2 reporting deadlines? | 24 hours early warning, 72 hours notification, final report within one month.
DORA's first deadline? | 4 hours after classifying the incident as major, at most 24 hours after awareness.
When did Sweden's Cybersecurity Act enter into force? | 15 January 2026.
Does Norway apply NIS2? | Not yet. Its 2025 Digital Security Act implements the older NIS directive.
Which NIS2 article lists the minimum security measures? | Article 21. Article 20 covers management responsibility.
What makes a DR test usable as compliance evidence? | Scope, target against measured result, owned gaps, and management sign-off.
```

## References

- Directive (EU) 2022/2555 (NIS2): [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2022/2555/oj)
- Regulation (EU) 2022/2554 (DORA): [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2022/2554/oj)
- Commission Delegated Regulation (EU) 2025/301, reporting time limits: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg_del/2025/301/oj)
- Swedish Energy Agency (2026), *New Cybersecurity Act enters into force in Sweden*: [energimyndigheten.se](https://www.energimyndigheten.se/en/news/2026/new-cybersecurity-act-enters-into-force-in-sweden/)
- Traficom (2025), *Obligations under the NIS 2 Directive enter into force on 8 April 2025*: [traficom.fi](https://traficom.fi/en/news/cybersecurity-act-passed-parliament-obligations-under-nis-2-directive-enter-force-8-april-2025)
- Danish Energy Agency, *New legislation to strengthen preparedness in the energy sector*: [ens.dk](https://ens.dk/en/supply-and-consumption/new-legislation-strengthen-preparedness-energy-sector)
- Fieldfisher (June 2026), *NIS2 across the EU*: [PDF](https://res.cloudinary.com/fieldfisher/image/upload/v1783691713/PDFs/NIS2_across_the_EU_JUNE_2026_wokdct.pdf)
- ESMA (2025), *Supervisory authorities designate critical ICT third-party providers*: [esma.europa.eu](https://www.esma.europa.eu/press-news/esma-news/european-supervisory-authorities-designate-critical-ict-third-party-providers)
