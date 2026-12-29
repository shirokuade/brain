---
title: Oracle SuperCluster: an engineered system
group: erp
summary: SPARC compute, Exadata storage servers, ZFS appliance and InfiniBand in one rack, with database and application domains. What "engineered system" means and its trade-offs.
order: 3
tags: supercluster, engineered system, exadata, smart scan, infiniband, sparc m7, sparc m8, zfs storage appliance, domains
links: exadata-smart-scan, sparc-ldoms, sparc-to-x86-migration, oracle-sparc-solaris, project-erp-migration, oracle-database-rac, oracle-licensing, sap-infrastructure
---

I worked with **Oracle SuperCluster**, Oracle's SPARC-based **engineered system**: a pre-integrated rack combining compute, storage and networking, tuned for Oracle Database and applications such as SAP.

## What is inside

```mermaid
flowchart TB
  subgraph RACK[SuperCluster rack]
    C1[SPARC compute node<br/>M7 / M8 processors] 
    C2[SPARC compute node]
    IB[InfiniBand fabric<br/>low-latency interconnect]
    EX1[(Exadata storage server<br/>Smart Scan, flash cache)]
    EX2[(Exadata storage server)]
    EX3[(Exadata storage server)]
    ZFS[(ZFS Storage Appliance<br/>shared files, backups)]
  end
  C1 --- IB --- EX1 & EX2 & EX3
  C2 --- IB
  IB --- ZFS
  C1 --> DD[Database domain<br/>uses Exadata storage]
  C1 --> AD[Application domain<br/>e.g. SAP app servers]
```

| Element | Why it matters |
|---|---|
| **SPARC compute** (M7 in SuperCluster M7, M8 in SuperCluster M8) | High core counts; *Software in Silicon* features such as in-memory query acceleration |
| **Exadata storage servers** | Offload SQL filtering to storage (**Smart Scan**), Storage Indexes, Hybrid Columnar Compression, flash cache |
| **InfiniBand** | Very low-latency fabric between compute and storage, and for RAC interconnect |
| **ZFS Storage Appliance** | Shared NAS for application files, `/sapmnt`, backups |
| **Database / application domains** | LDoms dedicated to DB (with Exadata access) or to apps (general Solaris) |

**Deep dive:** [[exadata-smart-scan|how Exadata storage cells, Smart Scan, storage indexes and HCC work]]. For the domains on SPARC, see [[sparc-ldoms]].

## The engineered-system trade-off

| Pros | Cons |
|---|---|
| Pre-integrated and pre-tested; faster to deploy | Vendor lock-in: one vendor for compute, storage, network |
| Exadata performance for Oracle Database | Upgrades follow vendor bundles (quarterly full-stack patching) |
| One support call for the whole stack | Less flexibility to mix components; refresh is all-or-nothing |

::: remember Engineered system = "one throat to choke"
Great for **performance and support**, costly in **flexibility and lock-in**. Good architects can argue both sides.
:::

## Where the platform went next

Oracle released **SuperCluster M8** in 2017 and has since steered customers toward **Exadata on x86** (on-prem, Cloud@Customer and Oracle Cloud) for new database deployments. SAP customers moving to S/4HANA leave Oracle Database entirely. So SuperCluster experience is most valuable in **migration and modernisation** conversations.

::: gap Interview the copy of me
- Which SuperCluster generation, and what ran on it (SAP DB? other Oracle DBs?)?
- How was full-stack patching handled, and how often?
- Database domain vs application domain layout we used.
:::

```flashcards
What is Exadata Smart Scan? | Offloading of SQL filtering/projection to the storage servers, so less data travels to compute.
Fabric inside SuperCluster? | InfiniBand.
Two kinds of domains on SuperCluster? | Database domains (with Exadata storage) and application domains.
Biggest engineered-system downside? | Lock-in and less flexibility in upgrades and component choice.
```

## References

- Oracle SuperCluster documentation library: [docs.oracle.com](https://docs.oracle.com/cd/E58626_01/index.html)
- Oracle Exadata System Software documentation (Smart Scan, storage indexes): [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
