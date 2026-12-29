---
title: Data Guard deep dive 1: how redo moves
group: erp
summary: The journey of one change from the user to the second site. What redo contains, which process carries it, why the landing place matters, three ways of waiting for a commit, how gaps heal, and the two delays that everyone confuses.
order: 5.1
tags: data guard, redo, lgwr, nss, ttnn, rfs, mrp, standby redo logs, real-time apply, fal, gap, transport lag, apply lag, affirm, noaffirm, fastsync
links: oracle-data-guard, data-guard-build, data-guard-design, data-guard-operations, data-guard-interview, oracle-database-rac, oracle-rman-backup
---

*Part 1 of the [[oracle-data-guard|Data Guard chapter]]. Next: [[data-guard-build|building a standby]].*

"Are we losing data?" "Why are commits slow?" "Why is the standby behind?" Three questions, and one road leads to all the answers. Follow a single change along it.

## 1. Redo comes first

A user changes a price. Oracle writes the change into a buffer in memory. When the user commits, the **log writer** (LGWR) writes this buffer to the **online redo log** on disk. Only then does the user receive "done". The table itself may be written to disk minutes later. If the server dies before that, the redo is replayed.

Data Guard uses this existing stream. From that come three facts:

1. **The standby is an exact copy,** because it carries out the same changes in the same order.
2. **What creates no redo never arrives.** Some large loads can run without logging. After a failover, those blocks are unusable. Therefore: `ALTER DATABASE FORCE LOGGING`.
3. **The amount of change decides the bandwidth,** not the size. A database of 20 TB that creates 5 MB of redo per second needs a line for 5 MB per second.

## 2. Who carries it

```mermaid
flowchart LR
  subgraph A[Primary]
    B[Buffer] --> W[LGWR] --> O[(Online<br/>redo log)]
    W -->|waiting| N[NSS]
    B -->|not waiting| T[TT]
  end
  N --> R
  T --> R
  subgraph S[Standby]
    R[RFS] --> L[(Standby<br/>redo log)] --> M[MRP] --> D[(Data files)]
  end
```

| Process | Side | Task |
|---|---|---|
| `LGWR` | Primary | Writes redo to the local log |
| `NSS` | Primary | Sends when the primary **waits** (SYNC) |
| `TT` | Primary | Sends when it **does not wait** (ASYNC) |
| `ARC` | Both | Stores full logs and helps to fill gaps |
| `RFS` | Standby | Receives and writes to the standby redo log |
| `MRP` | Standby | Applies the changes, with helpers |

In a RAC, every instance has its own stream, called a **thread**. The standby puts them in the right order.

## 3. The landing place

**Standby redo logs** receive the stream at the other side. Without them, a standby can only use complete, archived logs. If a log is filled every 20 minutes, it would always be up to 20 minutes behind.

The rules:

- **The same size** as the online logs.
- **One group more** than the online groups, *for each thread*. Three online groups need four standby groups. With two RAC instances, that is 2 × 4 = **8**.
- **On the primary too,** because one day it will be the standby.
- **On fast disks, with one copy.** In Oracle's example, removing the second copy and using a fast disk group clearly improved the waiting time.

When logs are too small, they switch too often. A usual aim is at most a few switches per hour at normal load. With 25 MB/s and logs of 4 GB, a switch happens every 160 seconds. Logs of 16 GB make it about 11 minutes.

## 4. Three ways of waiting

| Setting | The commit waits for | Loss if the primary dies | Extra time |
|---|---|---|---|
| `ASYNC` | The local disk only | The last moments, usually under a second | None |
| `SYNC NOAFFIRM`, called **FASTSYNC** | Arrival in the *memory* of the standby | None, unless both sites fail together | Network |
| `SYNC AFFIRM` | Written to *disk* at the standby | None | Network and disk |

::: remember 100 kilometres cost one millisecond
Light in fibre needs about 1 ms for 100 km **there and back**, before any equipment. Synchronous means that *every commit* pays this.
:::

Is one millisecond much? It depends on *who* waits. Two hundred online users do not notice it. But a batch job that commits two million times, one after another, needs 2,000,000 × 1 ms = **33 minutes more**. So before introducing SYNC, look for jobs that commit after each row. Changing them to commit every 1,000 rows reduces the added time to two seconds, and often makes the job faster than before.

Oracle's guide mentions **5 ms** as the point where synchronous transport begins to affect the throughput of redo itself.

## 5. Gaps, and how they close

A line is interrupted for two hours. Afterwards:

1. The primary notices which logs are missing and sends them.
2. The standby can ask for them as well. `FAL_SERVER` names whom to ask.
3. If the logs have been deleted at the primary, a person must help, with a backup or with a refresh over the network ([[data-guard-operations]]).

The third case is always self-made. It is avoided by one setting:

```text
RMAN> CONFIGURE ARCHIVELOG DELETION POLICY TO APPLIED ON ALL STANDBY;
```

Then the backup program does not delete a log before it has been applied everywhere. The other side of the coin: if the standby is away for a week, the logs stay, and the disk of the *primary* fills. Watch it.

## 6. Two delays

This is the most useful distinction of the chapter:

| Delay | Meaning | Answers |
|---|---|---|
| **Transport lag** | Redo that has *not arrived* | How much would we **lose**? |
| **Apply lag** | Changes that are *not yet carried out* | How long would a failover **take**? |

```sql
SELECT name, value, time_computed FROM v$dataguard_stats;   -- on the standby
```

**Example.** Transport lag 0 seconds, apply lag 20 minutes. Nothing would be lost. All the redo is on the other side. But a failover must first apply it. If the standby applies four times as fast as the primary creates redo, this takes 5 minutes.

**The other way round,** with transport lag 20 minutes, those twenty minutes of business are in danger *now*. Call the network team.

Oracle's target for a well-tuned pair is a transport lag below 10 seconds, and mostly below 1. An apply lag that grows at night and disappears in the morning is normal. One that is larger every morning means that the standby is too weak.

Check also `time_computed`. If the information itself is two hours old, a value of zero proves nothing.

## 7. Reading while applying

Normally, a standby is closed while it applies. With the **Active Data Guard** option, it can be open for reading at the same time, and reports see data that is only moments old. Without the option, you must stop applying before you open it ([[oracle-licensing]]).

```flashcards
When does a user receive "done" for a commit without Data Guard? | When the redo is written to the local online log.
Two RAC threads with 3 online groups each: how many standby groups? | 8, four for each thread.
What does FASTSYNC wait for? | Arrival in the standby's memory, not on its disk.
A job commits 2 million times, and each commit costs 1 ms more: added time? | About 33 minutes.
Which lag means data loss? | Transport lag.
Which lag means a longer failover? | Apply lag.
What happens to changes made without logging? | They never reach the standby, and those blocks are unusable after a failover.
Danger of keeping logs until all standbys have applied them? | If a standby is away for long, the primary's disk may fill.
```

## References

- Oracle, *Redo transport services*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/oracle-data-guard-redo-transport-services.html)
- Oracle, *Redo transport troubleshooting and tuning* (lag targets, 5 ms, log example): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/redo-transport-troubleshooting-and-tuning.html)
- Oracle, *Protection modes*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/oracle-data-guard-protection-modes.html)
