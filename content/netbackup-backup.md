---
title: NetBackup and enterprise backup
group: infra
summary: Chapter hub and quick recall. What backup is really for, how NetBackup's pieces fit together, and the rules that decide whether a restore works on the day it matters.
order: 11
tags: netbackup, veritas, cohesity, backup, restore, policy, media server, primary server, msdp, slp, air, rman, ndmp, 3-2-1-1-0, immutable
links: netbackup-internals, netbackup-operations, project-erp-migration, project-nonerp-platform, project-bcp-chargeback, netapp-ontap, object-storage-s3, oracle-rman-backup, bcp-dr-fundamentals, dr-patterns-ransomware, certifications
---

**NetBackup** was part of the SAP ERP infrastructure I designed ([[project-erp-migration]]), and the wider estate held about **1 PB of backup** at its peak ([[project-bcp-chargeback]]). I completed a **NetBackup 9.1 administration** course in 2022.

Nobody buys backup. They buy the ability to undo a bad day. Every design choice in this chapter comes back to one question: *how long until the business has its data again, and how old will that data be?*

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[netbackup-internals|How NetBackup works and how to size it]] | Job flow, the catalog, deduplication, VMware, Oracle and NAS methods, a worked sizing |
| 2 | [[netbackup-operations|Running it and recovering with it]] | Daily checks, status codes, restore commands, catalog recovery, ransomware hardening, interview answers |

## Backup, replication and snapshots do different jobs

| Failure | Snapshot on the same array | Replication or standby | Backup copy |
|---|---|---|---|
| Someone deletes a table | Yes, if one is recent | **No**, the delete is replicated too | Yes |
| Array destroyed | No | Yes | Yes, slower |
| Data centre lost | No | Yes | Yes, if a copy is offsite |
| Ransomware with admin rights | Only if the snapshots are locked | No, it copies the damage | Yes, if the copy is immutable |
| "We need last March" | No | No | Yes |

A platform needs all three. Replication gives a short recovery time, snapshots give quick small recoveries, and backup is the only one that covers *time travel and malice* ([[bcp-dr-fundamentals]]).

## The pieces

```mermaid
flowchart LR
  subgraph W[What is protected]
    VM[VMware VMs]
    ORA[Oracle through RMAN]
    NAS[NetApp shares]
  end
  PRI["Primary server<br/>policies · schedules · catalog"] -. controls .-> MED
  W ==>|data| MED[Media servers<br/>move and deduplicate]
  MED --> POOL[(MSDP disk pool)]
  POOL -->|lifecycle policy| OFF[(Second site,<br/>tape or S3, locked)]
```

| Piece | In plain words |
|---|---|
| **Primary server** (formerly master) | The brain. It decides what runs and remembers where everything is |
| **Media server** | The muscle. Data flows through it to storage |
| **Client** | The machine being protected |
| **Policy** | What, when, where to, and how long to keep |
| **Catalog** | The memory. Without it, a pool full of backups is a pool of unlabelled fragments |
| **MSDP** | The deduplicating disk pool |
| **SLP** (storage lifecycle policy) | A chain: back up, copy offsite, expire |
| **AIR** (Auto Image Replication) | Copies images *and their catalog entries* to another NetBackup domain |

::: remember 3-2-1-1-0
**3** copies, **2** kinds of storage, **1** offsite, **1** offline or immutable, **0** errors in a tested restore. The zero is the only digit that proves anything.
:::

## What has changed around the product

Cohesity completed its combination with Veritas's data-protection business in **December 2024**, so NetBackup is now a Cohesity product and its documentation has moved to docs.cohesity.com. The architecture on these pages carries over, and version numbers in commands and guides should be checked against the release you run.

```flashcards
Which NetBackup server holds the catalog? | The primary server (formerly master).
What does a media server do? | Moves backup data from clients to storage.
Why isn't replication a backup? | It copies deletions, corruption and encryption as faithfully as good data.
What does AIR copy besides the images? | Their catalog entries, into another NetBackup domain.
Which digit of 3-2-1-1-0 proves recoverability? | The 0: zero errors in a tested restore.
Who owns NetBackup now? | Cohesity, since December 2024.
```

::: gap Interview the copy of me
- How was SAP/Oracle backup designed (RMAN schedules, retention, offsite)?
- Largest restore I ever ran, and how long it took.
- Did we move from tape to disk/dedupe or cloud during my time?
:::

## References

- Cohesity, *NetBackup Administrator's Guide, Volume I*: [docs.cohesity.com](https://docs.cohesity.com/docs/netbackup/11.2/18716246-172770690-0)
- Cohesity (10 December 2024), press release on completing the combination with Veritas's data-protection business: [cohesity.com](https://www.cohesity.com/press/cohesity-becomes-worlds-largest-data-protection-provider-after-completing-combination-with-veritas-enterprise-data-protection-business/)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
