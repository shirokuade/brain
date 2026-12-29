---
title: SQL Server deep dive 2: Always On, performance troubleshooting and interview questions
group: infra
summary: Keeping SQL Server available and fast. Availability Groups in depth (commit modes, listener, readable secondaries, failover types, distributed AGs), FCIs compared, a wait-statistics method for performance, Query Store, index and statistics maintenance, licensing traps, and senior interview answers.
order: 9.2
tags: sql server, always on, availability groups, synchronous commit, asynchronous commit, listener, readable secondary, automatic failover, forced failover, fci, distributed ag, wait statistics, pageiolatch, writelog, cxpacket, query store, parameter sniffing, index maintenance, statistics, licensing, interview
links: sql-server, sql-server-internals, windows-clustering-hybrid-identity, oracle-data-guard, linux-performance, oracle-licensing, bia-dr-strategy, vmware-vsphere
---

*Part 2 of the [[sql-server|SQL Server chapter]]. Previous: [[sql-server-internals|storage engine and backups]].*

## 1. Always On Availability Groups

An **Availability Group (AG)** replicates a set of databases from a **primary replica** to up to eight **secondary replicas** by shipping log blocks. It runs on Windows Server Failover Clustering for health and failover ([[windows-clustering-hybrid-identity]]), or on Pacemaker on Linux.

```mermaid
flowchart LR
  APP[Application] --> L[AG listener<br/>virtual name + IP]
  L --> P[(Primary<br/>Site A)]
  P -- synchronous commit --> S1[(Secondary 1<br/>Site A, auto failover)]
  P -- asynchronous commit --> S2[(Secondary 2<br/>DR site, readable)]
```

| Setting | Options | Trade-off |
|---|---|---|
| **Availability mode** | **Synchronous commit**: primary waits for the secondary to harden log · **Asynchronous**: doesn't wait | Sync = zero data loss, adds latency; async = for distance |
| **Failover mode** | **Automatic** (sync replicas only) · **Manual** · **Forced** (possible data loss) | Automatic needs sync and healthy quorum |
| **Readable secondary** | No · Read-intent only · Yes | Offload reporting and backups; licensing implications |
| **Listener** | Virtual network name clients connect to | `MultiSubnetFailover=True` in connection strings for fast cross-subnet failover |

It's the SQL Server equivalent of Oracle Data Guard: sync vs async is **Maximum Availability vs Maximum Performance**, the listener is the role-based service, forced failover is failover with possible data loss ([[oracle-data-guard]]).

Health monitoring:

```sql
SELECT ar.replica_server_name, drs.database_id, drs.synchronization_state_desc,
       drs.log_send_queue_size, drs.redo_queue_size, drs.last_commit_time
FROM sys.dm_hadr_database_replica_states drs
JOIN sys.availability_replicas ar ON drs.replica_id = ar.replica_id;
```

**Log send queue** is data not yet sent (your potential data loss for async); **redo queue** is data received but not yet applied (your failover time).

Variants: **Basic AGs** (Standard Edition, one database, two replicas), **contained AGs** (logins and jobs replicate with the AG, SQL Server 2022), **distributed AGs** (an AG of AGs across clusters, used for migrations and multi-region).

### FCI vs AG

| | Failover Cluster Instance | Availability Group |
|---|---|---|
| Storage | Shared (SAN, S2D) | Each replica has its own |
| Protects against | Server failure | Server, storage and site failure |
| Unit | Whole instance (logins, jobs included) | Set of databases |
| Readable copies | No | Yes |

## 2. A method for performance problems: waits first

When a query or server is slow, SQL Server records **what threads waited for**. Start there rather than guessing.

```sql
SELECT TOP 10 wait_type, wait_time_ms/1000.0 AS wait_s,
       100.0*wait_time_ms/SUM(wait_time_ms) OVER() AS pct
FROM sys.dm_os_wait_stats
WHERE wait_type NOT LIKE 'SLEEP%' AND wait_type NOT IN ('BROKER_TASK_STOP','XE_TIMER_EVENT','LAZYWRITER_SLEEP')
ORDER BY wait_time_ms DESC;
```

