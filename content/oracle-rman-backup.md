---
title: Oracle backup and recovery with RMAN
group: erp
summary: How Oracle databases are backed up and, more importantly, restored. Redo and archive logs, incremental backups, the arithmetic of a restore, working commands for five failures, and why a standby is not a backup.
order: 7
tags: oracle, rman, backup, recovery, archivelog, incremental, block change tracking, netbackup, fra, rpo, rto, pitr
links: rman-restore-drill, oracle-database-rac, oracle-data-guard, netbackup-backup, bcp-dr-fundamentals, sap-infrastructure, storage-fundamentals
---

*This page is the overview. A deep dive follows: [[rman-restore-drill|a restore drill on an empty server]].*

Nobody needs a backup. People need a **restore**, usually at a bad moment and with a manager watching. Everything on this page is arranged around that sentence.

Oracle databases were at the centre of the ERP platform that I helped to move ([[project-erp-migration]]). Oracle Data Guard and Veritas NetBackup are both in my skill set ([[oracle-data-guard]], [[netbackup-backup]]).

::: gap Interview the copy of me
- ✏️ How were the ERP databases backed up: RMAN through NetBackup, storage snapshots, or both?
- ✏️ How long did the largest restore test take, and what was the target?
:::

## Two kinds of files make recovery possible

An Oracle database writes every change to the **redo log** before the data files. When a redo log fills, it is copied as an **archived log**, provided that the database runs in ARCHIVELOG mode. Production should always do so.

```mermaid
flowchart LR
  T[Transactions] --> R[Redo logs] --> A[Archived logs]
  T --> D[(Data files)]
  D -->|backup| B[Backup copy]
  A -->|backup| B
  B -->|1. restore the files| N[(Database as it was)]
  B -->|2. replay the logs| P[(Database at the<br/>moment you choose)]
  N --> P
```

**Restore** puts old files back. **Recover** replays the changes since then. The backup decides where you start. The logs decide how far you can go. If one archived log is missing, recovery stops there.

::: remember A standby is a mirror, not a memory
Data Guard repeats every change, including the wrong `DELETE`. It protects against losing a **site**. A backup protects against losing the **past**. You need both.
:::

## Incremental backups

| Level | Contains |
|---|---|
| **0** | All used blocks. The base for the rest |
| **1 differential** (default) | Blocks changed since the last level 1 or 0 |
| **1 cumulative** | Blocks changed since the last level 0. Larger, but a restore needs fewer pieces |

Without help, an incremental backup must read the entire database to find the changed blocks. **Block change tracking** keeps a small map of them. Both backups are small, but only one of them is quick. The feature needs Enterprise Edition.

```sql
ALTER DATABASE ENABLE BLOCK CHANGE TRACKING USING FILE '+DATA';
```

## The arithmetic of a restore

Take a 10 TB database, a backup system that delivers 400 MB/s, and 200 GB of redo per day.

| Task | Calculation | Time |
|---|---|---|
| Level 0 backup | 10,000,000 MB ÷ 400 | **6.9 hours** |
| Level 1 with tracking, 5% changed | 500,000 MB ÷ 400 | 21 minutes |
| Restore the files | the same as level 0 | 6.9 hours |
| Replay 3 days of redo at 200 MB/s | 600,000 MB ÷ 200 | 50 minutes |
| **Total recovery** | | **about 8 hours** |

If the business expects 4 hours, no schedule can meet it with this equipment. The options are more parallel streams and faster storage, a standby database, or storage snapshots. Do this sum before promising a recovery time ([[bcp-dr-fundamentals]]).

The **recovery point** has its own sum. If archived logs leave the server every 30 minutes, a destroyed server can cost up to 30 minutes of work, plus the redo not yet archived.

## A sound routine (typical practice)

