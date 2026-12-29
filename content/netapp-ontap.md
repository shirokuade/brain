---
title: NetApp ONTAP storage
group: infra
summary: Chapter hub and quick recall. Aggregates, SVMs, volumes and LUNs; snapshots, SnapMirror and why NetApp sat under both my non-ERP and ERP platforms.
order: 6
tags: netapp, ontap, storage, nas, san, nfs, cifs, iscsi, fc, snapshot, snapmirror, all-flash, aff, fas
links: ontap-internals, snapmirror-dr, netapp-operations, project-nonerp-platform, project-erp-migration, project-itsm-private-cloud, vmware-srm, netbackup-backup, object-storage-s3, oracle-data-guard, bcp-dr-fundamentals
---

NetApp storage sat under every big platform I built: **2 PB hybrid** for the [[project-nonerp-platform|non-ERP platform]], **all-flash** for the [[project-itsm-private-cloud|ITSM database]], and high-performance storage for [[project-erp-migration|SAP ERP]]. The full-version CV puts the managed estate at about **3 PB of storage and 1 PB of backup**.

## This chapter

This page is the quick-recall summary. The deep dives:

| Part | What you'll learn |
|---|---|
| 1. [[ontap-internals|How ONTAP works inside]] | NVRAM and consistency points, WAFL, RAID-DP, aggregates and FlexVols, efficiency, HA takeover, SVMs and LIFs, build commands |
| 2. [[snapmirror-dr|SnapMirror, MetroCluster and DR]] | Async and sync replication, vault policies, SVM DR, MetroCluster, active sync, SnapCenter, failover commands, DR tests with FlexClone |
| 3. [[netapp-operations|Operations, ransomware protection, interview]] | Daily checks, latency method, QoS, NDU, ARP and locked snapshots, failure modes, eight interview questions |

## The ONTAP object model

```mermaid
flowchart TB
  D[Physical disks / SSDs] --> AG[Aggregate<br/>RAID-DP / RAID-TEC groups]
  AG --> SVM1[SVM: storage virtual machine<br/>tenant with its own LIFs]
  AG --> SVM2[SVM]
  SVM1 --> V1[FlexVol volume<br/>NFS export / SMB share]
  SVM1 --> V2[Volume] --> L1[LUN<br/>iSCSI / FC block]
  V1 -.-> SN[Snapshots<br/>pointer-based, instant]
  V1 == SnapMirror ==> DR[(DR cluster)]
```

| Term | Meaning |
|---|---|
| **HA pair** | Two controllers; if one fails, the partner takes over its disks |
| **Aggregate** | Pool of disks protected by **RAID-DP** (double parity) or RAID-TEC (triple) |
| **SVM** | A virtual storage server with its own network interfaces (LIFs), protocols and admins: multi-tenancy |
| **FlexVol** | A thin-provisionable volume; can hold files (NAS) or LUNs (SAN) |
| **Snapshot** | Point-in-time copy using pointers (WAFL redirect-on-write): instant, space-efficient |
| **SnapMirror** | Replication of volumes to another cluster (async, or sync) for DR |
| **SnapVault / SnapMirror vault** | Longer-term snapshot retention on a secondary system |
| **FlexClone** | Writable instant clone of a volume (great for test copies of databases) |
| **Storage efficiency** | Deduplication, compression, compaction |

## Hybrid vs all-flash

- **Hybrid (FAS + Flash Pool/Flash Cache)**: HDD capacity with SSD caching. Cheap per TB, good for general VMs and files.
- **All-flash (AFF)**: sub-millisecond latency, consistent IOPS. The default for databases and VDI today.

::: remember Snap-family cheat sheet
**Snapshot = undo button. SnapMirror = copy to DR. SnapVault = keep for years. FlexClone = instant test copy.**
:::

## Where NetApp met my other systems

- **VMware**: NFS datastores and the SRM adapter for orchestrated DR ([[vmware-srm]]).
- **Oracle**: database files on NFS or LUNs; snapshots for fast backup, but the database must be in backup mode or use Oracle-aware tools (SnapCenter) for consistency. Data Guard is still preferred for DB-level DR ([[oracle-data-guard]]).
- **Backup**: NetBackup integrates with snapshots (NDMP and snapshot-based backups) ([[netbackup-backup]]).

```flashcards
What is an SVM? | Storage virtual machine: a tenant with its own LIFs, protocols and volumes.
RAID-DP protects against? | Two simultaneous disk failures in a RAID group.
Snapshot vs backup? | A snapshot lives on the same system; it is not a backup until copied elsewhere (SnapMirror/vault/backup).
Why all-flash for databases? | Sub-millisecond latency and consistent random IOPS.
```

## References

- NetApp ONTAP documentation: [docs.netapp.com/us-en/ontap](https://docs.netapp.com/us-en/ontap/)
- Hitz, D., Lau, J., Malcolm, M. (1994). *File System Design for an NFS File Server Appliance* (the WAFL paper). USENIX Winter 1994. [usenix.org](https://www.usenix.org/conference/usenix-winter-1994-technical-conference/file-system-design-nfs-file-server-appliance)
