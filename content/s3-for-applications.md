---
title: S3 deep dive 3: building on it, moving it, and an attack without malware
group: infra
summary: Object storage from the application's side. Uploads that don't pass your server, what happens when the database and the bucket disagree, twenty million small files, the client update that stopped every upload, moving 300 TB to another platform, the attackers who used S3's own encryption, and seven interview questions.
order: 7.3
tags: s3, object storage, presigned url, boto3, small files, checksum, crc32, s3 compatible, migration, etag, sse-c, codefinger, ransomware, orphan objects, minio, interview questions
links: object-storage-s3, s3-internals, s3-operations-security, dr-patterns-ransomware, app-service-release, architecture-worked-case, netapp-operations, security-incident-48-hours, contract-negotiation-exit, rag-deep-dive, sre-failing-safely
---

*Part 3 of the [[object-storage-s3|S3 chapter]]. Previous: [[s3-operations-security|security, immutability, sizing and operations]].*

The first two parts look at storage from inside and from the operator's side. This one looks from the application: what does a team need to know that wants to store documents in it? The cases and figures are invented, the attack in section 6 is real.

## 1. Don't carry the file yourself

A portal takes in documents of up to 200 MB. The obvious way: browser → application → S3. Each file goes through your server and uses its memory, its network and a connection for minutes. Twenty slow users at the same time can occupy the whole application.

The better way: the application only checks **whether** someone may upload, and then hands out a ticket.

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Application
  participant S as S3
  B->>A: May I upload invoice.pdf?
  A->>A: Check rights, size, type
  A-->>B: Address, valid for 10 minutes
  B->>S: PUT the file directly
  B->>A: Finished
  A->>S: Is it there, and how large?
```

```python
import boto3, uuid
s3 = boto3.client("s3", endpoint_url="https://s3.example.internal")

key = f"incoming/2026/12/{uuid.uuid4()}"        # never the user's file name
url = s3.generate_presigned_url(
    "put_object",
    Params={"Bucket": "documents", "Key": key, "ContentType": "application/pdf"},
    ExpiresIn=600)                              # seconds
