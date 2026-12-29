---
title: Oracle Data Guard and Active Data Guard (ODG / ADG)
group: erp
summary: A second database that repeats every change of the first. The whole idea on one page: how redo travels, three protection modes, planned and unplanned role changes, what the Active option adds, and measured recovery times.
order: 5
tags: data guard, active data guard, odg, adg, standby, redo, switchover, failover, fast-start failover, broker, far sync, maa
links: data-guard-internals, data-guard-build, data-guard-design, data-guard-operations, data-guard-interview, oracle-rman-backup, project-erp-migration, project-bcp-chargeback, oracle-database-rac, oracle-licensing, bcp-dr-fundamentals, data-center-migration-playbook, sql-server, netapp-ontap
---

Every serious database writes a diary before it changes anything. Oracle calls it **redo**. **Data Guard** sends that diary to another place, where a second database reads it and makes the same changes. If the first is lost, the second already knows everything that arrived.

Data Guard and Active Data Guard belong to my ERP infrastructure work, together with the recovery site and the primary site that I designed on SPARC and Solaris ([[project-erp-migration]]). The details that I still need to write down are in the box. The rest of the chapter is Oracle's documented practice.

::: gap Interview the copy of me
- Which protection mode did we run between primary and DR, and why (distance, latency)?
- Did we license Active Data Guard? For reporting or for Far Sync?
- Was the migration done by switchover? How long was the window?
- Did we use snapshot standby for DR tests?
:::

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[data-guard-internals|How redo moves]] | Processes, logs, waiting or not waiting, two kinds of delay |
| 2 | [[data-guard-build|Building a standby]] | A complete example with commands |
| 3 | [[data-guard-design|Design and sizing]] | Distance, bandwidth, automation, licences, three reference designs |
| 4 | [[data-guard-operations|Operations]] | Monitoring, six failures, tests, patches |
| 5 | [[data-guard-interview|Questions and answers]] | Twelve senior questions |

## The idea in one picture

```mermaid
flowchart LR
  U[Users] --> P[(Primary)]
  P -->|redo, continuous| L[Standby redo logs]
  L --> S[(Standby<br/>repeats each change)]
  O[Observer<br/>at a third place] -.-> P
  O -.-> S
  S -.->|Active option| R[Reports]
```

Only two questions remain, and they decide everything:

1. **Does the primary wait** until the diary has arrived? Then nothing is lost, but each commit takes longer.
2. **Who decides** that the primary is dead? A person or the observer?

## Three protection modes

| Mode | Waits for the standby | If the standby disappears |
|---|---|---|
| **Maximum Performance** (default) | No | Nothing happens |
| **Maximum Availability** | Yes | Continues alone, and catches up later |
| **Maximum Protection** | Yes | The primary **stops** |

::: remember The name tells what is kept at any price
**Performance** keeps the speed. **Availability** keeps the service. **Protection** keeps the data, even if the service must stop for it.
:::

"Maximum Availability means zero loss" is almost right. It means zero loss *while the two are synchronised*. If the network fails at 10:00 and the primary dies at 10:20, those twenty minutes are gone.

## Two ways to change roles

| | Switchover | Failover |
|---|---|---|
| Situation | Planned: maintenance, migration, test | The primary is lost |
| Loss | None | What had not arrived |
| Old primary | Becomes a standby at once | Must be *reinstated*, and never simply started |
| Command | `SWITCHOVER TO 'PRD_B'` | `FAILOVER TO 'PRD_B'` |

A switchover is also the best tool for a move. Build the standby in the new data center weeks before, let it follow, and exchange roles on the night. The old site becomes the standby, so returning is one more switchover ([[data-center-migration-playbook]]).

### How long does it take?

Oracle publishes its own observations. A single database changed roles in less than 20 to 30 seconds. Clusters needed between 20 seconds and 7 minutes. One planned change took **355 seconds with initial settings and 81 after tuning**. A failover fell from 533 seconds to 52.

These times contain only the database. Sign-in, application start, checks and decisions are added. If someone promises "one minute", ask *which clock* they are reading.

## Kinds of standby

- **Physical:** an exact copy. The normal choice.
- **Snapshot:** a physical standby that is opened for writing for a while, and then returns and catches up. Perfect for tests with real data.
- **Logical:** the changes are repeated as SQL. For special cases, such as upgrades.

## Included or extra?

| Included in Enterprise Edition | Needs the Active Data Guard option |
|---|---|
| Transport, apply, all modes | Reading from the standby *while* it applies |
| Switchover, failover, automatic failover | Automatic repair of damaged blocks |
| Snapshot standby | Far Sync for zero loss over long distances |
| | Automated rolling upgrades |

The standby server needs its own Enterprise Edition licences, and the option must be licensed on both sides ([[oracle-licensing]]).

Be careful: opening a standby for reading and forgetting to stop the apply process uses the paid option at once. Oracle records the use in the database. This is a classic finding in audits.

## Why not copy the disks instead?

| | Data Guard | Storage replication |
|---|---|---|
| Understands the database | Checks each block | Copies damage faithfully |
| Amount of data | Redo only | Each changed block, including temporary data |
| Other files | No | **Yes** |
| Many small databases | One set-up for each | One for all |

They complete each other. Data Guard for the database, storage replication for the files around it ([[sap-ha-dr]]).

## Common misunderstandings

| Belief | Better |
|---|---|
| "The standby is our backup" | A wrong `DELETE` arrives there within seconds |
| "It is synchronised, so we are safe" | Only a tested role change proves it |
| "20 minutes behind means 20 minutes lost" | Perhaps the redo has arrived and is only waiting to be applied ([[data-guard-internals]]) |

```flashcards
What does Data Guard send? | Redo: the record of every change.
Which mode stops the primary to protect the data? | Maximum Protection.
When does Maximum Availability not mean zero loss? | When the standby was already disconnected before the primary failed.
Switchover or failover: which one loses nothing by design? | Switchover.
Which licence is needed to read from the standby during apply? | Active Data Guard, on both sides.
Is a snapshot standby included in Enterprise Edition? | Yes.
What did Oracle measure for a failover before and after tuning? | 533 seconds and 52 seconds.
Why does Data Guard not replace a backup? | Mistakes are repeated on the standby within seconds.
```

## References

- Oracle, *Data Guard Concepts and Administration*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
- Oracle, *Protection modes*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/oracle-data-guard-protection-modes.html)
- Oracle, *Data Guard performance observations*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/haovw/data-guard-performance-observations.html)
- Oracle, *Active Data Guard FAQ*: [oracle.com](https://www.oracle.com/database/technologies/faq-active-data-guard.html)
