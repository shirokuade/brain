---
title: Azure deep dive 3: recovery and backup, with real figures
group: cloud
summary: What each Azure service promises after a disaster, why the parts of one application come back at different times, what a storage failover quietly takes away, why a replica is not a backup, and a plan for a region that is gone, on one page.
order: 1.3
tags: azure, disaster recovery, backup, rto, rpo, failover group, geo-replication, azure site recovery, asr, storage redundancy, lrs, zrs, grs, gzrs, last sync time, immutable vault, soft delete, resource guard, availability zones, capacity reservation, ransomware
links: azure-architecture, azure-network-deep-dive, azure-identity-governance, azure-cost-design-questions, bcp-dr-fundamentals, bia-dr-strategy, dr-patterns-ransomware, dr-test-playbook, s3-operations-security, sql-server-ha-performance
---

*Part 3 of the [[azure-architecture|Azure chapter]]. Previous: [[azure-identity-governance|identity and rules]]. Next: [[azure-cost-design-questions|cost and design questions]].*

The ideas come from [[bcp-dr-fundamentals]]: **RPO** is how much data you may lose, and **RTO** is how long you may be down. This page asks what Azure really promises for each, and what it doesn't say in the brochure. The figures are Microsoft's, read in December 2026. The example company is invented.

## 1. Four kinds of misfortune

| What happens | What helps | What doesn't |
|---|---|---|
| A disk or server fails | Built-in copies | – |
| A building fails | Availability **zones** | Several servers in one zone |
| A region fails | A copy in **another region** | Zones |
| Somebody deletes or encrypts data | **Backup** that nobody can delete | Every kind of replication: it copies the mistake |

The last line is the most important, and the most likely to happen. A replica is a mirror. If you cut your face, so does the mirror.

## 2. What the services promise

| Service | Downtime | Lost data | Note |
|---|---|---|---|
| SQL Database, zone-redundant | Typically under 30 s | None | One region |
| SQL Database, **failover group** | Typically under 60 s | Whatever wasn't copied yet | You press the button |
| SQL Database, geo-restore | Minutes to hours | Minutes to hours | Cheapest |
| Storage, geo-redundant | Typically under 1 hour to switch | No fixed promise; at most 15 min for block blobs with *geo priority replication* | See section 3 |
| Virtual machines, **Site Recovery** | Usually minutes; SLA one hour | A point every 5 minutes | See section 4 |