```

Such a *presigned URL* is a key. **Whoever has the address has the right**, without signing in. So it's valid for a short time, for exactly one object, and it doesn't belong in a log file.

Three details that show up in the first week:

- **The file name comes from the user** and may contain anything, including `../` or the name of a colleague. Save it in the database and give the object its own random name.
- **Trust nothing that comes from the browser.** After the upload, ask S3 for the size, check the content for malware, and only then move it from `incoming/` to `accepted/`.
- **The address contains the host name.** If the application talks to S3 through an internal name, the browser outside can't use the link.

## 2. Two memories that can disagree

The file lies in S3, and the row about it is in the database. No transaction covers both. If something fails between the two steps, they disagree. You can't prevent that, but you can choose **which** disagreement you get:

| Order | If it fails in between | How bad |
|---|---|---|
| First the row, then the file | The user sees a document that can't be opened | **Bad.** Visible, looks like data loss |
| **First the file, then the row** | A file that nobody knows | Harmless. Costs a little space |

So: write the file first, then the row. When deleting, do it the other way round: first the row, then the file.

The orphans are collected once a week by a small job: list all objects, compare with the database, and delete what's **older than two days** and unknown. The two days are important. Without them, the job deletes files that are being uploaded at this moment.

**And the backup?** If you restore the database to yesterday 18:00, but the bucket stays as of today, there are rows for files that have been deleted meanwhile. Versioning in the bucket solves it, if old versions are kept at least as long as the database backups.

::: remember File first when writing, row first when deleting
An **unknown file** is rubbish that can be collected. A **row without a file** is a complaint. Choose the order that produces rubbish.
:::

## 3. Twenty million small files

A system stores each scanned page as its own object: 20 million, 40 KB on average. Together only 800 GB, so nobody expects a problem. Then someone wants to read all of them for an analysis:

```text
one after another:   20,000,000 × 20 ms   =  400,000 s  =  111 hours
64 at the same time: 111 ÷ 64                            =  1.7 hours
packed into files of 128 MB: 6,250 objects               =  minutes
```

With small objects, the request costs more than the data. That's true for time, and in the cloud also for money, because each request is charged. The storage itself also works less efficiently, because each object needs its own administration ([[s3-internals]]).

Three ways out, depending on use:

1. **Pack them** if they're read together: one archive per day, plus an index in the database (which file, which position, how long). S3 can read a range out of an object.
2. **Parallelise** if they have to stay single, with a limit. 64 at a time, not 5,000, or the answer is `503 SlowDown`.
3. **Think again.** Values of 2 KB are at home in a database.

## 4. The Tuesday when all uploads failed

A team rebuilds its container. The code is unchanged. After the release, every upload to its own S3 storage fails with error 400. In the test, which uses a real AWS bucket, everything works.

What happened? The container installs "the newest" version of the AWS library. Since the [beginning of 2025](https://docs.aws.amazon.com/sdkref/latest/guide/feature-dataintegrity.md), this library sends a checksum with every upload by default. AWS understands it. Some S3-compatible systems didn't. The French provider OUTSCALE [describes](https://docs.outscale.com/en/userguide/AWS-SDK-and-CLI-Compatibility-Warning.html) exactly this error for its storage, with the message "trailing checksum is not supported".

**The quick help** is two settings:

```bash
AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED
AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
```

**The right repair** is to update the storage as soon as it supports the checksums, and then remove the two lines again. The checksum is a good thing: it notices if a file is damaged on the way.

**The lessons** reach beyond S3:

- Fix the versions of libraries. An update should be a decision and not a side effect of a rebuild.
- Test against **the same** storage that you use in production.
- "S3-compatible" is a promise about yesterday's functions. Amazon defines the interface and changes it, and everyone else follows later.

Write a small test that runs every night against your own storage: upload small and large, read back, list, delete, a locked object, an expired link. Fifteen lines, and the next surprise comes at night and not after a release.

## 5. Moving 300 TB to another platform

Perhaps the product is no longer maintained, as happened with MinIO's community edition ([[s3-operations-security]]). Perhaps the contract ends. Copying itself is easy. What surrounds it isn't.

```text
300 TB at 0.875 GB/s (10 Gb/s, 70% useful)  =  95 hours  =  4 days without interruption
```

| Step | What | Watch out |
|---|---|---|
| 1 | **Inventory:** how many objects, versions, locks, which application uses what? | Old versions may be half of the volume |
| 2 | **Clean up** before copying | The cheapest terabyte is the one that stays behind |
| 3 | **First copy** in the background | Limit the speed during the day |
| 4 | **Repeat** daily, only the changes | Deleted objects: should they disappear at the destination too? |
| 5 | **Compare** number, size and a sample of contents | See below |
| 6 | **Switch**, application by application | Read from the new, and from the old if it's missing |
| 7 | Keep the old one read-only for 30 days | Then delete, with a record |

Four things a simple copying tool leaves behind: **old versions, retention locks, rights and lifecycle rules.** For documents with a legal retention period, it's therefore not enough that "all files are there". The proof must show that they're also *protected until the same date* there.

**The trap with the comparison.** Many compare the *ETag*, because it looks like a checksum of the content. For simple uploads it often is one. For files uploaded in parts it isn't, because it depends on the size of the parts. The same file can have two different ETags, and the tool copies 80 TB a second time without need. Compare sizes and real checksums that you calculate yourself, at least on a sample: 1,000 randomly chosen objects, read completely on both sides.

**Plan the departure on the day of arrival.** If each application talks to `s3.example.internal`, your own name, instead of the product's, a move is a change in the DNS. If the product's name is in 60 configurations, it's a project ([[contract-negotiation-exit]]).

## 6. An attack without malware

In January 2025, an attack on S3 storage became known that needed no virus and no security hole. The attackers used **stolen access keys** and a normal function of S3 called SSE-C, encryption with a key that the *customer* brings. According to the [description by the Cloud Security Alliance](https://cloudsecurityalliance.org/blog/2026/01/05/aws-ends-sse-c-encryption-and-a-ransomware-vector):

1. They read each object and wrote it back, encrypted with **their** key.
2. Amazon doesn't keep such a key and so can't help.
3. The originals were deleted, probably by a lifecycle rule. It looked like tidying up.
4. A ransom note remained.

Everything was a legitimate call by an authorised account. Virus scanners see nothing of this. Amazon announced that it would switch this kind of encryption off by default for new buckets from April 2026, and for some existing ones too.

What would have helped, in the order of its effect?

| Measure | Stops |
|---|---|
| **Object Lock** | Deleting the original version, even with the right key |
| Versioning, plus the right to delete versions given to nobody | Most of it |
| No permanent access keys. Short-lived ones instead | The entry |
| Applications can't change lifecycle rules | Step 3 |
| Alarm when far more is read or overwritten than usual | The duration |

For your own storage, take the second column as a test. Take the key of *one* application and try in a test bucket what an attacker could do with it. An hour of work, usually with a surprise ([[security-incident-48-hours]]).

## 7. Interview questions

**"How would you build file uploads for a web application?"**
"The application checks the rights and gives out a short-lived address for exactly one object. The browser uploads directly to the storage. Then size and content are checked, and only after that does the file count as accepted."

**"How do you keep the database and the object storage in step?"**
"Not with a transaction, because there is none across both. I write the file first and then the row, and delete in the opposite order. A weekly job collects files without a row that are older than two days."

**"The storage is fast, but reading is slow. Why?"**
"I'd look at the number of objects. With millions of small files, the time per request decides. Packing or limited parallel reading helps, a faster disk hardly does."

**"What does 'S3-compatible' mean to you?"**
"A subset that has to be tested. I have a list of the functions we use and a nightly test against our own storage."

**"How do you migrate 300 TB without an interruption?"**
"Copy in the background, repeat the changes, compare, then switch each application separately, with the old one as a fallback for reading. I check versions, locks and retention separately, because simple tools don't take them along."

**"How do you protect a bucket against an attacker with valid access keys?"**
"With things that the key itself isn't allowed to do: remove locks, delete versions, change lifecycle rules. In addition short-lived keys, and an alarm for unusual volume."

**"When would you not use object storage?"**
"For data that's changed in small pieces, for many tiny values, and if the application absolutely needs a file system with locks. Then a database or a file share is the more honest answer."

::: gap Interview the copy of me
- ✏️ Which of my applications stores files, and does it know when one is missing?
- ✏️ Where did S3 storage come in: backup, documents, AI data?
- ✏️ Which access key of mine is older than a year?
:::

```flashcards
What is a presigned URL? | An address that gives a time-limited right to one object. Whoever has it has the right.
File and database row: in which order do you write? | First the file, then the row. Delete in the opposite order.
Why does the clean-up job ignore files younger than two days? | They may belong to uploads that are still running.
20 million objects at 20 ms, one after another? | About 111 hours. With 64 at the same time 1.7 hours.
Which two settings help if an older S3-compatible system refuses new checksums? | Request calculation and response validation set to WHEN_REQUIRED.
Why is an ETag not a reliable comparison? | For uploads in parts it depends on the size of the parts.
What do simple copying tools leave behind? | Old versions, retention locks, rights and lifecycle rules.
How did attackers encrypt S3 data without malware? | With stolen keys and SSE-C, encryption with a key that only they had.
```

## References

- AWS, *Data integrity protections for Amazon S3*: [docs.aws.amazon.com](https://docs.aws.amazon.com/sdkref/latest/guide/feature-dataintegrity.md)
- AWS, *Checking object integrity in Amazon S3*: [docs.aws.amazon.com](https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity.html)
- OUTSCALE, *AWS SDK and CLI compatibility warning*: [docs.outscale.com](https://docs.outscale.com/en/userguide/AWS-SDK-and-CLI-Compatibility-Warning.html)
- Cloud Security Alliance (January 2026), *AWS ends SSE-C encryption, and a ransomware vector*: [cloudsecurityalliance.org](https://cloudsecurityalliance.org/blog/2026/01/05/aws-ends-sse-c-encryption-and-a-ransomware-vector)
- BleepingComputer (January 2025), *Ransomware abuses Amazon AWS feature to encrypt S3 buckets*: [bleepingcomputer.com](https://www.bleepingcomputer.com/news/security/ransomware-abuses-amazon-aws-feature-to-encrypt-s3-buckets/amp/)
