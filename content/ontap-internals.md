---
title: NetApp deep dive 1: how ONTAP works inside
group: infra
summary: The mechanisms under every NetApp design decision. WAFL and NVRAM write handling, consistency points, RAID-DP and aggregates, FlexVols and why snapshots are free, storage efficiency, HA pairs and takeover, SVMs and LIFs, with the ONTAP commands that build them.
order: 6.1
tags: netapp, ontap, wafl, nvram, consistency point, raid-dp, raid-tec, aggregate, flexvol, snapshot, flexclone, deduplication, compression, compaction, thin provisioning, ha pair, takeover, giveback, svm, lif, failover group
links: netapp-ontap, snapmirror-dr, netapp-operations, storage-fundamentals, san-fibre-channel, oracle-rman-backup, vsphere-internals
---

*Part 1 of the [[netapp-ontap|NetApp chapter]]. Next: [[snapmirror-dr|SnapMirror, MetroCluster and DR]].*

NetApp storage sat under the non-ERP platform (2 PB hybrid), the ITSM database (all-flash) and the SAP ERP, part of an estate of about 3 PB ([[netapp-ontap]]). To design and troubleshoot it well you need to understand how ONTAP writes data, because nearly every feature (snapshots, clones, replication, efficiency) falls out of that.

## 1. Writes: NVRAM first, disks later

When a client writes, ONTAP does **not** write to disk immediately:

1. The write lands in system memory **and is logged to NVRAM** (battery-backed or flash-backed memory).
2. The NVRAM log is **mirrored to the HA partner** controller.
3. Only then is the write **acknowledged** to the client. That is why NetApp write latency is low even on spinning disks.
4. Periodically (roughly every 10 seconds, or sooner when the NVRAM log half fills), ONTAP performs a **consistency point (CP)**: it writes all accumulated changes to disk in large, efficient, full-stripe writes.

If the controller crashes, the partner replays the NVRAM log, so no acknowledged write is lost.

## 2. WAFL: never overwrite in place

ONTAP's file system, **WAFL** (Write Anywhere File Layout), never overwrites a block in place. At each CP it writes changed blocks to **new** locations and then updates the tree of pointers up to the root in one atomic step. Two big consequences:

- **Snapshots are nearly free.** A snapshot is a saved copy of the root pointer. The old blocks are simply not freed while a snapshot references them. Creating one takes seconds regardless of volume size, and costs space only as data changes.
- **Writes are sequentialised.** Random client writes become full-stripe writes to free space, which is what makes RAID-DP fast despite double parity.

::: remember Why everything NetApp does is cheap
**Write anywhere → snapshots are pointers → clones, backups and replication are all built from snapshots.**
:::

## 3. From disks to volumes

```mermaid
flowchart TB
  D[Disks / SSDs] --> RG[RAID groups<br/>RAID-DP or RAID-TEC]
  RG --> AG[Aggregate<br/>pool owned by one controller]
  AG --> V1[FlexVol: oradata]
  AG --> V2[FlexVol: vmware_ds01]
  AG --> V3[FlexVol: cifs_home]
  V1 --> L1[LUN, for FC/iSCSI]
  V2 --> NFS[NFS export]
  V3 --> SMB[SMB share]
  SVM[SVM: virtual storage server<br/>owns volumes and LIFs] -.- V1 & V2 & V3
```

| Layer | What it is | Design notes |
|---|---|---|
| **RAID group** | Disks protected together; **RAID-DP** (double parity, default) or **RAID-TEC** (triple parity, for very large drives) | Larger groups = more usable capacity, longer rebuilds |
| **Aggregate** | Pool of RAID groups owned by one controller of an HA pair | Keep below ~80–85% full for performance; balance load across both controllers' aggregates |
| **FlexVol** | Logical volume carved from an aggregate, resizable online | Unit of snapshots, replication, efficiency and QoS |
| **LUN** | Block device inside a FlexVol, served by FC or iSCSI | Map with igroups (LUN masking) |
| **qtree** | Subdirectory with its own quota and security style | Useful for NAS multi-tenancy |

## 4. Storage efficiency

