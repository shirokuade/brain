---
title: Windows deep dive 3: failover clustering, Exchange DAG and hybrid identity with Entra ID
group: infra
summary: How a cluster counts votes, with four examples to solve, Exchange database copies, the ways to sign in with one identity on site and in the cloud, the 2026 move to Cloud Sync, and four interview questions.
order: 8.3
tags: wsfc, failover cluster, quorum, cloud witness, file share witness, dynamic quorum, cluster-aware updating, exchange dag, active manager, lagged copy, entra connect, cloud sync, password hash sync, pass-through authentication, adfs, federation, hybrid identity, conditional access, interview
links: windows-server-ad, ad-internals, ad-operations-security, sql-server, azure-architecture, zero-trust-security, vmware-vsphere
---

*Part 3 of the [[windows-server-ad|Windows Server chapter]]. Previous: [[ad-operations-security|running and securing AD]]. Next: [[windows-server-year|120 servers through one year]].*

Failover Cluster and Exchange are in my skill list, and with Azure I use **Entra ID** ([[azure-architecture]]). Two questions connect these subjects. *Who may continue if we lose contact?* And: *who decides that you are you?*



## 1. A cluster is a vote

A Windows cluster runs services such as SQL Server or file shares on a group of servers. If one server fails, another starts its services. The dangerous case is not a dead server. It is a *lost connection*, when both halves think that the other is dead and both write to the same data.

Therefore only a **majority** may continue. A **witness** gives an additional vote. It can be a small disk, a file share or a storage account in Azure.

**Try it before reading the last column:**

| Cluster | What happens | Result |
|---|---|---|
| 2 nodes, no witness | One node suddenly fails | 1 of 2 votes is no majority. Without luck, everything stops |
| 2 nodes and a witness | One node suddenly fails | 2 of 3: continues |
| 2 + 2 nodes at two sites, witness at site A | Site A burns | Site B has 2 of 5: **stops**, although it is healthy |
| 2 + 2 nodes, witness at a **third** place | Site A burns | Site B has 3 of 5: continues |

The third row is the classic design mistake. The witness belongs in a third place, and a cloud account is a cheap one. All nodes need to reach it over port 443.

**Dynamic quorum** improves the numbers. If nodes disappear *one after another*, the cluster removes their votes, and can continue down to the last one. It does not help when half of them disappear in the same second.

```powershell
Test-Cluster -Node SQLN1,SQLN2
New-Cluster -Name SQLCL01 -Node SQLN1,SQLN2 -StaticAddress 10.10.1.50
Set-ClusterQuorum -CloudWitness -AccountName <account> -AccessKey <key>
Get-ClusterNode | ft Name,State,NodeWeight,DynamicWeight
```

::: remember A witness lives somewhere else
Never at one of the two sites, never on a server of the cluster, and never on storage that fails together with it.
:::

On VMware, add a rule that keeps the nodes on different hosts ([[vsphere-design-operations]]). For patches, **Cluster-Aware Updating** empties, patches and restarts one node after another. It can only do this if the remaining nodes can carry the load. With two nodes, each must stay under 50%.

SQL Server uses clusters in two ways, with shared or with separate disks ([[sql-server-ha-performance]]).

## 2. Exchange: many copies of a mailbox database

A **Database Availability Group** has up to 16 servers. Each database has one active copy and several passive ones, which receive the changes. If the active copy fails, another one takes over in seconds, for this database only.

A special copy waits on purpose, for example 7 days (the limit is 14). It protects against a mistake or damage that all other copies would repeat at once. It is the same idea as a delayed standby database ([[data-guard-design]]).

Exchange 2016 and 2019 have been without support since October 2025. The successor on own servers is **Exchange Server Subscription Edition**. Many companies use Exchange Online and keep one server only for administration.

## 3. One identity, two worlds

```mermaid
flowchart LR
  A[Active Directory<br/>on site] -->|accounts, groups| S[Synchronisation]
  S --> E[Entra ID]
  E --> M[Microsoft 365, Azure,<br/>other cloud services]
  U[User] -->|signs in, second factor| E
```

