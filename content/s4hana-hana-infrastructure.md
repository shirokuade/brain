---
title: SAP deep dive 3: S/4HANA and HANA infrastructure (the next migration wave)
group: erp
summary: What infrastructure people need to know about the move from ECC to S/4HANA: three routes, the migration tool and its variants, memory and storage sizing, replication for two kinds of failure, and running it on Azure.
order: 1.3
tags: s/4hana, hana, sap, greenfield, brownfield, selective data transition, dmo, sum, tdi, appliance, memory sizing, hana system replication, hsr, sync, syncmem, async, logreplay, pacemaker, rise with sap, azure, sap on azure
links: sap-infrastructure, sap-ha-dr, sap-cutover-runbook, sap-interview, sparc-to-x86-migration, azure-architecture, linux-rhel, project-erp-migration
---

*Part 3 of the [[sap-infrastructure|SAP chapter]]. Previous: [[sap-cutover-runbook|the cutover runbook]]. Next: [[sap-interview|questions and answers]].*

Mainstream maintenance for ECC 6.0 with enhancement packages 6 to 8 ends on **31 December 2027**. Its successor, S/4HANA, runs only on the HANA database, and HANA runs only on Linux. A company with ECC on Oracle and SPARC must therefore change application, database and hardware. This page is about the infrastructure side of that.

I have built infrastructure for SAP on Oracle, not for HANA. This page is study material from the documentation of SAP and Microsoft.

::: gap Interview the copy of me
- Which S/4HANA route would I recommend for a system like the one I built, and why?
- Any HANA experience at all (BW, sidecar, tests)?
:::

## 1. Three routes

| Route | Idea | For infrastructure |
|---|---|---|
| **New implementation** (greenfield) | Start again with standard processes | Two landscapes side by side for a long time |
| **Conversion** (brownfield) | Convert the existing system with its history | One long, critical weekend, well rehearsed |
| **Selective transition** | Take chosen companies or years | Something between, often with special tools |

The business chooses the route, but infrastructure should speak early, because the routes need very different hardware, and at different times. For a conversion, you need at least one full-size copy of production for rehearsals, on HANA, months ahead.

## 2. DMO: migration and upgrade in one run

SAP's **Software Update Manager** has a **Database Migration Option (DMO)**. It converts the data into HANA and updates the application in the same procedure.

| Variant | Use |
|---|---|
| Standard DMO | The application servers stay where they are, and only the database changes |
| **DMO with system move**, or DMOVE2S4 | Everything moves to a new environment, for example a new data center or a cloud |
| **Downtime-optimised DMO** | Large tables are copied while users work |

The last two do not combine freely. According to SAP, the downtime-optimised method can be combined with DMOVE2S4, but not with "DMO with system move". Check this before you promise both a new location *and* a short outage.

DMO reads tables through the database and writes them again. The difference in byte order between SPARC and x86 is therefore not a problem here, although it is for file copies ([[sparc-to-x86-migration]]).

**The size decides the weekend.** 10 TB at a practical rate of 500 GB an hour takes 20 hours, before checks and business tests. So the first task is often to *remove* data: old logs, finished documents, forgotten copies of tables. Deleting 3 TB saves 6 hours of downtime and also memory for ever.

## 3. Size the memory first

HANA keeps the columns it works with in memory. A common starting point is:

> memory = 2 × compressed data

One half holds the data. The other is working space for queries, temporary results and merging changes.

An example with invented numbers: an ECC database of 8 TB on Oracle. SAP's sizing report estimates 1.6 TB in HANA after compression and removal of indexes. With 15% growth for three years: 1.6 × 1.52 = 2.4 TB. Doubled: 4.9 TB. The next certified size is **6 TB**.

Use the report from SAP and not a fixed compression factor. Real factors vary a great deal between systems.

**Restart is a new topic.** After a restart, tables must be loaded from storage. SAP's minimum for reading the data volume is 400 MB per second. Then 2.4 TB takes **100 minutes** until everything is loaded. At 4 GB per second, it is 10. The system answers earlier, because tables are loaded when they are needed, but it is slow at first. This is why the standby server is kept with its data already in memory.

### Storage still matters

| Volume | Minimum from SAP | Why |
|---|---|---|
| `/hana/log` | 250 MB/s read and write, with latency below 1 ms for small writes | Each commit waits for it |
| `/hana/data` | 400 MB/s read, 250 MB/s write | Save points and loading |
| `/hana/shared` | About the size of memory, up to 1 TB | Programs, traces |

SAP provides a measuring tool (**HCMT**) to prove the values.

