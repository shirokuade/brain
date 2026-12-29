---
title: Storage fundamentals (block, file, object, RAID, IOPS)
group: infra
summary: The mental model under every storage decision I made. Block vs file vs object, RAID and erasure coding, and IOPS, throughput and latency (and how Little's Law ties them together).
order: 14
tags: storage, block, file, object, raid, erasure coding, iops, latency, throughput, san, nas, tiering, little's law
links: netapp-ontap, san-fibre-channel, object-storage-s3, capacity-planning, oracle-database-rac, sql-server, vmware-vsphere, netbackup-backup
---

I bought, sized and operated petabytes of storage ([[netapp-ontap]], [[object-storage-s3]]). This page holds the fundamentals underneath those decisions, the ones every storage vendor pitch assumes you already know.

## Three ways to store data

```mermaid
flowchart LR
  subgraph Block["BLOCK (SAN)"]
    B1[LUN = raw disk<br/>host builds filesystem]
  end
  subgraph File["FILE (NAS)"]
    F1[Shares / exports<br/>NFS, SMB]
  end
  subgraph Object["OBJECT"]
    O1[Buckets + keys<br/>HTTP API, S3]
  end
  DB[(Databases, VMFS)] --> Block
  Users[Home dirs, app shares] --> File
  Apps[Backups, archives, data lakes, AI datasets] --> Object
```

| | Block | File | Object |
|---|---|---|---|
| Unit | Fixed-size blocks on a LUN | Files in directories | Objects with metadata in a flat namespace |
| Protocols | Fibre Channel, iSCSI, NVMe-oF | NFS, SMB/CIFS | S3 API over HTTP(S) |
| Who owns the filesystem | The host (VMFS, ext4, ASM, NTFS) | The array | No filesystem; the API |
| Typical latency | Sub-millisecond on flash | Low ms | Tens of ms |
| Sweet spot | Databases, hypervisors | Shared files, home directories | Massive scale, backup targets, analytics |

::: remember Mnemonic: "Blocks for Brains, Files for Folks, Objects for Oceans"
Databases (the brains) want block. People share files. Oceans of unstructured data go to object storage.
:::

## Protecting data: RAID and erasure coding

| Scheme | How it works | Survives | Usable capacity | Write cost |
|---|---|---|---|---|
| RAID 1 / 10 | Mirror (plus stripe) | 1 disk per mirror | 50% | Low |
| RAID 5 | Stripe + 1 parity | 1 disk | (n−1)/n | High (read-modify-write) |
| RAID 6 / NetApp RAID-DP | Stripe + 2 parity | 2 disks | (n−2)/n | Higher |
| NetApp RAID-TEC | Triple parity | 3 disks | (n−3)/n | Highest |
| Erasure coding (k+m) | Data split into k fragments + m parity, spread over nodes/sites | m fragments | k/(k+m) | Network-heavy |

Why double parity became default: as drives grew past several TB, rebuilds take many hours, and the chance of a second failure or an unreadable sector during rebuild is no longer negligible. Object stores like StorageGRID use erasure coding across nodes and sites instead of RAID inside one box.

## Performance: the three numbers

- **IOPS**: operations per second (small random I/O, e.g. OLTP databases).
- **Throughput**: MB/s (large sequential I/O, e.g. backups, analytics).
- **Latency**: time per operation. The number users actually feel.

They are linked by **Little's Law** (L = λW): outstanding I/Os (queue depth) = IOPS × latency. A host with queue depth 32 seeing 1 ms latency can at most drive about 32,000 IOPS. If latency rises to 4 ms at the same queue depth, IOPS drops to 8,000. See [[capacity-planning]].

::: tip Typical practice: sizing a new array
Practitioners size from measured workload, not datasheets: collect I/O size, read/write ratio, IOPS at peak and the latency SLO from the existing estate (vCenter, AWR for Oracle, perfmon for SQL Server), then let the vendor's sizing tool model it. Ask for the numbers **at the target latency**, with data reduction assumptions stated separately.
:::

## Tiering and data reduction

- **Hybrid arrays** put a flash cache in front of spinning disk. Good for cost, but latency becomes unpredictable when the working set exceeds cache.
- **All-flash** makes latency predictable; deduplication and compression close the price gap. Ratios vary widely by data type (VM images dedupe well; encrypted or compressed data barely at all).
- **Cloud tiering** (e.g. ONTAP FabricPool) moves cold blocks to object storage.

```flashcards
Which storage type does a database on VMFS use? | Block (SAN: FC or iSCSI LUNs).
Little's Law for storage? | Queue depth = IOPS × latency.
RAID-DP survives how many disk failures? | Two.
Erasure coding 8+3 usable capacity? | 8/11 ≈ 73%.
Why is all-flash latency more predictable than hybrid? | No cache misses to spinning disk.
```

## References

- Little, J. D. C. (1961). *A Proof for the Queuing Formula: L = λW.* Operations Research 9(3). [doi:10.1287/opre.9.3.383](https://doi.org/10.1287/opre.9.3.383)
- Patterson, D., Gibson, G., Katz, R. (1988). *A Case for Redundant Arrays of Inexpensive Disks (RAID).* SIGMOD '88. [doi:10.1145/50202.50214](https://doi.org/10.1145/50202.50214)
- NetApp ONTAP documentation: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- Amazon S3 User Guide: [docs.aws.amazon.com](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)
