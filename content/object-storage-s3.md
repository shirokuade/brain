---
title: Object storage and S3
group: infra
summary: Chapter hub and quick recall. When object storage is the right answer, how S3 differs from block and file, what makes a backup copy immutable, and where the platform choices stand today.
order: 7
tags: s3, object storage, storagegrid, bucket, object lock, erasure coding, backup, immutable, data lake
links: s3-for-applications, s3-internals, s3-operations-security, netapp-ontap, netbackup-backup, azure-architecture, ai-platform-architecture, bcp-dr-fundamentals
---

**S3 storage** is on my skill list, and it completes the set: block for databases, file for shares, object for everything that is written once and kept. The **S3 API** came from Amazon in 2006 and became the common language of storage products, backup software and AI tools.

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[s3-internals|How object storage works inside]] | The PUT path, multipart arithmetic, erasure coding across sites, StorageGRID policy, consistency |
| 2 | [[s3-operations-security|Security, sizing and operations]] | Bucket policies, Object Lock, lifecycle rules, a worked sizing, a runbook, platform choice, interview answers |
| 3 | [[s3-for-applications|Building on it and moving it]] | Direct uploads, small files, a broken client update, migrating 300 TB, the SSE-C attack |

## Three kinds of storage, three contracts

| | Block | File | Object |
|---|---|---|---|
| You ask for | "Sector 8,192 of this disk" | "Bytes 0–4095 of this file" | "The whole thing called `backups/db1.bak`" |
| Protocol | FC, iSCSI, NVMe | NFS, SMB | HTTPS |
| Change in place? | Yes | Yes | No, write a new object |
| Strength | Lowest latency | Easy sharing | Scale, metadata, built-in retention |
| Typical use | Databases, VM disks | Home folders, team shares | Backups, archives, media, data lakes, AI datasets |

**The deciding question:** does the application change small pieces of data in place? If yes, use block or file. If it writes something once and reads it whole, objects are simpler and usually cheaper.

```mermaid
flowchart LR
  APP[Backup software<br/>or application] -->|"HTTPS PUT / GET"| EP[S3 endpoint]
  EP --> B1[(Bucket: backups<br/>locked 30 days)]
  EP --> B2[(Bucket: datasets<br/>versioned)]
  B1 --> R[Policy decides:<br/>copies, sites, age, expiry]
  B2 --> R
  R --> S1[Site 1]
  R --> S2[Site 2]
  R --> S3[Site 3]
```

## Four ideas that carry most conversations

1. **Durability is designed, not bought.** Copies or erasure-coded fragments must sit in separate failure domains. Erasure coding 6+3 over three sites uses 1.5× the space and survives a lost site; three full copies use 3×.
2. **Immutability has two strengths.** Object Lock in *governance* mode stops accidents. In *compliance* mode it stops everyone, including an administrator whose account was stolen.
3. **Versioning changes what delete means.** A plain delete hides the object and keeps the data. That saves you after a mistake and fills the system if nobody expires old versions.
4. **Recovery time is a network calculation.** Capacity is cheap, and pulling 200 TB back over a 10 Gb/s link still takes days.

::: remember Write once, read whole
**If you would edit it, don't put it in a bucket. If you would file it, do.** The immutable "1" in the 3-2-1-1-0 backup rule usually lives here ([[netbackup-backup]]).
:::

```flashcards
Best test for whether data suits object storage? | It is written once and read whole, not edited in place.
Space used by EC 6+3 versus three copies? | 1.5× versus 3×.
Which Object Lock mode stops even an administrator? | Compliance mode.
What does a plain delete do in a versioned bucket? | Adds a delete marker; the data stays.
When did Amazon S3 become strongly consistent? | December 2020.
```

::: gap Interview the copy of me
- Where did I use S3 storage: as a NetBackup target, for application data, or in the AI platform?
- Which product (StorageGRID, MinIO, cloud)?
:::

## References

- AWS, *Amazon S3 User Guide*: [docs.aws.amazon.com](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)
- AWS (2020), *Amazon S3 now delivers strong read-after-write consistency*: [aws.amazon.com](https://aws.amazon.com/about-aws/whats-new/2020/12/amazon-s3-now-delivers-strong-read-after-write-consistency-automatically-for-all-applications/)
- NetApp, *StorageGRID primer: information lifecycle management*: [docs.netapp.com](https://docs.netapp.com/us-en/storagegrid-120/primer/using-information-lifecycle-management.html)
