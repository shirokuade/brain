---
title: Exadata deep dive: Smart Scan, storage cells and what made SuperCluster fast
group: erp
summary: The Exadata storage software inside SuperCluster and every Exadata, explained. Storage cells, Smart Scan offload and when it happens, storage indexes, Hybrid Columnar Compression, Smart Flash Cache and Flash Log, IORM, the network fabric, and how to prove offload is working.
order: 3.1
tags: exadata, smart scan, storage cell, cellcli, offload, storage index, hybrid columnar compression, hcc, smart flash cache, flash log, iorm, infiniband, roce, supercluster
links: oracle-supercluster, oracle-database-rac, rac-interview, oracle-licensing, sparc-to-x86-migration, storage-fundamentals, capacity-planning
---

*Deep dive for the [[oracle-supercluster|SuperCluster]] page. Related: [[oracle-database-rac|RAC chapter]].*

Oracle SuperCluster, which I worked with, combined SPARC compute with **Exadata storage servers**. The storage software is the same idea that powers every Exadata, now on x86 and in Oracle's clouds. Understanding it explains why Oracle-heavy estates pay for engineered systems, and what you lose if you migrate off them ([[sparc-to-x86-migration]]).

## 1. The core idea: storage that understands SQL

On ordinary storage, a query that scans a 2 TB table reads 2 TB from disk, sends 2 TB across the SAN to the database server, and the database throws most of it away. Exadata **storage cells** run Oracle software that can apply part of the query themselves:

- **Predicate filtering:** only rows matching the `WHERE` clause come back.
- **Column projection:** only the columns the query needs come back.
- **Join filtering** (Bloom filters), and some functions, evaluated in storage.

That is **Smart Scan**. The database servers receive a small fraction of the data and do less work.

```mermaid
flowchart LR
  subgraph DB["Database server"]
    Q["SELECT region, SUM(amount)<br/>FROM sales WHERE year = 2025"]
  end
  subgraph CELLS["Exadata storage cells"]
    C1["Cell 1: scan, filter year=2025,<br/>return 2 columns"]
    C2[Cell 2: same, in parallel]
    C3[Cell 3: same, in parallel]
  end
  Q -- predicate + column list --> C1 & C2 & C3
  C1 -- few MB --> Q
  C2 -- few MB --> Q
  C3 -- few MB --> Q
```

## 2. When Smart Scan happens (and when it doesn't)

Smart Scan only applies to **full scans** (table or fast full index scans) that use **direct path reads**, typically large scans and parallel queries. Single-block lookups by index, the bread and butter of OLTP and SAP dialog steps, go through the normal buffer cache and benefit instead from **flash** and the fast fabric. Important consequences:

- An OLTP system on Exadata is fast mostly because of flash and network, not Smart Scan.
- Reports, batch jobs and analytics see the dramatic gains.
- Adding an index to "fix" a slow report on Exadata can make it slower by turning a Smart Scan into many single-block reads.

## 3. The other cell features

| Feature | What it does | Benefit |
|---|---|---|
| **Storage indexes** | Cells keep in-memory min/max values per region of each table | Skip whole regions that can't match the predicate: I/O avoided entirely |
| **Hybrid Columnar Compression (HCC)** | Stores data column-wise within compression units ("Query" and "Archive" levels) | Often several-fold to 10×+ smaller for warehouse and archive data; Smart Scan can work on compressed data. Exadata/Oracle storage only |
| **Smart Flash Cache** | Caches hot blocks on flash in the cells, write-back capable | OLTP read and write latency |
| **Smart Flash Log** | Writes redo to disk and flash in parallel, acknowledges whichever finishes first | Smooths `log file sync` outliers |
| **IORM** (I/O Resource Manager) | Prioritises I/O between databases and workloads sharing the cells | Consolidation without noisy neighbours |

## 4. The fabric

SuperCluster and earlier Exadata generations used **InfiniBand** between database servers and cells (and for the RAC interconnect). From the Exadata X8M generation (2019), Oracle moved to **RoCE** (RDMA over Converged Ethernet) with persistent memory in the storage tier, and later generations replaced that with DRAM-based memory tiers. The principle stays: **RDMA** lets the database read from storage memory in microseconds, bypassing much of the network stack.

## 5. Proving offload is working

Two families of statistics answer "is Smart Scan doing anything?":

```sql
SELECT name, ROUND(value/1024/1024/1024,1) AS gb
FROM   v$sysstat
WHERE  name IN ('cell physical IO bytes eligible for predicate offload',
                'cell physical IO interconnect bytes returned by smart scan',
                'cell physical IO bytes saved by storage index');
```

- *Eligible for predicate offload* vs *returned by smart scan* shows how much data the cells filtered out.
- *Saved by storage index* shows I/O avoided entirely.
- Per SQL statement, the execution plan shows `TABLE ACCESS STORAGE FULL`, and SQL Monitor reports the cell offload efficiency.

On the cells themselves, administrators use **CellCLI** (`LIST CELL DETAIL`, `LIST METRICCURRENT`, `LIST FLASHCACHE DETAIL`), or `dcli` to run a command across all cells.

## 6. The engineered-system decision, revisited

| Keep / choose Exadata | Move to generic x86 + SAN |
|---|---|
| Large Oracle estate with heavy batch and reporting (Smart Scan, HCC) | Mostly OLTP that fits in memory and flash anyway |
| Consolidating many databases with IORM | Few databases, or moving off Oracle (e.g. SAP to HANA) |
| Want one vendor for the whole stack | Want vendor choice and commodity pricing |
| Oracle licensing optimised around Exadata cores | Licence model built around VMware or cloud |

::: remember Smart Scan in one sentence
**"Exadata moves the WHERE clause to the disks."** Big scans get dramatically faster; single-row lookups get faster mainly because of flash and RDMA.
:::

::: gap Interview the copy of me
- Which databases on our SuperCluster benefited most from Smart Scan, and did we use HCC?
- When SuperCluster reached end of life, what was the replacement plan: Exadata, x86, or HANA?
:::

```flashcards
What does Smart Scan offload to storage? | Predicate filtering, column projection, some joins and functions.
Which scans can use Smart Scan? | Full scans with direct path reads (large/parallel scans).
What is a storage index? | In-memory min/max per region in each cell, used to skip I/O.
What is HCC? | Hybrid Columnar Compression: column-wise compression units, Exadata/Oracle storage only.
Smart Flash Log does what? | Writes redo to disk and flash in parallel; first completion acknowledges.
Statistic showing data filtered by cells? | Compare 'eligible for predicate offload' with 'returned by smart scan'.
Fabric in SuperCluster vs recent Exadata? | InfiniBand; RoCE from X8M onwards.
```

## References

- Oracle, *Exadata System Software documentation* (User's Guide: Smart Scan, storage indexes, IORM, CellCLI): [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
- Oracle, *SuperCluster M7/M8 documentation library*: [docs.oracle.com](https://docs.oracle.com/cd/E58626_01/index.html)
- Oracle, *Database Reference 19c* (V$SYSSTAT cell statistics): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/refrn/index.html)
