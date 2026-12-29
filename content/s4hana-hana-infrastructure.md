---
title: SAP deep dive 3: S/4HANA and HANA infrastructure (the next migration wave)
group: erp
summary: What changes when an ECC-on-Oracle customer moves to S/4HANA. Greenfield, brownfield and selective conversion, DMO, HANA memory sizing, appliances vs TDI, HANA System Replication modes, Pacemaker clusters, backups, and running SAP on Azure or under RISE with SAP.
order: 1.3
tags: s/4hana, hana, sap, greenfield, brownfield, selective data transition, dmo, sum, tdi, appliance, memory sizing, hana system replication, hsr, sync, syncmem, async, logreplay, pacemaker, rise with sap, azure, sap on azure
links: sap-infrastructure, sap-ha-dr, sap-cutover-runbook, sap-interview, sparc-to-x86-migration, azure-architecture, linux-rhel, project-erp-migration
---

*Part 3 of the [[sap-infrastructure|SAP chapter]]. Previous: [[sap-cutover-runbook|cutover runbook]]. Next: [[sap-interview|interview questions]].*

SAP ends mainstream maintenance for ECC 6.0 at the end of 2027 (optional extended maintenance to the end of 2030). **S/4HANA runs only on the SAP HANA database**, which runs on Linux (x86 or IBM Power). So nearly every ECC-on-Oracle customer in Europe, including on SPARC, faces a platform and database change in the next few years.

## 1. Three ways to get to S/4HANA

| Approach | What it means | Infrastructure impact |
|---|---|---|
| **Greenfield** (new implementation) | Re-implement processes on a fresh S/4HANA system; migrate selected data | New landscape built from scratch; old system kept read-only or archived |
| **Brownfield** (system conversion) | Convert the existing ECC system, keeping history and customisations | Usually uses **DMO** (Database Migration Option of Software Update Manager) to change database to HANA and upgrade in one run |
| **Selective data transition** ("bluefield") | New S/4 system shell with selected history and organisational units moved over with specialised tools | Mix of both; often done with partner tooling |

**DMO** reads the source database (for example Oracle on Solaris), converts and loads the data into HANA on the new Linux host, and performs the S/4 conversion, with downtime-optimised variants for large systems. It solves the endianness and OS change at the same time ([[sparc-to-x86-migration]]).

## 2. HANA is an in-memory database: size memory first

HANA keeps its column store in RAM. Sizing is driven by **memory**, then CPU and storage:

- SAP provides **sizing reports** that run on the existing ECC system and estimate HANA memory after conversion (data footprint after compression, plus working memory).
- A common rule of thumb from SAP guidance: memory roughly **twice the compressed data footprint**, to leave room for working space. Use the report, not the rule.
- Storage must meet SAP's **KPIs for log and data volumes** (latency and throughput for log writes and savepoints), validated with SAP's **HCMT** (hardware and cloud measurement tools).

| Delivery model | Meaning |
|---|---|
| **Appliance** | Pre-certified server + storage bundle from a hardware vendor |
| **TDI** (Tailored Datacenter Integration) | Customer combines certified servers with existing enterprise storage and network, verified against SAP KPIs |
| **Cloud** | SAP-certified VM or bare-metal types on Azure, AWS, Google Cloud; or **RISE with SAP** (SAP-managed subscription that bundles infrastructure and operations) |

## 3. HANA high availability and DR

**HANA System Replication (HSR)** is HANA's equivalent of Data Guard: a secondary system receives the log stream and (depending on mode) preloads data into memory for fast takeover.

| Replication mode | Commit waits for | Typical use |
|---|---|---|
| `SYNC` | Log written to disk on the secondary | HA within a data centre or metro |
| `SYNCMEM` | Log received in memory on the secondary | HA with lower latency impact |
| `ASYNC` | Nothing (shipped after local commit) | DR over long distance |

Operation modes such as **logreplay** keep the secondary continuously replaying the log so takeover is fast; `logreplay_readaccess` allows read-only queries on the secondary (Active/Active read-enabled). A common enterprise pattern is **three tiers**: SYNC/SYNCMEM HSR to a second server in the same region for HA, plus ASYNC HSR to another region for DR.

On Linux, automatic takeover is managed by **Pacemaker** with SAP-certified resource agents (SUSE "SAPHanaSR", Red Hat HA solutions for SAP), with a fencing mechanism (STONITH) to prevent split brain, the same principle as RAC voting ([[rac-internals]]).

```mermaid
flowchart LR
  subgraph AZ1["Region A, zone 1"]
    P[(HANA primary)]
  end
  subgraph AZ2["Region A, zone 2"]
    S[(HANA secondary<br/>logreplay)]
  end
  subgraph R2["Region B"]
    D[(HANA DR<br/>tertiary)]
  end
  P -- SYNCMEM HSR --> S
  S -- ASYNC HSR --> D
  PM[Pacemaker cluster<br/>+ fencing] -.-> P
  PM -.-> S
```

## 4. Backups

HANA backups use **backint**, an SAP-certified interface for backup tools (NetBackup, Commvault, cloud-native services such as Azure Backup for SAP HANA), plus **log backups** every few minutes for point-in-time recovery. Storage snapshots (coordinated with HANA through its snapshot API) give fast recovery for large systems. Same principle as RMAN to NetBackup ([[oracle-rman-backup]]).

## 5. Running SAP on Azure (where my Azure certification meets SAP)

Microsoft publishes a full **SAP on Azure** architecture guide: SAP-certified VM types (including large-memory M-series for HANA), proximity placement and availability zones, Azure NetApp Files for HANA and shared file systems, Pacemaker with Azure fence agents, and Azure Backup for HANA. The design questions are the same as on-prem (singletons, HA, DR, sizing); the building blocks change ([[azure-architecture]]).

::: tip Interview angle: "We're on ECC and Oracle. What would you do?"
"First align with the business on the S/4 approach, because it decides the infrastructure. For brownfield, I'd plan a DMO conversion with a downtime-optimised option and at least two test conversions on production-size copies. I'd size HANA from SAP's sizing report, choose between TDI on-prem, hyperscaler or RISE based on our data-centre strategy and skills, design HSR for HA and DR, and keep the ECC system available read-only for audit. I'd also reuse what worked on our last migration: early interface inventory, timed rehearsals, and agreed go/no-go criteria."
:::

::: gap Interview the copy of me
- Is Pertamina's ERP already planning S/4HANA, and on which approach?
- Any HANA experience at all (BW, sidecar, tests)?
:::

```flashcards
Which database does S/4HANA require? | SAP HANA only.
Three S/4 transition approaches? | Greenfield, brownfield (system conversion), selective data transition.
What does DMO do? | Database migration to HANA plus SAP upgrade/conversion in one SUM run.
First sizing dimension for HANA? | Memory.
What is TDI? | Tailored Datacenter Integration: certified servers with customer storage/network verified against SAP KPIs.
HSR modes? | SYNC, SYNCMEM, ASYNC.
Cluster software for automatic HANA takeover on Linux? | Pacemaker with SAP HANA resource agents and fencing.
HANA backup interface for third-party tools? | backint.
```

## References

- SAP News, *SAP S/4HANA maintenance commitment to 2040 and clarity for Business Suite 7* (2020): [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
- SAP Help Portal, *SAP HANA Administration Guide* (system replication, backup) and *Software Update Manager / DMO* guides: [help.sap.com](https://help.sap.com/docs/)
- Microsoft, *SAP workloads on Azure* documentation: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/sap/)
- SAP, *Quick Sizer and sizing*: [sap.com](https://www.sap.com/about/benchmark/sizing.quick-sizer.html)
