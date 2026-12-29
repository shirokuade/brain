---
title: Data Guard deep dive 3: design decisions and sizing
group: erp
summary: Six decisions that turn business wishes into a Data Guard design. Distance as a cost for each commit, bandwidth including recovery after an outage, a relay for long distances, automatic failover and its limits, licences, and three complete designs.
order: 5.3
tags: data guard, design, sizing, bandwidth, redo rate, latency, protection mode, far sync, fast-start failover, observer, rac, maa, licensing, rpo, rto
links: oracle-data-guard, data-guard-internals, data-guard-build, data-guard-operations, bcp-dr-fundamentals, oracle-licensing, oracle-database-rac, sap-infrastructure, project-erp-migration
---

*Part 3 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-build|building a standby]]. Next: [[data-guard-operations|operations]].*

Data Guard offers few switches. Each of them exchanges one good thing for another: less loss for slower commits, faster failover for more complexity. A design is the written reason for every switch.

::: gap Interview the copy of me
- Which of these three was closest to our ERP design? What were the distance and RTT between sites?
- What redo rate did we see at month-end, and what link did we buy?
- Was failover manual or FSFO? Who had authority to declare a disaster?
:::

## Decision 1: what may be lost, and for how long may we stop?

Ask with a picture and not with abbreviations: *"The building is gone at 17:00 on the last day of the month. Which invoices are you willing to enter again? When must finance work again?"*

| Answer | Consequence |
|---|---|
| "None at all" | The commit must wait: SYNC, or a relay |
| "The last seconds" | ASYNC is enough, with a good line |
| "Within minutes" | Automatic failover, and applications that follow |
| "Within some hours" | A person decides, with a rehearsed runbook |

## Decision 2: can commits afford the distance?

An invented database: 0.5 ms for a local commit.

| Distance of the cable | Added | New commit time | Judgement |
|---|---|---|---|
| 2 km | about 0.05 ms | 0.55 ms | Nobody notices |
| 60 km | 0.6 + 0.3 for equipment | 1.4 ms | Good, after checking batch jobs |
| 800 km | about 8.5 ms | 9 ms | Too slow for SYNC |

Cables do not run in straight lines. Sixty kilometres on the map may be ninety in the ground. Measure with a real test and compare the wait event `log file sync` before and after.

Distance has another side. Two sites 20 km apart may share the same flood, the same power network and the same strike. **Zero loss wants to be near, safety wants to be far.** If both matter, you need three places.

## Decision 3: how wide must the line be?

Take the highest hour of redo, including a month-end:

```sql
SELECT TO_CHAR(begin_time,'YYYY-MM-DD HH24') hour, ROUND(MAX(value)/1024/1024) mb_per_s
FROM   dba_hist_sysmetric_history
WHERE  metric_name = 'Redo Generated Per Sec'
GROUP  BY TO_CHAR(begin_time,'YYYY-MM-DD HH24') ORDER BY 2 DESC;
```

(With RAC, add the instances. AWR views need the Diagnostics Pack licence.)

A peak of 25 MB/s equals 200 Mbit/s. But a line of exactly this size can never *catch up*. Suppose that it was interrupted for 2 hours at 25 MB/s. Then 180 GB are waiting:

| Line | Left for catching up at peak | Time |
|---|---|---|
| 200 Mbit/s | 0 | Never, while the peak continues |
| 300 Mbit/s | 12.5 MB/s | 4 hours |
| 1 Gbit/s | 100 MB/s | 30 minutes |

During those hours, your real recovery point is hours old. So the question for the business is not "how wide?" but "**how soon must we be protected again after an interruption?**" Keep backups off the same line, or give redo priority.

## Decision 4: the arrangement

```mermaid
flowchart LR
  P[(Primary)] ==>|SYNC, near| F[Far Sync<br/>logs only]
  F -->|ASYNC, far| S[(Standby)]
  O[Observer<br/>third place] -.-> P
  O -.-> S
```

