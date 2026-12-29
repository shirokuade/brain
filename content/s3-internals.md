---
title: S3 deep dive 1: how object storage works inside
group: infra
summary: What happens behind an S3 PUT. The request path, metadata and data separation, multipart upload arithmetic, replication versus erasure coding across sites, StorageGRID ingest and consistency choices, and the behaviours that surprise people coming from file systems.
order: 7.1
tags: s3, object storage, storagegrid, multipart upload, erasure coding, replication, ilm, consistency, etag, checksum, bucket, key, prefix, sigv4, presigned url, site loss
links: object-storage-s3, s3-operations-security, netapp-ontap, storage-fundamentals, snapmirror-dr, netbackup-backup, rag-deep-dive
---

*Part 1 of the [[object-storage-s3|S3 chapter]]. Next: [[s3-operations-security|security, design and operations]].*

S3 storage is on my skill list, next to the block and file platforms I built on [[netapp-ontap|NetApp]]. People who know block and file often treat object storage as "a slow share with a URL". It is a different contract, and most design mistakes come from missing that. This page is general engineering knowledge, with AWS and NetApp StorageGRID as the two reference implementations.

## 1. The contract

An object is **a key, a body, and metadata**, written whole. There is no open, seek, append or partial overwrite. To change one byte of a 10 GB object you write a new 10 GB object (or a new version of it).

| File-system habit | What S3 does instead |
|---|---|
| Folders | A flat namespace. `2026/03/report.pdf` is one key that happens to contain slashes; tools draw folders from the **prefix** |
| Rename | No such operation in a general-purpose bucket: **copy, then delete**. Renaming a "folder" of a million objects is a million copies |
| Append to a log | Write a new object per interval, then compact |
| Lock a file | Conditional writes (`If-None-Match`, `If-Match`) let a writer fail if the object already exists or has changed |
| POSIX permissions | IAM and bucket policies evaluated per request |

This is why databases and VM disks stay on block storage, while backups, archives, media, logs and AI datasets fit objects well ([[storage-fundamentals]]).

## 2. The path of a PUT

```mermaid
sequenceDiagram
  participant A as Application
  participant G as Gateway / load balancer
  participant M as Metadata store
  participant D as Storage nodes
  A->>G: PUT /backups/db1.bak + SigV4 signature + checksum
  G->>G: Authenticate, evaluate policy
  G->>D: Write copies or erasure-coded fragments
  D-->>G: Durable
  G->>M: Commit key, version, location, size
  M-->>G: Committed
  G-->>A: 200 OK + ETag
```

Two things follow from this picture:

- **Data and metadata are separate systems.** A bucket with a billion 4 KB objects is a metadata problem, not a capacity problem. Listing is slow because it walks metadata, one page of up to 1,000 keys at a time. Applications should keep their own index of keys instead of listing to find things.
- **The request is signed, not the session.** Signature Version 4 signs the method, path, headers and time with the secret key. A server clock that has drifted too far from real time is rejected with `RequestTimeTooSkewed`, the same class of problem as Kerberos skew ([[ad-internals]]).

A **presigned URL** is that signature placed in the query string: it hands one operation on one key to someone without credentials, until it expires. Anyone holding the URL can use it, so keep lifetimes short.

## 3. Multipart upload, with the arithmetic

Large objects are sent as parts, in parallel, and assembled at the end. AWS allows **10,000 parts** per upload, each between **5 MiB and 5 GiB**, for a maximum object of **48.8 TiB** ([limits](https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html)). S3-compatible products set their own limits, so check them.

The part count is the limit people hit:

```text
Largest object = part size × 10,000

  8 MiB parts  →      80,000 MiB  ≈ 78 GiB
 64 MiB parts  →     640,000 MiB  ≈ 625 GiB
512 MiB parts  →   5,120,000 MiB  ≈ 4.9 TiB
```

A tool with a fixed 8 MiB part size will therefore copy small databases for months and then fail on the first one above 78 GiB. Good clients scale the part size with the object.

Two more consequences:

- **Failed uploads leave parts behind.** They are billed or consume capacity but don't appear in a normal listing. Every bucket should have a lifecycle rule that aborts incomplete uploads after a few days ([[s3-operations-security]]).
- **The ETag of a multipart object is not the MD5 of the file.** Comparing it with `md5sum` gives a false mismatch. Use the explicit checksum features (SHA-256, CRC) for integrity checks.

## 4. Durability: copies or erasure coding

**Replication** stores whole copies. **Erasure coding (EC)** cuts an object into *k* data fragments, computes *m* parity fragments, and can rebuild the object from any *k* of the *k + m*.

| Scheme | Raw used per 1 TB | Fragments or copies it can lose | Survives losing one of three equal sites? |
|---|---|---|---|
| 2 copies, 2 sites | 2.0 TB | 1 copy | Not applicable (two sites; survives one) |
| 3 copies, 3 sites | 3.0 TB | 2 copies | Yes |
| EC 4+2, 2 per site | 1.5 TB | 2 fragments | Yes, with no margin left |
| EC 6+3, 3 per site | 1.5 TB | 3 fragments | Yes, with no margin left |
| EC 8+2, one site | 1.25 TB | 2 fragments | No |

The rule behind the table: to survive the loss of one site out of three, a site must hold **no more than *m*** fragments. With fragments spread evenly that means one third is parity, which is why both three-site schemes cost exactly 1.5×.

