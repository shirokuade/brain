---
title: RAC deep dive 1: Clusterware, Cache Fusion and ASM internals
group: erp
summary: How Oracle RAC actually keeps many instances working on one database. The Grid Infrastructure stack, heartbeats, voting disks and node eviction, Cache Fusion and the global cache, SCAN and VIPs, and how ASM stores and mirrors data.
order: 4.1
tags: rac, grid infrastructure, clusterware, cssd, crsd, voting disk, ocr, misscount, node eviction, split brain, cache fusion, gcs, ges, lms, scan, vip, asm, failure group, rebalance
links: oracle-database-rac, rac-operations, rac-design-performance, rac-interview, oracle-data-guard, san-fibre-channel, storage-fundamentals, oracle-supercluster
---

*Part 1 of the [[oracle-database-rac|RAC chapter]]. Next: [[rac-operations|building and running RAC]].*

RAC lets several servers open **the same database at the same time**. That is much harder than it sounds: every instance caches blocks in its own memory, and all of them can change the same rows. This page explains the three mechanisms that make it safe: **Clusterware** (who is in the cluster), **Cache Fusion** (who owns which block) and **ASM** (where the blocks live).

## 1. The Grid Infrastructure stack

**Oracle Grid Infrastructure** (GI) is installed before the database. It bundles **Clusterware** and **ASM**. On each node a small stack of daemons starts at boot:

| Daemon | Role |
|---|---|
| **OHASD** | High-availability services daemon: starts everything else on the node |
| **CSSD** (Cluster Synchronization Services) | **Membership**: sends heartbeats, decides who is in the cluster, evicts nodes |
| **CRSD** (Cluster Ready Services) | **Resources**: starts, stops, monitors and fails over databases, listeners, VIPs, services |
| **EVMD** | Event manager: publishes cluster events (used by FAN, see below) |
| **ASM instance** | Manages disk groups for the cluster |

Cluster configuration lives in the **OCR** (Oracle Cluster Registry). Membership arbitration uses **voting files**. Both are normally stored in an ASM disk group.

## 2. Heartbeats, voting and node eviction

CSSD checks membership two ways:

- **Network heartbeat** over the private interconnect, every second. If a node misses heartbeats for the **CSS misscount** (30 seconds by default on Linux), it is considered gone.
- **Disk heartbeat**: each node writes to the voting files regularly, with a much longer disk timeout.

When the interconnect breaks, each side can still see the voting files but not each other. That is a **split-brain** risk: both halves might think they own the database and corrupt it. The rule is a **majority vote**: the sub-cluster that can access **more than half** of the voting files (and, between equal halves, the one with the lowest node number) survives. Nodes on the losing side are **evicted**: since 11.2.0.2 Clusterware first tries a "rebootless" restart of its own stack, and if that can't guarantee I/O has stopped, the node reboots itself. This is RAC's **fencing**.

```mermaid
flowchart LR
  subgraph A["Node 1 + Node 2"]
    N1[Node 1] --- N2[Node 2]
  end
  subgraph B["Node 3"]
    N3[Node 3]
  end
  N2 -. interconnect broken .- N3
  A --> V[(Voting files 1, 2, 3)]
  B --> V
  V --> R{Majority?}
  R -- "Nodes 1+2 survive" --> OK[Keep serving]
  R -- "Node 3 evicted" --> EV[Restart stack or reboot]
```

::: remember Odd numbers keep the peace
Three (or five) voting files, so a majority always exists. ASM places one voting file per **failure group**: normal redundancy gives 3, high redundancy gives 5. Losing access to a majority means the node leaves the cluster.
:::

Most real evictions are not mysterious: an interconnect switch problem, a NIC driver issue, a storage path that froze long enough to miss disk heartbeats, or a node so overloaded (memory swapping) that CSSD couldn't run in time. The diagnosis lives in the CSSD log and the OS logs at the eviction timestamp ([[rac-operations]]).

