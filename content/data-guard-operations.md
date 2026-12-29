---
title: Data Guard deep dive 4: operations, failure modes and troubleshooting
group: erp
summary: Running Data Guard day to day. What to monitor and how, the failures that actually happen (full archive destinations, gaps, NOLOGGING, broker inconsistencies, failed switchovers), failover and reinstatement, DR tests with snapshot standby, and standby-first patching.
order: 5.4
tags: data guard, monitoring, v$dataguard_stats, troubleshooting, gap, archive destination full, nologging, ora-16, failover, reinstate, snapshot standby, dr test, standby-first patching, dbms_rolling
links: oracle-data-guard, data-guard-internals, data-guard-build, data-guard-design, data-guard-interview, oracle-rman-backup, itil-incident-problem-change, bcp-dr-fundamentals, project-bcp-chargeback
---

*Part 4 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-design|design and sizing]]. Next: [[data-guard-interview|interview questions with full answers]].*

Building Data Guard takes a week. Keeping it healthy for ten years is the real job. Most Data Guard "disasters" are not site failures. They are a standby that quietly stopped applying three weeks ago, discovered on the day it was needed.

## What to monitor, and the queries behind it

| Check | How | Alert when |
|---|---|---|
| Configuration health | `DGMGRL> SHOW CONFIGURATION;` | Status is not `SUCCESS` |
| Transport lag | `SELECT name, value, time_computed FROM v$dataguard_stats WHERE name = 'transport lag';` on the standby | Above the RPO target (for example 30 s in ASYNC, any value in SYNC) |
| Apply lag | Same view, `name = 'apply lag'` | Growing steadily, or above the RTO budget |
| Processes | `SELECT role, action, thread#, sequence# FROM v$dataguard_process;` (12.2+; older releases used `v$managed_standby`) | No apply process (MRP0) running |
| Gaps | `SELECT * FROM v$archive_gap;` on the standby | Any row |
| Errors | `SELECT dest_id, status, error FROM v$archive_dest_status WHERE status <> 'INACTIVE';` on the primary | Status `ERROR` |
| Recovery area | `SELECT * FROM v$recovery_area_usage;` | Over ~80% on either side |
| Flashback | `SELECT flashback_on FROM v$database;` on both | `NO` (reinstatement will not work) |

Enterprise Manager and the Broker can raise most of these automatically. The point is that **someone is paged when apply stops**, not that a dashboard shows it.

::: remember Monitor both lags, alert on the trend
A lag of five minutes during the nightly batch is normal. A lag that is **bigger every morning** than the morning before means the standby can't keep up, and it will fail you on the day you need it.
:::

## The failures that actually happen

### 1. The archive destination fills up

*Symptom:* the standby stops receiving or applying; on the primary in Maximum Performance nothing seems wrong. If the **primary's** recovery area fills, the primary stops: every session hangs on `archiver error`.

*Cause:* archived logs are not being deleted (backup job failed, deletion policy wrong) or the recovery area is undersized for a batch peak.

*Fix:* free space (back up and delete applied logs with RMAN, never with `rm`), then let transport resume. Prevent it with RMAN `CONFIGURE ARCHIVELOG DELETION POLICY TO APPLIED ON ALL STANDBY` and recovery-area alerts.

### 2. A gap that won't resolve

*Symptom:* `v$archive_gap` shows missing sequences; apply waits.

*Cause:* the archived logs were deleted on the primary before shipping, or the network was down longer than the logs were kept.

*Fix:* if the logs exist in a backup, restore them on the primary and transport will ship them. If not, roll the standby forward with an **incremental backup from the standby's SCN**. In 18c and later, `RECOVER STANDBY DATABASE FROM SERVICE PRD_A;` does this over the network in one command. As a last resort, rebuild the standby.

### 3. NOLOGGING operations

*Symptom:* the standby looks healthy, but after failover some queries fail with `ORA-01578` / `ORA-26040` ("data block was loaded using the NOLOGGING option").

*Cause:* someone ran a direct-path load or index rebuild with `NOLOGGING` while `FORCE LOGGING` was off. No redo, so nothing reached the standby.

*Fix:* keep `FORCE LOGGING` on and check it in the monthly health check. To repair affected files, recent releases can fetch the blocks from the primary (`RECOVER ... NONLOGGED BLOCK`), or restore the files from the primary.

### 4. Broker and database disagree

*Symptom:* `SHOW CONFIGURATION` reports warnings such as `ORA-16792: configurable property value is inconsistent with member setting`.

*Cause:* someone changed a Data Guard parameter in SQL*Plus instead of through the Broker.

*Fix:* `SHOW DATABASE 'PRD_B' InconsistentProperties;` lists them; set them back through `EDIT DATABASE ... SET PROPERTY`. Rule: once the Broker is on, all Data Guard changes go through `dgmgrl`.

