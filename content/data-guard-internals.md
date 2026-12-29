---
title: Data Guard deep dive 1: how redo moves
group: erp
summary: The internals behind every Data Guard decision. What redo is, the processes that ship and apply it, standby redo logs, SYNC vs ASYNC vs FASTSYNC, real-time apply, gap resolution, and the two lags you must watch.
order: 5.1
tags: data guard, redo, lgwr, nss, ttnn, rfs, mrp, standby redo logs, real-time apply, fal, gap, transport lag, apply lag, affirm, noaffirm, fastsync
links: oracle-data-guard, data-guard-build, data-guard-design, data-guard-operations, data-guard-interview, oracle-database-rac, oracle-rman-backup
---

*Part 1 of the [[oracle-data-guard|Data Guard chapter]]. Next: [[data-guard-build|Part 2, building a standby step by step]].*

Every question about Data Guard (Will we lose data? Why are commits slow? Why is the standby behind?) comes back to one thing: **how redo travels from the primary to the standby and gets applied**. Understand that path and the rest of Data Guard is configuration.

## 1. Redo is the whole story

When a transaction changes a block, Oracle first records a **change vector** describing the change (old and new values, which block) in the **redo log buffer**. The log writer process (**LGWR**) writes that buffer to the **online redo log** files. A `COMMIT` returns to the application only after LGWR has written the commit record to disk. That is what makes Oracle durable: the data blocks themselves can be written later by DBWR, because redo can always replay the change.

Data Guard reuses this mechanism. It does not copy data files or blocks. It ships **the same redo stream** to another database that is permanently in recovery mode and replays it. That has three consequences that matter in practice:

1. **The standby is physically identical** (block for block, for a physical standby), so it can take over with no conversion.
2. **Anything that does not generate redo never reaches the standby.** `NOLOGGING` operations (direct-path loads, some index builds) leave the standby with blocks marked unrecoverable. That is why production primaries run with `FORCE LOGGING`. See [[data-guard-operations]].
3. **Bandwidth is set by the redo rate**, not by database size. A 20 TB SAP database that generates 5 MB/s of redo needs a link sized for 5 MB/s plus headroom, not for 20 TB.

## 2. The processes on each side

```mermaid
flowchart LR
  subgraph PRI["Primary"]
    TX[Transactions] --> LB[Redo log buffer]
    LB --> LGWR
    LGWR --> ORL[(Online redo logs)]
    LGWR -- SYNC --> NSS[NSSn<br/>sync transport]
    ORL -- ASYNC reads --> TT[TTnn<br/>async transport]
    ORL --> ARCH[ARCn<br/>archiver]
  end
  NSS -- network --> RFS
  TT -- network --> RFS
  subgraph STB["Physical standby"]
    RFS[RFS<br/>remote file server] --> SRL[(Standby redo logs)]
    SRL --> MRP[MRP0 + recovery workers<br/>Redo Apply]
    MRP --> DF[(Data files)]
    SRL --> SARCH[ARCn archives SRL<br/>when full]
  end
```

| Process | Where | Job |
|---|---|---|
| **LGWR** | Primary | Writes redo to online logs. In SYNC mode it also hands redo to the sync transport and waits for the acknowledgement before the commit returns |
| **NSSn** | Primary | Network server for **SYNC** destinations |
| **TTnn** | Primary | Redo transport workers for **ASYNC** destinations; they read redo from the log buffer, or from the online log if it has been overwritten in memory (older releases called this LNS/NSA) |
| **ARCn** | Both | Archives filled online logs on the primary and filled standby redo logs on the standby; also used to resolve gaps |
| **RFS** | Standby | Receives redo over the network and writes it into **standby redo logs** |
| **MRP0** | Standby | Managed recovery coordinator that applies redo (with parallel recovery workers) |

On a RAC primary each instance has its own redo **thread**, and each thread ships independently; the standby merges them in SCN order during apply. See [[oracle-database-rac]].

## 3. Standby redo logs: the landing zone

**Standby redo logs (SRLs)** are online-log-like files on the standby that RFS writes into. They are what make **real-time apply** possible: MRP applies redo from the SRL as it arrives, instead of waiting for a whole log to be archived. Without SRLs, the standby only applies complete archived logs, so it is always at least one log switch behind.

The configuration rules practitioners follow, all from the Oracle documentation:

- SRLs must be **at least as large as the largest online redo log** (same size is simplest).
- Create **one more SRL group per thread than there are online log groups** for that thread (the "n+1" rule), so RFS always has a free SRL while one is being archived.
- **Create SRLs on the primary too**, so it is ready the moment it becomes a standby after a switchover.
- Put them on fast storage. The MAA tuning guide shows SRL write latency feeding directly into SYNC commit time: moving SRLs from a slow, multi-member disk group to a single member on a fast one halved remote write latency in its example.

## 4. SYNC, ASYNC and FASTSYNC

The transport attribute on each destination decides **when the primary's commit returns**:

