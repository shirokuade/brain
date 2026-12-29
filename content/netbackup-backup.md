---
title: Backup with Veritas NetBackup
group: infra
summary: Master/primary, media servers, policies, storage units, deduplication and restore testing. Plus the 3-2-1-1-0 rule that guides modern backup design.
order: 11
tags: netbackup, veritas, backup, restore, deduplication, msdp, ndmp, retention, ransomware, immutability
links: project-erp-migration, project-nonerp-platform, project-bcp-chargeback, netapp-ontap, object-storage-s3, bcp-dr-fundamentals, oracle-database-rac, certifications
---

**Veritas NetBackup** protected both the non-ERP estate and the SAP ERP platform I designed ([[project-erp-migration]]). The estate held about **1 PB of backup** at its peak, and I hold a **Veritas NetBackup 9.1 Administration** training certificate (2022).

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    VM[VMware VMs<br/>via vSphere API]
    ORA[Oracle DBs<br/>via RMAN agent]
    FS[File servers / NAS<br/>via NDMP]
  end
  PRI[Primary server<br/>catalog, policies, scheduling] -.controls.-> MED
  Clients --> MED[Media servers<br/>move the data]
  MED --> DD[(Disk pool<br/>MSDP deduplication)]
  MED --> TAPE[(Tape / cloud / S3<br/>long-term, offsite)]
  DD -- duplication / replication (AIR) --> DR[(DR site storage)]
```

| Term | Meaning |
|---|---|
| **Primary server** (formerly master) | Brain: catalog of what was backed up, policies, schedules |
| **Media server** | Moves data from clients to storage |
| **Policy** | What (clients, files), when (schedule), where (storage unit), how long (retention) |
| **Storage unit** | A target: disk pool, tape library, cloud |
| **MSDP** | Media Server Deduplication Pool |
| **SLP** | Storage Lifecycle Policy: backup → duplicate offsite → expire |
| **AIR** | Auto Image Replication to another NetBackup domain (DR) |
| **NDMP** | Protocol to back up NAS filers like NetApp |

## Oracle backups

For Oracle, NetBackup works with **RMAN** (Recovery Manager): full/incremental level 0/1 backups and archived redo logs. RMAN knows database consistency, so it is preferred over raw file copies.

## Design rules (typical practice)

::: remember 3-2-1-1-0
**3** copies of data, **2** different media, **1** offsite, **1** offline/immutable, **0** errors in tested restores.
:::

- Define **RPO per tier** → it sets backup frequency (and whether you need replication instead).
- **Restore tests** on a schedule; measure restore time against RTO.
- **Immutability** (WORM storage, Object Lock, air-gapped copies) against ransomware, which now targets backup catalogs first.
- **Protect the backup system itself**: catalog backup, separate credentials, MFA.

::: gap Interview the copy of me
- How was SAP/Oracle backup designed (RMAN schedules, retention, offsite)?
- Largest restore I ever ran, and how long it took.
- Did we move from tape to disk/dedupe or cloud during my time?
:::

```flashcards
NetBackup server that holds the catalog? | The primary (formerly master) server.
What moves backup data? | Media servers.
Protocol for backing up NetApp filers? | NDMP.
Tool NetBackup uses for consistent Oracle backups? | RMAN.
The 3-2-1-1-0 rule? | 3 copies, 2 media, 1 offsite, 1 immutable/offline, 0 restore errors.
```

## References

- *NetBackup Administrator's Guide, Volume I* (v11.2; NetBackup documentation now hosted by Cohesity, which acquired Veritas's data-protection business in 2024): [docs.cohesity.com](https://docs.cohesity.com/docs/netbackup/11.2/18716246-172770690-0)
- CISA, *#StopRansomware Guide* (offline, encrypted backups; test restores): [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
- Oracle Database Backup and Recovery User's Guide (RMAN): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/bradv/index.html)
