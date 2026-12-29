---
title: Data Guard deep dive 2: building a standby step by step
group: erp
summary: A complete worked example for Oracle 19c, from a normal database to the first exchange of roles. Each command with its reason, the mistakes that cost an evening, and how the same steps become a data center migration.
order: 5.2
tags: data guard, rman duplicate, from active database, dgmgrl, broker, tnsnames, listener, force logging, flashback, standby redo logs, switchover, validate
links: oracle-data-guard, data-guard-internals, data-guard-design, data-guard-operations, oracle-rman-backup, project-erp-migration, data-center-migration-playbook
---

*Part 2 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-internals|how redo moves]]. Next: [[data-guard-design|design and sizing]].*

::: evidence What is mine and what is typical
My part was designing the infrastructure for the ERP recovery and primary sites, with Data Guard as one of the technologies. The commands here follow **Oracle's documentation** and are written as a teaching example. They are not our runbook.
:::

::: gap Interview the copy of me
- On the ERP migration, was the target standby seeded over the network or from a backup? How long did the initial copy take?
- How long was the actual switchover window, including SAP checks?
- Did applications use role-based services, or was DNS changed at cutover?
:::

## The example

| | Site A | Site B |
|---|---|---|
| Server | `dbhost-a` | `dbhost-b` |
| `DB_NAME` | `PRD` | `PRD` |
| `DB_UNIQUE_NAME` | `PRD_A` | `PRD_B` |

::: remember Same name, own name
It is *one* database (`DB_NAME`) with *two* copies (`DB_UNIQUE_NAME`). Name the copies after the **place** and never after the role. A server called `PRD_STANDBY` that is primary since last night has already caused many accidents.
:::

## Step 1: prepare the primary

```sql
SELECT log_mode, force_logging, flashback_on FROM v$database;

ALTER DATABASE FORCE LOGGING;                       -- nothing may bypass redo
ALTER SYSTEM SET db_recovery_file_dest_size = 500G;
ALTER SYSTEM SET db_recovery_file_dest = '/u02/fra';
ALTER DATABASE FLASHBACK ON;                        -- return quickly after a failover
ALTER SYSTEM SET standby_file_management = AUTO;    -- new files appear on both sides

-- 3 online groups of 2 GB, so 4 standby groups of the same size
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 11 ('/u01/oradata/PRD/srl11.log') SIZE 2G;
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 12 ('/u01/oradata/PRD/srl12.log') SIZE 2G;
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 13 ('/u01/oradata/PRD/srl13.log') SIZE 2G;
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 14 ('/u01/oradata/PRD/srl14.log') SIZE 2G;
```

The database must already run in `ARCHIVELOG` mode. If the first line says `NOARCHIVELOG`, change it in a maintenance window, because it needs a restart.

**What if a line is forgotten?** Without `FORCE LOGGING`, you notice after the failover, when a report fails. Without `FLASHBACK`, returning takes a day instead of minutes. Without `standby_file_management`, applying stops on the day when someone adds a data file.

From 21c, the broker command `PREPARE DATABASE FOR DATA GUARD` does most of this. Knowing the single steps is still useful, because you must be able to check them.

## Step 2: let them find each other

In `tnsnames.ora` on **both** servers:

```text
PRD_A = (DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=dbhost-a)(PORT=1521))(CONNECT_DATA=(SERVICE_NAME=PRD_A)))
PRD_B = (DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=dbhost-b)(PORT=1521))(CONNECT_DATA=(SERVICE_NAME=PRD_B)))
```

In `listener.ora` on `dbhost-b`, and the same with `PRD_A` on the other side:

```text
SID_LIST_LISTENER = (SID_LIST =
  (SID_DESC=(GLOBAL_DBNAME=PRD_B)       (ORACLE_HOME=/u01/app/oracle/product/19c)(SID_NAME=PRD))
  (SID_DESC=(GLOBAL_DBNAME=PRD_B_DGMGRL)(ORACLE_HOME=/u01/app/oracle/product/19c)(SID_NAME=PRD)))
```

Normally, a database introduces itself to the listener. A database that is not yet running cannot. The first entry is needed for copying. The second allows the broker to restart the database during a role change, if no cluster software does it.

Test **in both directions** before you continue: `sqlplus sys@PRD_B as sysdba` from A, and `sys@PRD_A` from B. A firewall that is open in one direction only will be discovered here or on the night of the failover.

## Step 3: an empty instance

```bash
scp dbhost-a:$ORACLE_HOME/dbs/orapwPRD $ORACLE_HOME/dbs/     # same password file
echo "db_name=PRD" > /tmp/init.ora
mkdir -p /u01/oradata/PRD /u02/fra /u01/app/oracle/admin/PRD/adump
echo "startup nomount pfile='/tmp/init.ora'" | sqlplus / as sysdba
```

