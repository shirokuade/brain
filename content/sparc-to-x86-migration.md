---
title: SPARC deep dive 4: leaving SPARC (migrating Oracle and SAP to x86 or cloud)
group: erp
summary: Every SPARC estate will move one day. Why the elegant way is blocked, four methods with their downtime, the incremental method step by step, the special rules for SAP, four targets, and an order of work.
order: 2.4
tags: sparc, x86, migration, endian, big endian, little endian, xtts, transportable tablespaces, rman convert, data pump, goldengate, sap heterogeneous system copy, os/db migration, r3load, swpm, dmo, s/4hana
links: oracle-sparc-solaris, sparc-ldoms, sparc-m12-xscf, solaris-zfs-zones, oracle-data-guard, sap-infrastructure, project-erp-migration, data-center-migration-playbook, oracle-licensing, azure-architecture
---

*Part 4 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Previous: [[sparc-m12-xscf|the M12-2S machine]].*

I built SAP infrastructure on SPARC. The next task for such platforms, in Indonesia as in Europe, is to leave them. There is time: Fujitsu plans to end sales in fiscal year 2029 and support in 2034, and Oracle supports Solaris 11.4 until 2037. The application often has the earlier deadline. This page is study and planning material, and I have not carried out this migration.

::: gap Interview the copy of me
- Is there already a plan to move the ERP off SPARC (to x86, Exadata or S/4HANA)? Was I involved in the assessment?
- Which non-SAP Oracle databases still run on Solaris, and how big are they?
:::

## 1. Why the elegant way is blocked

Between equal systems, Data Guard makes a move easy: copy, follow, exchange roles. From SPARC to x86, this is not possible, because of **byte order**.

The number 1,000 is `03 E8` in hexadecimal. SPARC stores `03 E8`. x86 stores `E8 03`. A program that reads it the wrong way sees 59,395. An Oracle data file is full of such numbers, so it must be **converted**, or its content must be **exported and imported**.

```sql
SELECT platform_name, endian_format FROM v$transportable_platform ORDER BY 2, 1;
```

## 2. Four methods

| Method | How | Interruption | Good for |
|---|---|---|---|
| **Data Pump** | Export the content, import it | Grows with size | Small databases, or when cleaning up |
| **Files with incremental backups** | Convert the files while users work, bring them up to date repeatedly, move the description at the end | Hours | Large databases with one free weekend |
| **GoldenGate** | Copy once, then repeat each change logically | Minutes | No window, or a way back is required |
| **SAP's own procedure** | Export and import with SAP tools | Many hours, can be optimised | SAP systems |

**How large is "small"?** If export and import together manage 300 GB an hour, then 600 GB take 2 hours and 6 TB take **20 hours**. Measure with your own data, because large objects and indexes change the speed a great deal.

::: remember Size and window
**Small:** export. **Large with a weekend:** files with incrementals. **Large without a weekend:** logical replication. **SAP:** the way that SAP supports.
:::

## 3. Files with incremental backups

The common mistake is to think about the files only. The last step, the description of all objects, often takes longer.

```mermaid
sequenceDiagram
  participant S as SPARC, in use
  participant X as Linux x86
  S->>X: Full backup, converted when restored
  loop Every day until the night
    S->>X: What has changed since then
  end
  Note over S: Users stop
  S->>S: Set tablespaces read-only
  S->>X: Last changes
  S->>X: Description of all objects (Data Pump)
  X->>X: Import, check, open
```

Oracle's current procedure is called **M5**. It uses normal RMAN backup sets together with *full transportable* export, and replaces the older "V4" scripts for new projects. Its main conditions are:

- Source at **19.18 or later**, Enterprise Edition, archive mode, `COMPATIBLE` at least 19.0.0.
- The same character set on both sides.
- Tablespaces in normal use, while `SYSTEM`, `SYSAUX`, `UNDO` and `TEMP` are not moved.

An invented calculation for the night: the last changes take 30 minutes, export of the description 90, import 120, checks 90. Together, **5.5 hours**, although the database has 20 TB. Only a complete rehearsal shows the two numbers in the middle, because they depend on the *number of objects* and not on the size. An ERP with 200,000 tables and indexes behaves very differently from a data warehouse with 500.

