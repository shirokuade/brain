---
title: SQL Server deep dive 2: Always On, performance troubleshooting and interview questions
group: infra
summary: Availability groups and the promise that "synchronous" does not always keep, two queues that tell loss and delay, a method for slow systems that starts with waiting, licences for the second server, and interview answers.
order: 9.2
tags: sql server, always on, availability groups, synchronous commit, asynchronous commit, listener, readable secondary, automatic failover, forced failover, fci, distributed ag, wait statistics, pageiolatch, writelog, cxpacket, query store, parameter sniffing, index maintenance, statistics, licensing, interview
links: sql-server, sql-server-internals, windows-clustering-hybrid-identity, oracle-data-guard, linux-performance, oracle-licensing, bia-dr-strategy, vmware-vsphere
---

*Part 2 of the [[sql-server|SQL Server chapter]]. Previous: [[sql-server-internals|storage engine and backups]].*

The first page kept the data safe. This one keeps the service available and fast. The interview part is at the end.



## 1. Availability groups

A group of databases has one **primary** and up to **eight secondary** copies. Each server has its own disks. Changes travel as log records. A Windows cluster decides who is primary, and the application connects to a **listener**, a name that follows the primary.

```mermaid
flowchart LR
  A[Application] --> L[Listener]
  L --> P[(Primary<br/>site A)]
  P -->|synchronous| S[(Secondary<br/>site A)]
  P -->|asynchronous| D[(Secondary<br/>site B)]
```

- **Synchronous:** the commit waits until the secondary has written the log. Up to five copies including the primary, since 2019. Automatic failover is possible.
- **Asynchronous:** the commit does not wait. For distance. A failover can lose data and must be forced by a person.

### The promise with a small print

Many people say: "Synchronous means that we never lose data." Look at what happens when the secondary disappears:

1. For **10 seconds** by default, commits wait.
2. Then the primary marks it as disconnected **and continues alone**.
3. If the primary fails now, everything since step 2 is lost.

SQL Server prefers to stay available. If the business prefers "rather stop than lose", set `REQUIRED_SYNCHRONIZED_SECONDARIES_TO_COMMIT = 1`. Then the primary refuses writes without a healthy copy, and you should have two synchronous copies. Oracle offers the same choice under other names: *Maximum Availability* and *Maximum Protection* ([[data-guard-design]]).

### Two queues

```sql
SELECT ar.replica_server_name, drs.synchronization_state_desc,
       drs.log_send_queue_size AS not_sent_kb,
       drs.redo_queue_size     AS not_applied_kb, drs.redo_rate
FROM sys.dm_hadr_database_replica_states drs
JOIN sys.availability_replicas ar ON drs.replica_id = ar.replica_id;
```

- **Not sent** is what you would *lose*.
- **Not applied** is how long you would *wait*. An example: 6,000,000 KB with a rate of 50,000 KB/s means **2 minutes** before the database opens after a failover.

::: remember Send is loss, redo is delay
Two different numbers, two different alarms.
:::

### What is not copied

Logins, jobs and linked servers do not belong to a database, and stay behind. **Contained availability groups** (2022) take logins and jobs with them. Otherwise, compare both servers with a script every week. And in the connection string, `MultiSubnetFailover=True` makes clients find the new address quickly.

### Which form?

| | Cluster instance (FCI) | Availability group |
|---|---|---|
| Disks | One shared set | Each has its own |
| Protects against loss of storage | No | Yes |
| Moves | The whole instance with logins | Selected databases |
| Second copy for reading | No | Yes, Enterprise Edition |
| Standard Edition | Two nodes | *Basic* form: one database, two copies |

An FCI is still a good answer for many small databases with good storage. It is simpler and needs less space.

## 2. Slow: ask what it waits for

A query either works or waits. SQL Server counts every wait. So begin there and not with adding processors.

| Wait | Usually means | Look at |
|---|---|---|
| `PAGEIOLATCH_*` | Reading from disk | First *why so much is read*: a missing index? Then the disk |
| `WRITELOG` | Writing the log | Delay of the log disk, many tiny commits |
| `HADR_SYNC_COMMIT` | Waiting for the synchronous copy | Network, log disk on the other side |
| `LCK_*` | Somebody holds a lock | The head of the chain |
| `CXPACKET` | Parallel work | Often normal. Look at `MAXDOP` and cost threshold |
| `RESOURCE_SEMAPHORE` | No memory for sorting | Bad estimates, too large requests |

The counters begin at the last start of the server. A value over 200 days says little about this morning. Take them twice, 60 seconds apart, and compare.

