---
title: Data Guard deep dive 3: design decisions and sizing
group: erp
summary: How to choose protection mode, transport, topology and automation for a real system. Bandwidth from redo rate, commit-latency budget from distance, Far Sync, Fast-Start Failover and observer placement, RAC plus Data Guard, licensing, and three reference designs with trade-offs.
order: 5.3
tags: data guard, design, sizing, bandwidth, redo rate, latency, protection mode, far sync, fast-start failover, observer, rac, maa, licensing, rpo, rto
links: oracle-data-guard, data-guard-internals, data-guard-build, data-guard-operations, bcp-dr-fundamentals, oracle-licensing, oracle-database-rac, sap-infrastructure, project-erp-migration
---

*Part 3 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-build|building a standby]]. Next: [[data-guard-operations|operations and troubleshooting]].*

Data Guard has few knobs, but each one trades **data loss, commit latency, cost and complexity** against the others. This page is the decision guide an architect works through, ending in three reference designs.

## Decision 1: what RPO and RTO does the business need?

Start from the business, not the technology ([[bcp-dr-fundamentals]]). For an ERP system the questions are concrete: *if the primary site vanished at month-end close, how many minutes of posted invoices could we lose and re-enter (RPO), and how long can finance be down (RTO)?*

| Business answer | What it implies |
|---|---|
| RPO = 0 ("we can't lose a posted document") | SYNC or FASTSYNC transport to a standby the commit can wait for, or Far Sync |
| RPO = seconds to minutes | ASYNC is fine; size bandwidth so transport lag stays low |
| RTO = minutes | Fast-Start Failover, role-based services, applications that reconnect automatically |
| RTO = hours | Manual failover with a rehearsed runbook is acceptable |

## Decision 2: protection mode

| Mode | Transport | Primary behaviour if the standby is unreachable | When to use |
|---|---|---|---|
| **Maximum Protection** | SYNC AFFIRM | **Shuts down** rather than commit without a standby copy | Rare. Only with two or more SYNC standbys, so one failure doesn't stop production |
| **Maximum Availability** | SYNC AFFIRM or FASTSYNC | Stalls briefly (`NetTimeout`), then continues unprotected and resynchronises later | Zero data loss in normal operation for metro pairs; the MAA default for critical systems |
| **Maximum Performance** | ASYNC | Unaffected | Long distance, or when commit latency is sacred |

::: remember The modes in one breath
**Protection** stops the primary to save the data. **Availability** saves the data unless saving it would stop the primary. **Performance** never slows the primary.
:::

## Decision 3: can the commit afford the distance?

With SYNC or FASTSYNC, every commit waits for one network round-trip (and, with AFFIRM, a standby disk write). The budget is easy to estimate:

- Fibre carries light at roughly 200,000 km/s, so **round-trip time is about 1 ms per 100 km** of fibre route, before switching and routing overhead. Fibre routes are usually longer than the straight-line distance.
- Oracle's MAA tuning guide warns that SYNC latency **above about 5 ms** starts to hurt redo throughput.

**Worked example** (illustrative numbers). An ERP database commits 2,000 times per second at peak, and local commit time is 0.5 ms.

| Standby distance | Added RTT | Commit time | Effect |
|---|---|---|---|
| Same campus, 2 km | ~0.05 ms | ~0.55 ms | Invisible |
| Metro, 60 km | ~0.6 ms (plus ~0.3 ms network gear) | ~1.4 ms | Noticeable on chatty batch jobs, usually acceptable |
| Other city, 800 km | ~8 ms | ~8.5 ms | Batch jobs that commit row by row slow down 10× or more. Use ASYNC or Far Sync |

The test that settles it: replay a peak hour against a SYNC configuration in a test environment and compare the `log file sync` wait time with ASYNC.

## Decision 4: bandwidth from the redo rate

Bandwidth is driven by **peak redo generation**, not database size. Measure it from AWR over at least a week that includes month-end, using the query in Oracle's MAA guide on the `Redo Generated Per Sec` metric in `DBA_HIST_SYSMETRIC_HISTORY`. Then:

```text
Required bandwidth (Mbit/s) ≈ peak redo (MB/s) × 8 × headroom
```

Practitioners commonly use 1.3 to 1.5 as headroom so the link can also **catch up after an outage** without saturating. **Example:** peak redo of 25 MB/s at month-end gives 25 × 8 = 200 Mbit/s, so plan for about 300 Mbit/s **dedicated** to redo, not shared with backup traffic.

Three things change the numbers:

1. **Redo compression** shrinks traffic but requires the **Advanced Compression** option and costs CPU on both sides.
2. **Several standbys** multiply the traffic leaving the primary (a cascading standby or Far Sync can relay instead).
3. **RAC** adds the redo of every instance together.

For latency and throughput tuning (TCP socket buffers, SDU size), Oracle's MAA network assessment uses the `oratcptest` tool to measure the link before go-live.

## Decision 5: topology

```mermaid
flowchart LR
  subgraph A["Site A"]
    P[(Primary)]
  end
  subgraph A2["Near site A, under 100 km"]
    FS[Far Sync instance<br/>no data files]
  end
  subgraph B["Site B, far away"]
    S[(Standby)]
  end
  subgraph C["Third site"]
    OB[Observer]
  end
  P -- SYNC --> FS
  FS -- ASYNC --> S
  OB -.-> P
  OB -.-> S
```

