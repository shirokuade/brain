---
title: Data Guard deep dive 4: operations, failure modes and troubleshooting
group: erp
summary: Keeping a standby useful for ten years. Eight checks, six failures with symptom, cause and cure, what to do when the primary is really gone, tests that do not disturb production, and patching with little downtime.
order: 5.4
tags: data guard, monitoring, v$dataguard_stats, troubleshooting, gap, archive destination full, nologging, ora-16, failover, reinstate, snapshot standby, dr test, standby-first patching, dbms_rolling
links: oracle-data-guard, data-guard-internals, data-guard-build, data-guard-design, data-guard-interview, oracle-rman-backup, itil-incident-problem-change, bcp-dr-fundamentals, project-bcp-chargeback
---

*Part 4 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-design|design and sizing]]. Next: [[data-guard-interview|questions and answers]].*

The typical Data Guard disaster has no fire in it. A standby stopped applying three weeks ago, the alarm went to a mailbox that nobody reads, and today it is needed. This page is about preventing that day.

::: gap Interview the copy of me
- How often did we test DR on the ERP platform, and was it a switchover or a snapshot-standby test?
- What was the worst Data Guard incident? Did we ever have a gap that needed an incremental roll-forward?
- Who was paged when apply stopped, and how quickly did we notice?
:::

## 1. Eight checks

| Check | How | Alarm |
|---|---|---|
| Overall state | `DGMGRL> SHOW CONFIGURATION` | Anything but `SUCCESS` |
| Transport lag | `v$dataguard_stats` on the standby | Above the agreed loss |
| Apply lag | The same | Grows from day to day |
| Freshness of these values | Column `time_computed` | Older than a few minutes |
| Apply process | `SELECT role, action, sequence# FROM v$dataguard_process` | No `managed recovery` |
| Gaps | `SELECT * FROM v$archive_gap` | Any row |
| Recovery area | `v$recovery_area_usage` on **both** sides | Above 80% |
| Flashback and logging | `SELECT flashback_on, force_logging FROM v$database` | `NO` |

**One honest test beats eight queries.** Every minute, a job writes the time to a small table on the primary. A monitoring tool reads the newest row on the standby (this needs Active Data Guard), or reads how far the applied redo reaches. This measures the whole chain, including the parts you forgot.

Send alarms to a *team*, and check once a month that they arrive, by stopping the apply process on purpose.

::: remember Watch the trend
Five minutes behind during the nightly load is normal. A little more *every* morning is a warning with a date on it.
:::

## 2. Six failures

**1. The recovery area is full.**
*Symptom:* on the standby, applying stops. On the primary, it is worse: all users hang, with the message "archiver error".
*Cause:* old logs are not deleted, often because a backup job has been failing quietly.
*Cure:* make space with RMAN, or enlarge the area for a moment with `db_recovery_file_dest_size`. Do not delete files with the operating system, because the database still counts them.

**2. A gap that does not close.**
*Symptom:* rows in `v$archive_gap`.
*Cause:* the logs were deleted before they were sent.
*Cure:* restore the logs from backup. If that is impossible, refresh the standby over the network (from 18c), with apply stopped:

```text
RMAN> RECOVER STANDBY DATABASE FROM SERVICE PRD_A;
```

It copies only blocks that have changed, so it is much faster than building again.

**3. Blocks that were never logged.**
*Symptom:* everything is green, but after a failover a query fails with `ORA-26040`.
*Cause:* a load without logging, while `FORCE LOGGING` was off.
*Prevention:* the last row of the checklist. *Search:* `v$nonlogged_block` lists such blocks after a validation.

**4. Two truths.**
*Symptom:* `ORA-16792`, property value inconsistent.
*Cause:* someone changed a parameter with SQL and not through the broker.
*Cure:* `SHOW DATABASE 'PRD_B' InconsistentProperties`, and then set the value in the broker.

**5. A role change stops halfway.**
*Causes:* different password files after a new `SYS` password, no static listener entry, jobs that do not end.
*Prevention:* `VALIDATE DATABASE` one day before and one hour before. Stop the scheduler. Keep a second person ready who has read the runbook.

