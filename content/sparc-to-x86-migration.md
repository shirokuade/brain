---
title: SPARC deep dive 4: leaving SPARC (migrating Oracle and SAP to x86 or cloud)
group: erp
summary: The migration question every SPARC estate now faces. Why endianness blocks a simple Data Guard move, the four Oracle migration methods (Data Pump, cross-platform transportable tablespaces with incremental backups, GoldenGate, SAP heterogeneous system copy), the SAP OS/DB migration rules, and how to choose.
order: 2.4
tags: sparc, x86, migration, endian, big endian, little endian, xtts, transportable tablespaces, rman convert, data pump, goldengate, sap heterogeneous system copy, os/db migration, r3load, swpm, dmo, s/4hana
links: oracle-sparc-solaris, sparc-ldoms, sparc-m12-xscf, solaris-zfs-zones, oracle-data-guard, sap-infrastructure, project-erp-migration, data-center-migration-playbook, oracle-licensing, azure-architecture
---

*Part 4 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Previous: [[sparc-m12-xscf|M12 hardware and XSCF]].*

I built SAP on SPARC. The next job in many of these estates, in Indonesia and in Europe, is **moving off it**: to Linux on x86, to Oracle's Exadata, to a hyperscaler, or to SAP S/4HANA on HANA. Interviewers at companies with legacy UNIX ask *"how would you get us off SPARC?"* This page is a structured answer.

## 1. Why it isn't just another Data Guard switchover

SPARC stores multi-byte numbers **big-endian** (most significant byte first); x86 is **little-endian**. Oracle data files contain binary structures, so a SPARC data file is not readable on x86 as is. A **physical standby must have the same endianness** as its primary (Oracle documents a small list of supported mixed-platform combinations, and SPARC-to-x86 is not a physical-standby case). So the clean switchover method from [[oracle-data-guard]] is not available. You have to **convert** or **logically copy** the data.

```sql
-- Which platforms share an endian format? (run on any 10g+ database)
SELECT platform_name, endian_format FROM v$transportable_platform ORDER BY 2, 1;
-- Solaris[tm] OE (64-bit)          Big
-- Linux x86 64-bit                 Little
```

## 2. The four Oracle methods

| Method | How it works | Downtime | Best for |
|---|---|---|---|
| **Data Pump export/import** | Logical export of objects and rows; import into a new database | Long (proportional to data size) | Small and mid-size databases, or when also reorganising |
| **Cross-platform transportable tablespaces with incremental backups (XTTS)** | Copy data files once while the source runs, convert endianness with RMAN, roll forward with repeated **incremental backups**; at cutover set tablespaces read-only, apply a last incremental, plug metadata in with Data Pump | Short (final incremental + metadata) | Large databases where a few hours of downtime are acceptable |
| **Oracle GoldenGate** | Logical replication of changes from source to target after an initial load | Near zero | Very large or 24×7 systems; also enables fallback replication. Separately licensed |
| **SAP heterogeneous system copy** (for SAP systems) | SAP tools (SWPM with R3load, or Oracle-specific options) export and import the whole SAP database in a platform-neutral format | Depends on size and tuning (table splitting, parallel jobs) | **The SAP-supported path** for OS/DB migrations of SAP systems |

::: remember Rule of thumb
**Small: Data Pump. Big with a weekend: XTTS. Big with no weekend: GoldenGate. SAP: follow SAP's heterogeneous system copy rules** and use the Oracle method SAP supports for your release.
:::

## 3. XTTS in more detail (the method people get wrong)

```mermaid
sequenceDiagram
  participant S as SPARC source (open)
  participant T as x86 target
  S->>T: 1. Level 0 backup of tablespaces (source stays online)
  T->>T: 2. Convert endianness and restore
  loop Days or weeks before cutover
    S->>T: 3. Incremental backup since last SCN
    T->>T: Convert and apply (target catches up)
  end
  Note over S: Cutover window starts
  S->>S: 4. Tablespaces READ ONLY
  S->>T: 5. Final incremental + Data Pump metadata export
  T->>T: 6. Apply, import metadata, tablespaces READ WRITE
  Note over T: Validate, switch applications
```

Points that decide success:

