---
title: NetApp deep dive 1: how ONTAP works inside
group: infra
summary: Follow one write through a NetApp controller, from the network to memory, to the partner and finally to disk. From that path, everything else becomes clear: cheap snapshots, fast writes, takeover, and why a full system becomes slow.
order: 6.1
tags: netapp, ontap, wafl, nvram, consistency point, raid-dp, raid-tec, aggregate, flexvol, snapshot, flexclone, deduplication, compression, compaction, thin provisioning, ha pair, takeover, giveback, svm, lif, failover group
links: netapp-ontap, snapmirror-dr, netapp-operations, storage-fundamentals, san-fibre-channel, oracle-rman-backup, vsphere-internals
---

*Part 1 of the [[netapp-ontap|NetApp chapter]]. Next: [[snapmirror-dr|SnapMirror and disaster recovery]].*

NetApp storage was part of several platforms in my career ([[netapp-ontap]]). The features have many names, but only two ideas carry them: *promise first and write later*, and *never overwrite*. This page explains both.

::: gap Interview the copy of me
- Which ONTAP models (FAS hybrid for non-ERP, AFF all-flash for ITSM/ERP)? How many HA pairs?
- NFS or FC/iSCSI for VMware and for Oracle?
- Efficiency ratios we actually achieved?
:::

## 1. The life of a write

```mermaid
sequenceDiagram
  participant H as Server
  participant A as Controller A
  participant B as Partner B
  participant D as Disks
  H->>A: Write
  A->>A: Memory and NVRAM log
  A->>B: Copy of the log
  B-->>A: Received
  A-->>H: Done
  Note over A: Seconds later
  A->>D: Consistency point: many writes in one ordered stream
```

The server receives "done" when the write is safe in **NVRAM on both controllers**, long before it reaches a disk. NVRAM keeps its contents without power. If controller A dies now, B has the log and completes the work.

Some seconds later comes the **consistency point**. ONTAP collects all changes and writes them together, in complete stripes. It is started by a timer of about 10 seconds, or earlier when a half of the log is full.

### When it goes wrong: back to back

The log has two halves. While one is being written to disk, the other receives new data. Suppose that each half holds 16 GB, and servers write 2 GB per second. A half fills in **8 seconds**. If the disks need 6 seconds to take it, all is well. If they need 10, both halves are full, and servers have to wait. This is a *back-to-back consistency point*. Users see it as sudden high write latency under heavy load.

The cause is then on the disk side: too few disks, a nearly full aggregate, or a rebuild. A faster network would make it worse.

## 2. Never overwrite

The file system **WAFL**, "write anywhere file layout", puts changed blocks in free places and then moves the pointers. The old block stays where it was, until nobody needs it.

```mermaid
flowchart LR
  S[Snapshot<br/>old pointers] --> B1[Block A]
  S --> B2[Block B, old]
  N[Active file<br/>new pointers] --> B1
  N --> B3[Block B, new]
```

Three consequences:

1. **A snapshot is a set of kept pointers.** It takes a moment, whatever the size of the volume.
2. **A clone is a writable set of pointers.** A test copy of a 10 TB database begins at almost zero space.
3. **Replication compares pointers.** It knows which blocks changed without reading the rest ([[snapmirror-dr]]).

And one price: **free space is a working tool.** When little is left, ONTAP must search for places and write in small pieces. That is why performance suffers *before* the system is full. A common operating limit is 80 to 85% of an aggregate. NetApp's more exact measure is *headroom*, the distance between current use and the point where latency starts to rise.

::: remember Promise, stream, pointer
**Promise** in NVRAM. **Stream** to disk in one go. **Pointer** instead of copy.
:::

## 3. From disk to share

| Layer | What it is | Design question |
|---|---|---|
| **RAID group** | Disks that protect each other | RAID-DP survives two failures, RAID-TEC three |
| **Aggregate** (local tier) | Pool of groups, owned by one controller | Is the load divided between both controllers? |
| **Volume** | Flexible container | Unit for snapshots, replication and limits. Group data that must be restored *together* |
| **LUN** or share | What servers see | Block or file? |
| **SVM** | Virtual storage server with own addresses and administrators | Which departments or customers must be separated? |

**Parity arithmetic.** In a group of 23 disks with RAID-DP, two hold parity, which is 8.7%. In a group of 12, it is 16.7%. Larger groups save space, but more disks are involved in every rebuild. Large disks take many hours to rebuild, and therefore very large ones are used with triple parity.

**Volumes are recovery units.** If the database files and the log files are in one volume, one snapshot captures them together, but you cannot return the data files without also returning the logs. For databases, separate them ([[oracle-rman-backup]]).

