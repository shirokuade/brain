---
title: Data Guard deep dive 2: building a standby step by step
group: erp
summary: A worked end-to-end example for Oracle 19c. Prepare the primary, configure Oracle Net, duplicate the standby from the live database with RMAN, create the Broker configuration, validate it, and run the first switchover. Real commands with an explanation of each.
order: 5.2
tags: data guard, rman duplicate, from active database, dgmgrl, broker, tnsnames, listener, force logging, flashback, standby redo logs, switchover, validate
links: oracle-data-guard, data-guard-internals, data-guard-design, data-guard-operations, oracle-rman-backup, project-erp-migration, data-center-migration-playbook
---

*Part 2 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-internals|how redo moves]]. Next: [[data-guard-design|design and sizing]].*

This is the build a DBA team performs when it creates a DR standby, or when it builds the **target** of a data-centre migration, as on the ERP move ([[project-erp-migration]]). The example uses Oracle 19c on Linux with file-system storage, one instance per site, and the Broker. Notes in each step explain what changes for RAC, ASM or SAP.

::: evidence What is mine and what is typical
My CV confirms I **designed the SAP ERP DR and primary sites** and worked with Oracle Data Guard / ADG. The commands below are the **standard procedure from Oracle's documentation**, written as a teaching example. They are not a copy of our runbook, which the DBA team executed.
:::

## The example

| | Primary | Standby |
|---|---|---|
| Host | `dbhost-a` (site A) | `dbhost-b` (site B) |
| `DB_NAME` | `PRD` | `PRD` (must be the same) |
| `DB_UNIQUE_NAME` | `PRD_A` | `PRD_B` (must differ) |
| Net alias | `PRD_A` | `PRD_B` |

::: remember Same name, unique name
Every database in a configuration shares one **DB_NAME** (it is the same database) and has its own **DB_UNIQUE_NAME** (it is a different copy). Name copies by **site**, not by role (`PRD_A`, not `PRD_PRIMARY`), because roles swap at every switchover.
:::

## Step 1. Prepare the primary

```sql
-- 1a. Production must be in ARCHIVELOG mode (it already is if it is backed up properly)
SELECT log_mode FROM v$database;

-- 1b. Make sure every change generates redo, so the standby never misses NOLOGGING work
ALTER DATABASE FORCE LOGGING;

-- 1c. Flashback Database: lets a failed-over old primary be reinstated instead of rebuilt
ALTER SYSTEM SET db_recovery_file_dest_size = 500G;
ALTER SYSTEM SET db_recovery_file_dest = '/u02/fra';
ALTER DATABASE FLASHBACK ON;

-- 1d. Data files added on the primary are created on the standby automatically
ALTER SYSTEM SET standby_file_management = AUTO;

-- 1e. Standby redo logs on the primary too (ready for its future standby role).
--     Same size as the online logs; one group more than the online groups.
SELECT thread#, group#, bytes/1024/1024 AS mb FROM v$log;   -- say 3 groups of 2 GB
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 11 ('/u01/oradata/PRD/srl11.log') SIZE 2G;
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 12 ('/u01/oradata/PRD/srl12.log') SIZE 2G;
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 13 ('/u01/oradata/PRD/srl13.log') SIZE 2G;
ALTER DATABASE ADD STANDBY LOGFILE THREAD 1 GROUP 14 ('/u01/oradata/PRD/srl14.log') SIZE 2G;
```

*Why each step:* force logging closes the NOLOGGING hole ([[data-guard-internals]]); flashback turns a post-failover rebuild that could take a day into a reinstatement of minutes; `STANDBY_FILE_MANAGEMENT=AUTO` avoids the classic outage where someone adds a data file on the primary and apply stops on the standby.

*RAC note:* add SRLs for **every thread** (n+1 groups each). *ASM note:* use `'+DATA'` instead of file paths.

## Step 2. Oracle Net on both hosts

Both hosts need the same `tnsnames.ora` entries:

