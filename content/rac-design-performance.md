---
title: RAC deep dive 3: design choices, performance and when not to use RAC
group: erp
summary: When RAC is the right answer and when it is an expensive misunderstanding. Five alternatives with recovery times and price, why a cluster can be slower than one server, how to cure hot blocks, and sizing the private network.
order: 4.3
tags: rac, design, performance, gc wait, hot block, sequence cache, application partitioning, rac one node, extended cluster, stretch cluster, maa, sap, licensing, ha comparison
links: oracle-database-rac, rac-internals, rac-operations, rac-interview, oracle-data-guard, oracle-licensing, bcp-dr-fundamentals, vmware-vsphere, sap-infrastructure, capacity-planning
---

*Part 3 of the [[oracle-database-rac|RAC chapter]]. Previous: [[rac-operations|building and running]]. Next: [[rac-interview|questions and answers]].*

RAC is often bought for a problem it does not solve. The skill of an architect is to ask first: *which failure do you want to survive, and in what time?*

::: gap Interview the copy of me
- Was SAP on RAC or single instance with Data Guard? Why?
- Did we ever see gc contention in AWR? What was the fix?
- What drove the RAC decision for the ITSM database?
:::

## 1. Name the failure

| Failure | RAC | What helps instead |
|---|---|---|
| A server dies | **Yes** | |
| A server must be patched | **Yes** | |
| The storage fails | No | Data Guard, or mirroring over two arrays |
| Someone deletes data | No | Flashback, backup ([[oracle-rman-backup]]) |
| The site is lost | No | Data Guard ([[oracle-data-guard]]) |
| The application has an error | No | Tests |
| "It is too slow" | **Perhaps** | Tuning first |

In most companies, the last three happen more often than the first.

## 2. Five designs

| Design | After a server failure | Cost | Good for |
|---|---|---|---|
| One instance on a virtual machine, restarted by the platform | Minutes | Low, but check Oracle's rules for VMware | Departments |
| One instance, restarted by Clusterware | Minutes | Low | Important, but patient |
| **RAC One Node** | Minutes. Planned moves without interruption | Medium | Maintenance in working hours |
| **RAC** | Seconds | High | Cannot wait minutes |
| **Data Guard**, automatic failover | Often below a minute or two | Second server and licences, second *data* | Server *and* site |

The last line deserves attention. If you need a second site anyway, Data Guard with automatic failover may give enough availability without RAC. Compare the *whole* cost, including the people who can operate it ([[data-guard-design]]).

**A worked price.** Two servers with 16 cores, core factor 0.5: 16 processor licences. RAC at the list price of $23,000 for each: $368,000, and $81,000 of support every year. Over five years, that is about **$773,000** before discounts. What does it buy? Suppose that servers fail once a year and RAC saves 8 minutes each time. Then 40 minutes in five years cost $19,000 *per minute*. For a stock exchange, this is cheap. For most systems, planned maintenance is the better argument: twelve patch windows of two hours are 24 hours in three years.

### A cluster over two sites

Nodes can stand in two buildings some kilometres apart, with data mirrored between them and a voting file at a third place. A site failure then takes seconds. But each block transfer and each write now travels. Light in fibre needs about 1 ms for 100 km there and back, and equipment adds more. And there is still one logical database, so an error is mirrored at once. Local RAC with Data Guard to the second site is usually the calmer design.

## 3. Why two can be slower than one

Suppose that a transaction reads 200 blocks.

- **One server:** all in memory at about 0.001 ms each: 0.2 ms.
- **Two nodes, 10% of the blocks were last changed by the other:** 20 × 0.4 ms = **8 ms**, plus the rest.

The transaction is forty times slower, and every graph of the hardware looks healthy. If the workloads are separated, so that only 1% must travel, it is 0.8 ms and nobody notices. **Placement matters more than bandwidth.**

The signs in an AWR report: much time in events that begin with `gc`, especially `gc buffer busy`, and a long list of transfers for a few objects.

| Cause | Why | Cure |
|---|---|---|
| **An index that grows at one end** | Each new order number goes to the same last block, wanted by all nodes | Larger sequence cache, *scalable sequences* (from 18c), hash partitions, reversed key |
| **A sequence with small cache** | Nodes ask one another for numbers | `CACHE 1000 NOORDER`, or more |
| **A small table changed by everybody** | Counters, status flags | Change the design |
| **Mixed workloads** | Batch and online touch the same rows | Services on different nodes |
| **Missing index** | Reads far too many blocks | Tune the statement first, because RAC multiplies bad SQL |

Each cure has its price. A large cache leaves gaps in the numbers after a restart, so ask the business whether invoice numbers may have gaps. A reversed index can no longer be read as a range, such as "all orders of March". Hash partitions have a similar limit.

::: remember RAC multiplies
A good application becomes more available. A bad one becomes slow in more places at once. Oracle's own guide says that an application which does not scale on one large server will not scale on RAC.
:::

## 4. Sizing the private network

From the AWR report: 30,000 blocks per second, received and sent together, of 8 KB each.

30,000 × 8,192 bytes = 246 MB/s ≈ **2 Gbit/s**. With other messages and a reserve for peaks, plan 5. Two links with 10 Gbit/s each are enough, and either one alone must carry everything.

Bandwidth is seldom the problem. **Delay** is. A transfer should take a fraction of a millisecond. If it takes several, look for a processor that is too busy to answer, lost packets, or a private network that somebody has shared with the backup.

## 5. SAP on RAC

SAP supports RAC under defined conditions, which are described in SAP's own notes. A typical arrangement gives each SAP application server its own service, so that its users work on one instance. Updates, batch and printing are placed deliberately. The lock service of SAP itself needs its own cluster, because RAC does not protect it ([[sap-ha-dr]]).

## 6. Decide in five sentences

1. The most likely failure for this system is ____.
2. The business tolerates ____ minutes, and has signed that.
3. The cheapest design that achieves this is ____.
4. We tested the application on two nodes under real load, and ____.
5. The people who will operate it at 03:00 are ____.

If the fifth line stays empty, choose the simpler design.

```flashcards
Name three problems that RAC does not solve. | Loss of storage, deleted data and loss of the site.
Two servers of 16 cores, factor 0.5, RAC at $23,000: list price? | $368,000.
200 blocks, 10% from the other node at 0.4 ms: added time? | 8 ms.
Why is an ever-growing order number bad for RAC? | All nodes insert into the same last index block.
Price of a large sequence cache? | Gaps in the numbers.
30,000 blocks of 8 KB per second: bandwidth? | About 2 Gbit/s.
What does RAC One Node offer? | One active instance that can move to another node without interruption for planned work.
```

## References

- Oracle, *Design and deployment techniques for RAC*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/design-and-deployment-techniques.html)
- Oracle, *Maximum Availability Architecture*: [oracle.com](https://www.oracle.com/database/technologies/high-availability/maa.html)
- Red Gate Simple Talk, *Oracle sequences: RAC*: [red-gate.com](https://www.red-gate.com/simple-talk/databases/oracle-databases/oracle-sequences-rac)
- Oracle, *Technology price list*: [oracle.com](https://www.oracle.com/corporate/pricing/)