| Top wait | Usually means | Look at |
|---|---|---|
| `PAGEIOLATCH_*` | Reading data pages from disk | Storage latency, missing indexes, memory pressure ([[linux-performance]] for the same thinking) |
| `WRITELOG` | Log flush latency | Log disk latency; sync AG replica latency |
| `CXPACKET` / `CXCONSUMER` | Parallelism | MAXDOP and cost threshold for parallelism (raise the default 5) |
| `LCK_M_*` | Blocking | Long transactions, isolation level, indexing |
| `SOS_SCHEDULER_YIELD` | CPU pressure | Expensive queries, plan regressions |
| `HADR_SYNC_COMMIT` | Waiting for sync secondary | Network and secondary disk latency |

Then find the queries responsible with **Query Store** (on by default for new databases since SQL Server 2022): top resource consumers, and **plan regressions** where a new plan is slower; you can **force** the previous good plan. **Parameter sniffing** (a plan compiled for one parameter value used for very different ones) is a frequent cause; Parameter Sensitive Plan optimisation in SQL Server 2022 helps.

Maintenance: update **statistics** regularly (stale stats cause bad plans); rebuild or reorganise fragmented indexes based on measured benefit rather than blindly every night.

## 3. On virtualisation and storage

- Separate volumes (or at least separate virtual disks) for data, log and tempdb; log needs low write latency.
- On vSphere, avoid CPU overcommit for production SQL; reserve memory if ballooning is a risk; use paravirtual SCSI adapters ([[vmware-vsphere]]).
- Format data volumes with 64 KB allocation units on Windows.

## 4. Licensing traps

SQL Server is licensed **per core** (minimum four per VM or physical processor) or server + CAL. Points that cost money in audits: **readable or backup-performing secondaries** need licences unless covered by Software Assurance benefits for passive replicas; licensing all physical cores of a host allows unlimited VMs only with SA. Read the current Microsoft licensing guide, as with Oracle ([[oracle-licensing]]).

## 5. Senior interview questions, with answers

**"Design SQL Server HA/DR with RPO zero locally and 15 minutes across regions."**
AG with two synchronous replicas in the primary site for automatic failover (RPO 0, RTO seconds), one asynchronous replica in the DR site (RPO = log send queue, seconds normally), listener with MultiSubnetFailover, cloud or third-site witness, plus log backups every 15 minutes to immutable storage for corruption and ransomware. Validate with failover tests and measure against the BIA ([[bia-dr-strategy]]).

**"The transaction log disk is full at 2 a.m. What do you do?"**
Check `log_reuse_wait_desc`. If LOG_BACKUP: run a log backup now (or add a second log file on another volume temporarily). If ACTIVE_TRANSACTION: find and resolve the open transaction with the application owner. If AVAILABILITY_REPLICA: fix or, as a last resort, remove the lagging replica. Never switch to SIMPLE in a panic without understanding you break the log chain; if you must, take a full backup immediately after. Then problem management: log size, backup schedule, alerting.

**"Users say the system is slow since this morning."**
Compare current waits and Query Store to the baseline; check for a plan regression after statistics updates or deployments; check blocking chains (`sys.dm_exec_requests` with `blocking_session_id`); correlate with storage and host metrics. Fix the cause, then add the signal to monitoring.

```flashcards
Max secondaries in an AG (2019+)? | Eight.
Which replicas can fail over automatically? | Synchronous-commit replicas.
Log send queue vs redo queue? | Send queue = potential data loss; redo queue = failover time.
Connection string flag for multi-subnet listeners? | MultiSubnetFailover=True.
FCI vs AG storage? | FCI shared storage; AG each replica has its own.
Top wait WRITELOG means? | Log flush latency (log disk or sync replica).
Tool to find and fix plan regressions? | Query Store (force the good plan).
Never do in a log-full panic? | Switch to SIMPLE without a full backup afterwards (breaks the chain).
```

## References

- Microsoft Learn, *What is an Always On availability group?*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/overview-of-always-on-availability-groups-sql-server)
- Microsoft Learn, *Availability modes (Always On availability groups)*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/availability-modes-always-on-availability-groups)
- Microsoft Learn, *sys.dm_os_wait_stats*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/system-dynamic-management-views/sys-dm-os-wait-stats-transact-sql)
- Microsoft Learn, *Monitor performance by using the Query Store*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/performance/monitoring-performance-by-using-the-query-store)
- Microsoft, *SQL Server licensing guide*: [microsoft.com](https://www.microsoft.com/en-us/licensing/product-licensing/sql-server)
- VMware/Broadcom, *Architecting Microsoft SQL Server on VMware vSphere* best practices guide: [vmware.com](https://www.vmware.com/docs/sql-server-on-vmware-best-practices-guide)