## 4. Saving space

| Method | Idea | Works well for | Hardly for |
|---|---|---|---|
| **Thin provisioning** | Promise space, use it later | Everything, with supervision | Teams without alerts |
| **Deduplication** | Store equal 4 KB blocks once | Virtual machines, desktops | Databases |
| **Compression** | Shrink blocks | Databases, text | Images, encrypted data |
| **Compaction** | Pack small results into one block | Together with compression | |

**Encryption in the application** defeats deduplication and compression, because equal data no longer looks equal. If the database team activates encryption, storage use can grow by a factor of two or three within a month. This is a meeting to hold *before* the change.

**Thin provisioning is a loan.** An aggregate of 100 TB has 78 TB used and grows 0.3 TB a day. It reaches 85% in 23 days and 100% in 73. If buying disks takes 90 days, you are already too late ([[capacity-planning]]).

## 5. Two controllers

The controllers of an HA pair can reach each other's disks. If one fails, the partner replays its log, takes its disks and its addresses, and continues. The same movement allows updates without interruption: take over, update, give back, and then the other one.

```text
::> storage failover show
::> storage failover takeover -ofnode node-02
::> storage failover giveback -ofnode node-02
```

**The 50% rule.** Two controllers at 60% load each work well for years. After a failure, one of them gets 120%. Either keep both below about half, or decide which workloads may be slow in an emergency.

**Files and blocks behave differently.** A file address (LIF) moves to the other controller, and clients continue after a short pause. A block address does not move. The server's own multipathing must use another path. So a server with a single path stops in the middle of an update that was announced as "without interruption" ([[san-fibre-channel]]). Newer all-SAN systems simplify this by presenting both controllers as active.

## 6. A small system, built by hand

```text
::> storage aggregate create -aggregate aggr1 -node node-01 -diskcount 23 -raidtype raid_dp
::> vserver create -vserver svm_prd -rootvolume root -aggregate aggr1 -rootvolume-security-style unix
::> network interface create -vserver svm_prd -lif nfs1 -service-policy default-data-files
      -home-node node-01 -home-port a0a-100 -address 10.10.100.11 -netmask 255.255.255.0
::> vserver nfs create -vserver svm_prd -v3 enabled -v4.1 enabled
::> volume create -vserver svm_prd -volume ds01 -aggregate aggr1 -size 10TB
      -junction-path /ds01 -space-guarantee none -snapshot-policy default
::> vserver export-policy rule create -vserver svm_prd -policyname default
      -clientmatch 10.10.100.0/24 -rorule sys -rwrule sys -superuser sys
```

The last command is the one that beginners forget. Without an export rule, every client gets "access denied", although everything else is right. (Join the indented lines before you run them.)

## Common misunderstandings

| Belief | Better |
|---|---|
| "Snapshots slow the system" | Taking one does not. Deleting very many at once, or keeping them until space is short, does |
| "SSD makes the design unimportant" | A full aggregate or an overloaded controller is slow with any medium |
| "A clone is an independent copy" | It shares blocks with its parent until you split it |

```flashcards
When does the server receive "done"? | When the write is in NVRAM on both controllers.
What is a consistency point? | Collected changes are written to disk together in full stripes.
What does back-to-back mean? | Both halves of the log are full, so servers must wait for the disks.
Why does a nearly full aggregate become slow? | WAFL needs free space to write long, ordered stripes.
Share of parity in a 23-disk RAID-DP group? | 8.7%, two disks of 23.
Two controllers at 60%: what happens after a failure? | One would need 120%, so work slows down.
Which addresses move during takeover: file or block? | File addresses move. Block access relies on the server's multipathing.
100 TB, 78 used, 0.3 TB a day: days until 85%? | 23 days.
```

## References

- NetApp KB, *The back-to-back consistency point scenario*: [kb.netapp.com](https://kb.netapp.com/on-prem/ontap/Perf/Perf-KBs/What_is_the_Back_to_Back_B2B_Consistency_Point_Scenario)
- NetApp, *ONTAP documentation*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- Hitz, D., Lau, J., Malcolm, M. (1994), *File System Design for an NFS File Server Appliance*: [usenix.org](https://www.usenix.org/conference/usenix-winter-1994-technical-conference/file-system-design-nfs-file-server-appliance)
- Corbett, P. et al. (2004), *Row-Diagonal Parity for Double Disk Failure Correction*, FAST: [usenix.org](https://www.usenix.org/conference/fast-04/row-diagonal-parity-double-disk-failure-correction)