### 5. A switchover that stops halfway

*Symptom:* the switchover reports an error; one database is in an unexpected role or not open.

*Common causes:* active sessions or jobs blocking the role change, missing SRLs on the old primary, a static `_DGMGRL` listener entry missing so the Broker can't restart an instance, mismatched passwords files after a SYS password change on only one side.

*Prevention:* run `VALIDATE DATABASE` the day before and an hour before; stop batch schedulers; keep password files synchronised (from 12.2 the password file can be propagated with the redo when it is in ASM, otherwise copy it after every SYS password change).

### 6. Apply can't keep up

*Symptom:* apply lag grows during batch and never recovers.

*Causes:* the standby has slower storage or fewer CPUs than the primary ("the DR box is the old hardware"), or a huge index rebuild generates more redo than single-instance apply can process.

*Fix:* give the standby comparable I/O; check recovery parallelism; in 12.2 and later, Multi-Instance Redo Apply can spread apply across the nodes of a RAC standby. The MAA tuning chapter has a step-by-step method for finding the apply bottleneck.

## Failover and reinstatement

When the primary is really gone:

```text
DGMGRL> FAILOVER TO 'PRD_B';
```

The Broker applies all received redo, then opens `PRD_B` as primary. In Maximum Availability with SYNC, nothing committed is lost. In ASYNC, the redo that never arrived is lost, and the business must know how much (that is your transport lag at the moment of failure).

When the old site comes back, the old primary must **not** simply be started: it would be a second primary with divergent data (split brain). With Flashback Database on, the Broker rewinds it to the failover SCN and turns it into a standby:

```text
DGMGRL> REINSTATE DATABASE 'PRD_A';
```

With FSFO this happens automatically. Without flashback, the old primary has to be rebuilt from scratch, which for a multi-terabyte ERP database can mean days without DR protection.

## DR tests without touching production

A **snapshot standby** turns the DR copy into a read-write test database, then throws the changes away:

```text
DGMGRL> CONVERT DATABASE 'PRD_B' TO SNAPSHOT STANDBY;
-- open SAP / the application against PRD_B, run test transactions, check interfaces
DGMGRL> CONVERT DATABASE 'PRD_B' TO PHYSICAL STANDBY;
-- flashes back to the guaranteed restore point and resumes applying the redo received meanwhile
```

Redo keeps arriving during the test, so **no data is lost**, but it is not applied: if the primary fails during the test, failover takes longer because apply has to catch up first. Many organisations alternate: a snapshot-standby test each quarter, and a full switchover test once or twice a year, which also proves the network, DNS and application changes. This is exactly the kind of evidence a DR test report and auditors want ([[project-bcp-chargeback]], [[bcp-dr-fundamentals]]).

## Patching and upgrades with less downtime

- **Standby-First Patch Apply**: for patches Oracle certifies as standby-first (typically Release Updates), patch the standby first, let it run, switch over, then patch the old primary. Each database is down only for its own restart.
- **Rolling upgrades with a transient logical standby** move between major releases with downtime of about one switchover. The `DBMS_ROLLING` package automates this and requires Active Data Guard.

::: gap Interview the copy of me
- How often did we test DR on the ERP platform, and was it a switchover or a snapshot-standby test?
- What was the worst Data Guard incident? Did we ever have a gap that needed an incremental roll-forward?
- Who was paged when apply stopped, and how quickly did we notice?
:::

```flashcards
View with transport and apply lag? | V$DATAGUARD_STATS (on the standby).
View showing missing archive sequences? | V$ARCHIVE_GAP.
Why keep FORCE LOGGING on? | NOLOGGING changes generate no redo, so the standby gets unrecoverable blocks.
One-command roll-forward of a standby over the network (18c+)? | RECOVER STANDBY DATABASE FROM SERVICE <primary>.
What makes REINSTATE possible after failover? | Flashback Database on the old primary.
What does ORA-16792 usually mean? | A Broker property differs from the database setting (changed outside the Broker).
Snapshot standby during a test: is redo received? Applied? | Received yes, applied no (until converted back).
Package for rolling upgrades with a transient logical standby? | DBMS_ROLLING (needs Active Data Guard).
```

## References

- Oracle, *High Availability Overview and Best Practices 19c*, [Tune and Troubleshoot Oracle Data Guard](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/tune-and-troubleshoot-oracle-data-guard.html) and [Oracle Data Guard Best Practices](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/oracle-data-guard-best-practices.html).
- Oracle, *Data Guard Concepts and Administration 19c* ([book index](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)): role transitions, snapshot standby, rolling upgrades.
- Oracle, *Data Guard Broker 19c* ([book index](https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/index.html)): FAILOVER, REINSTATE, CONVERT, InconsistentProperties.
- Oracle, *Database Backup and Recovery User's Guide 19c* ([book index](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)): archived log deletion policy, recovering a standby from service.
