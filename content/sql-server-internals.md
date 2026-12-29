---
title: SQL Server deep dive 1: storage engine, transaction log, backup and restore
group: infra
summary: How SQL Server stores data and survives a crash, why the log keeps growing, a backup plan with its worst case, a restore worked out file by file, and what to do when a page is damaged.
order: 9.1
tags: sql server, pages, extents, buffer pool, checkpoint, write-ahead logging, transaction log, vlf, log reuse wait, recovery model, full backup, differential, log backup, tail-log, point-in-time restore, stopat, checkdb, corruption, tempdb, backup compression, checksum
links: sql-server, sql-server-ha-performance, oracle-rman-backup, netbackup-backup, storage-fundamentals, bcp-dr-fundamentals
---

*Part 1 of the [[sql-server|SQL Server chapter]]. Next: [[sql-server-ha-performance|availability and performance]].*

I administered SQL Server in production, with patching, performance tuning, backup and restore. This page is what stands behind those words. If you know Oracle, compare it with [[oracle-rman-backup]]: the ideas are the same and the names are different.



## 1. Pages and memory

Data is stored in **pages of 8 KB**. Eight pages form an **extent** of 64 KB. That is why Windows volumes for data files are formatted with 64 KB units.

SQL Server never changes a page on disk directly. It reads the page into memory (the **buffer pool**), changes it there, and writes it back later. A changed page that is not yet on disk is called *dirty*. A **checkpoint** writes dirty pages regularly, for new databases with a target of 60 seconds.

What happens if the power fails before that? The log saves you.

## 2. The log comes first

Before SQL Server confirms a commit, the description of the change must be on disk in the **transaction log**. After a crash, it reads the log and does three things:

1. **Analysis:** what was in progress?
2. **Redo:** repeat everything that was in the log and not in the data files.
3. **Undo:** remove what was never committed.

This method is called ARIES, was published in 1992, and is used in many databases.

It explains an old surprise: somebody cancels an update that ran for three hours, or restarts the server "to make it stop". The undo then also takes hours. Since SQL Server 2019, **Accelerated Database Recovery** can be enabled, and makes undo nearly immediate.

## 3. Why does the log grow?

The log is a ring divided into pieces. A piece can be used again when nobody needs it. If the log grows, *somebody still needs it*. Ask who:

```sql
SELECT name, recovery_model_desc, log_reuse_wait_desc FROM sys.databases;
```

| Answer | Meaning | Do this |
|---|---|---|
| `LOG_BACKUP` | No log backup was made | Make one, repair the schedule |
| `ACTIVE_TRANSACTION` | A transaction is open for a long time | Find it: `DBCC OPENTRAN` |
| `AVAILABILITY_REPLICA` | A copy has not received everything | Network or the other server |
| `REPLICATION` | A reader of changes stands still | Check the reader's job |

**Do not shrink the log every night.** It grows again the next day, and during each growth all writes wait. Give it the size it needs, with fixed growth steps.

## 4. A backup plan and its worst case

| Recovery model | Log backups | Back to any minute? |
|---|---|---|
| **Full** | Necessary | Yes |
| **Bulk-logged** | Necessary | Not within a bulk load |
| **Simple** | Not possible | No, only to the last backup |

A plan: full on Sunday, differential every night, log every 15 minutes.

```sql
BACKUP DATABASE Finance TO DISK = N'\\backup\sql\Finance_full.bak'
  WITH COMPRESSION, CHECKSUM;
BACKUP DATABASE Finance TO DISK = N'\\backup\sql\Finance_diff.bak'
  WITH DIFFERENTIAL, COMPRESSION, CHECKSUM;
BACKUP LOG Finance TO DISK = N'\\backup\sql\Finance_log_1015.trn'
  WITH COMPRESSION, CHECKSUM;
```

The **worst loss** is 15 minutes plus the duration of the log backup, *if the files are stored on another machine*. If they are on the same storage, the worst loss is everything.

**How long does the restore take?** Invented numbers: 800 GB at 400 MB/s need 33 minutes. The differential of 80 GB needs about 3 minutes. Up to 95 log files with about 20 seconds each need 32 minutes. Together about **70 minutes**, before anybody has checked anything. The third number surprises people. If it is too long, make a differential also at noon: then at most 47 logs, and 16 minutes.

