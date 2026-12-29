---
title: SAP deep dive 1: high availability and DR design for SAP on Oracle
group: erp
summary: How to design an SAP ERP landscape that survives a server failure and a site failure. ASCS/ERS and enqueue replication (ENSA1 vs ENSA2), virtual hostnames, clustering, application-server redundancy, database HA, shared file systems, DR for each layer, SAP licence keys at the DR site, sizing and the DR test.
order: 1.1
tags: sap, high availability, disaster recovery, ascs, ers, enqueue replication, ensa2, virtual hostname, sapmnt, logon groups, solaris cluster, pacemaker, data guard, snapmirror, license key, hardware key, saps, sizing, earlywatch
links: sap-infrastructure, sap-cutover-runbook, s4hana-hana-infrastructure, sap-interview, project-erp-migration, oracle-data-guard, oracle-database-rac, netapp-ontap, sparc-ldoms, bcp-dr-fundamentals, cisco-networking-aci
---

*Part 1 of the [[sap-infrastructure|SAP chapter]]. Next: [[sap-cutover-runbook|the cutover runbook]].*

I designed the infrastructure for an SAP ERP **DR site** and then a new **primary site** ([[project-erp-migration]]). This page explains how such a design is reasoned through, layer by layer. Where I describe how practitioners usually do it, it is labelled as typical practice; the red boxes hold the details I still need to recall from our own design.

## 1. Start from the singletons

An SAP NetWeaver ABAP system has a few components that exist **once** and many that can be **multiplied**:

| Component | Count | If it fails | Protection |
|---|---|---|---|
| **ASCS** (message server + enqueue server) | 1 | No new logons, no locks: the whole system stops | Cluster + **ERS** |
| **Database** | 1 (logical) | Everything stops | RAC and/or Data Guard |
| **Shared file systems** (`/sapmnt/<SID>`, `/usr/sap/trans`) | 1 | Work processes can't start, transports fail | HA NFS (e.g. NetApp) |
| **Application servers** (PAS, AAS) | N | Users on that server lose their session and log on again | **N+1** servers, logon groups |
| **Web Dispatcher** | 1–2 | HTTP/Fiori access fails | Two instances behind a load balancer |

::: remember Protect the singletons, multiply the rest
Cluster the **ASCS and database**, make **shared files** highly available, and run **one more application server than you need**.
:::

## 2. The enqueue server and why ERS exists

SAP keeps its **logical locks** (for example, "sales order 4711 is being edited") in the **enqueue server's lock table in memory**, not in the database. If the ASCS host fails and the lock table is lost, every open transaction loses its locks, and SAP has to roll back the affected updates.

The **Enqueue Replication Server (ERS)** keeps a copy of the lock table on another node:

- **ENSA1** (classic): ASCS must fail over **to the node where ERS runs**, picks up the replicated table, and ERS then moves to another node.
- **ENSA2** (Standalone Enqueue Server 2, default for S/4HANA from 1809): the replicator can sit on any node; ASCS can fail over to any cluster node and pulls the lock table from the replicator over the network. Simpler cluster rules, better for more than two nodes.

## 3. Virtual hostnames: the trick that makes failover work

Each relocatable component gets its own **virtual hostname and IP** (for example `sapascs-prd`, `sapdb-prd`), distinct from the physical host. SAP profiles, RFC destinations and users' logon entries refer to the virtual name. When the cluster moves ASCS to the other node, it moves the IP with it and nothing else changes. The same pattern lets a DR site take over with a **DNS change** instead of reconfiguring SAP.

## 4. Clustering the ASCS and database (typical practice)

| Platform | Typical cluster software |
|---|---|
| Solaris on SPARC | **Oracle Solaris Cluster** (with SAP agents), or Oracle Clusterware for database and ASCS resources |
| Linux | **Pacemaker** with SAP resource agents (SUSE HAE, RHEL HA add-on) |
| Windows | Windows Server Failover Clustering |

