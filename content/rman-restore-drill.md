---
title: RMAN deep dive: a restore drill on an empty server
group: erp
summary: Rebuild a 6 TB Oracle database on a server that has never seen it, with a stopwatch. Four things you need outside the database, the commands in order, three dangers of testing beside production, getting one table back, corrupt blocks, a report with honest numbers, and seven interview questions.
order: 7.1
tags: rman, oracle, restore, recovery, dbid, controlfile, autobackup, new host, duplicate, recover table, block recovery, corruption, tde, resetlogs, drill, recovery time, interview questions
links: oracle-rman-backup, netbackup-operations, oracle-data-guard, data-guard-operations, bcp-dr-fundamentals, dr-test-playbook, dr-patterns-ransomware, sap-daily-operation, oracle-database-rac, risk-management
---

*A deep dive that continues [[oracle-rman-backup|Oracle backup and recovery with RMAN]].*

The overview explains how backups work and how to calculate a restore. This page practises the real thing: the server is gone, a new one is empty, and somebody with a stopwatch stands beside you. The database, times and events are **invented**. The procedure follows Oracle's documentation. This page isn't about a project of mine.

**The setting.** A database of 6 TB, 150 GB of redo a day, and backups in NetBackup. The business has been promised recovery within 8 hours.

## 1. What you need before you need it

RMAN can restore nearly everything. But it must first know *which* database it's looking for, and be able to read the backup. Four things have to be stored **outside** the database and outside its server:

| Thing | Why | Where |
|---|---|---|
| **DBID** | The number of the database. Without a catalogue, RMAN finds its files by it | In the recovery document, printed |
| **Keystore with password** | If the database is encrypted, a backup without the key is noise | In a vault, *not* in the same backup |
| **NetBackup access** | The new server must be allowed to read backups of the old one | Tested, with the exact host name |
| **Software and patch level** | The same Oracle version, down to the patch | An image or a list |

```sql
SELECT dbid, name FROM v$database;      -- write it down today
```

The third item stops most drills. NetBackup by default gives a client only its *own* backups. The permission for a redirected restore is set on the NetBackup server, and at three in the morning, its administrator is asleep ([[netbackup-operations]]).

## 2. The order: from small to large

```mermaid
flowchart LR
  A[Parameter<br/>file] --> B[Control<br/>file]
  B --> C[Data<br/>files]
  C --> D[Replay<br/>the logs]
  D --> E[Open with<br/>RESETLOGS]
```

Each stage makes the next one possible. The parameter file says how to start an instance. The control file knows which data files and backups exist. Only then can RMAN restore the data.

```text
rman target / nocatalog

SET DBID 1340752057;
STARTUP NOMOUNT;                        # starts with a dummy file

RUN {
  ALLOCATE CHANNEL c1 DEVICE TYPE sbt PARMS '...';
  RESTORE SPFILE TO PFILE '/tmp/initdrill.ora' FROM AUTOBACKUP;
}
SHUTDOWN ABORT;
```

**Now stop and edit** this parameter file, before anything else. Memory, paths, the number of processors, and above all the three points in the next section. Then:

```text
STARTUP NOMOUNT PFILE='/tmp/initdrill.ora';
RUN {
  ALLOCATE CHANNEL c1 DEVICE TYPE sbt PARMS '...';
  RESTORE CONTROLFILE FROM AUTOBACKUP;
}
ALTER DATABASE MOUNT;

RUN {
  ALLOCATE CHANNEL c1 DEVICE TYPE sbt PARMS '...';
  ALLOCATE CHANNEL c2 DEVICE TYPE sbt PARMS '...';
  SET UNTIL TIME "TO_DATE('2026-12-05 06:00','YYYY-MM-DD HH24:MI')";
  SET NEWNAME FOR DATABASE TO '+DRILL';
  RESTORE DATABASE;
  SWITCH DATAFILE ALL;
  RECOVER DATABASE;
}
```

Look at the names of the online redo logs too (`SELECT member FROM v$logfile;`). They still point to the paths of the old server. Rename them **before** the last command:

```text
ALTER DATABASE OPEN RESETLOGS;
```

## 3. Three dangers of practising beside production

A drill on a new server is safe only if the copy doesn't know that it's a copy *and* can't act like the original.