Then use **Query Store** to find the statement. It keeps plans and times over weeks, so you can see: *this query took 40 ms until Tuesday and 9 seconds since then, with a new plan.* You can force the old plan with one click and look for the reason in peace.

**A typical reason: parameter sniffing.** The first call after a restart asks for a customer with 3 orders, and SQL Server chooses a plan for few rows. The next one asks for a customer with 2 million orders and gets the same plan. Users say: "It is slow only for some customers, and only sometimes." Since 2022, SQL Server can keep several plans for such cases.

**On statistics and indexes.** Old statistics lead to bad plans, so update them often. Rebuilding all indexes every night was right for old disks. On modern storage it mainly fills the log and slows down the copies. Measure if anybody benefits.

## 3. On virtual servers

- No overcommitment of processors for important databases, and a memory reservation ([[vsphere-design-operations]]).
- Separate virtual disks for data, log and tempdb, with 64 KB units.
- A snapshot of a busy database server can freeze it for seconds, and the cluster believes that it is dead. Coordinate the backup product with the cluster's timeouts.

## 4. Licences for the second server

SQL Server is licensed by core, with at least four per virtual machine. With **Software Assurance** or a subscription, each licensed server may have **passive** copies without extra licences: one for high availability, one for disaster recovery, and one for disaster recovery in Azure.

*Passive* means that it serves no users. As soon as a report reads from it, it is active and needs licences. **Without Software Assurance, there is no free passive copy at all.** Somebody who connects a reporting tool to the "free" secondary has just bought a server. Tell the reporting team.

Limits of Standard Edition: 24 cores and 128 GB up to version 2022, and **32 cores and 256 GB in 2025** ([[sql-server]]). Old advice about "Enterprise because of memory" may no longer be true.

## 5. Interview questions, with answers

**"Design for zero loss locally and 15 minutes at the other site."**
*Short:* two synchronous copies at site A, one asynchronous at site B, witness at a third place, log backups every 15 minutes to storage that cannot be changed. *Full:* explain the 10 seconds, and ask if the business wants to stop or to continue without protection. Explain that copies repeat a deletion, so backups remain. Test twice a year. *Trap:* promising zero loss without mentioning the small print.

**"02:00, the log disk is full."**
*Short:* ask why it cannot be reused, then act. *Full:* `LOG_BACKUP`: make one. `ACTIVE_TRANSACTION`: find the owner. Copy behind: repair it, or remove it from the group and build it again tomorrow. If nothing helps quickly, add a second log file on another disk, to win time. *Trap:* switching to the simple model. It breaks the chain, and until the next full or differential backup you cannot restore to a point in time. *Next question:* what happens tomorrow? An alarm at 70%, and a problem record ([[itil-incident-problem-change]]).

**"Slow since this morning."**
*Short:* what changed, and what does it wait for? *Full:* two measurements of waits, blocking chain, Query Store for new plans, then the server and storage. *Trap:* restarting. It removes the evidence, empties the cache, and sometimes helps by accident, because plans are new. Then it returns.

**"Oracle Data Guard or SQL Server availability groups?"**
*Full:* the same principle: send the log, apply it there. Data Guard copies the whole database. An availability group copies selected databases of an instance. Data Guard needs no cluster and can use an observer. A group normally uses a Windows cluster with votes. In both, the difficult part is not the technology. It is deciding who may give the order to switch ([[oracle-data-guard]]).

```flashcards
What happens when a synchronous secondary is gone for more than 10 seconds? | The primary continues alone, and later changes are unprotected.
Which setting makes the primary refuse writes instead? | REQUIRED_SYNCHRONIZED_SECONDARIES_TO_COMMIT.
Which queue is loss and which is delay? | Send queue is loss, redo queue is delay.
Why compare waits over 60 seconds? | The counters add up since the last start.
Slow only for some customers, sometimes? | Parameter sniffing: one plan for very different values.
When does a passive copy need licences? | When it serves users, or when there is no Software Assurance.
Why not restart a slow server at once? | It destroys the evidence and may hide a plan problem.
```

## References

- Microsoft, *What is an Always On availability group?*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/overview-of-always-on-availability-groups-sql-server)
- Microsoft, *Availability modes*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/availability-modes-always-on-availability-groups)
- Microsoft, *Query Store*: [learn.microsoft.com](https://learn.microsoft.com/en-us/sql/relational-databases/performance/monitoring-performance-by-using-the-query-store)
- Microsoft, *Licensing guidance for SQL Server*: [microsoft.com](https://www.microsoft.com/licensing/guidance/SQL)
- Broadcom, *Architecting Microsoft SQL Server on VMware vSphere*: [vmware.com](https://www.vmware.com/docs/sql-server-on-vmware-best-practices-guide)
