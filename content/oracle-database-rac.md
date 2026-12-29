---
title: Oracle Database infrastructure and RAC
group: erp
summary: Many servers, one database. What RAC protects and what it does not, how the parts fit together, the first commands to run, and an honest test of whether you need it.
order: 4
tags: oracle database, rac, asm, grid infrastructure, clusterware, scan, cache fusion, rman, interconnect
links: rac-internals, rac-operations, rac-design-performance, rac-interview, exadata-smart-scan, project-erp-migration, project-itsm-private-cloud, oracle-data-guard, oracle-licensing, oracle-sparc-solaris, oracle-supercluster, sap-infrastructure, netbackup-backup, sql-server
---

If one database server fails and the business cannot wait for a restart elsewhere, you need a second server that already has the same database open. That is **Real Application Clusters (RAC)**: several servers, one database, shared storage.

Oracle databases ran under the ERP platform that I designed on SPARC and Solaris ([[project-erp-migration]]), and I managed the project that moved the BMC ITSM system to an Oracle backend ([[project-itsm-private-cloud]]). RAC, Oracle Enterprise Manager and database optimisation are in my skill set.

::: gap Interview the copy of me
- ✏️ Which databases ran on RAC, with how many nodes, and which ran as single instances?
- ✏️ Did a node ever leave the cluster in production? What did users notice?
:::

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[rac-internals|Inside the cluster]] | Heartbeats, voting, Cache Fusion, ASM |
| 2 | [[rac-operations|Building and running]] | Installation, weekly commands, services, rolling patches |
| 3 | [[rac-design-performance|Design and performance]] | When not to use RAC, contention, interconnect sizing |
| 4 | [[rac-interview|Questions and answers]] | Ten senior questions |
| Related | [[exadata-smart-scan|Exadata Smart Scan]] | Why engineered systems are fast |

## Instance and database are different things

The **database** is the files on disk. An **instance** is the memory and processes that open them. Normally there is one of each. In RAC, several instances open the same files at the same time.

```mermaid
flowchart TB
  A[Applications] --> S[SCAN<br/>one name for the cluster]
  S --> I1[Instance 1<br/>server A]
  S --> I2[Instance 2<br/>server B]
  I1 <-->|private network:<br/>Cache Fusion| I2
  I1 --> D[(Shared storage<br/>managed by ASM)]
  I2 --> D
  C[Clusterware<br/>who is a member?] -.- I1
  C -.- I2
```

This creates a problem that a single server never has. If server A changed a block in memory, server B must not read the old version from disk. **Cache Fusion** solves it by sending the current block across the private network. That network is part of the database, and it needs the same care as the storage.

| Part | Job | If it fails |
|---|---|---|
| **Clusterware** | Decides which servers belong to the cluster | The server leaves the cluster |
| **Voting files** | Settle disputes by majority | A server that cannot reach most of them restarts |
| **ASM** | Spreads and mirrors database files over disks | Mirrored copies take over |
| **SCAN** | One name for clients, normally with three addresses | Another listener answers |
| **Service** | A named workload that can run on chosen instances | It moves to another instance |

### Why the number of voting files is odd

A server must reach **more than half** of the voting files. With three files it can lose one. With four it can still lose only one, because two of four is not a majority. The fourth adds cost and no safety.

## What RAC protects against

| Event | RAC | Data Guard | Backup |
|---|---|---|---|
| One server fails | ✔ in seconds | ✔ with a failover | Slow |
| Planned patching of a server | ✔ rolling | ✔ by switching roles | No |
| Shared storage fails | ✘ | ✔ | ✔ |
| The building is lost | ✘ | ✔ | ✔ if a copy is elsewhere |
| Someone deletes a table | ✘ | ✘ unless flashback or a delay is used | ✔ |

::: remember One database, one fate
RAC has many **servers** and one **database**. Whatever destroys the database, destroys it for every server. That is why [[oracle-data-guard]] keeps a *second* database.
:::

## Two calculations before you say yes

**Capacity after a failure.** Two nodes at 70% cannot become one node at 140%. For N equal nodes, the highest safe load per node is (N − 1) ÷ N of what one node can carry. If you want at most 90% after a failure, two nodes may run at **45%** and four nodes at **67%**.

**Licences.** Two servers with 16 cores each at a core factor of 0.5 need 16 processor licences. At the list price of $23,000, the RAC option adds **$368,000**, plus 22% support every year ([[oracle-licensing]]). Standard Edition 2 has not included RAC since version 19c.

## Do you need it?

1. How long may the database be away when a server fails? If two to ten minutes are acceptable, a single instance that restarts on another host is simpler and cheaper.
2. Can the application survive a lost connection? Without retry logic, users see an error even with RAC.
3. Do different nodes change the same blocks all the time? Then the blocks travel back and forth, and two nodes can be *slower* than one.
4. Is there a team that can run a cluster? Many outages of clusters come from the cluster.

## First commands

```bash
crsctl check cluster -all        # is the cluster software healthy everywhere?
crsctl stat res -t               # every resource and where it runs
srvctl status database -d ERP    # instances of one database
srvctl status service -d ERP     # which service runs where
asmcmd lsdg                      # disk groups: free space and redundancy
```

## Versions

Oracle 19c has premier support until 31 December 2029 and paid extended support until the end of 2032. The next long-term release, now called **Oracle AI Database 26ai**, became available for ordinary Linux x86-64 servers in January 2026. Its RAC changes include patching in two stages, so that more patches can be applied without stopping the service. SPARC customers should check platform availability before they plan an upgrade.

```flashcards
Instance or database: which is memory and processes? | The instance. The database is the files.
What does Cache Fusion send over the private network? | Current versions of data blocks, so that all instances see the same data.
Why three voting files and not four? | Both survive the loss of only one, since a server needs more than half.
Does RAC protect against losing the storage? | No. There is one database. Data Guard keeps a second one.
Highest safe load on two nodes, for 90% after a failure? | 45% on each.
When can RAC be slower than one server? | When instances keep changing the same blocks.
What does a service do in RAC? | It gives a workload a name and lets you choose the instances that serve it.
```

## References

- Oracle, *Real Application Clusters Administration and Deployment Guide*, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Maximum Availability Architecture*: [oracle.com](https://www.oracle.com/database/technologies/high-availability/maa.html)
- Oracle (March 2026), *Oracle RAC 26ai*: [blogs.oracle.com](https://blogs.oracle.com/maa/oracle-rac-26ai-unlocking-resilient-scalable-and-ai-driven-applications)
- DBA Insight (2026), *Database release and support timelines*: [dbainsight.com](https://dbainsight.com/2026/09/database-release-and-support-timelines/)
