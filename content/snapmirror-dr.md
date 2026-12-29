---
title: NetApp deep dive 2: SnapMirror, SnapVault, MetroCluster and DR
group: infra
summary: How NetApp replicates data between sites and how to use it for DR and migration. SnapMirror asynchronous and synchronous, unified replication and vaulting policies, SVM DR, MetroCluster and SnapMirror active sync, application consistency with SnapCenter, the failover and resync commands, and testing DR with FlexClone.
order: 6.2
tags: netapp, snapmirror, snapvault, xdp, mirrorallsnapshots, mirrorandvault, snapmirror synchronous, svm dr, metrocluster, snapmirror active sync, snapcenter, failover, break, resync, flexclone, dr test, srm, sra
links: netapp-ontap, ontap-internals, netapp-operations, srm-deep-dive, oracle-data-guard, sap-ha-dr, bcp-dr-fundamentals, netbackup-backup, project-nonerp-platform
---

*Part 2 of the [[netapp-ontap|NetApp chapter]]. Previous: [[ontap-internals|how ONTAP works]]. Next: [[netapp-operations|operations and interview questions]].*

NetApp replication to the DR site protected the non-ERP platform ([[project-nonerp-platform]]) and fed VMware SRM ([[srm-deep-dive]]). Because it is built on snapshots ([[ontap-internals]]), replication is efficient: only blocks changed between two snapshots cross the network.

## 1. How SnapMirror works

1. **Baseline:** the source takes a snapshot and transfers all of its blocks to a **data protection (DP) volume** on the destination cluster.
2. **Updates:** on each schedule, the source takes a new snapshot and sends only the **blocks that changed** since the previous common snapshot.
3. The destination is **read-only** until you **break** the relationship to make it writable.

```mermaid
sequenceDiagram
  participant S as Source volume (site A)
  participant D as Destination volume (site B)
  S->>D: Baseline: snapshot 1, all blocks
  loop Every schedule (e.g. 15 min)
    S->>S: Take snapshot n
    S->>D: Send blocks changed since snapshot n-1
  end
  Note over D: Disaster or test
  D->>D: snapmirror break: destination writable
  D-->>S: Later: resync in reverse, then fail back
```

The **RPO** of asynchronous SnapMirror is roughly the schedule interval plus transfer time. Bandwidth must cover the **change rate**, not the volume size, the same logic as Data Guard redo ([[data-guard-design]]).

## 2. Policies: mirror, vault, or both

Modern ONTAP uses one replication engine (type **XDP**) with different **policies**:

| Policy (examples) | Behaviour | Use |
|---|---|---|
| `MirrorAllSnapshots` | Destination mirrors the source and its snapshots | DR: same retention on both sides |
| `XDPDefault` / vault policies | Destination keeps **more and longer** snapshots than the source (SnapVault) | Disk-based backup: weeks or months of retention on cheaper storage |
| `MirrorAndVault` | Both in one relationship | DR copy plus long retention at the DR site |
| `Sync` / `StrictSync` | **SnapMirror Synchronous**: writes acknowledged after reaching both sites | RPO zero within latency limits; StrictSync blocks writes if replication fails |

## 3. Beyond volume replication

| Technology | What it protects | RPO / RTO | Notes |
|---|---|---|---|
| **SVM DR** | An entire SVM: volumes **and** its configuration (LIFs, shares, exports, policies) | Async | Simplifies DR for NAS: clients find the same shares at DR |
| **MetroCluster** | Two clusters in two sites (up to metro distances) with synchronous mirroring of aggregates (SyncMirror) and NVRAM | RPO 0, switchover in minutes | Transparent to hosts; needs dedicated inter-site links; a "stretched array" |
| **SnapMirror active sync** (formerly SnapMirror Business Continuity) | Synchronous replication for SAN with transparent application failover | RPO 0, RTO near 0 | Hosts see paths to both sites; a mediator arbitrates |

::: remember Pick by RPO and distance
**Async SnapMirror** for distance and cost; **SnapMirror Synchronous** or **active sync** for RPO zero within metro latency; **MetroCluster** when the whole storage system must survive a site loss transparently.
:::

