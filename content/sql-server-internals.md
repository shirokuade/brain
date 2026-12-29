---
title: SQL Server deep dive 1: storage engine, transaction log, backup and restore
group: infra
summary: How SQL Server stores and protects data. Pages and extents, the buffer pool and checkpoints, write-ahead logging and virtual log files, recovery models in practice, full/differential/log backup chains, a worked point-in-time restore, page restore, CHECKDB, and tempdb configuration.
order: 9.1
tags: sql server, pages, extents, buffer pool, checkpoint, write-ahead logging, transaction log, vlf, log reuse wait, recovery model, full backup, differential, log backup, tail-log, point-in-time restore, stopat, checkdb, corruption, tempdb, backup compression, checksum
links: sql-server, sql-server-ha-performance, oracle-rman-backup, netbackup-backup, storage-fundamentals, bcp-dr-fundamentals
---

*Part 1 of the [[sql-server|SQL Server chapter]]. Next: [[sql-server-ha-performance|high availability and performance]].*

I administered production SQL Server from 2014: patching, performance tuning, backup and restore ([[sql-server]]). This page explains what is happening underneath, the knowledge that turns "the log is full" or "restore to 10:42" from a panic into a procedure. It parallels the Oracle redo and RMAN pages ([[oracle-rman-backup]]).

## 1. Pages, extents and the buffer pool

- Data is stored in **8 KB pages**, grouped into **extents** of eight pages (64 KB). Tables and indexes are B-trees of pages (or heaps without a clustered index).
- Every read goes through the **buffer pool** in memory. A page changed in memory is **dirty** until written to disk.
- **Checkpoints** write dirty pages to the data files periodically (indirect checkpoints with a target recovery time, 60 seconds by default for new databases since SQL Server 2016), which bounds crash-recovery time.
- `max server memory` must be set so the OS and other processes keep headroom; on a dedicated server a common start is total RAM minus 10–20%.

## 2. Write-ahead logging and the transaction log

A change is durable when its **log record** is hardened to the transaction log, before the data page is written (**write-ahead logging**, the ARIES approach; Mohan et al., 1992). Crash recovery has three phases: **analysis, redo** (replay committed work not yet in data files) and **undo** (roll back uncommitted work).

The log file is divided internally into **virtual log files (VLFs)**. Log space is reused only when VLFs are no longer needed. When the log keeps growing, ask SQL Server why:

```sql
SELECT name, recovery_model_desc, log_reuse_wait_desc FROM sys.databases;
```

| `log_reuse_wait_desc` | Meaning | Fix |
|---|---|---|
| `LOG_BACKUP` | FULL recovery model, no recent log backup | Schedule log backups (the classic cause) |
| `ACTIVE_TRANSACTION` | A long-open transaction | Find it (`DBCC OPENTRAN`), fix the application |
| `AVAILABILITY_REPLICA` | A secondary replica hasn't received/redone log | Check AG health and network ([[sql-server-ha-performance]]) |
| `REPLICATION` | Replication/CDC hasn't read the log | Check the log reader agent |

Thousands of tiny VLFs (from small autogrowth increments) slow recovery and restores: size the log properly up front and grow in large fixed steps.

## 3. Recovery models and backup chains

| Model | Log backups | Point-in-time restore | Typical use |
|---|---|---|---|
| **FULL** | Yes, required | Yes | Production OLTP |
| **BULK_LOGGED** | Yes | Not within bulk operations | Temporary switch for large loads |
| **SIMPLE** | No (log truncates at checkpoint) | No, only to last full/diff | Dev/test, read-mostly data |

A restore sequence is a **chain**: last **full** → latest **differential** (changes since that full) → every **log backup** since, in order. A gap in the log chain stops point-in-time recovery after the gap.

```sql
-- nightly full, 4-hourly differential, log every 15 minutes (RPO ≈ 15 min)
BACKUP DATABASE Finance TO DISK = N'\\backup\sql\Finance_full.bak'
  WITH COMPRESSION, CHECKSUM, INIT;
BACKUP DATABASE Finance TO DISK = N'\\backup\sql\Finance_diff.bak'
  WITH DIFFERENTIAL, COMPRESSION, CHECKSUM, INIT;
BACKUP LOG Finance TO DISK = N'\\backup\sql\Finance_log_1015.trn'
  WITH COMPRESSION, CHECKSUM;
```

