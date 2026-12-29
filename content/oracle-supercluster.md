---
title: Oracle SuperCluster: an engineered system
group: erp
summary: A whole data centre row in one cabinet: what is inside a SuperCluster, why the storage does part of the database work, how one machine is divided, the price of having one vendor, and where owners go now that it is no longer sold.
order: 3
tags: supercluster, engineered system, exadata, smart scan, infiniband, sparc m7, sparc m8, zfs storage appliance, domains
links: engineered-system-lifecycle, exadata-smart-scan, sparc-ldoms, sparc-to-x86-migration, oracle-sparc-solaris, project-erp-migration, oracle-database-rac, oracle-licensing, sap-infrastructure
---

*This page is the overview. A deep dive follows: [[engineered-system-lifecycle|patching, ageing and leaving]].*

I have worked with **Oracle SuperCluster**, a cabinet in which Oracle combined its own processors, storage, network and software. It is called an **engineered system**: you don't choose parts that should work together, you buy the result.

## Inside the cabinet

```mermaid
flowchart TB
  C1[SPARC server<br/>database domains,<br/>application domains] --- IB
  C2[SPARC server] --- IB
  IB((InfiniBand<br/>network))
  IB --- E1[(Exadata storage<br/>server)]
  IB --- E2[(Exadata storage<br/>server)]
  IB --- E3[(Exadata storage<br/>server)]
  IB --- Z[(ZFS appliance<br/>shared files)]
```

| Part | Role |
|---|---|
| **SPARC servers** (M7 or M8 processors) | Run databases *and* applications on Solaris, separated in domains ([[sparc-ldoms]]) |
| **Exadata storage servers** | Computers with disks that understand database questions |
| **InfiniBand** | Fast internal network for storage and for the RAC cluster |
| **ZFS storage appliance** | Ordinary file shares and system disks |

What made it different from Exadata was the first line. Exadata runs databases only. A SuperCluster can take the SAP application servers in as well, next to their database.

## The idea worth understanding

Take a table of 1 TB and a question that needs 1 GB of it.

```text
Ordinary storage   sends 1 TB to the server, which throws away 99.9%
Smart Scan         storage filters first and sends about 1 GB
```

The slowest thing in a large report is usually moving data that nobody needs. An Exadata cell knows Oracle's data format, so it applies the `WHERE` condition **where the disk is**. This changes design habits. An index that was vital elsewhere may be useless here, or may even harm, because it makes the database read single blocks when it could scan.

It helps **large scans** and does little for a system that fetches single rows by key. SAP's daily transactions are mostly of the second kind and gain from flash cache instead. Its reports are of the first. The mechanism is explained in [[exadata-smart-scan]].

## One machine, many tenants

Domains divide the processors with hard walls, which has two uses. A badly behaved application can't take the database's processors. And Oracle accepts such domains as **hard partitions**, so you license the cores of the database domain, not the entire server ([[oracle-licensing]]).

```text
Server with 32 cores
  Database domain       12 cores  → licensed for Oracle Database
  Application domain 1  12 cores  → no database licence
  Application domain 2   8 cores  → no database licence
```

*Illustrative.* Storage cells need their own Exadata software licence.

## What you gain, what you give

| Gain | Price |
|---|---|
| Weeks instead of months to install | You buy in steps of a cabinet |
| One vendor to call, with no argument about whose fault it is | One vendor to negotiate with |
| Tested combinations of firmware and software | Patches arrive as one large bundle, planned quarterly |
| Database speed that is hard to copy | Skills that are rare on the market |

The patch bundle deserves attention before purchase. It touches storage cells, network, servers and domains. It can be done in a rolling way, and it still takes a team several long evenings. If your organisation can't grant those evenings, an engineered system slowly becomes an unpatched one.

## Life after the last delivery

SuperCluster M8 was the last generation. Sales ended in **June 2019**, and five years of premier support after that lead to **June 2024** according to [an Oracle ACE's account of the notice](https://ermanarslan.blogspot.com/2024/03/oracle-supercluster-m8-end-of-life-eol.html). Check your own contract for exact dates. SPARC servers as such have a separate and longer timeline ([[oracle-sparc-solaris]]).

| Where to | Keeps | Costs |
|---|---|---|
| **Exadata** on site, or in the cloud | Smart Scan and database features | Data must change byte order from SPARC to x86; applications need another home |
| **SPARC servers with ordinary storage** | Solaris, all applications | Smart Scan is lost; test the reports first |
| **x86 with Linux** | Nothing by itself; most freedom afterwards | A real migration ([[sparc-to-x86-migration]]) |
| **SAP S/4HANA** | The business process | Leaves Oracle Database altogether |

One detail catches teams who choose the second or third path. **Hybrid Columnar Compression** works only on Oracle's own storage. A database compressed from 40 TB to 8 TB needs its 40 TB back elsewhere, both as space and as hours of conversion.

::: remember Buy the result, marry the vendor
An engineered system is fast because it is closed, and hard to leave for the same reason.
:::

::: gap Interview the copy of me
- Which SuperCluster generation, and what ran on it (SAP DB? other Oracle DBs?)?
- How was full-stack patching handled, and how often?
- Database domain vs application domain layout we used.
:::

```flashcards
What could a SuperCluster run that Exadata doesn't? | Applications on Solaris, next to the database.
What does Smart Scan avoid? | Moving data to the server only to throw it away.
Which workload gains little from it? | Single-row access by key.
Why do domains matter for licences? | Oracle accepts them as hard partitions, so only the database domain's cores count.
When did sales of SuperCluster M8 end? | June 2019.
Hidden problem when leaving Oracle storage? | Hybrid Columnar Compression must be undone, so data grows.
```

## References

- Oracle, *SuperCluster documentation*: [docs.oracle.com](https://docs.oracle.com/cd/E58626_01/index.html)
- Oracle, *Exadata documentation*: [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
- Arslan, E. (2024), *Oracle SuperCluster M8: End of Life*: [ermanarslan.blogspot.com](https://ermanarslan.blogspot.com/2024/03/oracle-supercluster-m8-end-of-life-eol.html)
- Oracle, *Partitioning Policy*: [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
