---
title: Windows Server, Active Directory and Exchange
group: infra
summary: Why Active Directory is the most critical service many companies never look at. The structure in one picture, what breaks and how it shows, the 2026 Kerberos change, and the bridge to Entra ID.
order: 8
tags: windows server, active directory, dns, gpo, fsmo, exchange, dag, failover cluster, entra id, hybrid identity
links: windows-server-year, exchange-operations, ad-internals, ad-operations-security, windows-clustering-hybrid-identity, era-infra-engineer, sql-server, azure-architecture, vmware-vsphere
---

When Active Directory stops, almost nothing says "Active Directory is down". People cannot sign in, file shares ask for passwords, the database service will not start, and the backup fails. The directory sits under everything, so its faults look like somebody else's.

I administered production Windows Server from 2014. Active Directory, Exchange, SQL Server and Failover Clustering are all in my skill set, and I took Microsoft's workshops on AD DS and AD troubleshooting in 2015 ([[era-infra-engineer]]). The same ideas return in **Entra ID**, which I use with Azure today ([[azure-architecture]]).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[ad-internals|How AD works inside]] | Partitions, replication, sites, how a client finds a domain controller, Kerberos step by step |
| 2 | [[ad-operations-security|Running and securing AD]] | Health checks, Group Policy, moving roles, forest recovery, attack paths and hardening |
| 3 | [[windows-clustering-hybrid-identity|Clustering and hybrid identity]] | Quorum, Exchange groups, synchronisation with Entra ID, questions and answers |
| 4 | [[windows-server-year|120 servers through one year]] | Patching in rings, Secure Boot, Windows Server 2016, service accounts, restarts |
| 5 | [[exchange-operations|Running Exchange]] | Following a message, full disks, updates without an outage, DMARC, the end of old versions |

## The structure

```mermaid
flowchart TB
  F[Forest<br/>the real security boundary] --> D[Domain<br/>accounts and policy]
  D --> O1[OU: Servers] --> G1[Policy: hardening]
  D --> O2[OU: Staff] --> G2[Policy: desktop settings]
  D --- C1[Domain controller 1<br/>DNS and global catalog]
  D --- C2[Domain controller 2<br/>DNS and global catalog]
  C1 <-->|changes flow both ways| C2
  D -.->|synchronisation| E[Entra ID<br/>cloud sign-in]
```

| Term | Meaning | Why it matters |
|---|---|---|
| **Forest** | The outermost container | An administrator of any domain can realistically take over the whole forest, so separate forests, not domains, separate trust |
| **Domain** | A unit of accounts and replication | Most companies need only one |
| **OU** | A folder for delegation and policy | Design it around who administers what, not around the organisation chart |
| **Site** | A group of well-connected networks | Sends users to a nearby domain controller |
| **Global catalog** | A partial copy of all objects in the forest | Needed for sign-in and searches across domains |

Most changes can be made on any domain controller. Five jobs belong to one server at a time, the **FSMO roles**.

::: remember "Some Dogs Run, Play and Investigate"
**S**chema, **D**omain naming, **R**ID, **P**DC emulator, **I**nfrastructure. If only one role holder is missing, users notice the **PDC emulator** first. It handles recent password changes and is the root of the time hierarchy.
:::

## Two hidden dependencies

**DNS.** A computer finds a domain controller by asking DNS for service records. Point a server at a public DNS resolver, and it can browse the web but not find its own domain.

**Time.** Kerberos rejects tickets when clocks differ by more than five minutes by default. Virtual domain controllers should follow the domain time hierarchy, not their hypervisor, while the PDC emulator of the forest root follows a reliable external source.

## First checks

```powershell
dcdiag /e /q                 # tests every domain controller, shows failures only
repadmin /replsummary        # when did each controller last replicate?
nltest /dsgetdc:corp.example # which controller does this machine find?
w32tm /query /status         # time source and offset
```

| Symptom | Look first at |
|---|---|
| One site cannot sign in, others can | Network to its controllers, then site and subnet definitions |
| New password works in one place, not in another | Replication |
| Policy applies to some computers only | OU location, security filtering, `gpresult /h report.html` |
| Service fails with "cannot generate SSPI context" | Service principal name or time |
| Everything fails after a restore of one controller | How it was restored. See forest recovery in [[ad-operations-security]] |

## Designing for failure

Keep **at least two domain controllers** in every domain, on different hosts and preferably in different buildings. In a virtual environment, use an anti-affinity rule so that one failed host cannot take both. Do not install other applications on them.

A cluster survives by **majority**. Four nodes and a witness hold 5 votes, so 3 must agree. With two nodes and no witness, the loss of one node leaves no majority. That is why every small cluster needs a witness, ideally at a third location or in the cloud.

Test the restore of the directory itself. Most disaster plans quietly assume that sign-in works.

## What changed recently

- **RC4 in Kerberos.** Microsoft's updates for CVE-2026-20833 moved domain controllers to AES by default in April 2026, and the July 2026 updates removed the temporary rollback. Old service accounts, storage systems and Linux keytabs that only know RC4 fail to authenticate. Look for KDCSVC events 201 to 209 in the System log.
- **Windows Server 2025** requires the domain and forest to be at functional level 2016 or later before it can join as a domain controller. New deployments require LDAP signing by default, which can break old applications.
- **Windows Server 2016** leaves extended support on **12 January 2027**.
- **Exchange 2016 and 2019** left support on 14 October 2025. The on-premises successor is Exchange Server Subscription Edition.

## The bridge to the cloud

Entra ID is not "Active Directory in Azure". It has no OUs, no Group Policy and no domain controllers to manage, and it speaks OAuth and OpenID Connect instead of Kerberos and LDAP. Most companies run both, with **Entra Connect Sync** or **Cloud Sync** copying accounts to the cloud.

The connection changes the risk. An attacker who controls the on-premises directory may reach the cloud through a synchronised administrator. Keep cloud administrators as **cloud-only accounts** with phishing-resistant sign-in ([[zero-trust-security]]).

```flashcards
What is the real security boundary: domain or forest? | The forest.
How does a computer find a domain controller? | Through DNS service (SRV) records.
Default Kerberos clock tolerance? | Five minutes.
Which FSMO role is missed first? | The PDC emulator: recent password changes and time.
Four cluster nodes and a witness: how many votes for a majority? | 3 of 5.
What did the 2026 Kerberos updates change? | Domain controllers default to AES. Accounts and keytabs that only support RC4 fail.
Functional level needed before adding a Windows Server 2025 domain controller? | 2016 or later.
Is Entra ID the cloud version of AD? | No. It has no OUs, Group Policy or LDAP, and uses OAuth and OpenID Connect.
```

## References

- Microsoft Learn, *Active Directory Domain Services overview*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview)
- Microsoft Learn, *Active Directory FSMO roles*: [learn.microsoft.com](https://learn.microsoft.com/en-us/troubleshoot/windows-server/active-directory/fsmo-roles)
- Microsoft Support, *Managing Kerberos KDC usage of RC4 (CVE-2026-20833)*: [support.microsoft.com](https://support.microsoft.com/kb/5073381)
- Microsoft Learn, *What's new in Windows Server 2025*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/get-started/whats-new-windows-server-2025)
- Microsoft, *Support for Exchange Server 2016 and 2019 ends*: [techcommunity.microsoft.com](https://techcommunity.microsoft.com/blog/exchange/support-for-exchange-server-2016-and-exchange-server-2019-ends-today/4461192)
- Microsoft Lifecycle, *Windows Server 2016*: [learn.microsoft.com](https://learn.microsoft.com/en-us/lifecycle/products/windows-server-2016)
