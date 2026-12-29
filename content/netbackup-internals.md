---
title: NetBackup deep dive 1: how it works inside, and how to size it
group: infra
summary: From schedule to stored fragment. The job flow, what the catalog holds, how MSDP deduplication works and what it needs, the right method for VMware, Oracle and NAS, lifecycle policies, and a worked sizing of capacity, memory, backup window and restore time.
order: 11.1
tags: netbackup, nbpem, nbjm, nbrb, bpbrm, bptm, catalog, msdp, deduplication, fingerprint, accelerator, changed block tracking, transport mode, oracle intelligent policy, rman, ndmp, slp, air, sizing, backup window
links: netbackup-backup, netbackup-operations, oracle-rman-backup, vsphere-internals, netapp-ontap, s3-internals, capacity-planning, storage-fundamentals, bia-dr-strategy
---

*Part 1 of the [[netbackup-backup|NetBackup chapter]]. Next: [[netbackup-operations|running it and recovering with it]].*

This page describes the product in general, from its documentation and common practice. It isn't a description of any employer's configuration.

## 1. Life of a backup job

```mermaid
sequenceDiagram
  participant P as Primary server
  participant M as Media server
  participant C as Client
  participant S as MSDP pool
  P->>P: Policy manager finds a job is due
  P->>P: Resource broker reserves storage and a slot
  P->>M: Start backup
  M->>C: Connect and request data
  C-->>M: File list (metadata)
  M-->>P: Metadata into the catalog
  C->>M: Data stream
  M->>S: Store only new segments
  M-->>P: Status code
```

The names in the logs map onto this picture. On the primary, **nbpem** decides what is due, **nbjm** runs the job and **nbrb** hands out resources. On the media server, **bpbrm** manages the backup while **bptm** (or **bpdm** for some disk types) moves the data. On the client, **bpbkar** reads the files.

That map is how you troubleshoot. *Queued* means the resource broker is waiting for something: look at storage units, concurrent-job limits and drives. *Active but slow* means the data path: look at client read speed, the network, then the pool. *Failed at once* is usually name resolution, ports or certificates.

## 2. The catalog

The catalog has a relational database (configuration, media, storage) and the **image database** (which file is in which backup). It is the most valuable small data set in the data centre, and three rules follow:

1. **Protect it with its own policy**, to storage that doesn't depend on the primary server.
2. **Keep the disaster recovery file and the passphrase outside the platform.** The passphrase isn't stored in the catalog backup. Without it, the identity information in the recovery package can't be opened ([[netbackup-operations]]).
3. **Watch its growth.** Millions of small files with long retention make the catalog large and its own backup slow.

## 3. Deduplication with MSDP

The media server deduplication pool cuts data into segments, computes a **fingerprint** for each, and stores a segment only if its fingerprint is new. Every backup is then a list of references into a shared pool.

| Where duplicates are removed | Effect | Good for |
|---|---|---|
| **At the client** | Only new segments cross the network; costs client CPU | Remote sites, slow links |
| **At the media server** | Full stream crosses the LAN; clients stay light | Busy application servers |

