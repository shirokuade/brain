---
title: SAP infrastructure for non-SAP people
group: erp
summary: Chapter hub and quick recall. How an SAP system is built (ASCS, application servers, database), how it's sized in SAPS, how HA/DR works, and why the S/4HANA deadline matters for my next role.
order: 1
tags: sap, erp, netweaver, ascs, ers, saps, sap basis, ecc, s4hana, hana, sizing, high availability
links: sap-ha-dr, sap-cutover-runbook, s4hana-hana-infrastructure, sap-interview, project-erp-migration, project-itsm-private-cloud, oracle-sparc-solaris, oracle-database-rac, oracle-data-guard, cisco-networking-aci, data-center-migration-playbook
---

I designed the infrastructure for Pertamina's SAP ERP (DR site, primary site and the migration) and coordinated with **SAP Basis** teams through cutover ([[project-erp-migration]]). An infrastructure lead does not configure SAP modules, but must understand how SAP uses the platform.

## This chapter

This page is the quick-recall summary. The deep dives:

| Part | What you'll learn |
|---|---|
| 1. [[sap-ha-dr|HA and DR design for SAP on Oracle]] | Singletons, ASCS/ERS and ENSA2, virtual hostnames, clustering, DR per layer, licence keys, sizing, DR tests |
| 2. [[sap-cutover-runbook|The data-centre cutover runbook]] | Weeks-before plan, controlled shutdown with SAP transactions, switch, checks, go/no-go, rollback, hypercare |
| 3. [[s4hana-hana-infrastructure|S/4HANA and HANA infrastructure]] | Greenfield vs brownfield, DMO, HANA memory sizing, TDI, HSR modes, Pacemaker, SAP on Azure |
| 4. [[sap-interview|Interview questions]] | Ten questions with model answers |

## The SAP NetWeaver ABAP system

```mermaid
flowchart TB
  U[Users: SAP GUI / Fiori / browser] --> WD[SAP Web Dispatcher<br/>load balancing for HTTP]
  U --> MS
  subgraph CS[Central services: single points of failure → protect them]
    MS["ASCS: message server<br/>+ enqueue server (locks)"]
    ERS[ERS: enqueue replication<br/>keeps lock table on another node]
  end
  WD --> PAS[Primary application server<br/>dialog · batch · update · spool]
  WD --> AAS1[Additional app server]
  WD --> AAS2[Additional app server]
  PAS --> DB[(Database: Oracle on Solaris<br/>or HANA in S/4)]
  AAS1 --> DB
  AAS2 --> DB
  MS -.- ERS
```

| Component | Role | HA approach |
|---|---|---|
| **ASCS** (message + enqueue server) | Load-balancing logon groups; central lock table | Cluster with **ERS** on another node so locks survive failover |
| **Application servers (PAS/AAS)** | Work processes: dialog, background, update, spool | **N+1** servers: lose one, users reconnect to others |
| **Database** | All business data | Oracle RAC and/or Data Guard ([[oracle-database-rac]], [[oracle-data-guard]]) |
| **Shared file systems** | `/sapmnt`, transport directory | Highly available NFS (e.g. NetApp) |

Landscapes come in tiers: **DEV → QAS → PRD**, with changes moving through **transports**.

## Sizing in SAPS

**SAPS** (SAP Application Performance Standard) is SAP's hardware-independent unit: **100 SAPS = 2,000 fully processed order line items per hour** in the SD (Sales & Distribution) benchmark. Sizing flows from business volume → SAPS (via SAP's *Quick Sizer*) → hardware vendor's certified SAPS per server → CPU, memory and storage IOPS, plus HA and growth headroom.

```mermaid
flowchart LR
  BV[Business volume<br/>users, documents/hour] --> QS[SAP Quick Sizer] --> SAPS[Required SAPS<br/>+ memory, disk]
  SAPS --> HW[Vendor benchmarked<br/>SAPS per server]
  HW --> D[Design: servers, partitions,<br/>HA, DR, headroom]
```

::: remember SAP HA in one sentence
**Protect the singletons (ASCS + DB), multiply the rest (app servers).**
:::

## Why this matters now: the S/4HANA deadline

SAP ends **mainstream maintenance for SAP ECC 6.0 at the end of 2027**, with optional extended maintenance to the end of 2030. **SAP S/4HANA runs only on the SAP HANA database**, which runs on Linux on x86 (or IBM Power), not on Oracle/Solaris SPARC. So almost every ECC-on-Oracle customer in Europe has a platform migration ahead: new infrastructure, often in the cloud (RISE with SAP), with the same cutover discipline I used in 2021.

::: gap Interview the copy of me
- SAP landscape size: how many systems/SIDs, which modules, how many users?
- Was ASCS clustered with Solaris Cluster or another tool?
- What did SAP Basis need from me during cutover, and what went wrong?
:::

```flashcards
What does the enqueue server do? | Holds SAP's central lock table (logical locks on business objects).
Why ERS? | Replicates the lock table so ASCS failover doesn't lose locks.
Definition of 100 SAPS? | 2,000 fully processed SD order line items per hour.
Which database does S/4HANA require? | SAP HANA only.
ECC 6.0 mainstream maintenance ends? | End of 2027 (optional extended maintenance to end of 2030).
```

## References

- SAP, *SAP Standard Application Benchmarks* and SAPS definition: [sap.com/benchmark](https://www.sap.com/about/benchmark.html)
- SAP Quick Sizer: [sap.com/about/benchmark/sizing.quick-sizer.html](https://www.sap.com/about/benchmark/sizing.quick-sizer.html)
- SAP News, *SAP S/4HANA: maintenance commitment to 2040 and ECC timelines* (Feb 2020): [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