**The shared recovery area.** If the copy has the same database name and sees the same recovery area, RMAN takes it for production and [deletes flashback logs there](https://docs.oracle.com/en/database/oracle/oracle-database/21/bradv/rman-recovery-advanced.html). Set another `DB_RECOVERY_FILE_DEST` or another `DB_UNIQUE_NAME` first.

**The shared catalogue.** The copy has the same DBID as the original. Oracle's documentation says clearly: never connect the test database to the **production recovery catalogue**. After `RESETLOGS`, it would register a new history there, and the paths of production would be replaced. This is why it says `nocatalog` above.

**The busy copy.** After opening, a restored database continues to live. Its jobs start and send invoices, its links lead to the *real* neighbouring systems, and its queues are delivered. So:

- Set `job_queue_processes=0` in the edited parameter file.
- Put the server into a network that can't reach production.
- For SAP, stop the background processing before the first start ([[sap-daily-operation]]).

::: remember Number, key, access, isolation
Before the drill: the **number** of the database, the **key**, the **access** to the backup. Before opening: the **isolation** of the copy.
:::

## 4. The stopwatch

| Clock | What happened | Planned | Real |
|---|---|---|---|
| 08:00 | Start: "the server is gone" | | |
| 08:40 | NetBackup refuses. The permission is missing | 0:10 | 0:40 |
| 09:10 | Parameter file and control file are there | 0:20 | 0:30 |
| 15:50 | Data files restored | 4:10 | 6:40 |
| 16:40 | Two days of redo replayed | 0:50 | 0:50 |
| 17:25 | Opened, checked, first report runs | 0:30 | 0:45 |
| | **Total** | **6:00** | **9:25** |

The promise was 8 hours. The drill **failed**, and it's worth more than ten green backup reports.

Look for the largest difference: 6 TB were planned with 400 MB/s, which is 4 hours and 10 minutes. The backup system delivered 250, so it took 6 hours and 40 minutes. Backups had always run at 400, and nobody had measured the *reading*. Deduplicated storage has to put the data together again from many places.

What can be done about it?

| Measure | Saves | Costs |
|---|---|---|
| Set the permission beforehand and write it down | 0:30 | Nothing |
| Four channels instead of two, if disks and network allow it | Measure it | A test |
| Keep the newest full backup on fast disk without deduplication | Up to 2:30 | Storage |
| A standby database | Nearly everything, if a *server* is lost | Licences, a second server |
| Promise 12 hours | Nothing | An honest conversation |

The last line isn't a joke. If the business can live with 12 hours, it's the cheapest solution. If it can't, there's now a number with which the money can be requested ([[bcp-dr-fundamentals]]).

## 5. Is it really the right data?

"The database is open" is only half of the result. Check from the inside out:

```text
RMAN> VALIDATE DATABASE CHECK LOGICAL;
SQL>  SELECT * FROM v$database_block_corruption;
SQL>  SELECT status, COUNT(*) FROM v$datafile GROUP BY status;
```

Then ask the business a question whose answer you know from before: "How many invoices had been posted on 5 December by 06:00, and what was the sum of the last one?" Someone from finance compares it. That is the proof that belongs in the report.

## 6. Smaller accidents

A full restore is rare. These two occur more often.

### One table, yesterday at 10:04

Since version 12c, RMAN can bring back [a single table](https://docs.oracle.com/en/database/oracle/oracle-database/21/bradv/rman-recovering-tables-partitions.html) without stopping production:

```text
RECOVER TABLE hr.salaries
  UNTIL TIME "TO_DATE('2026-12-08 10:04','YYYY-MM-DD HH24:MI')"
  AUXILIARY DESTINATION '/u02/aux'
  REMAP TABLE hr.salaries:salaries_restored;
```

RMAN builds a small auxiliary database out of the backups, winds it forward to 10:04, exports the table and imports it under a new name. You then compare the two and copy back what is missing.

Four conditions to know beforehand: the database runs in ARCHIVELOG mode, there's room for the auxiliary database (SYSTEM, SYSAUX, undo *and the table's whole tablespace*), it doesn't work on a standby, and with a new name, named constraints and indexes don't come along. If the table is in a tablespace of 2 TB, "just one table" takes hours.

Before that, try the faster ways: `FLASHBACK TABLE ... TO BEFORE DROP` for a dropped table, and a query `AS OF TIMESTAMP` for changes from a short time ago.

### ORA-01578: a corrupt block

```text
RMAN> RECOVER CORRUPTION LIST;
```

This repairs [every block listed as corrupt](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/rman-block-media-recovery.html), while the rest of the database keeps working. It needs a full or level 0 backup, and all the archived logs since then. With Active Data Guard, the primary can fetch a good copy from the standby by itself. Users often notice nothing.

But read the alert log anyway. A block doesn't become corrupt for no reason. Several in a week point to a disk, a controller, a cable or a driver. The repair removes the symptom ([[san-troubleshooting]]).

## 7. `DUPLICATE`: when the copy should stay

For a test system that lives on, `RESTORE` is the wrong tool, since the copy keeps the DBID. `DUPLICATE` does the steps from section 2 by itself and gives the copy **its own number**:

```text
RMAN> CONNECT CATALOG rco@catdb
RMAN> CONNECT AUXILIARY sys@testdb
RMAN> DUPLICATE DATABASE 'PROD' TO 'TESTDB';
```

A warning about the option `NOFILENAMECHECK`: it switches off the check of whether files are already in use. It's right if the copy is on *another* server with the same paths. On the **same** server, it [can overwrite production's files](https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/DUPLICATE.html).