## Step 4: copy while users work

```text
$ rman TARGET sys@PRD_A AUXILIARY sys@PRD_B

RMAN> DUPLICATE TARGET DATABASE FOR STANDBY FROM ACTIVE DATABASE
        DORECOVER
        SPFILE
          SET db_unique_name='PRD_B'
          SET fal_server='PRD_A'
        NOFILENAMECHECK;
```

`NOFILENAMECHECK` allows equal paths on both servers. **Never use it if source and target are the same server**, since it would overwrite the original files.

**How long?** 10 TB over a line of 10 Gbit/s with 70% usable: 10,000 GB ÷ 0.875 GB/s ≈ **3.2 hours**. Over 1 Gbit/s, it is 32 hours. Limit the speed in working hours, or restore from a backup that is already at the other site. Data Guard then closes the difference.

## Step 5: give the wheel to the broker

```sql
ALTER SYSTEM SET dg_broker_start = TRUE;   -- on both
```

```text
$ dgmgrl sys@PRD_A
DGMGRL> CREATE CONFIGURATION 'PRD_DG' AS PRIMARY DATABASE IS 'PRD_A' CONNECT IDENTIFIER IS PRD_A;
DGMGRL> ADD DATABASE 'PRD_B' AS CONNECT IDENTIFIER IS PRD_B MAINTAINED AS PHYSICAL;
DGMGRL> ENABLE CONFIGURATION;
DGMGRL> SHOW CONFIGURATION;
```

Wait for `SUCCESS`. From now on, change Data Guard settings **only** through the broker. A change by hand creates two truths, and you will learn about it during a role change.

## Step 6: decide about waiting

```text
DGMGRL> EDIT DATABASE 'PRD_A' SET PROPERTY LogXptMode='FASTSYNC';
DGMGRL> EDIT DATABASE 'PRD_B' SET PROPERTY LogXptMode='FASTSYNC';
DGMGRL> EDIT CONFIGURATION SET PROTECTION MODE AS MaxAvailability;
```

Set it on both sides, or the protection disappears after the first exchange of roles. For long distances, leave `ASYNC` and the default mode ([[data-guard-design]]).

## Step 7: check before you trust

```text
DGMGRL> VALIDATE DATABASE 'PRD_B';
DGMGRL> VALIDATE NETWORK CONFIGURATION FOR ALL;
DGMGRL> SHOW DATABASE 'PRD_B';
```

Read the whole answer and not only "Ready for Switchover: Yes". Below that line stand the quiet warnings: flashback switched off, logs of different size, missing groups.

Then make your own test. Insert a row on A, and look for it on B.

## Step 8: change roles, and return

```text
DGMGRL> SWITCHOVER TO 'PRD_B';
DGMGRL> SWITCHOVER TO 'PRD_A';
```

A new standby is finished only when you have been there **and back**. The way back uses the settings of the other side, which nobody has tested yet.

How do users follow? Let them connect to a **service** that starts only where the database is primary:

```bash
srvctl add service -db PRD_A -service PRD_APP -role PRIMARY
srvctl add service -db PRD_B -service PRD_APP -role PRIMARY
```

(This needs Oracle Restart or a cluster.) The connection text contains both servers. If applications use a fixed server name, changing the database takes a minute, and changing forty configuration files takes the night.

## The same steps as a migration

| When | Step |
|---|---|
| Weeks before | 1 to 7, with the standby in the **new** data center |
| Rehearsal | Open it as a snapshot standby and test the application |
| The night | Step 8, only one way |
| Afterwards | The old site follows as standby. The way back stays open |
| Weeks later | Remove the old site, *after* building a new recovery site |

The last line is easily forgotten. When the old data center is switched off, the new one has no protection ([[data-center-migration-playbook]]).

```flashcards
Which name is equal on both sides, DB_NAME or DB_UNIQUE_NAME? | DB_NAME.
Why is a static listener entry needed at the standby? | A database that isn't running can't register itself.
When is NOFILENAMECHECK dangerous? | When source and target are on the same server.
10 TB over 10 Gbit/s at 70%: copying time? | About 3.2 hours.
Why set the transport mode on both databases? | After a role change, the other one is the sender.
When is a new standby really finished? | After a switchover there and back.
How do applications follow the primary? | Through a service that runs only in the primary role.
```

## References

- Oracle, *Creating a physical standby database*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/23/sbydb/creating-oracle-data-guard-physical-standby.html)
- Oracle, *Data Guard broker concepts* (validate and prepare commands): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/23/dgbkr/oracle-data-guard-broker-concepts.html)
- Oracle, *Backup and Recovery User's Guide*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
