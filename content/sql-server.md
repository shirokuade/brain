---
title: SQL Server for infrastructure people
group: infra
summary: Chapter hub and quick recall. Recovery models, backups, Always On availability groups, failover cluster instances and the performance basics an infrastructure lead must know.
order: 9
tags: sql server, always on, availability groups, fci, backup, recovery model, tempdb, performance, azure sql
links: sql-server-internals, sql-server-ha-performance, era-infra-engineer, windows-server-ad, era-ai-platform, azure-app-service, oracle-data-guard, bcp-dr-fundamentals
---

I administered production **SQL Server** from 2014 (patching, performance tuning, backup and restore), and SQL Server is part of my current application stack with **.NET on Azure App Service** ([[era-ai-platform]]).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[sql-server-internals|Storage engine, log, backup and restore]] | Pages, buffer pool, WAL and VLFs, log_reuse_wait, backup chains, point-in-time restore, CHECKDB, tempdb |
| 2 | [[sql-server-ha-performance|Always On, performance, interview]] | AG modes and queues, FCI vs AG, wait-stats method, Query Store, licensing, Q&A |

## Backup and recovery: the part that ends careers

| Recovery model | Log backups? | Point-in-time restore? | Use for |
|---|---|---|---|
| **Simple** | No | No (only to last full/diff) | Dev/test, reloadable data |
| **Full** | Yes | Yes | Production |
| **Bulk-logged** | Yes | Limited during bulk ops | Large imports |

A typical production pattern: **weekly full, daily differential, log backups every 15 minutes**, giving an RPO of about 15 minutes. The real test is a **restore drill**, not a green backup job.

## High availability options

```mermaid
flowchart LR
  subgraph AG[Always On Availability Group]
    P[(Primary replica)] -- sync commit --> S1[(Secondary, same site<br/>automatic failover)]
    P -- async commit --> S2[(Secondary, DR site<br/>readable / manual failover)]
  end
  L[Listener: one name for apps] --> P
```

| Option | Protects | Shared storage? |
|---|---|---|
| **Failover Cluster Instance (FCI)** | Server/OS failure; one copy of data | Yes |
| **Availability Group (AG)** | Server and storage failure; multiple copies; readable secondaries | No |
| **Log shipping** | Simple warm standby at DR | No |

Compare Oracle's equivalent, [[oracle-data-guard|Data Guard / Active Data Guard]]: same idea of primary plus standby with sync or async redo/log transport.

## Performance basics

- **Wait statistics** tell you what the server is waiting on (I/O, locks, CPU).
- **TempDB**: multiple data files on fast storage.
- **Max server memory**: leave memory for the OS.
- **Indexes and statistics** maintenance; watch missing-index and plan-regression signals (Query Store).
- Storage latency targets: data files under ~10–20 ms, log writes ideally a few ms.

::: remember HA vs DR vs backup
**HA keeps you running, DR moves you somewhere else, backup brings back yesterday.** You need all three; one does not replace another.
:::

```flashcards
Which recovery model allows point-in-time restore? | Full (and bulk-logged with limits).
AG vs FCI in one line? | AG replicates data to other servers; FCI fails one copy of data over between nodes on shared storage.
What does an AG listener do? | Gives apps one virtual name that follows the primary.
Proof that backups work? | A tested restore, ideally automated and regular.
```

## References

- Microsoft Learn, Recovery models: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/recovery-models-sql-server)
- Microsoft Learn, Always On availability groups overview: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/overview-of-always-on-availability-groups-sql-server)