`CHECKSUM` validates page checksums while backing up; `RESTORE VERIFYONLY` checks the backup is readable, but only a **real test restore** proves recoverability.

## 4. Worked example: restore to just before a bad delete

Someone deleted invoices at **10:42**. Goal: recover to 10:41:59 on a copy, then fix data.

```sql
-- 1. If restoring over the original, first take a tail-log backup to capture everything up to now
BACKUP LOG Finance TO DISK = N'\\backup\sql\Finance_tail.trn' WITH NORECOVERY;

-- 2. Restore as a new database for investigation
RESTORE DATABASE Finance_Recover FROM DISK = N'\\backup\sql\Finance_full.bak'
  WITH MOVE 'Finance' TO 'E:\data\Finance_Recover.mdf',
       MOVE 'Finance_log' TO 'F:\log\Finance_Recover.ldf', NORECOVERY;
RESTORE DATABASE Finance_Recover FROM DISK = N'\\backup\sql\Finance_diff.bak' WITH NORECOVERY;
RESTORE LOG Finance_Recover FROM DISK = N'\\backup\sql\Finance_log_1030.trn' WITH NORECOVERY;
RESTORE LOG Finance_Recover FROM DISK = N'\\backup\sql\Finance_log_1045.trn'
  WITH STOPAT = '2026-03-10T10:41:59', RECOVERY;
```

Then copy the missing rows back to production with the application owner. Restoring to a separate database avoids losing all valid work done after 10:42: the same thinking as Oracle flashback or a Data Guard standby used for recovery.

## 5. Corruption: detect early, fix precisely

- Run **`DBCC CHECKDB`** regularly (on a restored copy if the production window is short). Error 823/824/825 in the error log are I/O warnings: check the storage path ([[storage-fundamentals]]).
- A few damaged pages can be fixed with **page restore** (`RESTORE DATABASE … PAGE = '1:57'`) plus log backups, without restoring the whole database.
- `REPAIR_ALLOW_DATA_LOSS` is the last resort, not the first step: it does exactly what it says.
- Availability groups can **automatically repair** some corrupt pages from a replica.

## 6. tempdb

tempdb holds temporary tables, sorts, hashes and row versions, and is recreated at every restart. Practice: put it on fast storage; **multiple equal-sized data files** (one per logical core up to eight, then add in fours only if contention remains; Setup does this by default since SQL Server 2016) to reduce allocation-page contention; size it up front.

::: remember Full, Diff, Logs, Tail
**F-D-L-T**: restore the last Full, the latest Diff, every Log in order, and the Tail if you can get it. Then recover once.
:::

```flashcards
SQL Server page size? | 8 KB (extents of 8 pages = 64 KB).
What is write-ahead logging? | Log records are hardened before the data page is written.
First query when the log keeps growing? | SELECT log_reuse_wait_desc FROM sys.databases.
Most common log_reuse_wait? | LOG_BACKUP: FULL recovery without log backups.
Restore order? | Full, latest differential, all logs in order, tail-log; RECOVERY at the end.
Clause for point-in-time restore? | WITH STOPAT = '<time>'.
What proves a backup works? | A real test restore (VERIFYONLY only checks readability).
Fix a few corrupt pages? | Page restore plus log backups.
tempdb data files guidance? | Equal-sized files, one per core up to eight.
```

## References

- Microsoft Learn, *SQL Server transaction log architecture and management guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-log-architecture-and-management-guide)
- Microsoft Learn, *Recovery models (SQL Server)*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/recovery-models-sql-server)
- Microsoft Learn, *Restore a SQL Server database to a point in time (full recovery model)*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/restore-a-sql-server-database-to-a-point-in-time-full-recovery-model)
- Microsoft Learn, *Restore pages (SQL Server)*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/restore-pages-sql-server)
- Microsoft Learn, *tempdb database*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/databases/tempdb-database)
- Mohan, C. et al. (1992). *ARIES: A Transaction Recovery Method Supporting Fine-Granularity Locking and Partial Rollbacks Using Write-Ahead Logging.* ACM TODS 17(1). [doi:10.1145/128765.128770](https://doi.org/10.1145/128765.128770)