**Buying:** as a finished *appliance*, as *Tailored Datacenter Integration* with certified servers and your own certified storage, as a cloud machine, or as a service under **RISE with SAP**, where SAP operates the platform. With RISE, the infrastructure team does not disappear. It becomes responsible for connections, sign-in, integration and supervision of the contract.

## 4. Two kinds of failure, two copies

HANA's own replication is called **HSR**. It resembles Data Guard:

| Mode | Commit waits until the second system has... | Use |
|---|---|---|
| `SYNC` | ...written the log to disk | Short distance |
| `SYNCMEM` | ...received it in memory | Short distance, a little faster |
| `ASYNC` | Does not wait | Long distance |

Read the small print for `SYNC`. If the second system is unreachable, the first waits for a short, adjustable time and then **continues alone**. So synchronous does not always mean zero loss. Only the *full sync* option stops the primary instead, and then a fault at the second site also stops production. Data Guard presents the same choice between protection and availability ([[data-guard-design]]).

A second setting, the *operation mode*, decides what happens with the log. With **logreplay**, the second system applies changes all the time and is ready quickly. The primary keeps log for an absent partner, which can fill the log volume. Set an alarm for that.

```mermaid
flowchart LR
  subgraph R1[Region 1]
    P[(HANA<br/>zone 1)] ==>|SYNCMEM or SYNC| S[(HANA<br/>zone 2)]
  end
  subgraph R2[Region 2]
    D[(HANA)]
  end
  S -->|ASYNC| D
  C[Pacemaker<br/>and fencing] -.-> P
  C -.-> S
```

**Near copy:** protects from a failed server or zone. It takes over automatically with Pacemaker and *fencing*, which switches the old primary off first.
**Far copy:** protects from the loss of a region. A person decides.
**Neither** protects from a deleted table or from ransomware. Backups through the `backint` interface, with log backups every few minutes, do that.

## 5. On Azure

The questions are the same as in your own data center. Microsoft's guide for zones contains some useful specifics:

- **Spread database and ASCS over two availability zones.** This is the recommended design. Zones have separate power, cooling and network.
- **Measure latency** between zones with SAP's `niping`, and not with `ping`, which does not use Azure's accelerated network path. Up to about 1.5 ms is fine for synchronous database replication.
- Zone numbers are assigned **per subscription**. Your zone 1 may be another building than zone 1 in the subscription next door. Repeat the measurement.
- Storage for HANA must be Premium SSD (v1 or v2), Ultra Disk or Azure NetApp Files.
- Do not rely on zone-redundant *disks* for the database. Replicate with HSR.

A cloud machine with 6 TB of memory is expensive when it runs day and night. Reservations for one or three years reduce the price considerably, and test systems can be stopped in the evening ([[chargeback-finops]], [[azure-architecture]]).

## 6. What to tell a manager

> "The date is a business date, but the longest preparations are ours. We need the decision about the route first. Then we clean up data, build a full-size copy, and rehearse the conversion at least twice. In the meantime we should not buy new hardware for the old platform with a life of five years, unless the business decides to wait."

::: remember Route, reduce, remember, replicate
Choose the **route**. **Reduce** the data. Size what HANA must **remember**. **Replicate** near for servers and far for sites.
:::

```flashcards
Which databases can S/4HANA use? | Only SAP HANA.
Can downtime-optimised DMO be combined with "DMO with system move"? | No, but it can be combined with DMOVE2S4.
Rule of thumb for HANA memory? | Twice the compressed data.
2.4 TB loaded at 400 MB per second: how long? | About 100 minutes.
What happens in SYNC mode if the secondary is unreachable? | The primary waits briefly and then continues alone, unless full sync is enabled.
Why not measure Azure zone latency with ping? | It doesn't use the accelerated network path. Use niping.
Is zone 1 the same place in every subscription? | No, the numbering is per subscription.
What do near and far copies not protect against? | Deleted data and ransomware. Backups do.
```

## References

- SAP, *Database Migration Option*: [support.sap.com](https://support.sap.com/en/tools/software-logistics-tools/software-update-manager/database-migration-option-dmo.html)
- SAP, *HANA System Replication Guide*: [help.sap.com](https://help.sap.com/doc/c81e9406d08046c0a118c8bef71f6bdc/2.0.07/en-US/SAP_HANA_System_Replication_Guide_en.pdf)
- Microsoft, *HANA storage configurations on Azure*: [learn.microsoft.com](https://learn.microsoft.com/azure/sap/workloads/hana-vm-operations-storage)
- Microsoft, *SAP workloads with availability zones*: [learn.microsoft.com](https://learn.microsoft.com/en-au/azure/sap/workloads/high-availability-zones)
- SAP News (2020), *Maintenance commitment to 2040*: [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