```text
PRD_A = (DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=dbhost-a)(PORT=1521))
         (CONNECT_DATA=(SERVICE_NAME=PRD_A)))
PRD_B = (DESCRIPTION=(ADDRESS=(PROTOCOL=TCP)(HOST=dbhost-b)(PORT=1521))
         (CONNECT_DATA=(SERVICE_NAME=PRD_B)))
```

The standby host also needs a **static listener registration**, because during duplication its instance is only in `NOMOUNT` and cannot register itself dynamically:

```text
SID_LIST_LISTENER =
  (SID_LIST =
    (SID_DESC = (GLOBAL_DBNAME = PRD_B)        (ORACLE_HOME = /u01/app/oracle/product/19c) (SID_NAME = PRD))
    (SID_DESC = (GLOBAL_DBNAME = PRD_B_DGMGRL) (ORACLE_HOME = /u01/app/oracle/product/19c) (SID_NAME = PRD)))
```

The `_DGMGRL` entry lets the Broker restart a shut-down instance during switchover when Oracle Clusterware is not managing the database. Add the matching `PRD_A_DGMGRL` entry on the primary host.

## Step 3. Start an empty standby instance

```bash
# On dbhost-b: copy the password file from the primary (SYS must authenticate across sites)
scp dbhost-a:$ORACLE_HOME/dbs/orapwPRD $ORACLE_HOME/dbs/orapwPRD

# A one-line pfile is enough; RMAN will build the real spfile
echo "db_name=PRD" > /tmp/initPRD.ora
mkdir -p /u01/oradata/PRD /u02/fra /u01/app/oracle/admin/PRD/adump
sqlplus / as sysdba <<'EOF'
STARTUP NOMOUNT PFILE='/tmp/initPRD.ora';
EOF
```

## Step 4. Duplicate the standby from the live primary

```bash
rman TARGET sys@PRD_A AUXILIARY sys@PRD_B
```

```sql
DUPLICATE TARGET DATABASE
  FOR STANDBY
  FROM ACTIVE DATABASE
  DORECOVER
  SPFILE
    SET db_unique_name='PRD_B'
    SET fal_server='PRD_A'
    SET log_archive_config='DG_CONFIG=(PRD_A,PRD_B)'
    SET standby_file_management='AUTO'
  NOFILENAMECHECK;
```

What happens: RMAN copies the spfile (applying the `SET` changes), creates a **standby control file**, copies every data file over the network straight from the running primary, and with `DORECOVER` applies enough redo to make the copy consistent. `NOFILENAMECHECK` is needed because the paths are identical on both hosts.

*Sizing note:* for a multi-terabyte ERP database, copying over the WAN can take many hours or days. Add `SECTION SIZE` and more channels to parallelise, or restore the standby from a **backup** that was shipped or replicated in advance, then let Data Guard close the gap. On migrations, teams often pre-seed the target from storage replication or a restored backup weeks before cutover.

## Step 5. Create the Broker configuration

```sql
-- On both databases
ALTER SYSTEM SET dg_broker_start = TRUE;
```

```text
$ dgmgrl sys@PRD_A
DGMGRL> CREATE CONFIGURATION 'PRD_DG' AS PRIMARY DATABASE IS 'PRD_A' CONNECT IDENTIFIER IS PRD_A;
DGMGRL> ADD DATABASE 'PRD_B' AS CONNECT IDENTIFIER IS PRD_B MAINTAINED AS PHYSICAL;
DGMGRL> ENABLE CONFIGURATION;
DGMGRL> SHOW CONFIGURATION;

Configuration - PRD_DG
  Protection Mode: MaxPerformance
  Members:
  PRD_A - Primary database
    PRD_B - Physical standby database
Fast-Start Failover:  Disabled
Configuration Status:
SUCCESS
```

From here on, **let the Broker own the Data Guard parameters**. It sets `LOG_ARCHIVE_DEST_n` for you. Changing them by hand in SQL*Plus makes the Broker report inconsistencies and is a common cause of failed switchovers.

## Step 6. Choose transport and protection mode

