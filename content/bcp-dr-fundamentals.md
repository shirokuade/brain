---
title: Business continuity and disaster recovery fundamentals
group: practice
summary: Chapter hub and quick recall. BIA, RTO, RPO, MTPD, recovery tiers, DR site models and the test ladder from checklist to full interruption. The theory behind my 17-hour DR test.
order: 5
tags: bcp, dr, business continuity, disaster recovery, rto, rpo, mtpd, bia, iso 22301, dr test, full interruption, failover
links: bia-dr-strategy, dr-test-playbook, dr-patterns-ransomware, dr-interview, project-bcp-chargeback, project-erp-migration, vmware-srm, oracle-data-guard, netbackup-backup, sql-server, object-storage-s3, data-center-migration-playbook, itil4-service-management
---

I led the **business continuity plan for the secondary data center and a 17-hour DR test** that met its recovery-time target ([[project-bcp-chargeback]]), and I designed the **SAP ERP DR site** ([[project-erp-migration]]).

## This chapter

This page is the quick-recall summary. The deep dives:

| Part | What you'll learn |
|---|---|
| 1. [[bia-dr-strategy|BIA and choosing a DR strategy]] | Running a BIA, MTPD and MBCO, dependency mapping, cost of downtime, DR cost curve, ISO 22301 structure |
| 2. [[dr-test-playbook|Planning and running a full DR test]] | Test types, governance, scenarios, roles, timeline, evidence, report, typical findings |
| 3. [[dr-patterns-ransomware|DR patterns, cloud DR and ransomware]] | Recovery stack bottom-up, cloud DR strategies, Azure Site Recovery, cyber recovery and AD-first |
| 4. [[dr-interview|Interview questions]] | Eight questions with model answers |

## BCP vs DR

- **Business continuity (BCP)**: keep the *business* running: people, sites, suppliers, processes.
- **Disaster recovery (DR)**: restore *IT services* after a disruption. DR is part of BCP.
- Standard: **ISO 22301:2019** (business continuity management systems). Guidance: **NIST SP 800-34**.

## The numbers

```mermaid
flowchart LR
  RPO["RPO<br/>how much data<br/>can we lose?"] --- D((Disaster)) --- RTO["RTO<br/>how long until<br/>it's back?"]
  RTO --- MTPD["MTPD<br/>max tolerable period of<br/>disruption (business)"]
```

| Term | Meaning | Set by |
|---|---|---|
| **RPO** (recovery point objective) | Max data loss, measured in time | Business, via BIA |
| **RTO** (recovery time objective) | Max time to restore the service | Business, via BIA; must be < MTPD |
| **MTPD** | Point where the disruption becomes unacceptable for the business | Business |
| **BIA** (business impact analysis) | Ranks processes by impact over time | BCP team with business owners |

::: remember RPO looks back, RTO looks forward
**RPO = how far back** you rewind (data). **RTO = how far forward** until you're up (time).
:::

## Matching technology to tiers (typical practice)

| Tier | Example RPO / RTO | Typical technology |
|---|---|---|
| Tier 0–1 (ERP, payments) | ~0 / < 1–4 h | Synchronous replication (Data Guard Max Availability), hot standby, automated failover |
| Tier 2 (important apps) | < 1 h / < 8–24 h | Async replication, SRM recovery plans |
| Tier 3 (internal tools) | 24 h / days | Backup and restore |

## DR site models

| Model | Readiness | Cost |
|---|---|---|
| **Hot** (active/active or active/standby running) | Minutes | Highest |
| **Warm** (infrastructure ready, data replicated) | Hours | Medium |
| **Cold** (space and power, restore from backup) | Days | Lowest |
| **Cloud DR** (e.g. Azure Site Recovery) | Minutes–hours, pay when used | Variable |

## The DR test ladder

```mermaid
flowchart LR
  A[Checklist review] --> B[Tabletop walkthrough] --> C[Simulation] --> D[Parallel test<br/>recover at DR,<br/>prod keeps running] --> E[Full interruption<br/>prod actually stopped]
```

From least to most realistic (and risky). A **full interruption** test, as my CV describes, is the top rung: it proves recovery but needs strong preparation, business sign-off and a fallback plan.

## What good DR tests produce

- Measured **actual RTO/RPO** per system vs target.
- A list of **gaps**: missing runbook steps, hidden dependencies (DNS, AD, licences, certificates, hard-coded IPs), people who didn't know their role.
- **Improvement actions** tracked through change management.

```flashcards
RTO? | Max time to restore a service after disruption.
RPO? | Max acceptable data loss, measured in time.
Which must be shorter: RTO or MTPD? | RTO must be shorter than MTPD.
Most realistic DR test? | Full interruption.
ISO standard for BCM? | ISO 22301:2019.
Common hidden DR dependencies? | DNS, Active Directory, certificates, licences, hard-coded IPs.
```

## References

- ISO 22301:2019, *Security and resilience: Business continuity management systems*: [iso.org](https://www.iso.org/standard/75106.html)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- Microsoft Azure Well-Architected, *Disaster recovery strategies*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/reliability/disaster-recovery)
