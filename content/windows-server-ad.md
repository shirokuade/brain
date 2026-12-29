---
title: Windows Server, Active Directory and Exchange
group: infra
summary: Chapter hub and quick recall. Domain controllers, DNS, Group Policy, FSMO roles, failover clustering and Exchange DAGs. The Microsoft core of an enterprise, and its bridge to Entra ID.
order: 8
tags: windows server, active directory, dns, gpo, fsmo, exchange, dag, failover cluster, entra id, hybrid identity
links: ad-internals, ad-operations-security, windows-clustering-hybrid-identity, era-infra-engineer, sql-server, azure-architecture, vmware-vsphere
---

From 2014 I commissioned and ran **Active Directory, email (Exchange), file sharing, web and database servers** on Windows Server, and my skill list includes **Failover Cluster Server** and **Exchange**. Today the same knowledge powers my work with **Entra ID** on Azure ([[azure-architecture]]). I also attended Microsoft WorkshopPLUS sessions on **AD DS** and **AD troubleshooting** (2015).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[ad-internals|How AD works inside]] | Partitions, USN replication, sites and KCC, tombstones, DC Locator, Kerberos step by step |
| 2 | [[ad-operations-security|Running and securing AD]] | dcdiag/repadmin, GPO debugging, FSMO seize, forest recovery, tiering, ransomware attack paths |
| 3 | [[windows-clustering-hybrid-identity|Clustering and hybrid identity]] | WSFC quorum and witnesses, Exchange DAG, Entra Connect PHS/PTA/federation, interview Q&A |

## Active Directory in one picture

```mermaid
flowchart TB
  F[Forest: security boundary] --> D1[Domain]
  D1 --> OU1[OU: Servers] --> GPO1[GPO: hardening, patch policy]
  D1 --> OU2[OU: Users] --> GPO2[GPO: password, drive maps]
  D1 --- DC1[Domain controller<br/>+ DNS, GC]
  D1 --- DC2[Domain controller<br/>+ DNS, GC]
  DC1 <-- multi-master replication --> DC2
  D1 -. Entra Connect sync .-> E[Microsoft Entra ID<br/>cloud identity, SSO, MFA]
```

| Concept | One-liner |
|---|---|
| **Forest / domain / OU** | Security boundary / administrative unit / container for delegation and policy |
| **Domain controller (DC)** | Holds the directory; authenticates with **Kerberos** (NTLM as fallback) |
| **DNS** | AD depends on it: clients find DCs through SRV records. *"It's always DNS."* |
| **Global Catalog** | Partial copy of every object in the forest, for searches and logon |
| **FSMO roles** | Five single-master roles: Schema Master, Domain Naming Master (forest-wide), RID Master, PDC Emulator, Infrastructure Master (per domain) |
| **Group Policy** | Central configuration of users and computers, linked to sites, domains, OUs |
| **Sites & replication** | Control replication traffic between locations |

::: remember FSMO: "Some Dogs Run, Play and Investigate"
**S**chema, **D**omain naming, **R**ID, **P**DC emulator, **I**nfrastructure. The PDC emulator is also the authoritative **time source**, and Kerberos breaks if clocks drift more than 5 minutes.
:::

## High availability on Windows

- **Failover Clustering**: shared storage + quorum (disk, file share or cloud witness); roles fail over between nodes. Used for SQL Server FCI and file servers.
- **Exchange DAG** (Database Availability Group): up to 16 mailbox servers with replicated database copies and automatic failover.
- **At least two DCs per domain per site** that matters, on different hosts (anti-affinity in vSphere).

## Typical operations checklist

Monthly patching (WSUS/SCCM or Azure Update Manager) in rings; AD health (`dcdiag`, `repadmin /replsummary`); backup of system state; privileged-account hygiene (tiered admin model); certificate expiry tracking.

```flashcards
What does AD use to locate domain controllers? | DNS SRV records.
Max default clock skew for Kerberos? | 5 minutes.
Which FSMO role is the time source? | PDC Emulator (forest root).
Exchange high-availability feature? | Database Availability Group (DAG).
Tool to sync on-prem AD to Entra ID? | Microsoft Entra Connect (Sync or Cloud Sync).
```

## References

- Microsoft Learn, Active Directory Domain Services overview: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview)
- Microsoft Learn, FSMO roles: [learn.microsoft.com](https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/fsmo-roles)
- Microsoft Learn, Failover Clustering: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-clustering-overview)