Sources: [SQL](https://learn.microsoft.com/en-us/azure/azure-sql/database/business-continuity-high-availability-disaster-recover-hadr-overview?view=azuresql), [storage](https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy), [Site Recovery](https://learn.microsoft.com/en-us/azure/site-recovery/azure-to-azure-common-questions).

"Under 60 seconds" is the time of the **technical switch**. It doesn't contain the 40 minutes in which people find out what is going on, and somebody dares to decide. Put those in your RTO, because the business will count them.

### The seam between two services

An invoice application keeps its records in SQL, and the scanned documents in blob storage. The region fails at 10:00:

```text
SQL replica reaches          09:59:55
Documents were copied up to  09:48
```

Both services kept their promise. Yet after the switch there are **twelve minutes of invoices whose document is missing**. The user clicks and gets an error. No single service will report this to you.

So plan the seam. Write a small job that compares the records with the files after a switch, and lists the gaps. Or let the scanner keep its originals for 24 hours and send them again. The question to ask in every design is: *which two parts must agree, and who checks it afterwards?*

## 3. Storage: four letters, and a surprise

| Letters | Copies | Survives a building | Survives a region | Durability in a year |
|---|---|---|---|---|
| **LRS** | 3, one building | No | No | 11 nines |
| **ZRS** | 3 zones | Yes | No | 12 nines |
| **GRS** | LRS + other region | After a switch | After a switch | 16 nines |
| **GZRS** | ZRS + other region | **Yes** | After a switch | 16 nines |

What are eleven nines? With ten million objects, you would statistically lose one in 10,000 years. This is about disks failing. It says nothing about a wrong script, which deletes all ten million in an hour, with perfect durability.

**The surprise.** When you switch to the second region because the first is gone, your account becomes **LRS** there. The geo-redundancy is lost, and the copy in the old region is deleted ([documentation](https://learn.microsoft.com/en-us/azure/storage/common/storage-disaster-recovery-guidance)). On the worst day of the year, you now run on three disks in one building. Write into the plan: *switch geo-redundancy on again*. It costs time and money, because everything is copied anew.

A **planned** switch, for a test or a move, is different. It loses nothing and keeps the geo-redundancy. Use it for exercises.

Before you press the button in earnest, read the **Last Sync Time**. Everything written before it is safe on the other side, and everything after may be lost:

```bash
az storage account show -n stfinanceprod --expand geoReplicationStats \
   --query geoReplicationStats.lastSyncTime -o tsv
```

## 4. Virtual machines: Site Recovery

Site Recovery copies disks continuously to another region and is easy to switch on. That is why its small print is often missed:

- Every **5 minutes** there is a point as if the plug had been pulled. Databases usually survive that, after a check at the start.
- **Application-consistent** points, for which the programs were asked to write everything down, are **off by default**, and possible at most every hour.
- Points are kept for **one day** by default, and 15 days at most. An attacker who waited three weeks has outlived them. It doesn't replace a backup.
- **There is no guarantee of a place.** If a whole region fails, many customers want servers next door at the same time. Capacity is given as well as possible, unless you **reserve** it, and that costs nearly as much as running it.
- Public addresses don't move. Private ones do, if they are free.

Think about the fourth point. It's the question that separates a plan from a hope: *do we pay for the place, or do we accept the risk?* An honest middle way is to reserve it for the five most important servers.

## 5. Backup that an administrator can't delete

Attackers look for the backup first ([[dr-patterns-ransomware]]). Assume that they have the password of your best administrator. What still protects you?

```mermaid
flowchart TB
  X[Attacker with an<br/>administrator's account] --> A{Delete<br/>backups?}
  A -->|soft delete| B[Kept for a<br/>recovery time]
  X --> C{Shorten the<br/>retention?}
  C -->|locked<br/>immutability| D[Refused.<br/>For everyone]
  X --> E{Switch the<br/>protection off?}
  E -->|Resource Guard| F[A second person<br/>must agree]
```

The vault's immutability has three states: *off*, *on*, and *on and locked*. **On** can be switched off again by an administrator, and so by the attacker. **Locked** can never be undone, by nobody, including you ([documentation](https://learn.microsoft.com/en-us/azure/backup/backup-azure-immutable-vault-concept)).

So lock it, but in the right order. First run it unlocked for a month. Check the retention times and calculate the cost. If somebody entered *10 years* instead of *10 weeks* and you lock it, you will pay for ten years.

**Resource Guard** needs a second person to agree to dangerous steps. It helps only if it belongs to someone else, in a different subscription or directory. If the same three people own both, you have built a door with two locks and one key.

For SQL Database the platform makes the backups itself: complete every week, changes every 12 or 24 hours, and the log every 5 to 10 minutes. It keeps them for **7 days** by default, and you can choose up to **35**. An error discovered after five weeks needs the long-term retention, and somebody has to switch it on beforehand.

## 6. A region is gone: the plan on one page

*Typical practice; times are targets of the invented company.*

| Minute | Step | Who |
|---|---|---|
| 0 | Alarm from **outside** Azure: the application can't be reached | Monitoring |
| 10 | Is it us or the region? Status page, second application, provider | On call |
| 20 | **Decision** to switch, by one named person | Service owner |
| 25 | Note the Last Sync Time; switch storage | Platform |
| 30 | Switch the SQL failover group | Database |
| 35 | Start servers and applications in the second region | Platform |
| 50 | Change Front Door or DNS; check certificates | Network |
| 60 | Test sign-in, one transaction, one interface | Business |
| 75 | Compare records with documents, list the gaps | Application |
| 90 | Open for everybody; inform; **switch redundancy on again** | Service owner |

The database takes one of 90 minutes. The rest is people, order and checks, exactly as in a data centre ([[dr-test-playbook]]).

Three things that people forget: the **pipeline**, if it only runs in the failed region; the **Key Vault**, whose secrets the second region needs; and the **quota** of processors there, which may be 20 when you need 200. The last costs nothing but a request, and takes days that you won't have.

::: remember Mirror, archive, place
The **replica** is a mirror and copies your mistakes. The **backup** is an archive that nobody may burn. And ask whether there is a **place** for you on the other side.
:::

```flashcards
Why is replication not a backup? | It copies deletion and encryption too.
SQL failover group: typical switching time? | Under 60 seconds, without the time for deciding.
What happens to a storage account after an unplanned failover? | It becomes LRS and loses its geo-redundancy.
What does Last Sync Time tell you? | Everything written before it is safe in the second region.
How often does Site Recovery create crash-consistent points? | Every 5 minutes.
Is capacity guaranteed in the recovery region? | No, only with a capacity reservation.
Which state of vault immutability can't be undone? | Locked.
Default and maximum point-in-time retention of SQL Database? | 7 days and 35 days.
```

## References

- Microsoft, *Business continuity in Azure SQL Database*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/azure-sql/database/business-continuity-high-availability-disaster-recover-hadr-overview?view=azuresql)
- Microsoft, *Azure Storage redundancy*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/storage/common/storage-redundancy)
- Microsoft, *Azure storage disaster recovery planning and failover*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/storage/common/storage-disaster-recovery-guidance)
- Microsoft, *Common questions about Azure Site Recovery*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/site-recovery/azure-to-azure-common-questions)
- Microsoft, *Immutable vault for Azure Backup*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/backup/backup-azure-immutable-vault-concept)
