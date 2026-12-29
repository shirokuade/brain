---
title: SQL Server for infrastructure people
group: infra
summary: Chapter hub. SQL Server for the person who runs the platform: what a commit really waits for, a restore worked out minute by minute, which availability option fits, memory and disk settings that matter, versions with dates, and the first queries in an incident.
order: 9
tags: sql server, always on, availability groups, fci, backup, recovery model, tempdb, performance, azure sql
links: sql-server-internals, sql-server-ha-performance, era-infra-engineer, windows-server-ad, era-ai-platform, azure-app-service, oracle-data-guard, bcp-dr-fundamentals
---

I administered **SQL Server** in production, with patching, performance tuning, backup and restore ([[era-infra-engineer]]). It is also part of the application stack I work with today, next to .NET and Azure App Service ([[era-ai-platform]]).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[sql-server-internals|Storage engine, log, backup and restore]] | Pages, log files, why the log grows, restore chains, corruption checks |
| 2 | [[sql-server-ha-performance|Always On, performance, interview]] | Replica queues, clusters, waits, Query Store, licensing |

## What a commit waits for

```mermaid
sequenceDiagram
  participant A as Application
  participant M as Memory
  participant L as Log file
  participant D as Data files
  A->>M: Change a row
  A->>L: Commit
  L-->>A: Written to disk: done
  M->>D: Later: write the changed pages
```

The application waits for the **log**, not for the data files. Two rules follow. The log deserves the fastest disk with steady latency. And after a crash nothing is lost, because the log contains everything the data files haven't received yet.

## A restore, minute by minute

*Typical schedule:* full on Sunday at 01:00, differential each night at 01:00, log every 15 minutes. On **Wednesday at 10:20** someone deletes the invoices table. It is noticed at 10:40.

```sql
-- 0. Save the newest log first. Do NOT start restoring yet.
BACKUP LOG Finance TO DISK = 'finance_tail.trn' WITH NORECOVERY;

-- 1. Sunday's full
RESTORE DATABASE Finance FROM DISK = 'sun_full.bak' WITH NORECOVERY;
-- 2. Only the LAST differential, Wednesday 01:00
RESTORE DATABASE Finance FROM DISK = 'wed_diff.bak' WITH NORECOVERY;
-- 3. Every log since then, in order (01:15 ... 10:15) ...
-- 4. ... and the tail, stopping just before the mistake
RESTORE LOG Finance FROM DISK = 'finance_tail.trn'
     WITH STOPAT = '2026-03-11T10:19:00', RECOVERY;
```

Number of files: 1 full, 1 differential, 37 logs and the tail. If a single log in the middle is missing, everything after it is useless. That is why a *gap* in log backups is an incident, even when nobody needs a restore today.

`NORECOVERY` on the tail backup also takes the database offline, so nobody adds data that the restore would lose. Often a better choice is to restore **next to** the original under another name and copy back the one table, while people keep working. In that case take an ordinary log backup, without `NORECOVERY`.

| Recovery model | Restore to a point in time? | Remember |
|---|---|---|
| **Full** | Yes | Without log backups the log grows until the disk is full |
| **Simple** | No | Fine for data you can load again |
| **Bulk-logged** | Mostly | Not within a bulk operation |

## Which availability option?

| Option | Copies of the data | Protects from | Needs |
|---|---|---|---|
| **Failover cluster instance** | One, shared | Server failure | Shared storage |
| **Availability group, synchronous** | Two or more | Server and storage failure | Enterprise; each commit waits for the other side |
| **Availability group, asynchronous** | Two or more | Loss of the site | Accepting some loss |
| **Basic availability group** | Two, one database each | Server and storage failure | Standard Edition |
| **Log shipping** | Two | Loss of the site, cheaply | Manual switch |

None of them protects from the deleted table. The mistake is copied to every replica within a second. **Availability isn't backup.**

One more trap: an availability group copies *databases*. Logins, scheduled jobs and linked servers live outside, and must be copied separately. Many a perfect failover ended with "login failed". Contained availability groups (2022 and later) address this.

## Three settings that matter most

1. **Maximum server memory.** By default it takes nearly everything, and Windows starts swapping. On a 128 GB server leave about 10% or more free: set around 112 GB.
2. **tempdb files.** One per core up to eight, all of the *same size*. Unequal files get unequal load.
3. **Cost threshold for parallelism.** The default of 5 dates from the 1990s. Many administrators begin at 50 and measure.

## Versions

| Version | Extended support ends |
|---|---|
| SQL Server 2016 | **14 July 2026: ended**; only paid security updates |
| SQL Server 2017 | October 2027 |
| SQL Server 2019 | January 2030 |
| SQL Server 2022 | January 2033 |
| SQL Server 2025 | Current |

SQL Server 2025 raised the limits of **Standard Edition** to **32 cores and 256 GB** of buffer memory, from 24 and 128 ([editions](https://learn.microsoft.com/sql/sql-server/editions-and-components-of-sql-server-2025)). For many systems this removes the reason to pay for Enterprise. Check it before the next licence renewal.

## First queries in an incident

```sql
-- Who is waiting, for what, and who blocks them?
SELECT r.session_id, r.blocking_session_id, r.wait_type, r.wait_time, t.text
FROM sys.dm_exec_requests r
CROSS APPLY sys.dm_exec_sql_text(r.sql_handle) t
WHERE r.session_id > 50 ORDER BY r.wait_time DESC;

-- Why can't the log be reused?
SELECT name, recovery_model_desc, log_reuse_wait_desc FROM sys.databases;
```

Follow the blocking chain to its **head**. Fifty waiting sessions usually have one cause, often a transaction that somebody opened before going to lunch.

::: remember Running, elsewhere, yesterday
**High availability** keeps you running. **Disaster recovery** runs you elsewhere. **Backup** brings back yesterday. You need all three.
:::

```flashcards
What does a commit wait for? | The log being written to disk.
First step before restoring after a mistake? | Back up the tail of the log.
How many differentials are restored? | Only the last one before the target time.
Does an availability group protect from a deleted table? | No. The deletion is copied at once.
What isn't copied by a classic availability group? | Logins, jobs and linked servers.
Standard Edition limits in SQL Server 2025? | 32 cores and 256 GB of buffer memory.
```

## References

- Microsoft, *Editions and components of SQL Server 2025*: [learn.microsoft.com](https://learn.microsoft.com/sql/sql-server/editions-and-components-of-sql-server-2025)
- Microsoft, *Recovery models*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/recovery-models-sql-server)
- Microsoft, *Always On availability groups*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/overview-of-always-on-availability-groups-sql-server)
- Microsoft (2026), *SQL Server 2016 end of support is here*: [microsoft.com](https://www.microsoft.com/en-us/sql-server/blog/2026/07/14/sql-server-2016-end-of-support-is-here-plan-your-next-steps/)