```text
RMAN> CONFIGURE CONTROLFILE AUTOBACKUP ON;
RMAN> CONFIGURE RETENTION POLICY TO RECOVERY WINDOW OF 30 DAYS;

# weekly
RMAN> BACKUP INCREMENTAL LEVEL 0 DATABASE PLUS ARCHIVELOG;
# daily
RMAN> BACKUP INCREMENTAL LEVEL 1 DATABASE PLUS ARCHIVELOG;
# every 15 to 60 minutes
RMAN> BACKUP ARCHIVELOG ALL NOT BACKED UP 1 TIMES;

# prove it
RMAN> RESTORE DATABASE PREVIEW SUMMARY;
RMAN> RESTORE DATABASE VALIDATE;
```

`PREVIEW` lists which backups a restore would use. `VALIDATE` reads them from end to end without writing anything. Neither replaces a **full restore on another server** once a quarter, with a stopwatch.

With NetBackup, RMAN hands the data to NetBackup's library through the SBT interface. RMAN decides *what* to back up, and NetBackup decides *where* it goes and how long it stays. Keep the two retention settings consistent. Otherwise RMAN lists a backup that NetBackup has already deleted.

## Five failures, five answers

| Failure | Answer | Is the database available? |
|---|---|---|
| One ordinary data file lost | `ALTER DATABASE DATAFILE 7 OFFLINE;` then `RESTORE DATAFILE 7; RECOVER DATAFILE 7;` then online again | Yes, except that file |
| A few corrupt blocks | `RECOVER DATAFILE 7 BLOCK 1234;` | Yes |
| Table dropped by mistake | `FLASHBACK TABLE inv TO BEFORE DROP;` | Yes |
| Bad batch at 10:05 | Flashback Database, or point-in-time recovery to 10:04 | No, and work after 10:04 is lost |
| Whole server lost | Restore elsewhere, or fail over to the standby | No |

For the bad batch, the command matters less than the decision, because everyone else's work after 10:04 disappears too. A gentler way is to restore a *copy* to 10:04 beside production and bring back only the damaged tables. On that other server, with the database mounted:

```text
RUN {
  SET UNTIL TIME "TO_DATE('2026-03-01 10:04','YYYY-MM-DD HH24:MI')";
  RESTORE DATABASE;
  RECOVER DATABASE;
}
ALTER DATABASE OPEN RESETLOGS;
```

`RESETLOGS` starts a new history of the database. Take a fresh backup at once.

## What goes wrong in real life

| Problem | Prevention |
|---|---|
| Archive area fills up and the database *stops* | Alert at 80%, back up the logs often |
| Backups succeed, but the encryption key or password file is missing | Include the wallet, the password file and the parameter file, stored separately |
| A `NOLOGGING` load leaves gaps that recovery cannot fill | Force logging on production, or back up straight after the load |
| Restore is far slower than backup | Test it. Deduplicated storage is often faster to write than to read back |
| Ransomware reaches the backup server | A copy that cannot be changed, under separate accounts ([[dr-patterns-ransomware]]) |

```flashcards
Restore or recover? | Restore brings back files; recover replays redo on top of them.
Why must production run in ARCHIVELOG mode? | Without archived logs you can only return to the last consistent backup.
Why is Data Guard not a backup? | It repeats mistakes. Only a backup or flashback can go back in time.
What does block change tracking save? | Reading the whole database to find the changed blocks.
Time to restore 10 TB at 400 MB/s? | About 6.9 hours, before any redo is replayed.
PREVIEW or VALIDATE? | PREVIEW lists the backups needed; VALIDATE reads them completely.
What must follow OPEN RESETLOGS? | A new full backup.
What stops a database when the archive area fills? | It cannot archive redo, so it cannot reuse the logs, and changes hang.
```

## References

- Oracle, *Backup and Recovery User's Guide*, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
- Oracle, *Backup and Recovery Reference*, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/index.html)
- Oracle, *Database Licensing Information*, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dblic/Licensing-Information.html)
- Oracle, *Maximum Availability Architecture*: [oracle.com](https://www.oracle.com/database/technologies/high-availability/maa.html)