SAP certifies HA integrations through its **HA interface certification** (the `sapstartsrv` HA connector lets SAP's own tools see and respect the cluster). On SPARC, the cluster nodes are usually **LDoms on different physical servers** (or different PPARs) so one hardware failure can't take both ([[sparc-ldoms]]).

## 5. Application servers and logon groups

Application servers scale out. **Logon groups** (transaction `SMLG`) spread dialog users across servers by load, and **RFC server groups** (`RZ12`) do the same for parallel RFC processing. Batch work can be pinned to particular servers with **job server groups**. Design for N+1: with four servers needed at month-end peak, run five, ideally on different physical machines.

## 6. DR: a decision for each layer

```mermaid
flowchart LR
  subgraph PRI["Primary site"]
    A1[ASCS/ERS cluster] --- AS1[App servers]
    DB1[(Oracle primary)]
    FS1[(NetApp: sapmnt, trans,<br/>interfaces)]
  end
  subgraph DR["DR site"]
    A2[ASCS/ERS, stopped<br/>or cold standby]
    AS2[App servers, stopped<br/>or used for non-prod]
    DB2[(Oracle standby)]
    FS2[(NetApp mirror)]
  end
  DB1 -- Data Guard redo --> DB2
  FS1 -- SnapMirror --> FS2
  AS1 -. same SAP kernel and profiles,<br/>virtual hostnames .- AS2
```

| Layer | Typical DR method | Notes |
|---|---|---|
| **Database** | **Oracle Data Guard** ([[oracle-data-guard]]) | RPO near zero in SYNC/FASTSYNC, seconds in ASYNC |
| **Shared files and interface directories** | **Storage replication** (NetApp SnapMirror, [[netapp-ontap]]) | Includes files waiting for interfaces (bank, tax) |
| **ASCS and app servers** | Pre-installed at DR with the same SAP kernel and profiles, started at failover | No data on them besides `/sapmnt`; keep kernels in sync with production |
| **Network** | Same VLANs/subnets stretched, or DNS change of virtual hostnames | Firewall rules and interface partners' allow-lists must include DR IPs ([[cisco-networking-aci]]) |

Many organisations use the **idle DR application capacity for non-production** (QAS, sandbox) and shut those down when DR is invoked. It saves money but must be in the DR runbook.

### The SAP licence key trap

SAP licence keys are bound to the **hardware key of the host running the message server** (shown by `saplicense -get`). The DR ASCS host has a different hardware key, so **request and install a licence key for the DR hardware key in advance**. Otherwise the system falls back to a temporary licence at the worst possible moment. It is a small detail that shows up in real DR tests.

## 7. Sizing the platform (typical practice)

1. **Measure the current system**: SAP EarlyWatch Alert reports, workload statistics (`ST03N`), OS monitoring (`ST06`), database growth (`DB02` / DBA Cockpit), month-end and year-end peaks.
2. **Convert to SAPS** for the database and application tiers, add growth (e.g. 3–5 years) and headroom.
3. **Map SAPS to hardware** using SAP-certified benchmark results for the candidate servers ([[sparc-m12-xscf]]).
4. **Size storage** for IOPS and latency (redo writes, data-file reads), not just capacity ([[storage-fundamentals]]).
5. **Make DR the same shape** as production, or document what runs degraded at DR.

## 8. The DR test (typical practice)

A credible SAP DR test proves more than "the database opened":

1. Announce, freeze changes, stop interfaces and batch in a controlled way.
2. Switch over (or fail over) the database, promote replicated file systems.
3. Start ASCS and application servers at DR; switch virtual hostnames/DNS.
4. Technical checks (system log, dumps, work processes, RFCs, printing).
5. **Business checks by key users**: post an invoice, run MRP, print a delivery note.
6. Test critical **interfaces** with partners (banks, tax authority, logistics).
7. Measure RTO and data loss against targets; switch back; write the report ([[bcp-dr-fundamentals]]).

::: gap Interview the copy of me
- ASCS clustering: Solaris Cluster, Oracle Clusterware, or something else? ENSA1?
- Did the DR site run non-production SAP systems in normal times?
- Database DR: Data Guard mode and distance between sites? File systems via SnapMirror?
- Did we hit the licence-key or interface allow-list problem in a DR test?
:::

```flashcards
Which SAP components are singletons? | ASCS (message + enqueue server), database, shared file systems.
What does ERS do? | Replicates the enqueue lock table so locks survive ASCS failover.
ENSA2 advantage over ENSA1? | ASCS can fail over to any node; replicator placement is flexible.
Why virtual hostnames? | Components can move between nodes or sites without reconfiguring SAP.
Transaction for logon groups? | SMLG.
What is the SAP licence key bound to? | The hardware key of the message server host.
DR method typically used for /sapmnt and interface files? | Storage replication (e.g. NetApp SnapMirror).
Most-forgotten DR test step? | Business and interface tests, not just technical start-up.
```

## References

- SAP Help Portal, *SAP NetWeaver high availability* and *Standalone Enqueue Server 2* documentation: [help.sap.com](https://help.sap.com/docs/)
- SAP, *Benchmarks and sizing* (SAPS, Quick Sizer): [sap.com](https://www.sap.com/about/benchmark.html)
- Oracle, *Data Guard Concepts and Administration 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
- NetApp, *SnapMirror replication* (ONTAP documentation): [docs.netapp.com](https://docs.netapp.com/us-en/ontap/data-protection/snapmirror-replication-concept.html)