And remember that a copy of production contains real salaries and real customers. If developers use it, the data must be made unrecognisable first.

**Which one for a drill?** `DUPLICATE` is comfortable, but it often needs the catalogue. In a real disaster, that may be gone too. So practise the hard way at least once a year.

## 8. The report on one page

```text
Restore drill PROD, 5 December 2026

Result        Database restored and checked by finance. Target missed.
Recovery time 9 h 25 min          (promised: 8 h)
Data as of    06:00, as planned
Found         1. NetBackup permission for the new server was missing
              2. Restore reads 250 MB/s, not 400
              3. Document named an old patch level
Actions       1. Done on the same day
              2. Newest full backup on fast disk: decision by 15 January
              3. Document corrected; second person repeats it in March
Done by       Someone who has NOT written the document
```

The last line is the most important rule for a drill. Whoever wrote the document fills its gaps from memory, without noticing.

::: gap Interview the copy of me
- ✏️ Did we ever restore an ERP database completely on another server, and how long did it take?
- ✏️ Who had the keys and passwords, and were they stored outside the data centre?
- What went wrong in a restore that I was part of?
:::

## Seven interview questions

**1. The server is lost and there's no recovery catalogue. How do you begin?**
With the DBID and the automatic backup of the control file. I start an instance without a database, restore the parameter file, then the control file, mount, restore, recover and open with `RESETLOGS`. If the DBID isn't written down, it can be found in the names of the backup files or in old RMAN logs.

**2. What's the difference between `RESTORE` and `DUPLICATE`?**
`RESTORE` brings back the same database with the same DBID. `DUPLICATE` creates a new one with its own. For a disaster I use the first, for a test system the second.

**3. How do you test a restore without endangering production?**
On another server, in a separate network, without the production catalogue, with another recovery area and with jobs switched off before opening.

**4. The backup reports have been green for two years. Is that enough?**
No. Green means that something was written. I want to see `RESTORE VALIDATE` every month and a complete restore with a stopwatch at least once a year, plus a check by the business.

**5. Someone deleted rows from a table an hour ago. What do you do?**
First a query `AS OF TIMESTAMP`, because undo often still contains the old rows. If not, `RECOVER TABLE` to the minute before under a new name. I wouldn't turn the entire database back, since everyone else's work would be lost too.

**6. Why was the restore slower than the backup?**
Common reasons are reading from deduplicated storage, fewer channels, a slower network to the new server and slower target disks. I'd find out which with a test: read only (`VALIDATE`), and then write.

**7. We have Data Guard. Why do we still need backups?**
Because the standby repeats every mistake within seconds, and because it can be encrypted by the same attacker. The standby shortens the downtime. The backup brings back the past.

```flashcards
Four things to keep outside the database? | DBID, keystore with password, access to the backup system, software and patch level.
Order of a full restore? | Parameter file, control file, data files, redo, open with RESETLOGS.
Why no production catalogue in a drill? | The copy has the same DBID and would overwrite production's entries.
What does DUPLICATE give the copy that RESTORE doesn't? | Its own DBID.
Danger of a shared recovery area? | RMAN takes the copy for production and deletes flashback logs.
How does RECOVER TABLE work? | It builds a small auxiliary database, winds it forward and exports the table.
What does block recovery need? | A full or level 0 backup and the archived logs since then.
Who should carry out the drill? | Someone who didn't write the document.
```

## References

- Oracle, *Performing RMAN Recovery: Advanced Scenarios*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/21/bradv/rman-recovery-advanced.html)
- Oracle, *Recovering Tables and Table Partitions*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/21/bradv/rman-recovering-tables-partitions.html)
- Oracle, *Performing Block Media Recovery*, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/rman-block-media-recovery.html)
- Oracle, *DUPLICATE*, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/rcmrf/DUPLICATE.html)

*Checked in December 2026.*