**What EC costs you.** A read must gather *k* fragments, possibly over the WAN, and a rebuild reads *k* fragments for each one lost. Small objects are worse: NetApp advises against erasure coding objects **under 200 KB** because of the overhead of managing tiny fragments, and says it suits objects **over 1 MB** ([placement instructions](https://docs.netapp.com/us-en/storagegrid-119/ilm/create-ilm-rule-define-placements.html)). A common policy is therefore: small objects replicated, large objects erasure coded.

::: remember k + m
**k is what you need, m is what you can lose.** Overhead is (k + m) ÷ k. Never put more than m fragments in one failure domain.
:::

## 5. StorageGRID: policy decides placement

In NetApp StorageGRID, **information lifecycle management (ILM)** rules decide where each object lives, in what form, and for how long. Rules match on bucket, size, tags, age and so on, and the first match wins.

An illustrative policy for a three-site grid:

| Order | Rule matches | Placement |
|---|---|---|
| 1 | Bucket `backups`, size over 1 MB | EC 6+3 across three sites, from day 0 |
| 2 | Bucket `logs` | 2 copies for 90 days, then delete |
| 3 (default) | Everything else | 3 replicated copies, one per site |

A rule that stores **one replicated copy** triggers a warning in the product, for good reason: any single failure loses data.

### The ingest choice is a real trade-off

| Option | When the client gets "success" | Risk |
|---|---|---|
| **Balanced** (recommended) | After all copies in the rule are made; falls back to interim copies if that isn't possible | Slightly higher latency |
| **Strict** | Only if the exact placement succeeds | Writes **fail** when a site or link is down |
| **Dual commit** | After two interim copies; ILM runs later | Data may briefly sit at one site only |

NetApp documents these in [ingest options](https://docs.netapp.com/us-en/storagegrid-120/ilm/advantages-disadvantages-of-ingest-options.html). Strict sounds safest, but it converts a WAN fault into an application outage. Choose it only when a regulation demands exact placement at every moment. It is the same argument as SYNC versus ASYNC in Data Guard ([[data-guard-design]]).

## 6. Consistency: ask what a reader sees after a write

Amazon S3 has given **strong read-after-write consistency** for all requests since December 2020. S3-compatible systems spread over sites let you choose. StorageGRID's default is **read-after-new-write**: a new object is visible at once, while an overwrite is eventually consistent ([consistency values](https://docs.netapp.com/us-en/storagegrid/s3/consistency.html)).

| Setting | Guarantee | Price |
|---|---|---|
| read-after-new-write (default) | New objects visible immediately; overwrites eventually | Best general choice |
| strong-site | Read-after-write within one site | Other sites may lag |
| strong-global | Read-after-write everywhere | With quorum semantics, tolerating a site failure needs **three or more sites** |

**Design around it.** If each write uses a **new unique key** (a date, a hash, a version number), overwrites never happen and the default is enough. Applications that update `latest.json` in place are the ones that need a stronger setting.

## 7. Five surprises for file-system people

1. **Delete may not delete.** In a versioned bucket a plain delete adds a *delete marker*; the data and its cost remain.
2. **Mounting a bucket as a drive** works for simple reads and disappoints for everything else, because renames and small random writes become whole-object operations.
3. **Latency is per request.** Reading 100,000 tiny files is slow even on fast hardware. Pack them into larger objects.
4. **"S3 compatible" is a spectrum.** Test the exact features your application uses: Object Lock, versioning, conditional writes, checksums, multipart copy.
5. **Client upgrades can break compatibility.** AWS SDKs began adding integrity checksums by default in 2025, and some older S3-compatible systems rejected those requests until the client setting or the storage software was changed.

```flashcards
Can you append to an S3 object? | Not in a general-purpose bucket; you write a new whole object.
What is a "folder" in S3? | A visual trick: a shared key prefix in a flat namespace.
Maximum parts in a multipart upload on AWS? | 10,000, each 5 MiB to 5 GiB.
Largest object with a fixed 8 MiB part size? | About 78 GiB.
Overhead of EC 6+3? | (6+3)/6 = 1.5×.
How many fragments may one site hold if you must survive its loss? | No more than m, the parity count.
Below what size does NetApp advise against erasure coding? | 200 KB.
Which StorageGRID ingest option fails writes when a site is down? | Strict.
How do you avoid needing strong consistency? | Write new unique keys and never overwrite.
```

## References

- AWS, *Amazon S3 multipart upload limits*: [docs.aws.amazon.com](https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html)
- NetApp, *StorageGRID: Define placements for an ILM rule*: [docs.netapp.com](https://docs.netapp.com/us-en/storagegrid-119/ilm/create-ilm-rule-define-placements.html)
- NetApp, *StorageGRID: Advantages, disadvantages, and limitations of the ingest options*: [docs.netapp.com](https://docs.netapp.com/us-en/storagegrid-120/ilm/advantages-disadvantages-of-ingest-options.html)
- NetApp, *StorageGRID: Consistency*: [docs.netapp.com](https://docs.netapp.com/us-en/storagegrid/s3/consistency.html)
- Weatherspoon, H., Kubiatowicz, J. (2002). *Erasure Coding vs. Replication: A Quantitative Comparison.* IPTPS 2002. [doi:10.1007/3-540-45748-8_31](https://doi.org/10.1007/3-540-45748-8_31)
- Huang, C. et al. (2012). *Erasure Coding in Windows Azure Storage.* USENIX ATC '12. [usenix.org](https://www.usenix.org/conference/atc12/technical-sessions/presentation/huang)