**What it needs.** The planning guide advises at least **1 GB of RAM per TB** of deduplication pool, since the fingerprint index has to stay in memory ([memory considerations](https://docs.cohesity.com/docs/netbackup/9.0/21414900-146141073-0/v147592427-146141073)). An undersized server works well while the pool is young and slows down as it fills.

**What defeats it.** Data that is already compressed or encrypted looks unique every time. Turn off database-level backup compression when writing to a deduplicating pool, and expect poor ratios from media files and encrypted databases.

**What it risks.** Hundreds of backups can share one segment, so a damaged segment damages all of them. That is why a second copy in a **separate** pool isn't optional.

**Accelerator** goes a step further. It tracks which files or blocks changed, sends only those, and still produces an image that restores as a full backup. It shortens windows most where little changes.

## 4. The right method for each workload

### VMware

NetBackup asks vCenter for a snapshot, reads the virtual disks through a **transport mode**, and then removes the snapshot. No agent is needed inside the VM for a crash- or file-consistent image.

| Transport | Path | Note |
|---|---|---|
| **SAN** | Backup host reads the LUN directly | Fast; the backup host must see the datastore LUNs |
| **HotAdd** | A proxy VM attaches the disks | Good when the backup host is virtual |
| **NBD / NBDSSL** | Through the ESXi management network | Simplest; uses host management bandwidth |

**Changed Block Tracking** lets an incremental read only changed blocks. The common trouble is a snapshot left open on a busy VM. It grows, and its later removal can stun the machine ([[vsphere-internals]]). Limit concurrent jobs per datastore, and alert on snapshots older than a day.

### Oracle

NetBackup supplies the storage and **RMAN** does the work, because RMAN understands blocks, consistency and redo ([[oracle-rman-backup]]).

| Approach | Who writes the script | Choose when |
|---|---|---|
| **Oracle Intelligent Policy** | NetBackup generates it from a list of registered instances | Many similar databases; the backup team owns the schedule |
| **Script-based policy** | The DBA | RAC, Data Guard or unusual needs; the DBA wants control |

A minimal script-based example:

```sql
RUN {
  ALLOCATE CHANNEL c1 DEVICE TYPE sbt_tape;
  ALLOCATE CHANNEL c2 DEVICE TYPE sbt_tape;
  SEND 'NB_ORA_POLICY=ora_prd_logs, NB_ORA_SERV=nbuprimary, NB_ORA_CLIENT=proddb1';
  BACKUP ARCHIVELOG ALL NOT BACKED UP 1 TIMES FORMAT 'al_%d_%U_%t';
  RELEASE CHANNEL c1;
  RELEASE CHANNEL c2;
}
```

End each piece name with **`_%t`** (a timestamp). The documentation asks for it so that every piece is unique and catalog searches stay quick as the catalog grows ([Oracle Intelligent Policy](https://docs.cohesity.com/docs/netbackup/10.1.1/16226115-158367703-0/v79484668-158367703)).

**Agree who deletes.** RMAN's retention and NetBackup's retention are separate clocks. If NetBackup expires a piece that RMAN still lists, a restore fails at the worst moment. Make the NetBackup retention longer and let RMAN do the deleting, or run `CROSSCHECK BACKUP` on a schedule.

### NAS

For NetApp shares the choices are **NDMP** (the filer sends its own dump stream), reading the share over NFS or SMB, or relying on **SnapVault-style replication** for the fast copies and backing up only the replica ([[snapmirror-dr]]). NDMP is simple. Its weak point is that a very large volume becomes one long stream, so split big volumes or use the newer policy types that run several streams.

## 5. Lifecycle policies

An SLP turns 3-2-1-1-0 into configuration:

| Step | Target | Keep |
|---|---|---|
| Backup | Local MSDP pool | 30 days |
| Duplicate | Immutable storage, second site | 30 days |
| Duplicate (monthly only) | S3 archive or tape | 7 years |

An image isn't expired from the first pool until its later copies exist. That is a good safety rule with a side effect: when the link to the second site is slow, a **backlog** builds and the *local* pool fills. The backlog is the number to watch.

## 6. Worked sizing (illustrative)

**Input.** 100 TB of front-end data, weekly full, six daily incrementals, 3% daily change, 28 days of retention, data that compresses 2:1.

```text
What the policies write in 28 days (logical)
  4 fulls × 100 TB                      = 400 TB
  24 incrementals × 3 TB                =  72 TB
  Total                                 = 472 TB

What lands on disk
  First full, 2:1 compression           =  50.0 TB
  27 days × 3 TB new data ÷ 2           =  40.5 TB
  Total                                 ≈  90 TB      (about 5:1)

Pool to buy
  90 TB × 1.2 for growth                = 108 TB
  108 ÷ 0.8 fill limit                  = 135 TB
  Memory for deduplication              ≥ 135 GB, plus the rest of the server
```

**The window.** A 100 TB full in 10 hours is 10 TB an hour, or 2.8 GB/s: about **22 Gb/s** of real traffic, more than two 10 GbE links deliver in practice. The options are spreading fulls over the week, Accelerator, client-side deduplication, or a faster network. Extra pool capacity changes nothing here.

**The restore.** A 10 TB database at a sustained 1 GB/s takes 10,000 seconds, about **2.8 hours**, before redo is applied and the application is checked. If the business impact analysis says two hours, backup can't meet it and the design needs a standby ([[bia-dr-strategy]]). Finding that out on paper is the purpose of the exercise.

::: remember Size the restore first
**Capacity decides what you can keep. Bandwidth decides what you can save.** Start with the restore target and work backwards.
:::

```flashcards
A job stays "queued". Where do you look? | At resources: storage units, job limits, drives (the resource broker).
Minimum MSDP memory guidance? | 1 GB of RAM per TB of deduplication pool.
Why avoid compressing database backups sent to a dedupe pool? | Compressed data looks unique, so deduplication finds nothing.
Three VMware transport modes? | SAN, HotAdd, NBD/NBDSSL.
Why end RMAN piece names with _%t? | It keeps names unique and catalog searches fast.
Which retention should be longer, NetBackup's or RMAN's? | NetBackup's, with RMAN doing the deletes.
What does an SLP backlog fill up? | The first, local pool, because images can't expire before they are copied.
How long to restore 10 TB at 1 GB/s? | About 2.8 hours, before database recovery.
```

## References

- Cohesity, *NetBackup Backup Planning and Performance Tuning Guide: memory considerations*: [docs.cohesity.com](https://docs.cohesity.com/docs/netbackup/9.0/21414900-146141073-0/v147592427-146141073)
- Cohesity, *NetBackup for Oracle: operation using the Oracle Intelligent Policy*: [docs.cohesity.com](https://docs.cohesity.com/docs/netbackup/10.1.1/16226115-158367703-0/v79484668-158367703)
- Veritas, *NetBackup Deduplication Guide*: [veritas.com](https://www.veritas.com/support/en_US/doc/25074086-161548063-0/v95644048-161548063)
- Zhu, B., Li, K., Patterson, H. (2008). *Avoiding the Disk Bottleneck in the Data Domain Deduplication File System.* USENIX FAST '08. [usenix.org](https://www.usenix.org/conference/fast-08/avoiding-disk-bottleneck-data-domain-deduplication-file-system)