| Attribute | What happens at commit | Data loss if the primary dies | Cost |
|---|---|---|---|
| `ASYNC` | Commit returns after the local write; transport ships redo shortly after | Whatever redo was still in flight (usually seconds or less) | None on commit latency |
| `SYNC AFFIRM` | Commit waits until the standby has **written** the redo to its SRL | Zero | Network round-trip **plus** standby disk write |
| `SYNC NOAFFIRM` (**FASTSYNC**, 12.1+) | Commit waits until the standby has **received** the redo in memory, before its disk write | Zero, unless both sites fail at the same moment | Network round-trip only |

::: remember Distance costs time
Light in fibre covers about 200 km per millisecond, so every **100 km of fibre adds roughly 1 ms of round-trip time** before switches and routing. SYNC adds that round-trip to **every commit**. The MAA tuning guide warns that SYNC latency above about **5 ms** starts to hurt redo throughput.
:::

The **protection mode** ([[data-guard-design]]) sits on top of these attributes. Maximum Protection requires SYNC AFFIRM and will shut the primary down rather than run unprotected. Maximum Availability accepts SYNC AFFIRM or FASTSYNC and lets the primary carry on if the standby disappears. Maximum Performance uses ASYNC.

## 5. Gaps and how they heal

A **gap** is a range of redo that the standby never received: the network was down, the standby was shut down, or an archive destination was full. Data Guard heals gaps on its own:

1. When transport resumes, the primary detects that the standby is missing logs and **ships the missing archived logs** first (ARCn does this).
2. The standby can also **ask** for missing logs through the `FAL_SERVER` parameter (fetch archive log), which names the database(s) it may request from.
3. Only if the archived logs are gone from the primary (deleted before shipping) does a human have to step in. The usual fix is to roll the standby forward with an **RMAN incremental backup from the standby's current SCN**, or to rebuild it.

That third case is why backup jobs must **never delete archived logs that have not been shipped and applied**. RMAN enforces this when you set `CONFIGURE ARCHIVELOG DELETION POLICY TO APPLIED ON ALL STANDBY`. See [[oracle-rman-backup]].

## 6. The two lags

`V$DATAGUARD_STATS` on the standby reports two numbers. They mean different things, and confusing them is the most common monitoring mistake.

| Lag | Meaning | Tells you about | Caused by |
|---|---|---|---|
| **Transport lag** | How much redo the primary has generated that the standby has **not received** yet | **Data loss exposure** if the primary died now | Network bandwidth or latency, transport errors, a gap |
| **Apply lag** | How much received redo has **not been applied** yet | **Failover time** (all received redo must be applied before the standby opens) | Slow standby I/O or CPU, large batch jobs, apply stopped |

MAA guidance: on symmetric hardware with a tuned network, transport lag should usually be under a second and almost always under 10 seconds. Apply lag spikes during big batch windows are normal. Apply lag that keeps growing is not.

::: tip Interview angle
"The standby is 20 minutes behind. Are we going to lose 20 minutes of data?" The senior answer: "It depends which lag. If transport lag is near zero, all the redo is safe on the standby and we lose nothing; failover will just take longer while apply catches up. If transport lag is 20 minutes, that is our data-loss exposure, and the network is the problem."
:::

## 7. Real-time apply and real-time query

- **Real-time apply** (default for Redo Apply since 12c when SRLs exist): MRP reads from the SRL being written, so apply lag can be near zero.
- **Real-time query** (Active Data Guard, separately licensed): the standby is **open read-only while applying**. Queries see data a moment behind the primary and are guaranteed consistent. Without ADG, a physical standby can only be opened read-only with apply **stopped**. See [[oracle-licensing]].

```flashcards
What does Data Guard actually ship? | The redo stream (change vectors), not blocks or files.
Which process receives redo on the standby? | RFS (remote file server), writing into standby redo logs.
Which process applies redo on a physical standby? | MRP0 (managed recovery), with parallel recovery workers.
SRL sizing rule? | At least the size of the largest online log; one more group per thread than online log groups.
SYNC AFFIRM vs FASTSYNC? | AFFIRM waits for the standby disk write; FASTSYNC (NOAFFIRM) waits only for receipt in memory.
Round-trip added per 100 km of fibre? | About 1 ms.
Transport lag measures? | Redo not yet received by the standby: the data-loss exposure.
Apply lag measures? | Received redo not yet applied: affects failover time.
Parameter a standby uses to fetch missing logs? | FAL_SERVER.
RMAN setting that protects unshipped archive logs? | ARCHIVELOG DELETION POLICY TO APPLIED ON ALL STANDBY.
```

## References

- Oracle, *Data Guard Concepts and Administration 19c*, chapter 7 [Redo Transport Services](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/oracle-data-guard-redo-transport-services.html) (SRL sizing and n+1 rule, SYNC/ASYNC, AFFIRM/NOAFFIRM).
- Oracle, *Data Guard Concepts and Administration 19c*, chapter 6 [Protection Modes](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/oracle-data-guard-protection-modes.html).
- Oracle, *High Availability Overview and Best Practices 19c*, [Redo Transport Troubleshooting and Tuning](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/redo-transport-troubleshooting-and-tuning.html) (transport lag targets, the 5 ms SYNC warning, SRL latency example, AWR redo-rate query).
- Oracle, *Active Data Guard technical overview* (white paper): [oracle.com](https://oracle.com/technetwork/database/availability/dg-adg-technical-overview-wp-5347548.pdf).
