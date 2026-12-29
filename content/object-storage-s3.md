---
title: Object storage and the S3 API
group: infra
summary: Buckets, objects, keys and why S3-compatible storage became the standard for backup targets, data lakes and AI datasets, on-prem and in cloud.
order: 7
tags: s3, object storage, storagegrid, minio, azure blob, immutability, object lock, backup target, data lake
links: netapp-ontap, netbackup-backup, azure-architecture, ai-platform-architecture, bcp-dr-fundamentals
---

My CV keywords include **storage S3**. Object storage is the third storage model next to block (LUNs) and file (NFS/SMB), and the **S3 API** (from Amazon S3, launched 2006) is its de-facto standard. On-prem products such as **NetApp StorageGRID**, MinIO or Dell ECS speak it, and so does **Azure Blob** through gateways and many backup tools.

## Block vs file vs object

| | Block | File | Object |
|---|---|---|---|
| Unit | Fixed blocks on a LUN | Files in folders | Objects (data + metadata) in a flat bucket |
| Access | iSCSI / FC, mounted by one host | NFS / SMB, shared | HTTP REST API (`PUT`, `GET`) |
| Best for | Databases, VM disks | Shares, home directories | Backups, archives, media, data lakes, AI datasets |
| Scale | TBs per volume | PBs with effort | Practically unlimited, geo-distributed |

```mermaid
flowchart LR
  APP[App / backup software] -->|HTTPS PUT/GET| EP[S3 endpoint]
  EP --> B1[(Bucket: backups)]
  EP --> B2[(Bucket: datasets)]
  B1 --> P[Policies: versioning,<br/>Object Lock, lifecycle → cold tier]
  subgraph Grid[Object store nodes across sites]
    N1[Node] --- N2[Node] --- N3[Node]
  end
  B1 --- Grid
```

## Ideas to know cold

- **Erasure coding vs replication**: erasure coding splits data into fragments plus parity across nodes (less overhead than 3 full copies).
- **Versioning and Object Lock (WORM)**: an object cannot be changed or deleted until its retention expires. This is the core defence of **immutable backups against ransomware**.
- **Lifecycle policies**: move old objects to cheaper tiers or delete them automatically.
- **Consistency**: Amazon S3 has offered strong read-after-write consistency since December 2020.

::: remember 3-2-1-1-0
**3** copies, **2** media, **1** offsite, **1** immutable (Object Lock / air-gapped), **0** errors after restore testing. Object storage is usually where the "1 immutable" lives. See [[netbackup-backup]].
:::

```flashcards
Three storage models? | Block (LUNs), file (NFS/SMB), object (S3 API).
What makes a backup immutable in S3? | Object Lock (WORM retention), usually with versioning.
Erasure coding? | Data split into fragments plus parity across nodes; survives node loss with less overhead than full replicas.
When did S3 become strongly consistent? | December 2020.
```

## References

- Amazon S3 User Guide: [docs.aws.amazon.com/s3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html)
- AWS, *Amazon S3 now delivers strong read-after-write consistency* (Dec 2020): [aws.amazon.com](https://aws.amazon.com/about-aws/whats-new/2020/12/amazon-s3-now-delivers-strong-read-after-write-consistency-automatically-for-all-applications/)
- NetApp StorageGRID documentation: [docs.netapp.com/us-en/storagegrid](https://docs.netapp.com/us-en/storagegrid-118/)