| Arrangement | Gives | Costs |
|---|---|---|
| **One far standby**, ASYNC | Simple protection against loss of the site | Seconds of loss |
| **One near, one far** | Zero loss for a failed building, *and* protection from a regional disaster | Three complete copies |
| **Far Sync** | Zero loss over long distance, with a small relay that keeps only logs | Active Data Guard licences |

Far Sync protects from the loss of the *primary*. If the relay's site is destroyed at the same time, the last moments are lost. Its place therefore needs separate power and a separate building.

## Decision 5: person or observer?

**Fast-Start Failover** uses an *observer*, a small process at a third place. If the observer *and* the standby lose the primary for longer than a threshold (30 seconds by default), the standby takes over.

What prevents two primaries? The old primary knows the rules as well. If it has lost both partners for that time, it stops by default. It assumes that it has been replaced.

| For automation | Against |
|---|---|
| No waiting for a tired person at 03:00 | Needs a truly independent third place |
| Clear rules, tested in advance | The application must also move by itself |
| A limit for the loss: in ASYNC, no automatic failover above the allowed lag | A company may require a human decision for moving a whole site |

A good compromise exists for many ERP systems: automatic failover *within* one site or city, and a human decision for the far site. There, the database is only one of a hundred things that must move.

Release 19c allows three registered observers, and 21c four. `VALIDATE FAST_START FAILOVER` (from 21c) finds mistakes in the settings.

## Decision 6: licences

- Data Guard is part of **Enterprise Edition**. It is not available in Standard Edition.
- The standby server needs **full licences**. It is constantly working, so it does not count as a spare.
- **Options** used on the primary, such as partitioning, are needed on the standby too.
- **Active Data Guard** is an extra option for both sides.

This often decides about hardware. A standby with half the cores costs half the licences, but can it carry month-end? Either prove it in a test, or agree on reduced service in writing ([[oracle-licensing]]).

## Three complete designs

| | A. Two sites in one region | B. Two distant cities | C. Zero loss, far away |
|---|---|---|---|
| Distance | 30 to 60 km | 800 km | 800 km and a relay at 40 km |
| Transport | FASTSYNC | ASYNC | SYNC to the relay, then ASYNC |
| Mode | Maximum Availability | Maximum Performance | Maximum Availability |
| Loss | 0 while synchronised | Seconds | 0 while synchronised |
| Return to service | About 15 to 30 minutes for the application | 2 to 4 hours | 2 to 4 hours |
| Failover | Automatic or by a person | Person | Person |
| Licences | Enterprise | Enterprise | Enterprise and Active Data Guard |
| Weakness | Same region, same storm | The last seconds | Cost, more parts |

For most companies, **B with a well-tested runbook** beats **C without tests**. If money is limited, spend it first on the yearly test.

::: remember Loss, distance, line, relay, who, price
Six questions in order: what may be **lost**, how far is the **distance**, how wide the **line**, is a **relay** needed, **who** decides, what is the **price**?
:::

```flashcards
Why is a line exactly as wide as the redo peak too small? | It can never catch up after an interruption while the load continues.
180 GB waiting, 12.5 MB/s to spare: how long? | 4 hours.
What does a Far Sync instance store? | Logs and a control file, but no data files.
What does the old primary do when it loses both observer and standby? | By default it stops after the threshold, so there are never two primaries.
Default threshold of Fast-Start Failover? | 30 seconds.
Does the standby need licences? | Yes, complete ones, including the options in use.
Why can two sites be too near? | One regional event may hit both.
```

## References

- Oracle, *Managing Fast-Start Failover*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/dgbkr/managing-fast-start-failover.html)
- Oracle, *Plan a Data Guard deployment*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/plan-oracle-data-guard-deployment.html)
- Oracle, *Redo transport tuning* (redo rate query): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/redo-transport-troubleshooting-and-tuning.html)
- Oracle, *Database Licensing Information User Manual*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dblic/index.html)