**Afterwards, plan for:** optimiser statistics, database links, jobs, directories, passwords and grants to `SYS` objects. And performance: the x86 processor is faster for a single thread, so some execution plans will change. Compare the 50 most important statements *before* the night.

## 4. The way back

With roles exchanged in Data Guard, returning is simple. Here, it is not. As soon as users write to the new system, the old one is behind. Three choices:

1. **Decide before opening.** Returning is possible until the first business transaction.
2. **Reverse replication** with GoldenGate, which keeps the old system up to date for some weeks. It costs money and effort, and gives real safety.
3. **Go forward only.** Accepted in writing.

Many projects choose the third without noticing it. Say it aloud in the steering committee.

## 5. SAP has its own rules

For SAP systems, changing the operating system or database is an **OS/DB migration**. SAP's rules, in short:

- For a productive system, a consultant certified for this migration must do the work.
- SAP offers a check service, and expects it for productive systems.
- The procedure is a *heterogeneous system copy* with SAP's tools. Certain Oracle methods are allowed under conditions that SAP notes describe.
- Test migrations with a complete copy.

Read the notes for your release at the time of planning. And ask the larger question first: if the move to S/4HANA comes within two or three years, the database will be replaced anyway. Then a migration of the old system to x86 means doing the hard work twice ([[s4hana-hana-infrastructure]]).

## 6. Four targets

| Target | For it | Against it |
|---|---|---|
| **Linux on x86**, own data center | Cheap hardware, many skilled people | The licence advantage of logical domains disappears. On VMware, Oracle may count many hosts |
| **Exadata** | Speed, one vendor | Price, dependence |
| **Cloud**, including Oracle's database services inside other clouds | No own hardware | Delay to systems that remain, contract details |
| **S/4HANA on HANA** | The strategic goal | It is a business project of years |

Licences are the hidden main character. Processors count differently: one core of a current x86 server has a factor of 0.5 in Oracle's table, and so 32 cores need 16 licences. If fewer, faster cores do the same work, the move may pay for itself. Calculate this first ([[oracle-licensing]]).

## 7. An order of work

1. **List** all databases: size, number of objects, owner, allowed interruption, SAP or not.
2. **Remove** what nobody uses. This is the cheapest migration of all.
3. **Move two small ones first,** and learn.
4. **Decide the target** with a licence calculation.
5. **Rehearse** the large ones with full size, twice.
6. **Keep the old platform readable** for the period that audit and tax law demand. This is often forgotten: someone must still be able to open the data from 2019.

A possible summary in an interview: *"I would separate SAP from the rest. SAP follows the S/4HANA plan. For the others, the allowed interruption selects the method. Before the target, I calculate licences. And I tell the committee honestly that the way back is harder than in a normal move."*

```flashcards
Why can a SPARC primary not have an x86 physical standby? | The byte order of the data files is different.
What is Oracle's current incremental method called? | M5, with RMAN backup sets and full transportable export.
Minimum source version for M5? | 19.18.
What often takes longest in the final window? | Export and import of the object description, not the data.
Why is the way back harder than with Data Guard? | The old system stops receiving changes, unless you replicate in reverse.
Which question comes before migrating an SAP system to x86? | When will the company move to S/4HANA?
Which step is the cheapest migration? | Removing databases that nobody uses.
```

## References

- Oracle, *Migrate with M5 cross-endian transport and RMAN incremental backups*: [docs.oracle.com](https://docs.oracle.com/en/learn/ocidb-xtts-m5/index.html)
- Oracle Support 2999157.1, *M5 Cross Endian Platform Migration*: [support.oracle.com](https://support.oracle.com/knowledge/Oracle%20Database%20Products/2999157_1.html)
- Oracle, *Migrating SAP NetWeaver to Exadata Cloud Services*: [oracle.com](https://oracle.com/ba/a/ocom/docs/migrating_sap_netweaver_to_exadata_cloud_services.pdf)
- SAP Help Portal, *System copy and migration*: [help.sap.com](https://help.sap.com/docs/)
- DatacenterDynamics (2022), *Fujitsu's dates for UNIX servers*: [datacenterdynamics.com](https://www.datacenterdynamics.com/en/news/fujitsu-to-end-mainframe-sales-in-2030-support-in-2035)
