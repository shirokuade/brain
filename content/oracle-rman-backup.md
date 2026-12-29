---
title: Oracle backup and recovery with RMAN
group: erp
summary: How Oracle databases are backed up and restored. RMAN full and incremental backups, archived redo, block change tracking, NetBackup integration, and why Data Guard is not a backup.
order: 7
tags: oracle, rman, backup, recovery, archivelog, incremental, block change tracking, netbackup, fra, rpo, rto, pitr
links: oracle-database-rac, oracle-data-guard, netbackup-backup, bcp-dr-fundamentals, sap-infrastructure, storage-fundamentals
---

The SAP ERP databases I ran on Oracle ([[project-erp-migration]]) were protected two ways: [[oracle-data-guard|Data Guard]] for site failure, and **RMAN** backups to [[netbackup-backup|NetBackup]] for everything else. This page explains the RMAN side.

::: remember Data Guard is not a backup
A standby faithfully replays every change, **including a dropped table or a corrupting batch job**. Only a backup (or flashback) lets you go back in time. You need both.
:::

## The building blocks

```mermaid
flowchart LR
  DB[(Oracle DB)] -- redo --> ARC[Archived redo logs]
  DB -- RMAN level 0 / level 1 --> BK[Backup sets]
  ARC -- RMAN archivelog backup --> BK
  BK -- SBT / MML --> NBU[NetBackup media server<br/>disk / dedupe / tape]
  BCT[Block change tracking file] -. speeds up .-> BK
```

| Concept | What it is |
|---|---|
| **ARCHIVELOG mode** | Every filled redo log is archived, enabling point-in-time recovery. Mandatory for production |
| **Level 0** | Full baseline of all used blocks |
| **Level 1 incremental** | Only blocks changed since the last level 0 (cumulative) or last level 0/1 (differential) |
| **Block change tracking** | A file that records changed blocks so incrementals don't scan the whole database |
| **Fast Recovery Area (FRA)** | Local disk area for archived logs, flashback logs and recent backups |
| **SBT / MML** | The tape API that lets RMAN stream to NetBackup (or another backup product) |
| **Catalog** | Optional separate database holding RMAN metadata history |

## A typical schedule (typical practice)

| When | What |
|---|---|
| Weekly (weekend) | Level 0 to NetBackup |
| Daily | Level 1 incremental |
| Every 15–60 min | Archived redo backup (this sets the RPO when no standby is available) |
| Weekly | `RESTORE ... VALIDATE` to prove backups are readable |
| Quarterly | Full restore test to a separate host, timed against the RTO |

## Recovery scenarios

| Problem | Fix |
|---|---|
| Lost datafile | `RESTORE DATAFILE n; RECOVER DATAFILE n;` while the rest stays open |
| Logical error (bad batch at 10:05) | Point-in-time recovery to 10:04, or Flashback Database / Flashback Table if enabled |
| Block corruption | `RECOVER ... BLOCK` (block media recovery), or automatic repair from an Active Data Guard standby |
| Whole site lost | Fail over to the Data Guard standby; backups are the second line |

::: tip Interview angle
"How did you prove you could restore?" is the question behind every backup question. The answer is regular restore tests with measured duration, not the green checkmark in the backup console.
:::

```flashcards
Why is Data Guard not a backup? | It replicates logical errors too; it can't go back in time.
Level 0 vs level 1? | Level 0 is the full baseline; level 1 contains changed blocks only.
What does block change tracking do? | Records changed blocks so incrementals skip scanning the database.
What sets RPO without a standby? | How often archived redo logs are backed up off the host.
How does RMAN send backups to NetBackup? | Through the SBT media management interface.
```

## References

- Oracle, *Database Backup and Recovery User's Guide* (19c): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
- Oracle, *Maximum Availability Architecture*: [oracle.com](https://www.oracle.com/database/technologies/high-availability/maa.html)
- NetBackup documentation (Cohesity): [docs.cohesity.com](https://docs.cohesity.com/docs/netbackup/11.2/18716246-172770690-0)
