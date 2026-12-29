---
title: Oracle Database infrastructure and RAC
group: erp
summary: Chapter hub and quick recall. Instances vs databases, ASM, Grid Infrastructure and Real Application Clusters. What an infrastructure lead needs to design and run Oracle for SAP and ITSM.
order: 4
tags: oracle database, rac, asm, grid infrastructure, clusterware, scan, cache fusion, rman, interconnect
links: rac-internals, rac-operations, rac-design-performance, rac-interview, exadata-smart-scan, project-erp-migration, project-itsm-private-cloud, oracle-data-guard, oracle-licensing, oracle-sparc-solaris, oracle-supercluster, sap-infrastructure, netbackup-backup, sql-server
---

Oracle Database was the backend of the SAP ERP and, after my migration, of the BMC ITSM platform ([[project-erp-migration]], [[project-itsm-private-cloud]]). My skill list includes **Oracle RAC, Oracle Enterprise Manager / Ops Center and database optimisation** at the infrastructure level.

## This chapter

This page is the quick-recall summary. The deep dives:

| Part | What you'll learn |
|---|---|
| 1. [[rac-internals|Clusterware, Cache Fusion and ASM internals]] | GI daemons, heartbeats and eviction, voting files, Cache Fusion transfers, SCAN/VIP/FAN, ASM redundancy |
| 2. [[rac-operations|Building and running RAC]] | Prerequisites and cluvfy, install sequence, crsctl/srvctl, services, rolling patching, eviction investigation |
| 3. [[rac-design-performance|Design, performance, when not to use RAC]] | HA option comparison, stretch clusters, gc contention fixes, interconnect sizing, SAP on RAC, cost |
| 4. [[rac-interview|Interview questions]] | Ten senior questions with full answers |
| Related: [[exadata-smart-scan|Exadata Smart Scan]] | Why engineered systems are fast for Oracle |

## Instance vs database

- **Database**: the files on disk (datafiles, control files, redo logs).
- **Instance**: memory (SGA, PGA) and background processes that open the database.
- **Single instance**: one instance, one database. **RAC**: many instances, one shared database.

## Real Application Clusters

```mermaid
flowchart TB
  APP[SAP / apps] --> SCAN[SCAN listener<br/>one name, 3 IPs]
  SCAN --> I1[Instance 1<br/>node A]
  SCAN --> I2[Instance 2<br/>node B]
  I1 <-- private interconnect<br/>Cache Fusion --> I2
  I1 --> ASM[(ASM disk groups on<br/>shared storage)]
  I2 --> ASM
  CW[Grid Infrastructure: Clusterware<br/>voting disks, OCR] -.- I1 & I2
```

| Component | Meaning |
|---|---|
| **Clusterware** (Grid Infrastructure) | Node membership, resource management, failover of VIPs and services |
| **Voting disks / OCR** | Quorum and cluster configuration; an odd number of voting disks prevents split-brain |
| **ASM** | Oracle's volume manager + file system for database files (striping, mirroring) |
| **Cache Fusion** | Instances ship data blocks to each other over the **private interconnect** instead of via disk |
| **SCAN** | Single Client Access Name: clients connect to one name; the cluster load-balances |
| **Services** | Logical names for workloads, which can be pinned to certain instances |

**What RAC protects against:** instance or node failure (another instance keeps serving). **What it does not:** loss of the shared storage or the site. That's what [[oracle-data-guard|Data Guard]] is for. Oracle's **MAA** blueprint combines both.

::: remember RAC vs Data Guard
**RAC = many servers, one database (HA). Data Guard = two databases, kept in sync (DR).** Gold-level MAA uses both.
:::

## Infrastructure design points (typical practice)

- Interconnect: redundant, low-latency private network (or InfiniBand on engineered systems); jumbo frames.
- Storage: ASM normal/high redundancy or array RAID; separate disk groups for data, redo (FRA).
- Backup with **RMAN** to disk/dedupe and offsite ([[netbackup-backup]]).
- Licensing: RAC is an extra-cost option on Enterprise Edition, per processor ([[oracle-licensing]]).

```flashcards
What travels over the RAC interconnect? | Cache Fusion block transfers and cluster heartbeats.
Why an odd number of voting disks? | Majority quorum to avoid split-brain.
What is SCAN? | Single Client Access Name: one DNS name resolving to (typically) 3 IPs for client connections.
Does RAC protect against site loss? | No. Use Data Guard for DR.
```

## References

- Oracle Real Application Clusters Administration and Deployment Guide (19c): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle Maximum Availability Architecture (MAA): [oracle.com](https://www.oracle.com/database/technologies/high-availability/maa.html)
