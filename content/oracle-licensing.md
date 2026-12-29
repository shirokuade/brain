---
title: Oracle licensing for architects
group: erp
summary: Processor licences, the core factor table, hard vs soft partitioning, and why infrastructure design decisions can halve (or double) the Oracle bill.
order: 6
tags: oracle licensing, core factor, processor license, named user plus, hard partitioning, ldoms, zones, vmware, cost
links: oracle-sparc-solaris, oracle-database-rac, oracle-data-guard, project-erp-migration, vmware-vsphere, procurement-vendor-management, chargeback-finops
---

In Oracle environments the **software licence often costs more than the hardware**. An architect who understands licensing can save millions; one who doesn't can trigger an audit finding. My earlier notes credit the ERP design with about a **50% cut in database licence cost** through right-sized compute; that claim still needs confirming (see the box below).

## The formula

```mermaid
flowchart LR
  C[Physical cores<br/>the DB can run on] --> X["× core factor<br/>(Oracle's table)"] --> P[Processor licences<br/>needed]
  P --> O[+ options: RAC, ADG,<br/>Partitioning, Diagnostics…]
```

**Processor licences = cores × core factor** (rounded up). Examples from Oracle's Processor Core Factor Table: most modern **x86** and **SPARC** processors (including SPARC M7/M8 and SPARC64 X/XII) have a factor of **0.5**; IBM POWER is **1.0**. So 32 x86 or SPARC cores need **16** processor licences. Options such as **RAC, Active Data Guard, Partitioning, Diagnostics & Tuning** are priced per processor on top. A Data Guard **standby must be licensed** like the primary (Data Guard itself is included with Enterprise Edition; Active Data Guard is extra).

## Partitioning: what counts

| Technology | Oracle's view | Effect |
|---|---|---|
| **Oracle VM Server for SPARC (LDoms)** with bound CPUs | Hard partitioning (if configured per Oracle's rules) | License only the cores in the domain |
| **Solaris capped zones** (Solaris 11.2+ with capped CPUs) | Hard partitioning | License only the capped cores |
| **SPARC PPARs** (physical partitions) | Hard partitioning | License only the partition |
| **VMware vSphere** | **Soft partitioning** | Oracle's policy counts all cores where the VM *could* run (cluster, and in newer vSphere versions possibly more) |

Source: Oracle's *Partitioning Policy* document. Customers and Oracle often disagree on the VMware interpretation, which is why Oracle databases on VMware are usually placed on **small, dedicated clusters**.

::: remember The licensing design rule
**Fewer, faster cores, inside a hard partition.** Move the DB to fast cores, fence them with LDoms/zones/PPARs, and license only those.
:::

## How a ~50% saving can happen (typical reasoning)

Older servers with many slower cores → newer SPARC/x86 with faster cores doing the same work with fewer cores → database placed in a hard partition sized to need → fewer processor licences and lower annual support (support is typically ~22% of licence list price per year).

::: gap Interview the copy of me: confirm before quoting
- Was there a measured licence saving? Before/after core counts?
- Which partitioning was used for the DB tier (LDoms, zones, PPAR)?
- Did we go through an Oracle licence review or audit?
:::

```flashcards
Processor licences for 32 SPARC M8 cores? | 32 × 0.5 = 16.
Is VMware hard partitioning for Oracle? | No. Oracle treats it as soft partitioning.
Is Data Guard extra-cost? | No, included in EE, but the standby must be licensed. Active Data Guard is extra.
Typical annual Oracle support cost? | About 22% of the licence price per year.
```

## References

- Oracle Processor Core Factor Table (PDF): [oracle.com](https://www.oracle.com/assets/processor-core-factor-table-070634.pdf)
- Oracle Partitioning Policy (PDF): [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
- Oracle Database Licensing Information User Manual (19c): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dblic/index.html)
