---
title: RAC deep dive 3: design choices, performance and when not to use RAC
group: erp
summary: The architect's view of RAC. What RAC does and doesn't protect against, RAC vs RAC One Node vs Data Guard vs VMware HA, extended clusters, global cache contention and how to fix it, interconnect sizing, SAP on RAC, and licensing cost.
order: 4.3
tags: rac, design, performance, gc wait, hot block, sequence cache, application partitioning, rac one node, extended cluster, stretch cluster, maa, sap, licensing, ha comparison
links: oracle-database-rac, rac-internals, rac-operations, rac-interview, oracle-data-guard, oracle-licensing, bcp-dr-fundamentals, vmware-vsphere, sap-infrastructure, capacity-planning
---

*Part 3 of the [[oracle-database-rac|RAC chapter]]. Previous: [[rac-operations|building and running RAC]]. Next: [[rac-interview|interview questions]].*

RAC is powerful, expensive and frequently misunderstood. A senior infrastructure person should be able to say **when RAC is the right answer, when it is not, and what will go wrong if the application isn't ready for it**.

## 1. What RAC buys you, and what it doesn't

| Failure or need | RAC helps? | Notes |
|---|---|---|
| Server or instance crash | **Yes** | Other instances keep serving; sessions reconnect (or replay with Application Continuity) |
| Rolling OS / GI / DB patching | **Yes** | One node at a time |
| Scale beyond one server | **Sometimes** | Only if the workload doesn't fight over the same blocks |
| Storage failure | **No** | All instances share one copy of the data |
| Logical corruption, bad batch job | **No** | Needs backups, flashback ([[oracle-rman-backup]]) |
| Site loss | **No** (except extended clusters) | Needs Data Guard ([[oracle-data-guard]]) |

::: remember RAC protects the servers, not the data
RAC = high availability for **compute**. Data Guard = protection for **data and site**. Oracle's MAA "Gold" tier uses both.
:::

## 2. Choosing an HA design

| Option | RTO for a node failure | Cost | Complexity | Fit |
|---|---|---|---|---|
| **Single instance + VMware HA** | Minutes (VM restart + instance recovery) | Low (but Oracle licensing on VMware is soft-partitioned) | Low | Non-critical databases |
| **Single instance + Clusterware cold failover** | Minutes | Low | Medium | Critical but small databases |
| **RAC One Node** | Minutes on failure; **online relocation** for planned maintenance | Lower than full RAC | Medium | Planned-maintenance HA without active-active |
| **RAC (active-active)** | Seconds | High (RAC option on every processor) | High | Mission-critical OLTP that can't wait minutes |
| **Data Guard (with FSFO)** | Tens of seconds to minutes | EE included; ADG extra | Medium | DR, and HA if a second copy is wanted anyway |

## 3. Extended (stretch) clusters

A RAC cluster can span two sites a few tens of kilometres apart, with ASM **normal redundancy** mirroring data across the sites (one failure group per site) and a **third-site voting file** (often on NFS) to break ties. It gives near-zero RTO for a site failure, but:

- every Cache Fusion transfer and every mirrored write pays the inter-site latency,
- a network partition between sites is the hardest failure to reason about,
- there is still only **one logical copy** of the database, so corruption is mirrored instantly.

Most MAA designs therefore prefer **local RAC + Data Guard** to a second site.

## 4. Performance: global cache contention

RAC scales well when instances mostly work on **different** blocks. It scales badly when they keep passing the same blocks back and forth. Symptoms in AWR: high time in `gc buffer busy acquire/release`, `gc current block busy`, or rising `gc cr/current block 2-way/3-way` latency.

| Cause | Example | Fix |
|---|---|---|
| **Right-growing index** | Primary key from a sequence: every insert hits the last leaf block, on all instances | Larger, non-ordered **sequence cache** per instance; reverse-key or hash-partitioned index |
| **Small, hot tables** | A counter or status table updated by everyone | Redesign; partition by instance; cache in the application |
| **Sequences with `ORDER` and small `CACHE`** | Every `NEXTVAL` needs cluster coordination | `CACHE 1000` or more, `NOORDER` unless order is truly needed |
| **Workload mixed across nodes** | Same batch runs on all instances on the same rows | **Services** to keep a workload on one instance |
| **Slow interconnect** | Shared 1 GbE, MTU mismatch, packet loss | Dedicated redundant 10/25 GbE+ or InfiniBand/RoCE; verify with interconnect statistics |

::: tip The honest RAC sizing question
"Will this application scale on RAC?" can't be answered from the infrastructure side alone. Test with production-like concurrency **before** promising scale-out. Many applications get RAC's availability benefit but little throughput benefit, which is fine if that's what was promised.
:::

## 5. Interconnect sizing (typical practice)

Size from measured **global cache traffic** (AWR "Global Cache Load Profile", blocks received and served per second times block size), plus heartbeat and GES messages, with generous headroom. In practice teams deploy at least two dedicated 10 GbE (or faster) links per node; engineered systems use InfiniBand or RoCE. Latency matters as much as bandwidth: block transfer times in AWR should be a fraction of a millisecond.

## 6. SAP on RAC

SAP supports Oracle RAC for SAP systems on Oracle, with SAP-specific guidance (connection configuration via services, which instance hosts which SAP work processes, and installation with SAP tools). Common patterns: RAC for availability and rolling maintenance, with SAP dialog and batch work split by service; Data Guard for DR. Check the SAP notes for RAC support on your SAP and Oracle release before designing.

## 7. Cost

RAC is an **extra-cost option** on Oracle Enterprise Edition, licensed per processor on every node that runs it (RAC One Node is a cheaper option for active-passive use). On a 2-node cluster with 16 licensable processors per node, the RAC option roughly adds half again to the EE licence list price. That number is why architects must justify RAC against simpler HA options ([[oracle-licensing]]).

::: gap Interview the copy of me
- Was SAP on RAC or single instance with Data Guard? Why?
- Did we ever see gc contention in AWR? What was the fix?
- What drove the RAC decision for the ITSM database?
:::

```flashcards
Does RAC protect against storage failure? | No, instances share one copy of data.
What is RAC One Node? | Active-passive RAC with online relocation of the single instance; cheaper option.
Classic cause of gc contention on inserts? | Right-growing index from a sequence-based primary key.
Sequence settings for RAC? | Large CACHE, NOORDER unless ordering is required.
What does an extended cluster need at a third site? | A tie-breaking voting file.
Why prefer local RAC + Data Guard over a stretch cluster? | Avoid inter-site latency on every operation and keep a second, independent copy.
Is RAC included in Enterprise Edition? | No, it is an extra-cost option per processor.
```

## References

- Oracle, *Real Application Clusters Administration and Deployment Guide 19c* (scalability, services, RAC One Node, extended clusters): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Maximum Availability Architecture* (Bronze, Silver, Gold, Platinum tiers): [oracle.com](https://www.oracle.com/database/technologies/high-availability/maa.html)
- Oracle, *Database Licensing Information User Manual 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dblic/index.html)
- Oracle, *Database Performance Tuning Guide 19c* (AWR, wait events): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/tgdba/index.html)
