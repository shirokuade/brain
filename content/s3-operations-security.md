---
title: S3 deep dive 2: security, immutability, sizing and operations
group: infra
summary: Running object storage as a service. Policies and least privilege, Object Lock done properly for ransomware defence, lifecycle rules, a worked capacity and bandwidth calculation, a runbook with real commands, failure modes, product choice after MinIO's archival, and interview answers.
order: 7.2
tags: s3, object lock, worm, governance mode, compliance mode, legal hold, versioning, lifecycle, bucket policy, least privilege, ransomware, minio, ceph, storagegrid, capacity, runbook, troubleshooting, interview
links: object-storage-s3, s3-internals, netbackup-backup, dr-patterns-ransomware, zero-trust-security, capacity-planning, netapp-operations, azure-architecture
---

*Part 2 of the [[object-storage-s3|S3 chapter]]. Previous: [[s3-internals|how object storage works inside]]. Next: [[s3-for-applications|building on it, moving it, and an attack]].*

This page is typical practice for running S3 storage in an enterprise. The commands use the AWS CLI, which also works against on-premises systems when you add `--endpoint-url`.

## 1. Access: who may do what

A request is allowed only if some policy allows it and none denies it. **An explicit deny always wins.** The two rules that prevent most leaks are simple: one identity per application, and no public access unless someone signs for it.