- The **metadata export** (step 5) for an SAP or ERP schema with hundreds of thousands of objects can itself take hours; test it at full scale.
- Objects that are not in tablespaces being transported (users, roles, sequences, PL/SQL, statistics) need separate handling.
- Oracle publishes a supported procedure and scripts for "reduce transportable tablespace downtime using cross-platform incremental backup" on My Oracle Support; use that, not a home-made variant.
- Block change tracking on the source makes each incremental fast.

## 4. SAP rules you can't skip

For SAP systems, an OS or database change is an **OS/DB migration**, and SAP has specific requirements (summarised from SAP's guidance; read the current SAP notes for your release):

- A migration of a **production** system must be performed by someone holding the **SAP OS/DB migration certification** (or with SAP-certified support), and SAP expects the **OS/DB Migration Check** service to be ordered.
- Use the SAP **heterogeneous system copy** procedure and tools (Software Provisioning Manager). Oracle-to-Oracle options that SAP supports for specific scenarios are listed in SAP notes.
- **Test migrations** with production-size copies are mandatory in practice to tune runtime (table splitting, parallel R3load jobs, package order).
- If the target is **S/4HANA**, the move is usually combined with a database change to HANA using SAP's **Database Migration Option (DMO)** of the Software Update Manager, which makes it a different and larger project ([[sap-infrastructure]]).

## 5. Choosing the target

| Target | Pros | Cons |
|---|---|---|
| **Linux on x86, on-prem** (Oracle Linux or RHEL) | Cheapest hardware, huge skills pool, keeps Oracle DB | Lose LDom hard partitioning: Oracle licensing on VMware is soft-partitioned, so use dedicated hosts or Oracle's own virtualisation |
| **Exadata** (on-prem or Exadata Cloud@Customer) | Best Oracle performance, Oracle-supported stack, simpler licensing story for Oracle-heavy estates | Premium cost, deeper Oracle lock-in |
| **Hyperscaler** (Azure, AWS, Oracle Database@Azure/AWS) | Exit data centres, elastic | Oracle licensing rules for cloud vCPUs; SAP-certified VM types required; network latency to remaining on-prem systems ([[azure-architecture]]) |
| **S/4HANA on HANA** | Strategic: SAP ECC mainstream maintenance ends after 2027 | It is an ERP transformation, not an infrastructure migration |

::: tip Interview answer in 60 seconds
"First I'd separate the SAP and non-SAP databases. For SAP, the decision is driven by the S/4HANA plan: if S/4 is less than two years away, I'd avoid a double migration and go to HANA with DMO; otherwise do an OS/DB migration to x86 with SAP's heterogeneous system copy. For non-SAP Oracle, I'd size by downtime tolerance: Data Pump for small, XTTS with incrementals for large, GoldenGate where we have no window. In every case: licensing review before choosing the target, a full-size test migration, and a rollback plan."
:::

::: gap Interview the copy of me
- Is there already a plan to move the ERP off SPARC (to x86, Exadata or S/4HANA)? Was I involved in the assessment?
- Which non-SAP Oracle databases still run on Solaris, and how big are they?
:::

```flashcards
Why can't a SPARC database fail over to an x86 physical standby? | Different endianness (big vs little).
View listing platforms and their endian format? | V$TRANSPORTABLE_PLATFORM.
What makes XTTS downtime short? | Repeated incremental backups roll the target forward before cutover.
Near-zero-downtime Oracle cross-platform method? | GoldenGate logical replication (licensed separately).
What does SAP require for production OS/DB migrations? | Certified migration consultant, OS/DB Migration Check, heterogeneous system copy procedure.
SAP tool option for moving to S/4HANA and HANA in one step? | Database Migration Option (DMO) of SUM.
```

## References

- Oracle, *Database Administrator's Guide 19c*, transporting data across platforms, and *Backup and Recovery User's Guide 19c*, cross-platform transport with RMAN: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
- Oracle, *Data Guard Concepts and Administration 19c* (platform requirements for standby databases): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
- SAP Help Portal, *System Copy and Migration* (Software Provisioning Manager guides): [help.sap.com](https://help.sap.com/docs/)
- SAP News, *SAP S/4HANA maintenance 2040 and clarity for SAP Business Suite 7* (2020): [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
- Oracle, *Partitioning Policy*: [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
