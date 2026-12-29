---
title: RAC deep dive 1: Clusterware, Cache Fusion and ASM internals
group: erp
summary: How several servers can change one database without destroying it. Heartbeats and voting, which half of a broken cluster survives, how a block travels between memories, how clients find a living node, and what ASM does.
order: 4.1
tags: rac, grid infrastructure, clusterware, cssd, crsd, voting disk, ocr, misscount, node eviction, split brain, cache fusion, gcs, ges, lms, scan, vip, asm, failure group, rebalance
links: oracle-database-rac, rac-operations, rac-design-performance, rac-interview, oracle-data-guard, san-fibre-channel, storage-fundamentals, oracle-supercluster
---

*Part 1 of the [[oracle-database-rac|RAC chapter]]. Next: [[rac-operations|building and running RAC]].*

Give two people the key to the same office, and let both change the same document at the same time. Everything in RAC is a solution to that problem. There are three questions, and one mechanism answers each: **who is still here?** (Clusterware), **who has the newest page?** (Cache Fusion), and **where is the paper?** (ASM).

## 1. The software under the database

Oracle **Grid Infrastructure** is installed first. It starts a few processes on every node:

| Process | Task |
|---|---|
| `ohasd` | Starts everything else |
| `ocssd` | Decides who is a **member** |
| `crsd` | Starts and moves **resources**: databases, addresses, services |
| `evmd` | Announces events |
| ASM instance | Manages the shared disks |

Two small stores hold the truth: the **registry** (OCR) with the configuration, and the **voting files** for disputes.

## 2. Are you still there?

Each node proves in two ways that it is alive:

| Heartbeat | Path | Patience (Linux default) |
|---|---|---|
| Network | Private network, every second | **30 seconds** (`misscount`) |
| Disk | Written to the voting files | **200 seconds** (`disktimeout`) |

The two values have a practical consequence. If a storage array needs 45 seconds to move to its second controller, the cluster can wait. If a network switch restarts for 45 seconds, a node is expelled. Ask the network team how long their switch updates interrupt traffic, *before* they do one.

### When the private network breaks

Both halves are alive, and each sees the other as dead. If both continued to write, the database would be destroyed. This is called **split brain**. Clusterware lets one half live and expels the other.

A node must reach **more than half** of the voting files. If all nodes can, which is normal when only the private network fails, a list of rules decides. Older books say "the half with the lowest node number wins". Since version 12.2, that is only the last rule:

1. The **larger** group survives.
2. It must be able to reach ASM.
3. It must have a working public network.
4. The group with servers or services that you marked as **critical**.
5. The group with more workload.
6. The group with more single-instance databases.
7. Only then: the lowest node number.

So you can influence the result:

```bash
crsctl set server css_critical yes            # this server matters more
srvctl modify service -db ERP -service ERP_OLTP -css_critical yes
```

The expelled node first tries to restart only its cluster software. If it cannot be sure that all writes have stopped, it restarts the whole server. This looks brutal and is a kindness to the data. The general name is **fencing**.

::: remember Better one dead node than two living truths
A cluster kills a member to protect the database. After an unexpected restart, do not ask "why did the server crash?" Ask "**what did the cluster stop hearing?**"
:::

## 3. Cache Fusion: who has the newest version?

Every instance keeps blocks in its own memory. A directory, divided among all instances, records who holds which block. The instance that keeps the entry for a block is its **master**.

```mermaid
sequenceDiagram
  participant A as Instance A wants the block
  participant M as Instance M is the master
  participant H as Instance H has the block
  A->>M: Who has block 4711?
  M->>H: Send it to A
  H->>A: Here it is (from memory)
  Note over A,H: No disk was read
```

This is a *three-way* transfer. If the master itself holds the block, it is *two-way*. More nodes do not add more steps, because three parties are the maximum. This is why RAC can grow beyond two nodes.

A block that arrives over the network in about 0.3 to 0.5 ms is quicker than a disk, but **thousands of times slower than local memory**. An application that always finds its blocks at home is fast. One that plays ping-pong with the same block is slow, although no component is broken ([[rac-design-performance]]).

The private network therefore needs two separate links, no other traffic, and equal frame sizes on the whole path. If one switch in the path has a smaller size, small messages pass and large blocks disappear. That gives the confusing symptom of a cluster that is "healthy and frozen".

## 4. How users find a living node

| Part | Task |
|---|---|
| **SCAN** | One name with three addresses. Clients never need to know the nodes |
| **Node listener** | Accepts the session on the chosen node |
| **Node VIP** | An address that moves when a node dies, *only to say no* |
| **Service** | Names a workload and says where it may run |
| **FAN** | Tells connection pools at once that a node has gone |
| **Application Continuity** | Repeats an interrupted transaction on another instance |

The VIP is the clever one. When a server loses power, nobody answers at its address, and a client may wait minutes for a timeout. Because the address moves to a living node that answers "no connection here", the client tries the next one at once. A quick refusal is better than silence.

## 5. ASM: the shared disks

**ASM** joins disks into groups and spreads each file over all of them.

| Redundancy | Copies | For |
|---|---|---|
| External | 1 | Storage arrays that already protect the data |
| Normal | 2 | Two arrays, or two sites |
| High | 3 | Servers with their own disks, Exadata |

A **failure group** is a set of disks that can fail together, for example everything in one array. The two copies always go to different failure groups.

**Free space trap.** In a normal-redundancy group with 3 failure groups of 10 TB, the raw space is 30 TB, and half of that is 15 TB. But after losing one group, there must be space to restore the copies. ASM shows this as `USABLE_FILE_MB`: (30 − 10) ÷ 2 = **10 TB**. A negative value there means that the database runs, but the next failure cannot be repaired.

Add disks, and ASM moves data online to balance them. A higher rebalance power is faster and takes more from the users.

```flashcards
Default patience for network and disk heartbeats on Linux? | 30 seconds and 200 seconds.
Which rule comes first when a cluster splits? | The larger group survives. The lowest node number is only the last rule.
How do you mark a server as more important in a split? | crsctl set server css_critical yes.
Maximum number of parties in a block transfer? | Three: requester, master and holder.
Why does a node VIP move to another node? | To refuse connections quickly, so clients don't wait for a timeout.
3 failure groups of 10 TB, normal redundancy: safely usable? | 10 TB.
What is fencing? | Making sure that an expelled node can no longer write to the shared data.
```

## References

- Oracle, *Clusterware: split-brain resolution*: [oracle.com](https://oracle.com/docs/tech/database/headache-free-sb-resolution.pdf)
- Oracle, *Clusterware Administration and Deployment Guide*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/cwadd/index.html)
- Oracle, *RAC Administration and Deployment Guide*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- NetApp, *Oracle RAC timeouts* (misscount and disktimeout): [docs.netapp.com](https://docs.netapp.com/us-en/ontap-apps-dbs/oracle/oracle-app-config-rac.html)
- Lahiri, T. et al. (2001), *Cache Fusion: Extending Shared-Disk Clusters with Shared Caches*, VLDB: [rmarcus.info](https://rmarcus.info/dbscholar/papers/h5f422fec3c0e3818)