| Feature | How it works | Typical behaviour |
|---|---|---|
| **Thin provisioning** | Volumes and LUNs don't reserve space up front | Must monitor aggregate free space, or volumes go offline when it runs out |
| **Deduplication** | Identical 4 KB blocks stored once (inline and background) | Very effective for VM images and VDI |
| **Compression** | Inline compression of compressible data | Effective for databases and documents; little for encrypted/compressed media |
| **Compaction** | Packs several small compressed blocks into one physical 4 KB block | Adds savings on top of compression |
| **FlexClone** | Writable copy of a volume from a snapshot, sharing all unchanged blocks | Instant test copies of a production database |

The ratio a vendor quotes depends heavily on data type. For sizing, ask for **efficiency assumptions per workload** and validate on a copy of real data ([[storage-fundamentals]]).

## 5. HA pairs: takeover and giveback

Controllers come in **HA pairs** connected by an HA interconnect, each with access to the other's disks. If one controller fails or is taken down for maintenance, its partner **takes over** its aggregates and network identities and replays its NVRAM log; afterwards it **gives back**. Upgrades use this to be **non-disruptive** (NDU): take over node A, upgrade it, give back, repeat for node B.

```text
::> storage failover show
::> storage failover takeover -ofnode node-02     # planned takeover before maintenance
::> storage failover giveback -ofnode node-02
```

## 6. SVMs and LIFs: virtual storage servers

A **Storage Virtual Machine (SVM)**, formerly Vserver, is a virtual storage server with its own volumes, protocols, security and admin. Clients reach it through **LIFs** (logical interfaces): IP addresses or FC WWPNs that live on physical ports. NAS LIFs can **migrate** between ports and nodes (according to **failover groups**) without clients noticing; SAN LIFs don't move, and hosts rely on multipathing instead ([[san-fibre-channel]]).

A minimal build, as a teaching example:

```text
::> storage aggregate create -aggregate aggr1_n1 -node node-01 -diskcount 23 -raidtype raid_dp
::> vserver create -vserver svm_prd -rootvolume svm_prd_root -aggregate aggr1_n1 -rootvolume-security-style unix
::> network interface create -vserver svm_prd -lif nfs_lif1 -service-policy default-data-files \
      -home-node node-01 -home-port a0a-100 -address 10.10.100.11 -netmask 255.255.255.0
::> vserver nfs create -vserver svm_prd -v3 enabled -v4.1 enabled
::> volume create -vserver svm_prd -volume vmware_ds01 -aggregate aggr1_n1 -size 10TB \
      -junction-path /vmware_ds01 -space-guarantee none -snapshot-policy default
::> volume efficiency on -vserver svm_prd -volume vmware_ds01
```

::: gap Interview the copy of me
- Which ONTAP models (FAS hybrid for non-ERP, AFF all-flash for ITSM/ERP)? How many HA pairs?
- NFS or FC/iSCSI for VMware and for Oracle?
- Efficiency ratios we actually achieved?
:::

```flashcards
Where is a write acknowledged in ONTAP? | After it is logged in NVRAM and mirrored to the HA partner.
What is a consistency point? | Periodic flush of accumulated changes to disk in full-stripe writes.
Why are NetApp snapshots nearly free? | WAFL never overwrites in place; a snapshot keeps the old pointer tree.
Default RAID type? | RAID-DP (double parity).
What is a FlexClone? | A writable volume copy from a snapshot that shares unchanged blocks.
What happens during takeover? | The partner serves the failed node's aggregates and replays its NVRAM log.
What is an SVM? | A virtual storage server with its own volumes, LIFs and protocols.
Do SAN LIFs migrate like NAS LIFs? | No; SAN relies on host multipathing.
```

## References

- NetApp, *ONTAP documentation* (disks and aggregates, logical storage, HA pairs, SVMs and LIFs, storage efficiency): [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- Hitz, D., Lau, J., Malcolm, M. (1994). *File System Design for an NFS File Server Appliance* (the WAFL paper). USENIX Winter 1994. [usenix.org](https://www.usenix.org/conference/usenix-winter-1994-technical-conference/file-system-design-nfs-file-server-appliance)
- Corbett, P. et al. (2004). *Row-Diagonal Parity for Double Disk Failure Correction* (RAID-DP). USENIX FAST '04. [usenix.org](https://www.usenix.org/conference/fast-04/row-diagonal-parity-double-disk-failure-correction)
