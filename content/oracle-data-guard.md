---
title: Oracle Data Guard and Active Data Guard (ODG / ADG)
group: erp
summary: Chapter hub and quick recall. Physical standby, redo transport, protection modes, switchover vs failover, Fast-Start Failover and what Active Data Guard adds. The backbone of Oracle DR and minimal-downtime migration.
order: 5
tags: data guard, active data guard, odg, adg, standby, redo, switchover, failover, fast-start failover, broker, far sync, maa
links: data-guard-internals, data-guard-build, data-guard-design, data-guard-operations, data-guard-interview, oracle-rman-backup, project-erp-migration, project-bcp-chargeback, oracle-database-rac, oracle-licensing, bcp-dr-fundamentals, data-center-migration-playbook, sql-server, netapp-ontap
---

**Oracle Data Guard (ODG)** keeps one or more **standby databases** synchronised with a primary by shipping and applying **redo** (the database's change log). **Active Data Guard (ADG)** is a separately licensed option that lets the standby be used while it applies redo. Both are central to the ERP DR site I designed and to minimal-downtime migration ([[project-erp-migration]]).

## This chapter

This page is the **quick-recall summary**. The full chapter goes much deeper:

| Part | What you'll learn |
|---|---|
| 1. [[data-guard-internals|How redo moves]] | LGWR, NSS/TT, RFS, MRP, standby redo logs, SYNC vs ASYNC vs FASTSYNC, gaps, transport vs apply lag |
| 2. [[data-guard-build|Building a standby step by step]] | A worked 19c example: prepare, RMAN duplicate, Broker, validate, switchover |
| 3. [[data-guard-design|Design decisions and sizing]] | RPO/RTO, protection modes, latency budget, bandwidth from redo rate, Far Sync, FSFO, licensing, three reference designs |
| 4. [[data-guard-operations|Operations and troubleshooting]] | Monitoring queries, six real failure modes, failover and reinstatement, DR tests, standby-first patching |
| 5. [[data-guard-interview|Interview questions with full answers]] | Twelve senior-level questions, model answers and traps |

## What I did (from my CV)

- Designed the **SAP ERP DR site and new primary site** on Oracle SPARC/Solaris, with Oracle Data Guard / Active Data Guard as part of my ERP infrastructure work ([[project-erp-migration]]).
- Migrated ERP to the new data centre **with minimal downtime**. ✏️ Whether that used a Data Guard switchover, storage replication or backup/restore is still an open question below.
- Migrated ERP to the new data centre **with minimal downtime**.

Everything else in this chapter (commands, parameters, failure modes) is **standard Oracle practice from the documentation**, labelled as such, so I can explain the system at the depth a senior interview needs. The red boxes are the details I still need to recall from my own projects.

## The mental model in three sentences

Oracle never changes a block without first writing a **redo record** describing the change, and a commit is durable once that redo is on disk. Data Guard simply **streams the same redo** to another copy of the database that is permanently in recovery and replays it, so the copy stays a block-for-block twin. Every Data Guard choice is about **when the primary waits for that redo to arrive** (data loss vs commit latency) and **who decides to promote the copy** (people vs the Broker's observer).

## How it works

```mermaid
flowchart LR
  subgraph P[Primary site]
    PDB[(Primary DB)] --> LGWR[Redo generated]
  end
  LGWR -- "SYNC (zero data loss)<br/>or ASYNC (performance)" --> RFS
  subgraph S[Standby site]
    RFS[Standby redo logs] --> MRP[Redo Apply<br/>managed recovery] --> SDB[(Physical standby)]
  end
  OBS[Observer<br/>Fast-Start Failover] -.watches.-> PDB & SDB
  SDB -. ADG: open read-only<br/>for queries & reports .-> R[Reporting users]
```

## Protection modes

| Mode | Transport | Data loss on failover | Trade-off |
|---|---|---|---|
| **Maximum Protection** | SYNC, primary stops if no standby acknowledges | Zero | Availability depends on the standby |
| **Maximum Availability** | SYNC, falls back if standby is unreachable | Zero in normal operation | Latency between sites matters |
| **Maximum Performance** (default) | ASYNC | Seconds (whatever redo was in flight) | No impact on primary latency |

::: remember Pick the mode by distance
**Same metro (< ~100 km): Maximum Availability with SYNC. Far away: Maximum Performance with ASYNC**, or put a **Far Sync** instance near the primary to get zero data loss over distance (Far Sync requires ADG).
:::

## Switchover vs failover

| | Switchover | Failover |
|---|---|---|
| When | Planned: maintenance, **migration**, DR tests | Unplanned: primary is lost |
| Data loss | None | None in SYNC modes; possible in ASYNC |
| Old primary | Becomes the new standby immediately | Must be **reinstated** (Flashback Database makes this fast) |
| Command (Broker) | `SWITCHOVER TO <db>` | `FAILOVER TO <db>` |

**This is how "minimal downtime" migrations work**: build a standby in the new data center, let it catch up, then switch over during a short window. The old site becomes the standby, which doubles as the rollback plan. See [[data-center-migration-playbook]].

## Standby types

- **Physical standby**: block-for-block copy via Redo Apply. Most common.
- **Logical standby**: SQL Apply; can have different structures; more restrictions.
- **Snapshot standby**: temporarily opened read-write for testing, then flashed back and resynchronised. Great for **DR tests without touching production**.

## What Active Data Guard adds (licensed option)

- **Real-time query**: standby open read-only while applying redo (offload reporting and backups).
- **Automatic block repair** between primary and standby.
- **Far Sync** instances for zero data loss over long distances.
- **DML redirection** (19c+) for occasional writes on the standby.
- Fast incremental backups on the standby (block change tracking).

## Data Guard Broker and Fast-Start Failover

The **Broker** (`dgmgrl`) manages the configuration as one unit. **Fast-Start Failover (FSFO)** adds an **Observer** process (ideally at a third site) that triggers automatic failover when the primary is lost and conditions are safe.

::: gap Interview the copy of me
- Which protection mode did we run between primary and DR, and why (distance, latency)?
- Did we license Active Data Guard? For reporting or for Far Sync?
- Was the migration done by switchover? How long was the window?
- Did we use snapshot standby for DR tests?
:::

```flashcards
What does Data Guard ship? | Redo (change vectors) from primary to standby.
Default protection mode? | Maximum Performance (ASYNC).
Switchover or failover for a planned migration? | Switchover: planned role swap, no data loss.
What does ADG's real-time query allow? | Open the physical standby read-only while redo is applied.
Which component automates failover? | The Observer, with Fast-Start Failover (via Broker).
Standby type for safe read-write testing? | Snapshot standby.
```

## References

- Oracle Data Guard Concepts and Administration (19c): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
- Oracle Data Guard Broker (19c): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/index.html)
- Oracle, *Active Data Guard* technical overview: [oracle.com](https://www.oracle.com/database/data-guard/)