| Way to sign in | Who checks the password? | If the data center is down |
|---|---|---|
| **Password hash sync** | Entra ID | People can still use cloud services |
| **Pass-through** | An agent on site asks AD | Nobody signs in |
| **Federation (AD FS)** | Your own AD FS servers | Nobody signs in |

Microsoft recommends the first way for most companies. Some security teams object: "Our passwords go to the cloud!" What is sent is a hash of the hash, processed again with a salt and 1,000 rounds. In return, Microsoft can warn when an employee's password appears in a stolen list. And mail still works on the day when the data center does not, which is the day when you need it most.

### 2026: which synchronisation tool?

There are two: the older **Entra Connect Sync**, a complete server with a database, and **Cloud Sync**, a small agent that is managed from the cloud.

Two facts for planning:

- Connect Sync versions **before 2.5.79.0** stopped working on **30 September 2026**.
- Microsoft now moves customers towards Cloud Sync, beginning with the smallest, since July 2026. For Connect Sync, I found no announced end date.

For a new installation, begin with Cloud Sync and check if something you need is missing. For an existing one, list the functions you use, so that a future letter from Microsoft is no surprise.

The synchronisation server belongs to **tier 0**. It can change accounts in both worlds.

## 4. Questions, with answers

**"A two-node cluster loses one node, and the service stops. Why?"**
*Short:* probably no witness. One of two votes is no majority. *Full:* first look if the witness exists *and was reachable*. A cloud witness behind a firewall that changed last month counts for nothing. Then look at the cluster log. *Next question:* how would you prevent it? Monitor the witness as its own item.

**"Design SQL Server with high availability at two sites."**
*Short:* two nodes at site A with synchronous copies, one at site B asynchronous, witness at a third place. *Full:* automatic failover inside site A. Switching to B is a human decision, because data may be missing. Patches node by node. A test every six months. *Trap:* a design before the question of how much loss and downtime the business accepts ([[bia-dr-strategy]]).

**"How do you retire AD FS?"**
*Full:* list all applications that use it, for this is most of the work. Enable password hash sync. Move groups of users with *staged rollout*. Move applications one by one. Watch the logs until no one uses it. Switch it off, wait a month, remove it. *Next question:* why do it? AD FS is a valuable target for attackers and another system to operate.

**"Is Entra ID simply AD in the cloud?"**
*Short:* no. *Full:* it has no organisational units, no Group Policy and no Kerberos controllers to run. It signs people in to web applications with OAuth and OpenID Connect. Device settings come from Intune. *Trap:* saying that AD can therefore be switched off. As long as old applications need Kerberos or LDAP, it stays.

```flashcards
Why must a cluster have a majority to continue? | So that two separated halves never write at the same time.
Where does a witness belong for two sites? | In a third place, for example an Azure storage account.
When does dynamic quorum not help? | When half of the votes disappear at the same moment.
Purpose of a lagged Exchange copy? | Going back before a mistake that all other copies repeated.
Which sign-in method works when the data center is down? | Password hash sync.
Which Connect Sync versions stopped on 30 September 2026? | Those before 2.5.79.0.
Which tier does the synchronisation server belong to? | Tier 0.
```

## References

- Microsoft, *Cluster and pool quorum*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/quorum)
- Microsoft, *Deploy a cloud witness*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/failover-clustering/deploy-cloud-witness)
- Microsoft, *Database availability groups*: [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/high-availability/database-availability-groups/database-availability-groups)
- Microsoft, *Choose the right authentication method*: [learn.microsoft.com](https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/choose-ad-authn)
- Microsoft message MC1237727 (copy), *Retiring Connect Sync versions earlier than 2.5.79.0*: [mc.merill.net](https://mc.merill.net/message/MC1237727)
- Directions on Microsoft (2026), *Entra Cloud Sync replacing Connect Sync*: [directionsonmicrosoft.com](https://www.directionsonmicrosoft.com/reports/entra-cloud-sync-replacing-connect-sync-what-to-expect/)