**6. The standby is too slow.**
*Symptom:* the apply lag never returns to zero.
*Cause:* "the old server is good enough for recovery".
*Calculation:* the primary creates 25 MB/s for 4 hours, and the standby applies 20. The rest is 5 MB/s × 14,400 s = 72 GB. In the quiet hours, with 5 MB/s of new redo, 15 remain for catching up: 72,000 ÷ 15 = **80 minutes**. That is acceptable. If the night has no quiet hours, it is not.
*Cure:* faster storage first. With a RAC standby, several instances can share the work. Oracle states a gain of 30 to 80% for each additional instance.

## 3. The primary is really gone

1. **Be sure, and be quick.** Is it the database, the network, or only monitoring? Who may decide? Write down the time.
2. **Try to rescue the last redo.** If the old server can still be mounted, `ALTER SYSTEM FLUSH REDO TO 'PRD_B'` may send what has not arrived.
3. **Make sure that the old one stays off.** Disconnect it. Two living primaries are worse than none.
4. `DGMGRL> FAILOVER TO 'PRD_B';`
5. **Tell the business what is missing:** the time of the last transaction.
6. Start applications, stop jobs that must not run twice, and check interfaces.

Later, when the old server returns, **do not simply open it**. With Flashback, the broker turns it back to the moment of the failover and makes it a standby:

```text
DGMGRL> REINSTATE DATABASE 'PRD_A';
```

Without Flashback, it must be copied again. At 10 TB, that may be days without protection.

## 4. Tests without fear

```text
DGMGRL> CONVERT DATABASE 'PRD_B' TO SNAPSHOT STANDBY;
        -- open the application there, write, delete, try
DGMGRL> CONVERT DATABASE 'PRD_B' TO PHYSICAL STANDBY;
        -- everything from the test disappears, and the waiting changes are applied
```

During the test, redo continues to **arrive** and is not **applied**. So no data is in danger, but a real failover would take longer. Two precautions: isolate the network, so that the copy does not send real orders. And watch the recovery area, since it must hold all logs and the way back.

| Rhythm | Test | Proves |
|---|---|---|
| Quarterly | Snapshot standby with the application | The data are usable |
| Yearly | Real switchover, some days of operation there, return | Network, names, capacity and people |

If you stay at the other site for a week, you test what a two-hour test never shows, such as backup, monitoring, the weekly job and the holiday rota ([[dr-test-playbook]]).

## 5. Patching with little downtime

For patches that Oracle marks as *standby-first*:

1. Patch the standby. Let it apply for some days.
2. Switch over. Users notice about a minute, plus their applications.
3. Patch the old primary, which is now the standby.
4. Run `datapatch` on the primary, **after both** have the new software.
5. Return, if you like.

If the patch is bad, you find out at step 1, where nobody is working. For large upgrades between releases, `DBMS_ROLLING` automates a similar way and requires Active Data Guard.

```flashcards
Which check shows that the lag information itself is fresh? | The column time_computed.
What happens when the primary's recovery area is full? | All users hang, because the archiver cannot write.
How do you repair a gap whose logs are lost, from 18c? | RECOVER STANDBY DATABASE FROM SERVICE primary.
Before a failover, what must you make sure of? | That the old primary is off and stays off.
What does REINSTATE need? | Flashback Database on the old primary.
During a snapshot standby test, is redo applied? | No. It arrives and waits.
When is datapatch run in standby-first patching? | After both sides have the new software, on the primary.
```

## References

- Oracle, *Tune and troubleshoot Data Guard*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/tune-and-troubleshoot-oracle-data-guard.html)
- Oracle, *Data Guard scenarios* (failover, refresh, unlogged blocks): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/examples-of-using-oracle-data-guard.html)
- Oracle, *Refresh a physical standby with changes from the primary*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/spmss/refresh-a-physical-standby-db.html)
- Oracle, *Performance observations* (multi-instance apply): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/haovw/data-guard-performance-observations.html)