## 5. A restore, file by file

At **10:42**, somebody deletes invoices. At 11:00, you are called. The users work on, so you restore **a copy next to the original**.

```sql
-- 1. A normal log backup, so that everything until now is in files
BACKUP LOG Finance TO DISK = N'\\backup\sql\Finance_log_1102.trn' WITH CHECKSUM;

-- 2. Last full backup, new name, new files
RESTORE DATABASE Finance_Copy FROM DISK = N'\\backup\sql\Finance_full.bak'
  WITH MOVE 'Finance' TO 'E:\data\Finance_Copy.mdf',
       MOVE 'Finance_log' TO 'F:\log\Finance_Copy.ldf', NORECOVERY;

-- 3. Last night's differential (01:00)
RESTORE DATABASE Finance_Copy FROM DISK = N'\\backup\sql\Finance_diff.bak' WITH NORECOVERY;

-- 4. EVERY log since 01:00 in order: 01:15, 01:30 ... 10:30
RESTORE LOG Finance_Copy FROM DISK = N'\\backup\sql\Finance_log_0115.trn' WITH NORECOVERY;
-- ... 36 more files ...

-- 5. The log that contains 10:42, stop one second earlier
RESTORE LOG Finance_Copy FROM DISK = N'\\backup\sql\Finance_log_1045.trn'
  WITH STOPAT = '2026-03-10T10:41:59', RECOVERY;
```

One full, one differential and 39 logs. If one log is missing in the middle, you end at the gap.

Then copy the deleted rows back, together with the owner of the application. Work done after 10:42 is not lost.

**Two different log backups.** Here the original stays in use, so step 1 is a normal backup. If you *replace* the original, take it `WITH NORECOVERY`. This closes the database for users, and nothing can be written that would be lost. Mixing up these two takes production offline.

::: remember Full, last diff, every log
One **full**. Only the **last** differential. **Every** log in order. `NORECOVERY` until the last file.
:::

## 6. Damaged pages

Disks and controllers can return wrong data. SQL Server writes a checksum on each page and notices it when reading.

- Run `DBCC CHECKDB` regularly. If the night is too short, run it on a **restored copy**. Then you test the backup at the same time.
- Errors **823, 824 and 825** need an alarm. 825 is the interesting one: reading failed and worked on the second attempt. It is an early warning for the storage ([[storage-fundamentals]]).
- A few damaged pages can be restored alone, from the backup and the logs.
- `REPAIR_ALLOW_DATA_LOSS` does what its name says. It is for the case that no backup exists.

**First rule:** do not detach the database and do not restart in the hope that it helps. A detached damaged database may not attach again.

## 7. tempdb

All sorting, temporary tables and row versions of *all* databases share **tempdb**. It is created anew at each start. Use several files of **equal size**, one per core up to eight, on fast storage. One bad report can fill it for everybody. SQL Server 2025 can limit how much space a group of users takes.

```flashcards
Page and extent size? | 8 KB, and 64 KB for eight pages.
What must be on disk before a commit is confirmed? | The log record.
Three phases after a crash? | Analysis, redo, undo.
First query when the log grows? | log_reuse_wait_desc from sys.databases.
What does NORECOVERY do on a log backup of production? | It takes the database out of use. Only for replacing it.
What is error 825? | A read that worked only after a retry: early warning of storage problems.
Why run CHECKDB on a restored copy? | It saves production time and tests the backup.
```

## References

- Microsoft, *Transaction log architecture and management*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-transaction-log-architecture-and-management-guide)
- Microsoft, *Restore to a point in time*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/restore-a-sql-server-database-to-a-point-in-time-full-recovery-model)
- Microsoft, *Restore pages*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/backup-restore/restore-pages-sql-server)
- Microsoft, *What's new in SQL Server 2025*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/sql-server/what-s-new-in-sql-server-2025)
- Mohan, C. et al. (1992), *ARIES*, ACM TODS 17(1): [doi.org](https://doi.org/10.1145/128765.128770)
