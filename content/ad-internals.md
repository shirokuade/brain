---
title: Windows deep dive 1: how Active Directory works inside
group: infra
summary: The mechanics behind Active Directory. The database and partitions, multi-master replication with USNs and high-watermark vectors, sites and the KCC, conflict resolution, how DNS lets clients find domain controllers, and the Kerberos logon flow step by step.
order: 8.1
tags: active directory, ntds.dit, partitions, replication, usn, high watermark, up-to-dateness vector, kcc, sites, bridgehead, tombstone, dns srv, dc locator, kerberos, tgt, krbtgt, service ticket, spn, ntlm
links: windows-server-ad, ad-operations-security, windows-clustering-hybrid-identity, azure-architecture, zero-trust-security
---

*Part 1 of the [[windows-server-ad|Windows Server and AD chapter]]. Next: [[ad-operations-security|operations, troubleshooting and security]].*

From 2014 I ran Active Directory and the Windows estate around it, and attended Microsoft's **WorkshopPLUS** sessions on **AD DS** and **AD troubleshooting** (2015). Most AD outages make sense once you know three mechanisms: **replication, DNS location and Kerberos**. This page explains them from Microsoft's documentation.

## 1. What a domain controller stores

The directory is an ESE database, **`NTDS.dit`**, with logs, plus **SYSVOL** (Group Policy files and scripts, replicated by **DFSR**). The database is split into **naming contexts (partitions)** with different replication scope:

| Partition | Contains | Replicates to |
|---|---|---|
| **Schema** | Object classes and attributes | Every DC in the forest |
| **Configuration** | Sites, services, forest topology | Every DC in the forest |
| **Domain** | Users, groups, computers, OUs | Every DC in that domain |
| **Application** (e.g. DomainDnsZones, ForestDnsZones) | AD-integrated DNS | DCs chosen by scope |
| **Global Catalog** (partial, read-only) | A subset of attributes of every object in the forest | GC servers |

## 2. Multi-master replication

Every DC accepts writes. To replicate efficiently and without loops, AD uses:

- **USN (update sequence number)**: a per-DC counter that increments with each change it makes. Each attribute records the originating DC and its USN.
- **High-watermark vector**: "I've seen your changes up to USN N" per replication partner, so a DC asks only for newer changes.
- **Up-to-dateness vector**: per originating DC, the highest USN received from any path, so the same change arriving via two partners is not applied twice (**propagation dampening**).
- **Conflict resolution**: if the same attribute changed on two DCs, the higher **version number** wins, then the later **timestamp**, then the higher originating DC GUID. Two objects created with the same name: one gets renamed with `CNF:`.

### Sites and topology

**Sites** map IP subnets to locations. Within a site, DCs replicate quickly (change notification, about 15 seconds). Between sites, replication follows **site links** on a schedule (default every 180 minutes), compressed, through **bridgehead servers**. The **Knowledge Consistency Checker (KCC)** on each DC builds the connection topology automatically; the **Intersite Topology Generator** does it between sites.

### Deletion and the tombstone lifetime

Deleted objects become **tombstones** (or recycled objects when the AD Recycle Bin is on) and are kept for the **tombstone lifetime** (180 days in forests created on Windows Server 2003 SP1 or later) so the deletion replicates everywhere. A DC offline longer than that must not be reconnected: it could reintroduce deleted objects (**lingering objects**). This is why "restore a DC from a two-year-old VM snapshot" is dangerous; virtualisation-safe DCs (VM-GenerationID, since Windows Server 2012) protect against USN rollback when a snapshot is reverted.

## 3. How a client finds a domain controller (DC Locator)

```mermaid
sequenceDiagram
  participant C as Client
  participant D as DNS
  participant DC as Domain controller
  C->>D: SRV _ldap._tcp.<site>._sites.dc._msdcs.corp.example
  D-->>C: dc1, dc2 (in the client's site)
  C->>DC: LDAP ping (UDP 389)
  DC-->>C: I am here, your site is X
  C->>DC: Kerberos / LDAP using the closest DC
```

DCs register these **SRV records** through the Netlogon service. Wrong DNS settings on a client (for example pointing to a public resolver) mean it can't find any DC: the source of the saying "it's always DNS". DCs should point to other DCs for DNS, never to an external resolver first.

## 4. Kerberos logon step by step

```mermaid
sequenceDiagram
  participant U as User PC
  participant K as KDC on DC
  participant S as File server
  U->>K: AS-REQ (pre-authentication with key from password)
  K-->>U: AS-REP: TGT encrypted with krbtgt key
  U->>K: TGS-REQ: TGT + "I want cifs/fs01"
  K-->>U: Service ticket encrypted with fs01's key
  U->>S: AP-REQ: service ticket
  S-->>U: Access (server validates ticket with its own key)
```

Key facts behind common incidents:

- **Clock skew**: tickets carry timestamps; more than **5 minutes** of difference (default) and authentication fails. The PDC emulator of the forest root is the time root.
- **SPNs (service principal names)** map a service to an account. A missing or duplicate SPN makes Kerberos fail and fall back to **NTLM**, or fail entirely.
- **The krbtgt account's key** signs every TGT. If it is stolen, an attacker can forge tickets (**golden ticket**); recovery requires resetting krbtgt **twice** ([[ad-operations-security]]).
- **TGT lifetime** defaults to 10 hours, which is why some changes (group membership) only apply after re-logon.

::: remember Three questions for any AD outage
**Can it find a DC (DNS)? Is the data the same everywhere (replication)? Can it get a ticket (time, SPN, Kerberos)?**
:::

```flashcards
AD database file? | NTDS.dit.
What replicates SYSVOL? | DFSR.
What is a USN? | A per-DC counter that increments with each local change, used to track replication.
What prevents applying the same change twice? | The up-to-dateness vector (propagation dampening).
Default intersite replication interval? | 180 minutes.
Default tombstone lifetime (modern forests)? | 180 days.
How do clients find DCs? | DNS SRV records under _msdcs, registered by Netlogon.
What signs Kerberos TGTs? | The krbtgt account's key.
Why does a duplicate SPN break logon? | Kerberos can't pick the right account; it fails or falls back to NTLM.
```

## References

- Microsoft Learn, *How Active Directory Replication Topology Works*: [learn.microsoft.com](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2003/cc755994(v=ws.10))
- Microsoft Learn, *Active Directory replication concepts*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/replication/active-directory-replication-concepts)
- Microsoft Learn, *DC Locator process*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/dc-locator)
- Microsoft Learn, *Kerberos authentication overview*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/security/kerberos/kerberos-authentication-overview)
- Microsoft Learn, *Virtualized domain controller architecture* (VM-GenerationID): [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/virtualized-domain-controller-architecture)
- RFC 4120, *The Kerberos Network Authentication Service (V5)*: [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc4120)