## 4. Application consistency

A storage snapshot of a running database is **crash-consistent**: like pulling the power plug. Databases recover from that, but for reliable, supportable recovery practitioners make snapshots **application-consistent**:

- **SnapCenter** plug-ins for Oracle, SQL Server, SAP HANA and VMware quiesce or put the database in backup mode, take the snapshot, and catalogue it, then SnapMirror/SnapVault replicate it.
- For Oracle, an alternative is to keep Data Guard for the database and use SnapMirror for everything around it (`/sapmnt`, interface directories, application servers' file systems), the pattern in [[sap-ha-dr]].

## 5. Failover, testing and failback commands (teaching example)

```text
# Create and start a DR relationship (run on the destination cluster)
::> snapmirror create -source-path svm_prd:vmware_ds01 -destination-path svm_dr:vmware_ds01_dr \
      -policy MirrorAllSnapshots -schedule 15min
::> snapmirror initialize -destination-path svm_dr:vmware_ds01_dr
::> snapmirror show -fields state,status,lag-time,healthy

# DR test WITHOUT stopping replication: clone the latest replicated snapshot
::> volume clone create -vserver svm_dr -flexclone vmware_ds01_test \
      -parent-volume vmware_ds01_dr -parent-snapshot <latest_snapmirror_snapshot>
#   mount/map the clone, boot VMs in an isolated network, then delete the clone

# Real failover
::> snapmirror quiesce -destination-path svm_dr:vmware_ds01_dr   # stop scheduled updates
::> snapmirror break   -destination-path svm_dr:vmware_ds01_dr   # destination becomes writable

# Failback later: resync in the reverse direction, then switch back in a planned window
::> snapmirror resync -source-path svm_dr:vmware_ds01_dr -destination-path svm_prd:vmware_ds01
```

With VMware SRM, the **Storage Replication Adapter** runs these steps for you (clone for tests, break for recovery, reverse resync for reprotect) ([[srm-deep-dive]]).

## 6. DR design checklist (typical practice)

1. RPO and RTO per application tier, agreed with the business ([[bcp-dr-fundamentals]]).
2. Replication schedule per volume to meet RPO; measure the **change rate** at peak to size the link.
3. Lag-time monitoring with alerts above RPO.
4. DR site capacity for writable volumes after break (snapshots plus growth).
5. Network and naming at DR: LIFs, DNS, exports and shares (SVM DR helps).
6. Regular tests with FlexClone; at least yearly a real failover and failback.
7. **Ransomware angle:** replicated snapshots at DR, ideally with tamper-proof snapshot locking, so an attacker in production can't delete the recovery copies ([[zero-trust-security]]).

::: gap Interview the copy of me
- SnapMirror schedule and RPO for the non-ERP platform; did we use SnapVault for backup retention?
- Was MetroCluster ever considered for the ERP?
- How did DR tests use SnapMirror: FlexClone tests or real breaks?
:::

```flashcards
What does SnapMirror send after the baseline? | Only blocks changed between the last two common snapshots.
What sizes the SnapMirror link? | Peak change rate, not volume size.
SnapVault vs mirror? | Vault keeps more/longer snapshots at the destination; mirror keeps the same.
What does SVM DR add? | Replicates SVM configuration (LIFs, shares, exports) with the volumes.
MetroCluster RPO? | Zero, with synchronous mirroring across sites.
How to test DR without stopping replication? | FlexClone the latest replicated snapshot at the destination.
Commands for a real failover? | snapmirror quiesce, then snapmirror break.
Crash-consistent vs application-consistent? | Plug-pull state vs database quiesced/in backup mode before the snapshot.
```

## References

- NetApp, *SnapMirror replication* (ONTAP documentation): [docs.netapp.com](https://docs.netapp.com/us-en/ontap/data-protection/snapmirror-replication-concept.html)
- NetApp, *ONTAP documentation* (data protection, SVM DR, SnapMirror active sync, MetroCluster): [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- NetApp, *ONTAP tools for VMware vSphere* (SRA, SRM integration): [docs.netapp.com](https://docs.netapp.com/us-en/ontap-tools-vmware-vsphere/index.html)