| Pattern | What it gives | Cost |
|---|---|---|
| **One local SYNC + one remote ASYNC standby** | Zero data loss for local failures, protection from a regional disaster | Two full copies of the database |
| **Far Sync** (Active Data Guard licence) | Zero data loss over long distance: the primary commits against a nearby lightweight instance that holds only control file and redo logs, which forwards ASYNC to the far standby | ADG licence, plus a small server near the primary |
| **Cascading standby** | A standby forwards redo to others, offloading the primary's network | Downstream standbys lag slightly more |
| **Snapshot standby for testing** | The DR copy doubles as a realistic read-write test system, then flashes back | No protection while it is a snapshot (redo is still received, but not applied) |

## Decision 6: automate failover or not?

**Fast-Start Failover (FSFO)** lets the Broker fail over without a human. An **observer** process (on a third site, so it can tell "primary down" from "network split") watches both databases. The key properties and their defaults in Oracle's documentation:

- `FastStartFailoverThreshold`, default **30 s**: how long the observer and the target standby must lose contact with the primary before failing over.
- `FastStartFailoverLagLimit`, default **30 s** in Maximum Performance: FSFO is refused if the standby is further behind than this. This caps the data loss automation may accept.
- Automatic **reinstatement** of the old primary when it comes back, if Flashback Database is on.
- Up to three observers can be registered (one active, others on standby) from 12.2.

| For FSFO | Against FSFO |
|---|---|
| RTO of minutes without waiting for an on-call DBA to wake up | Needs a genuinely independent third site for the observer |
| Removes human hesitation at 3 a.m. | Application servers must follow the primary automatically too, or the database fails over and the application doesn't |
| Built-in safeguards (lag limit, observer quorum) prevent split brain | Some organisations require a human decision for a site failover for regulatory or business reasons |

## Decision 7: licensing

Data Guard itself is **included in Enterprise Edition**. **Active Data Guard** (real-time query, Far Sync, automatic block repair, DML redirection, DBMS_ROLLING upgrades) is a separately licensed option, and it must be licensed on the primary **and** on the standby. The standby's processors must be licensed for Enterprise Edition whenever it runs. Details in [[oracle-licensing]]. SAP customers often buy Oracle through SAP, with its own rules about which options are included; check the relevant SAP note before designing on ADG features.

## Three reference designs

| | A. Metro DR for ERP | B. Long-distance DR, low budget | C. Zero data loss over distance |
|---|---|---|---|
| Sites | Two data centres 30–60 km apart | Two cities 800+ km apart | Two cities plus a node near the primary |
| Transport / mode | FASTSYNC, Maximum Availability | ASYNC, Maximum Performance | SYNC to Far Sync, ASYNC onward, Maximum Availability |
| RPO / RTO target | 0 / ~15 min | Seconds / 1–2 h | 0 / ~15 min |
| Automation | FSFO with observer at a third location | Manual failover, rehearsed twice a year | FSFO |
| Licences | EE (+ ADG if the standby serves reports) | EE only | EE + ADG |
| Main risk | Both sites in the same disaster zone | Data loss of in-flight redo | Complexity, cost |

::: gap Interview the copy of me
- Which of these three was closest to our ERP design? What were the distance and RTT between sites?
- What redo rate did we see at month-end, and what link did we buy?
- Was failover manual or FSFO? Who had authority to declare a disaster?
:::

```flashcards
Which protection mode can shut down the primary? | Maximum Protection.
What does Maximum Availability do if the standby disappears? | Waits up to NetTimeout, then continues unprotected and resyncs later.
Bandwidth sizing input? | Peak redo rate from AWR (Redo Generated Per Sec), times 8, plus headroom.
What is a Far Sync instance? | A lightweight relay near the primary (control file and redo logs only) that receives SYNC and forwards ASYNC; needs ADG.
FastStartFailoverThreshold default? | 30 seconds.
FastStartFailoverLagLimit default in Maximum Performance? | 30 seconds.
Where should the observer run? | On a third site, independent of primary and standby.
Is Data Guard separately licensed? | No, it is included in EE; Active Data Guard is a separate option on primary and standby.
```

## References

- Oracle, *Data Guard Concepts and Administration 19c*, [Protection Modes](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/oracle-data-guard-protection-modes.html).
- Oracle, *Data Guard Broker*, [FastStartFailoverThreshold](https://docs.oracle.com/en/database/oracle/oracle-database/26/dgbkr/faststartfailoverthreshold.html) and [FastStartFailoverLagLimit](https://docs.oracle.com/en/database/oracle/oracle-database/26/dgbkr/faststartfailoverlaglimit.html) property references; [Managing Fast-Start Failover](https://docs.oracle.com/en/database/oracle/oracle-database/26/dgbkr/managing-fast-start-failover.html).
- Oracle, *High Availability Overview and Best Practices 19c*, [Plan an Oracle Data Guard Deployment](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/plan-oracle-data-guard-deployment.html) and [Redo Transport Troubleshooting and Tuning](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/redo-transport-troubleshooting-and-tuning.html).
- Oracle, *Database Licensing Information User Manual 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dblic/index.html).
