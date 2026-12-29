---
title: Exadata deep dive: Smart Scan, storage cells and what made SuperCluster fast
group: erp
summary: Why some database machines are so fast: storage that answers questions and does not only deliver blocks. With a calculated example, the conditions, the other features, how to prove the effect, and what to consider before leaving the platform.
order: 3.1
tags: exadata, smart scan, storage cell, cellcli, offload, storage index, hybrid columnar compression, hcc, smart flash cache, flash log, iorm, infiniband, roce, supercluster
links: oracle-supercluster, oracle-database-rac, rac-interview, oracle-licensing, sparc-to-x86-migration, storage-fundamentals, capacity-planning
---

*Deep dive for the [[oracle-supercluster|SuperCluster]] page. Related: [[oracle-database-rac|RAC chapter]].*

Oracle SuperCluster, one of the platforms I worked with, combined SPARC servers with **Exadata storage servers**. SuperCluster is history, but its storage idea lives in every Exadata today, in data centers and in the cloud.

::: gap Interview the copy of me
- Which databases on our SuperCluster benefited most from Smart Scan, and did we use HCC?
- When SuperCluster reached end of life, what was the replacement plan: Exadata, x86, or HANA?
:::

## 1. Send the question, not the table

Imagine a warehouse. In the usual system, you ask for all boxes, have them driven to your office, open each one and send most of them back. With **Smart Scan**, you tell the warehouse: "only 2025, and only region and amount". The staff open the boxes there and send you one envelope.

A calculated example, with invented but realistic values. A table of 2 TB has 40 columns and ten years of data. The query needs one year and three columns.

| | Ordinary storage | Smart Scan with 3 storage servers |
|---|---|---|
| Read | 2 TB | 2 TB, divided by three |
| Speed | Two 8 Gbit links, 1.6 GB/s | 20 GB/s each, 60 GB/s |
| Time to read | **21 minutes** | **33 seconds** |
| Sent to the database | 2 TB | 2 TB × 1/10 × 3/40 = **15 GB** |

There are two separate gains: many servers read in parallel close to the data, and little has to travel. The second also frees database processors, which carry the expensive licences.

For scale, Oracle's data sheet for the present generation (X11M) states up to 100 GB/s of scanning from flash for *each* storage server. These are the vendor's figures under favourable conditions.

## 2. When it works

All three conditions must be true:

1. **A full scan** of a table or index. A lookup by index needs one block, and there is nothing to filter.
2. **Direct reading,** past the common cache. Oracle decides this itself, mostly for large tables and parallel queries.
3. **Data on Exadata storage.**

Three practical consequences:

- **SAP dialog steps and order entry hardly use it.** They benefit from flash and the fast network.
- **A helpful index can hurt.** It may replace one fast scan by a million single reads. When moving a reporting system to Exadata, test with some old indexes made *invisible*. This can be reversed at once, unlike dropping them.
- **Functions may prevent filtering.** The storage knows many functions, but not all. `V$SQLFN_METADATA` shows which can be offloaded.

## 3. The other ideas

| Feature | Idea | Best for |
|---|---|---|
| **Storage index** | The server remembers the smallest and largest value for each region, and skips regions that cannot match | Data loaded in order of date |
| **Columnar compression (HCC)** | Stores columns together, so that equal values stand side by side | History that no longer changes |
| **Flash cache** | Hot blocks on flash, automatically | Everything |
| **Flash log** | Writes redo to two places and accepts the first answer | Steady commits |
| **Memory tier** | The database reads directly from the memory of the storage server | Single reads. The data sheet states about 14 microseconds |
| **I/O manager** | Divides the speed between databases | Many databases on one machine |

**The best I/O is none.** If sales are loaded day by day, the storage index lets the server skip nine of ten years without reading them. If the same data is loaded in random order, each region contains every year and nothing can be skipped. So the *order of loading* decides about performance, which surprises most people.

**Columnar compression needs care.** It works well for data that is loaded once. Changing one row may lock a whole group of rows, and it may be stored less compactly afterwards. Use it for closed years and not for current orders.

## 4. Prove it

```sql
SELECT name, ROUND(value/1024/1024/1024) AS gb
FROM   v$sysstat
WHERE  name IN (
  'cell physical IO bytes eligible for predicate offload',
  'cell physical IO bytes saved by storage index',
  'cell physical IO interconnect bytes returned by smart scan');
```

Read the result as a story. For example: 2,000 GB were *eligible*, 1,500 GB were *skipped* thanks to storage indexes, and 15 GB were *returned*. If "eligible" is close to zero, you have an expensive machine that is used like an ordinary one.

In an execution plan, `TABLE ACCESS STORAGE FULL` means that offloading is *possible*. Only the statistics show whether it *happened*.

## 5. Staying or leaving

| Reasons to stay on engineered systems | Reasons to leave |
|---|---|
| Large reports and batch runs that use Smart Scan | Mostly single reads that fit in flash and memory |
| Many Oracle databases on few licensed cores | The applications are moving away from Oracle, for example to HANA |
| One vendor responsible for the whole stack | Independence from one vendor |

Before you leave, look for hidden dependencies:

1. **Compressed data grows.** HCC is tied to Oracle's storage. 50 TB compressed five to one become 250 TB elsewhere. The new storage must be bought for the second number.
2. **Reports become slow.** Measure the offload share of the twenty largest reports. They need new indexes, partitions or an in-memory option.
3. **More processor work.** Filtering returns to the database servers, and so to the licences.

I would present these as three numbers in the first meeting. They change more business cases than the price of the hardware ([[sparc-to-x86-migration]], [[oracle-licensing]]).

::: remember Move the WHERE to the warehouse
Smart Scan moves the **WHERE** to the storage. Big questions become fast. Small questions become fast for another reason: flash and memory.
:::

```flashcards
What does Smart Scan send back to the database? | Only matching rows and the needed columns.
A 2 TB table, 1 of 10 years, 3 of 40 columns: how much is returned? | About 15 GB.
Which reads cannot use Smart Scan? | Single-block reads through an index.
Why does the order of loading matter? | Storage indexes can skip regions only if each region holds a narrow range of values.
When is columnar compression a bad idea? | For rows that still change often.
What does "eligible" close to zero tell you? | The system hardly uses Smart Scan.
50 TB compressed 5:1 with HCC: how much space elsewhere? | About 250 TB, unless another method compresses it.
```

## References

- Oracle, *Exadata X11M data sheet*: [oracle.com](https://www.oracle.com/bz/a/ocom/docs/engineered-systems/exadata/exadata-x11m-ds.pdf)
- Oracle, *Exadata System Software documentation*: [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
- Oracle, *Database Reference: V$SQLFN_METADATA*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/index.html)