For a metro-distance pair aiming at zero data loss (see [[data-guard-design]] for the reasoning):

```text
DGMGRL> EDIT DATABASE 'PRD_A' SET PROPERTY LogXptMode = 'FASTSYNC';
DGMGRL> EDIT DATABASE 'PRD_B' SET PROPERTY LogXptMode = 'FASTSYNC';   -- for when roles reverse
DGMGRL> EDIT CONFIGURATION SET PROTECTION MODE AS MaxAvailability;
```

For a long-distance DR site, leave `LogXptMode='ASYNC'` and `MaxPerformance`.

## Step 7. Validate before you trust it

```text
DGMGRL> VALIDATE DATABASE 'PRD_B';
  Database Role:     Physical standby database
  Primary Database:  PRD_A
  Ready for Switchover:  Yes
  Ready for Failover:    Yes (Primary Running)
  ...
DGMGRL> VALIDATE NETWORK CONFIGURATION FOR ALL;
DGMGRL> SHOW DATABASE 'PRD_B';      -- shows transport lag and apply lag
```

`VALIDATE DATABASE` checks the things that break switchovers: missing SRLs, mismatched SRL sizes, redo gaps, flashback status, and log file name problems. Run it before **every** planned role change.

## Step 8. The first switchover (and back)

```text
DGMGRL> SWITCHOVER TO 'PRD_B';
Performing switchover NOW, please wait...
New primary database "PRD_B" is opening...
Operation requires start up of instance "PRD" on database "PRD_A"
Starting instance "PRD"...   (via the static _DGMGRL listener entry)
Switchover succeeded, new primary is "PRD_B"

DGMGRL> SWITCHOVER TO 'PRD_A';   -- prove the round trip works
```

A switchover is **zero data loss by design**: the primary ships its final redo, marks the end of redo, and only then does the standby take the primary role. Applications must reconnect to the new primary. That is easiest if they connect through a **role-based service** that only runs on whichever database is primary:

```bash
srvctl add service -db PRD_A -service PRD_APP -role PRIMARY   # with Oracle Restart / Clusterware
```

::: tip How this becomes a migration
For a data-centre move, Steps 1–7 happen weeks ahead with the standby in the **new** data centre. Cutover night is Step 8 plus application checks. The old site is now the standby, so **rollback is another switchover**. That is why Data Guard migrations have short outage windows and an easy way back. See [[data-center-migration-playbook]].
:::

::: gap Interview the copy of me
- On the ERP migration, was the target standby seeded over the network or from a backup? How long did the initial copy take?
- How long was the actual switchover window, including SAP checks?
- Did applications use role-based services, or was DNS changed at cutover?
:::

```flashcards
Must DB_NAME match between primary and standby? | Yes. DB_UNIQUE_NAME must differ.
Why name databases by site, not role? | Roles swap at every switchover.
Why a static listener entry on the standby? | A NOMOUNT instance can't register dynamically; RMAN and the Broker need to connect.
RMAN command that builds a standby from the running primary? | DUPLICATE TARGET DATABASE FOR STANDBY FROM ACTIVE DATABASE.
Who should set LOG_ARCHIVE_DEST_n once the Broker is enabled? | The Broker; manual edits cause inconsistencies.
Broker command to check readiness before a role change? | VALIDATE DATABASE.
How do apps follow the primary after switchover? | Role-based services (srvctl -role PRIMARY) or connect-time failover lists.
```

## References

- Oracle, *Data Guard Concepts and Administration 19c* ([book index](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)): creating a physical standby, standby redo logs, role transitions.
- Oracle, *Data Guard Broker 19c* ([book index](https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/index.html)): CREATE CONFIGURATION, VALIDATE, SWITCHOVER, LogXptMode.
- Oracle, *Database Backup and Recovery User's Guide 19c*, duplicating databases ([book index](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)).
- Oracle, *High Availability Overview and Best Practices 19c*, [Plan an Oracle Data Guard Deployment](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/plan-oracle-data-guard-deployment.html).
