---
title: Oracle licensing for architects
group: erp
summary: How Oracle database licences are counted, what they cost at list price, which partitioning Oracle accepts, how standby servers are treated, and why the server design decides the bill.
order: 6
tags: oracle licensing, core factor, processor license, named user plus, hard partitioning, ldoms, zones, vmware, cost
links: oracle-licence-review, oracle-sparc-solaris, oracle-database-rac, oracle-data-guard, project-erp-migration, vmware-vsphere, procurement-vendor-management, chargeback-finops
---

*This page is the overview. A deep dive follows: [[oracle-licence-review|the letter, the count, and saving without a surprise]].*

For an Oracle database, the licence often costs more than the server it runs on. That makes licensing an **architecture** subject. The choice of processor, the number of cores and the way the server is divided are fixed on the design table, and they set the bill for years.

I worked with this platform on the ERP migration, which used Oracle databases on Solaris servers ([[project-erp-migration]]). This page is about the rules and the reasoning. It is not legal advice, and a contract always overrides a web page.

::: gap Interview the copy of me: confirm before quoting
- Was there a measured licence saving? Before/after core counts?
- Which partitioning was used for the DB tier (LDoms, zones, PPAR)?
- Did we go through an Oracle licence review or audit?
:::

## The formula

**Processor licences = physical cores × core factor**, rounded up.

| Processor | Core factor (table updated January 2026) |
|---|---|
| Intel Xeon and AMD EPYC | 0.5 |
| SPARC M7, M8, T4, T5 and Fujitsu SPARC64 X, X+, XII | 0.5 |
| Ampere (Arm) server processors | 0.25 |
| IBM POWER6 to POWER10 | 1.0 |

The alternative metric, **Named User Plus**, counts people and devices. Enterprise Edition has a minimum of 25 named users per processor licence, so it suits small systems with few users. An ERP system reached by thousands of people is counted by processor.

## A worked bill at list price

The Oracle price list of 15 September 2026 gives these prices per processor licence. Large customers negotiate discounts, so use the figures for comparison and not as a forecast.

| Product | Licence | Yearly support |
|---|---|---|
| Enterprise Edition | $47,500 | $10,450 |
| Real Application Clusters | $23,000 | $5,060 |
| Active Data Guard | $11,500 | $2,530 |
| Partitioning | $11,500 | $2,530 |
| Diagnostics Pack | $7,500 | $1,650 |
| Tuning Pack | $5,000 | $1,100 |

Take two database servers with 16 cores each, running RAC:

- 32 cores × 0.5 = **16 processor licences**
- Enterprise Edition and RAC: 16 × ($47,500 + $23,000) = **$1,128,000**
- Support: 22% of that, or **$248,160 every year**

Suppose faster processors do the same work with half the cores. The licence falls to $564,000 and support to $124,080 a year. No other design decision has that effect, and it is why the speed of *each core* matters more here than total capacity.

```mermaid
flowchart LR
  W[Workload] --> C[Cores needed<br/>depends on core speed]
  C --> F[× core factor]
  F --> H{Hard partition?}
  H -- yes --> P1[Count the cores<br/>in the partition]
  H -- no --> P2[Count every core where<br/>the database could run]
  P1 --> B[× price of edition<br/>and every option]
  P2 --> B
```

## Partitioning: where the arguments start

Oracle's partitioning policy separates **hard** partitions, which limit the count, from **soft** ones, which do not.

| Technology | Oracle's position |
|---|---|
| Physical domains, Fujitsu PPAR | Hard |
| Solaris Zones | Hard, only if **capped** |
| Oracle VM Server for SPARC (LDoms) | Hard, only if specific cores are assigned following Oracle's document ([[sparc-ldoms]]) |
| Oracle Linux KVM | Hard, on the same condition |
| IBM LPAR | Hard; micro-partitions only if capped |
| VMware | **Soft** |

The document says that it is for education and does not form part of the contract. Oracle's licence teams still work from it, and disputes about VMware usually concern this gap. The cautious design is a **separate, small cluster** that runs only Oracle and has its own storage. On a shared cluster of six 32-core hosts, Oracle's reading counts 192 cores, or 96 licences. On a dedicated pair of hosts it counts 64 cores, or 32 licences.

::: remember Fewer, faster, fenced
**Fewer** cores, **faster** cores, inside a **fence** that Oracle recognises.
:::

## Standby servers are not free

| Situation | Licence needed? |
|---|---|
| Data Guard standby | Yes, fully, because Oracle software is installed and running |
| Options on the standby | Must match production. RAC is an exception: only if it is used there |
| Data Guard itself | Included in Enterprise Edition |
| Standby open for reading while it applies changes | Active Data Guard, on **both** sides |
| Spare node in a cluster that shares one disk array | Free for up to ten separate days a year, including maintenance |
| Testing a restored backup on another server | Allowed up to four times a year, two days each |

The ten-day rule is widely misquoted. It applies to a failover node that shares storage in **one data center**. It never covers a Data Guard standby at another site.

## Traps found in audits

- **Options switched on by accident.** Diagnostics Pack views such as AWR can be queried without any warning that they need a licence. Set `control_management_pack_access` to `NONE` when the packs are not licensed.
- **Opening a standby read-only while recovery runs** uses Active Data Guard from that moment ([[oracle-data-guard]]).
- **Reducing licences may not reduce support.** Oracle's policies can reprice what remains when part of a licence set is dropped. Ask before counting the saving.

This query shows which features the database has recorded as used:

```sql
SELECT name, detected_usages, currently_used, last_usage_date
FROM   dba_feature_usage_statistics
WHERE  detected_usages > 0
ORDER  BY name;
```

Some entries come from Oracle's own internal jobs. Treat the list as questions to investigate, not as proof.

## How to decide

1. Measure the real peak of the workload before counting cores ([[capacity-planning]]).
2. Ask whether Enterprise Edition is needed. Standard Edition 2 costs $17,500 per *socket* and lacks Data Guard and Partitioning.
3. Compare designs on five years of licence and support, together with the hardware ([[tender-rfp-evaluation]]).
4. Choose a partition that Oracle recognises, and keep the configuration as evidence.
5. Check feature usage every quarter.

```flashcards
Processor licences for 32 SPARC M8 cores? | 32 × 0.5 = 16.
Core factor for x86, IBM POWER10 and Ampere? | 0.5, 1.0 and 0.25.
Is VMware hard partitioning in Oracle's policy? | No, soft. Oracle's reading counts every core where the database could run.
When are Solaris Zones accepted as hard partitions? | Only when they are capped.
Does a Data Guard standby need a licence? | Yes, matching production. RAC only if it is used there.
What does the ten-day rule cover? | A spare cluster node sharing one disk array in one data center, up to ten days a year. Not a remote standby.
Yearly support as a share of the licence price? | 22%.
Why buy faster cores? | Fewer cores do the same work, and the bill follows the core count.
```

## References

- Oracle Processor Core Factor Table: [oracle.com](https://www.oracle.com/contracts/docs/processor-core-factor-table-070634.pdf)
- Oracle Partitioning Policy: [oracle.com](https://oracle.com/a/ocom/docs/it-infrastructure/partitioning-070609.pdf)
- Oracle, *Licensing Data Recovery Environments*: [oracle.com](https://oracle.com/a/ocom/docs/data-recovery-licensing-070587.pdf)
- Oracle Technology Global Price List, 15 September 2026: [oracle.com](https://oracle.com/au/a/ocom/docs/corporate/pricing/technology-price-list-070617.pdf)
- Oracle Database Licensing Information User Manual, 19c: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dblic/Licensing-Information.html)