## 3. Cache Fusion: one buffer cache across the cluster

Each instance has its own buffer cache, but together they behave like one. The **Global Cache Service (GCS)**, run by the **LMS** processes, tracks which instance holds each block and in which mode. The **Global Enqueue Service (GES)** coordinates locks other than buffers.

When instance 2 needs a block that instance 1 has in memory, instance 1 **ships the block over the interconnect** rather than writing it to disk first. Every block has a **master** instance that tracks its state:

- **2-way transfer:** the requester asks the master, which also holds the block and sends it.
- **3-way transfer:** the master doesn't hold the block; it forwards the request to the holder, which sends the block. One extra network hop.

These show up as wait events: `gc cr block 2-way`, `gc current block 3-way`, `gc buffer busy acquire`, and so on. When users say "RAC is slow", these events, their counts and their average latency are the first place to look ([[rac-design-performance]]).

::: tip Why the interconnect is sacred
Cache Fusion turns the private network into part of the memory system. Block transfers should take well under a millisecond. A shared, congested or high-latency interconnect makes every cross-instance access slow, and dropped packets can lead to evictions. Use dedicated, redundant links (HAIP or bonding), and jumbo frames where the whole path supports them.
:::

## 4. How clients connect: SCAN, VIPs and FAN

- **SCAN (Single Client Access Name):** one DNS name resolving (typically) to three IPs. SCAN listeners accept connections and redirect each one to the **local listener** on the least-loaded node offering the requested **service**. Adding or removing nodes needs no client change.
- **Node VIP:** each node has a virtual IP. When a node dies, its VIP moves to a surviving node and answers immediately with "connection refused". Clients fail fast instead of waiting for a TCP timeout of minutes.
- **Services:** logical names for workloads, each with **preferred** and **available** instances. This is how you keep, for example, SAP batch on node 2 and dialog work on node 1.
- **FAN (Fast Application Notification):** Clusterware publishes up/down events so connection pools drop dead connections at once. **Application Continuity** (12c+) can even replay in-flight work transparently on a surviving instance.

## 5. ASM: Oracle's volume manager

ASM presents shared LUNs as **disk groups** and spreads every file across all disks in the group in **allocation units** (AUs), so I/O is balanced without manual striping.

| Redundancy | Copies | Failure groups needed | Typical use |
|---|---|---|---|
| **External** | 1 (array does RAID) | – | Enterprise arrays such as NetApp |
| **Normal** | 2 | at least 2 (3 for voting files) | Exadata, JBOD, or extended (stretch) clusters across two sites |
| **High** | 3 | at least 3 (5 for voting files) | Critical data on JBOD/Exadata |

A **failure group** is a set of disks that can fail together (one storage controller, one Exadata cell, one site). ASM never puts two copies of an extent in the same failure group. When disks are added or dropped, ASM **rebalances** data online; `ASM_POWER_LIMIT` controls how aggressively.

```flashcards
Which GI daemon decides cluster membership? | CSSD (Cluster Synchronization Services).
Which daemon manages resources like databases and VIPs? | CRSD (Cluster Ready Services).
Default CSS misscount on Linux? | 30 seconds.
How does RAC prevent split brain? | Majority access to voting files decides which nodes survive; others are evicted (fenced).
Which processes run the Global Cache Service? | LMS.
2-way vs 3-way block transfer? | 3-way needs an extra hop because the master doesn't hold the block.
Why do node VIPs exist? | Clients get an immediate error on node failure instead of a long TCP timeout.
ASM normal redundancy keeps how many copies? | Two, in different failure groups.
```

## References

- Oracle, *Clusterware Administration and Deployment Guide 19c* (voting files, OCR, CSS, node eviction): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/cwadd/index.html)
- Oracle, *Real Application Clusters Administration and Deployment Guide 19c* (Cache Fusion, services, SCAN, FAN): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Automatic Storage Management Administrator's Guide 19c* (disk groups, failure groups, rebalance): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/ostmg/index.html)
