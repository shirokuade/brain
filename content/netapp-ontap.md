---
title: NetApp ONTAP storage
group: infra
summary: The storage layer under several of my platforms. The object model in plain words, what a snapshot is and is not, sizing arithmetic for snapshots and replication, and choosing between ONTAP system types.
order: 6
tags: netapp, ontap, storage, nas, san, nfs, cifs, iscsi, fc, snapshot, snapmirror, all-flash, aff, fas
links: ontap-internals, snapmirror-dr, netapp-operations, project-nonerp-platform, project-erp-migration, project-itsm-private-cloud, vmware-srm, netbackup-backup, object-storage-s3, oracle-data-guard, bcp-dr-fundamentals
---

NetApp storage was part of several platforms in my career. The **non-ERP platform** had 2 PB of hybrid storage with HPE blades and VMware ([[project-nonerp-platform]]). The ITSM work included **all-flash storage** and an Oracle database backend migration ([[project-itsm-private-cloud]]). NetApp was also one of the technologies in the **ERP data center migration** ([[project-erp-migration]]). At its largest, the estate I oversaw held about 3 PB of storage.

This page is the overview, and the chapter goes deeper:

| Part | What you will learn |
|---|---|
| 1. [[ontap-internals|How ONTAP works inside]] | The write path, WAFL, RAID, takeover, efficiency |
| 2. [[snapmirror-dr|SnapMirror and disaster recovery]] | Replication modes, failover commands, tests on clones |
| 3. [[netapp-operations|Operations and protection]] | Daily checks, latency method, upgrades, ransomware controls |

## The object model

```mermaid
flowchart TB
  D[SSDs or disks] --> A[Aggregate<br/>pool with RAID]
  A --> V1[Volume]
  A --> V2[Volume] --> L[LUN]
  S[SVM<br/>virtual storage server] --- V1
  S --- V2
  S --- N[LIFs<br/>its network addresses]
  V1 --> F[NFS or SMB<br/>file users]
  L --> B[iSCSI, FC<br/>block users]
```

| Object | Think of it as | Remember |
|---|---|---|
| **Node and HA pair** | Two controllers that watch each other | Size each for its own load *plus* its partner's |
| **Aggregate** | The pool of physical space | RAID-DP survives two failed disks in a group, RAID-TEC three |
| **SVM** | A virtual storage server | Own protocols, addresses and administrators, so it separates tenants |
| **Volume** | A flexible container | Can move to another aggregate while in use |
| **LIF** | A network address that can move | File clients follow it; block clients use multipathing instead |
| **LUN** | A disk offered to a server | Lives inside a volume |

One system serves files and blocks at the same time. The same volume of files can even be offered over both NFS and SMB.

## Snapshots: the idea behind everything else

ONTAP never overwrites a block in place. New data goes to a new location, and a pointer changes. A **snapshot** keeps the old pointers, so it takes a moment and no space at first. Space grows only as data changes.

::: remember One idea, four products
**Snapshot:** undo. **SnapMirror:** send the undo points elsewhere. **Vault policy:** keep them for longer. **FlexClone:** make one writable.
:::

**A snapshot is not a backup.** It lives on the same system as the original. If the system is lost, both are lost. It becomes part of a backup strategy when it is copied to another system and protected against deletion.

**A snapshot is not automatically consistent.** For a database it captures the disk as after a power cut. Use a tool that coordinates with the database, such as SnapCenter, when you want to roll forward cleanly.

### How much space do snapshots need?

Snapshot space ≈ volume size × daily change × days kept.

| Volume | Daily change | Kept | Snapshot space |
|---|---|---|---|
| 100 TB of files | 1% | 14 days | up to 14 TB |
| 20 TB database | 8% | 14 days | up to **22 TB** |

The database needs more space for its history than for itself. Give it a separate volume with a shorter schedule. The estimate is an upper limit, because a block that is changed ten times in one day is kept once in a daily snapshot.

### How large must the replication link be?

SnapMirror sends the changed blocks. Suppose 2 TB change per day and the copy must finish in 8 hours:

2 × 10¹² bytes × 8 bits ÷ 28,800 seconds ≈ **556 Mbit/s**. With 70% usable efficiency, plan for about 800 Mbit/s. If a sudden load doubles the change, the copy falls behind, and your real recovery point is the lag and not the schedule.

## Which system type?

| | AFF A-Series | AFF C-Series | ASA | FAS |
|---|---|---|---|---|
| Media | Fast SSD | High-capacity SSD | SSD | Disks, often with flash cache |
| Serves | Files and blocks | Files and blocks | Blocks only | Files and blocks |
| Good for | Databases, virtual desktops | General use, large file estates | Large block estates | Backup targets, archives |

Hybrid storage was a sensible choice in the 2010s. Today the question is usually which kind of flash, with disks left for backup and archive copies.

Vendors promise efficiency ratios such as 4:1. The result depends on your data. Virtual machines reduce well. Encrypted, compressed or video data hardly reduces at all. Ask for a guarantee in the contract, and check it after three months.

## What is new

- **Ransomware detection** (ARP/AI) learned to watch block storage in ONTAP 9.17.1, and is on by default for new volumes on all-flash systems from 9.18.1.
- **ONTAP 9.19.1** (2026) adds file support to SnapMirror active sync, and block access without switches for directly attached Fibre Channel hosts.

## Common misunderstandings

| Belief | Better |
|---|---|
| "RAID protects our data" | It protects against failed disks, not against deletion, ransomware or a lost building |
| "Thin provisioning saves space for free" | It postpones buying. If the aggregate fills up, every volume in it suffers, so set alerts at 80% |
| "Two controllers mean double performance" | Only while both work. Above 50% load on each, one cannot carry both after a failure |
| "Replication means we can recover" | Only a tested failover shows that ([[dr-test-playbook]]) |

```flashcards
What is an SVM? | A virtual storage server with its own protocols, addresses and administrators.
How many disk failures does RAID-DP survive in a group? | Two. RAID-TEC survives three.
Why is a new snapshot free at first? | It keeps pointers to existing blocks. Space grows only when data changes.
Why is a snapshot alone not a backup? | It is on the same system as the original.
Snapshot space for 20 TB, 8% daily change, 14 days? | Up to about 22 TB.
Bandwidth for 2 TB in 8 hours? | About 556 Mbit/s before overhead.
Why keep each controller below about half load? | After a failure one controller must carry both workloads.
Which data hardly shrinks? | Data that is already encrypted or compressed, and video.
```

## References

- NetApp, *ONTAP documentation*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- NetApp, *What's new in ONTAP 9.19.1*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/release-notes/whats-new-9191.html)
- NetApp, *Autonomous Ransomware Protection release history*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/anti-ransomware/release-history-arp.html)
- Hitz, D., Lau, J., Malcolm, M. (1994). *File System Design for an NFS File Server Appliance.* USENIX Winter 1994: [usenix.org](https://www.usenix.org/conference/usenix-winter-1994-technical-conference/file-system-design-nfs-file-server-appliance)