A bucket policy for a backup application that can write and read but never delete a version:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    { "Sid": "BackupWriter",
      "Effect": "Allow",
      "Principal": { "AWS": "arn:aws:iam::111122223333:role/backup-writer" },
      "Action": ["s3:PutObject", "s3:GetObject", "s3:ListBucket"],
      "Resource": ["arn:aws:s3:::corp-backups", "arn:aws:s3:::corp-backups/*"] },
    { "Sid": "TlsOnly",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:*",
      "Resource": ["arn:aws:s3:::corp-backups", "arn:aws:s3:::corp-backups/*"],
      "Condition": { "Bool": { "aws:SecureTransport": "false" } } }
  ]
}
```

Note the two resource lines. `ListBucket` applies to the **bucket**, `GetObject` to the **objects** (`/*`). Mixing them up is the most common cause of an unexplained `AccessDenied`.

## 2. Object Lock: immutability with sharp edges

Object Lock is write-once-read-many protection on an **object version**, and it needs versioning ([AWS guide](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html)).

| Control | Who can remove it early | Use it for |
|---|---|---|
| **Governance mode** | Anyone with `s3:BypassGovernanceRetention` | Testing retention, protection against mistakes |
| **Compliance mode** | Nobody, including the account's root user | Ransomware defence, regulated records |
| **Legal hold** | Anyone with `s3:PutObjectLegalHold`; no end date | Audits, litigation |

Three edges to know before you switch it on:

1. **Compliance mode can't be undone.** A 10-year retention typed instead of 10 days is a 10-year storage bill. Start in governance mode, check the dates on real objects, then switch.
2. **A plain delete still "succeeds".** S3 returns 200 and adds a delete marker. The locked version is safe underneath, but the application sees the object as gone. Your recovery runbook must include removing delete markers.
3. **Locks don't stop reading.** Immutability protects against destruction, not theft. Encryption and access control are separate jobs.

```bash
# create a bucket with Object Lock, then test in governance mode first
aws s3api create-bucket --bucket corp-backups --object-lock-enabled-for-bucket \
  --endpoint-url https://s3.example.internal
aws s3api put-object-lock-configuration --bucket corp-backups \
  --endpoint-url https://s3.example.internal \
  --object-lock-configuration \
  '{"ObjectLockEnabled":"Enabled","Rule":{"DefaultRetention":{"Mode":"GOVERNANCE","Days":14}}}'

# prove it: check the retention on a real version, then try to delete that version
aws s3api get-object-retention --bucket corp-backups --key db1.bak --version-id "$VID" \
  --endpoint-url https://s3.example.internal
aws s3api delete-object --bucket corp-backups --key db1.bak --version-id "$VID" \
  --endpoint-url https://s3.example.internal     # must fail with AccessDenied
```

Run the delete test as the **backup application's own identity**. That is the credential an attacker is most likely to hold. The wider design is in [[dr-patterns-ransomware]].

::: remember Lock, then test the lock
**Governance to learn, compliance to protect.** An immutability control nobody has tried to break is only a setting.
:::

## 3. Lifecycle rules every bucket needs

```json
{ "Rules": [
  { "ID": "abort-stale-uploads", "Status": "Enabled", "Filter": {},
    "AbortIncompleteMultipartUpload": { "DaysAfterInitiation": 7 } },
  { "ID": "expire-old-versions", "Status": "Enabled", "Filter": {},
    "NoncurrentVersionExpiration": { "NoncurrentDays": 30 } },
  { "ID": "clean-delete-markers", "Status": "Enabled", "Filter": {},
    "Expiration": { "ExpiredObjectDeleteMarker": true } }
] }
```

Without the second rule, a versioned bucket keeps every overwrite forever, and capacity grows while the visible data stays flat. Lifecycle can't remove a version that is still locked; it waits until retention ends. When a backup product manages the bucket, let **that product** expire its own objects, because outside deletion corrupts its catalogue.

## 4. A worked sizing example (illustrative)

**Question.** 120 TB of backups land in S3 today, growing 25% a year. Retention is already inside that number. The grid has three sites, EC 6+3, a three-year horizon, and nodes should stay below 80% full. How much raw capacity?

```text
Logical in three years   120 × 1.25³        = 234 TB
After erasure coding     234 × 1.5          = 352 TB
At an 80% fill limit     352 ÷ 0.8          = 439 TB raw
Per site                 439 ÷ 3            ≈ 147 TB raw
```

**Is the network enough?** A 20 TB nightly copy over a 10 Gb/s link at 70% useful throughput moves 0.875 GB/s, so it takes 20,000 ÷ 0.875 ≈ 22,900 seconds, about **6.3 hours**. That fits an eight-hour window with little room for a retry. Then ask the harder question: restoring **all 234 TB** over the same link takes roughly **74 hours**. If the recovery target is one day, object storage across that link can't be the only recovery path ([[bia-dr-strategy]]).

## 5. Runbook

```bash
E="--endpoint-url https://s3.example.internal"

# is it reachable, and who am I allowed to be?
aws s3api head-bucket --bucket corp-backups $E

# what is really in a versioned bucket, including hidden versions and markers?
aws s3api list-object-versions --bucket corp-backups --prefix db1 --max-items 20 $E

# hidden capacity: abandoned uploads
aws s3api list-multipart-uploads --bucket corp-backups $E

# undelete: remove the delete marker, not the data
aws s3api delete-object --bucket corp-backups --key db1.bak --version-id "$MARKER_ID" $E

# full request trace for a stubborn 403
aws s3api get-object --bucket corp-backups --key db1.bak /tmp/x $E --debug 2>&1 | less
```

| Symptom | Usual cause | First check |
|---|---|---|
| `403 AccessDenied` | Bucket ARN versus object ARN, explicit deny, or Object Lock | Policy resources; retention on the version |
| `403 SignatureDoesNotMatch` | Proxy rewriting the host header, wrong region or wrong secret | Call the storage endpoint directly, without the proxy |
| `RequestTimeTooSkewed` | Client clock drift | `chronyc tracking` |
| `503 SlowDown` | Too many requests | Back off exponentially with jitter; spread the load over prefixes |
| Capacity grows but data doesn't | Old versions, abandoned uploads | The two list commands above |
| Uploads fail after a client upgrade | New default checksums the storage doesn't support | Release notes; set checksum calculation to "when required" |
| TLS errors | Internal CA not trusted, or a missing wildcard for `bucket.s3.example.internal` | Certificate names; try path-style addressing |

Monitor four things: used capacity against the fill limit, request error rate by code, the ILM or replication **backlog**, and certificate expiry dates.

## 6. Choosing a platform

| Option | Fits when | Watch out for |
|---|---|---|
| **Cloud S3 or Azure Blob** | Elastic scale, no hardware team | Egress cost and restore time; Blob has its own API, not S3 |
| **NetApp StorageGRID** | Multi-site policy, existing NetApp skills | Licence and appliance cost |
| **Ceph (RADOS Gateway)** | Strong Linux team, one platform for block, file and object | Real operational depth is needed |
| **S3 on ONTAP** | Modest needs on arrays you already own | Smaller feature set than a dedicated object store |

**A lesson from MinIO.** For years it was the default answer for a small self-hosted S3 server. The community repository was [archived on 25 April 2026](https://github.com/minio/minio) with a notice that it is no longer maintained, pointing users to the vendor's commercial line. Anyone running it needs a migration plan, because an internet-reachable storage server with no security fixes is a growing risk. The general lesson for [[procurement-vendor-management|vendor evaluation]]: a standard **API** limits lock-in only if you have tested moving to a second implementation.

## 7. Interview questions, with answers

**"Why not put everything on object storage? It's cheaper."**
Because access patterns decide, not price per terabyte. Databases and VM disks need small random writes at low latency, which objects can't do. I'd place backups, archives, media and datasets there, and keep transactional data on block storage.

**"How do you make backups ransomware-proof?"**
I'd say ransomware-*resistant*. Object Lock in compliance mode for the recovery window, separate credentials from the production domain, versioning, a delete test as the backup identity, and regular restores into a clean network. Then I'd ask how long an attacker might be inside before being noticed, because retention has to be longer than that.

**"Three copies or erasure coding?"**
Three copies for small or latency-sensitive objects, erasure coding for large, colder ones. With three sites, 6+3 costs 1.5× instead of 3× and still survives a site. The cost is WAN reads and heavier rebuilds.

**"A bucket is growing 2 TB a week, but the application team says nothing changed."**
I'd check non-current versions and incomplete multipart uploads first, since neither shows in a normal listing. Then I'd add lifecycle rules, agree the version retention with the data owner, and put capacity per bucket on the monthly service report.

```flashcards
Which wins, an allow or an explicit deny? | The explicit deny, always.
Who can shorten a compliance-mode lock? | Nobody, including the root user.
What does a plain delete do to a locked object? | Returns 200 and adds a delete marker; the locked version stays.
Which identity should run the immutability test? | The backup application's own credentials.
Lifecycle rule every bucket needs? | Abort incomplete multipart uploads.
Why does a versioned bucket grow silently? | Non-current versions are kept until a lifecycle rule expires them.
Right response to 503 SlowDown? | Exponential backoff with jitter.
What happened to MinIO's community repository? | Archived on 25 April 2026 and no longer maintained.
```

## References

- AWS, *Locking objects with Object Lock*: [docs.aws.amazon.com](https://docs.aws.amazon.com/AmazonS3/latest/userguide/object-lock.html)
- AWS, *Policy evaluation logic*: [docs.aws.amazon.com](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_evaluation-logic.html)
- NetApp, *StorageGRID: Manage objects with S3 Object Lock*: [docs.netapp.com](https://docs.netapp.com/us-en/storagegrid/ilm/managing-objects-with-s3-object-lock.html)
- MinIO community repository, archive notice: [github.com/minio/minio](https://github.com/minio/minio)
- Ceph documentation, *Ceph Object Gateway*: [docs.ceph.com](https://docs.ceph.com/en/latest/radosgw/)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
