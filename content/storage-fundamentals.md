---
title: Storage fundamentals (block, file, object, RAID, IOPS)
group: infra
summary: Block, file and object, what RAID and erasure coding really cost, and how latency, IOPS and throughput fit together. With worked sizing for usable capacity and rebuild risk.
order: 14
tags: storage, block, file, object, raid, erasure coding, iops, latency, throughput, san, nas, tiering, little's law
links: storage-in-practice, netapp-ontap, san-fibre-channel, object-storage-s3, capacity-planning, oracle-database-rac, sql-server, vmware-vsphere, netbackup-backup
---

*This page is the overview. A deep dive follows: [[storage-in-practice|measuring honestly, five workloads, and how disks really fail]].*

Storage products change every few years. The questions underneath them do not. How is the data addressed? What may break without losing it? How long does one request take?

I worked on platforms with 2 PB of hybrid storage and later all-flash systems ([[netapp-ontap]]), and the estate that I oversaw held about 3 PB of storage and 1 PB of backup. Object storage is covered in [[object-storage-s3]].

## Three ways to address data

| | Block | File | Object |
|---|---|---|---|
| You ask for | Block 4711 of a disk | `/finance/2026/report.xlsx` | Key `finance/2026/report.xlsx` in a bucket |
| Who keeps the file system | The server | The storage | Nobody. There are only keys |
| Protocols | Fibre Channel, iSCSI, NVMe | NFS, SMB | HTTP with the S3 API |
| Change one byte in the middle | Yes | Yes | No, the object is replaced |
| Usual latency | Well under 1 ms on flash | About 1 ms or less on flash | Tens of milliseconds |
| Suits | Databases, virtual machines | Shared folders, applications | Backups, archives, data for analysis and AI |

::: remember Blocks for brains, files for folks, objects for oceans
Databases are the brains, people share files, and oceans of data go into objects.
:::

The line that decides most design questions is "change one byte". A database rewrites small pieces of a large file all day, which object storage cannot do. A backup is written once and read rarely, which suits object storage well.

## Three measures of speed

- **Latency:** how long one request takes. Users feel this.
- **IOPS:** how many requests are completed per second.
- **Throughput:** how many megabytes per second.

They are connected:

**Throughput = IOPS × request size.** 50,000 IOPS at 8 KB is about 400 MB/s. The same 400 MB/s needs only 400 IOPS at 1 MB. A data sheet with "1 million IOPS" and one with "20 GB/s" may describe the same machine.

**Requests in progress = IOPS × latency**, which is Little's law. With 32 requests in progress at 1 ms, you get at most 32,000 IOPS. If latency rises to 4 ms, the same server gets 8,000. That is why a slow array looks like a *lazy application* in the monitoring: the application is waiting.

```numbers
400 MB/s | 50,000 requests of 8 KB
400 MB/s | 400 requests of 1 MB
4x slower | IOPS when latency goes from 1 ms to 4 ms
```

## Surviving broken disks

| Scheme | Survives | Usable share | Small random writes cost |
|---|---|---|---|
| RAID 10, mirrored | 1 in each pair | 50% | 2 operations |
| RAID 5, one parity | 1 | (n − 1) ÷ n | 4 operations |
| RAID 6, two parities | 2 | (n − 2) ÷ n | 6 operations |
| Erasure coding 8 + 3 | 3 fragments | 8 ÷ 11 = 73% | Many, over the network |

RAID 5 needs four operations for a small write, because it reads the old data and old parity, then writes both new ones. Modern systems such as ONTAP avoid this by collecting many small writes into full stripes ([[ontap-internals]]).

### Why one parity is no longer enough

Rebuilding a 20 TB disk at 150 MB/s takes 20,000,000 ÷ 150 = 133,000 seconds, or **37 hours**. During that time a RAID 5 group has no protection left. It must also read all remaining disks completely. With an error rate of one unreadable sector per 10¹⁵ bits, reading seven disks of 20 TB (1.1 × 10¹⁵ bits) makes at least one error more likely than not. A second parity turns this from data loss into a log entry.

**RAID is not a backup.** It protects against a broken disk and nothing else.

## From raw to usable

You buy 24 SSDs of 15.36 TB, which the data sheet calls 368 TB.

| Step | TB |
|---|---|
| Raw | 368.6 |
| One spare | 353.3 |
| Two parity drives | 322.6 |
| File system reserve, assumed 10% | 290.3 |
| Leave 20% free for good performance | **232** |
| Shown in TiB, as many tools do | **211 TiB** |

Data reduction then works in your favour. With a ratio of 2:1, you could store about 460 TB of application data. But plan on a ratio that the vendor will *guarantee*, and leave encrypted and already compressed data out of it.

## How to size a system

1. **Measure** the existing one: request size, share of reads, peak hour, latency at that hour. Use AWR for Oracle, Performance Monitor for SQL Server and vCenter for virtual machines.
2. **State the target as a sentence:** "60,000 IOPS at 8 KB, 70% reads, below 1 ms".
3. **Ask vendors for results at that latency**, not for the maximum.
4. **Add** growth and the failure case. One controller must carry the load alone.
5. **Test** with your own data before acceptance ([[tender-rfp-evaluation]]).

A cache in front of disks works very well until the active data no longer fits. Then latency jumps from flash to disk within a day, although nothing "changed". All-flash systems removed this surprise, and that is a larger benefit than their peak speed.

```flashcards
Which type allows changing one byte in the middle? | Block and file. Objects are replaced as a whole.
50,000 IOPS at 8 KB: what throughput? | About 400 MB/s.
32 requests in progress at 4 ms: maximum IOPS? | 8,000.
Why does RAID 5 need four operations for a small write? | Read old data and parity, write new data and parity.
Rebuild time for 20 TB at 150 MB/s? | About 37 hours.
Usable share of erasure coding 8 + 3? | 8 ÷ 11, about 73%.
Main weakness of a flash cache in front of disks? | Latency jumps when the active data no longer fits in the cache.
```

## References

- Little, J. (1961). *A Proof for the Queuing Formula: L = λW.* Operations Research 9(3). [doi:10.1287/opre.9.3.383](https://doi.org/10.1287/opre.9.3.383)
- Patterson, D., Gibson, G., Katz, R. (1988). *A Case for Redundant Arrays of Inexpensive Disks (RAID).* SIGMOD. [doi:10.1145/50202.50214](https://doi.org/10.1145/50202.50214)
- Corbett, P. et al. (2004). *Row-Diagonal Parity for Double Disk Failure Correction.* USENIX FAST: [usenix.org](https://www.usenix.org/conference/fast-04/row-diagonal-parity-double-disk-failure-correction)
- NetApp, *ONTAP documentation*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- Amazon, *S3 User Guide*: [docs.aws.amazon.com](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)
