---
title: Windows deep dive 3: failover clustering, Exchange DAG and hybrid identity with Entra ID
group: infra
summary: High availability and the bridge to the cloud. Windows Server Failover Clustering quorum and witnesses, cluster-aware patching, Exchange Database Availability Groups, Entra Connect sync with password hash sync, pass-through and federation, and the move to cloud identity, with senior interview questions answered.
order: 8.3
tags: wsfc, failover cluster, quorum, cloud witness, file share witness, dynamic quorum, cluster-aware updating, exchange dag, active manager, lagged copy, entra connect, cloud sync, password hash sync, pass-through authentication, adfs, federation, hybrid identity, conditional access, interview
links: windows-server-ad, ad-internals, ad-operations-security, sql-server, azure-architecture, zero-trust-security, vmware-vsphere
---

*Part 3 of the [[windows-server-ad|Windows Server and AD chapter]]. Previous: [[ad-operations-security|operations and security]].*

My skill list includes **Failover Cluster Server** and **Exchange**, and today I work with **Entra ID** on Azure ([[azure-architecture]]). This page explains how Windows high availability works and how on-prem identity reaches the cloud.

## 1. Windows Server Failover Clustering (WSFC)

A cluster is a group of servers (nodes) that host **roles** (SQL Server instances, file servers, Hyper-V VMs). If a node fails, its roles restart on another node. The central question is **quorum**: which part of a split cluster may keep running?

```mermaid
flowchart LR
  subgraph Site A
    N1[Node 1 · vote]
    N2[Node 2 · vote]
  end
  subgraph Site B
    N3[Node 3 · vote]
    N4[Node 4 · vote]
  end
  W[(Cloud witness<br/>Azure storage blob · vote)]
  N1 & N2 & N3 & N4 --- W
```

| Concept | Meaning |
|---|---|
| **Quorum** | More than half of the votes must be reachable for the cluster to run |
| **Witness** | An extra vote: **disk witness** (shared LUN), **file share witness**, or **cloud witness** (Azure Storage blob, ideal for stretched clusters) |
| **Dynamic quorum** | The cluster removes votes of nodes that leave cleanly, so it can survive down to the last node in sequential failures |
| **Dynamic witness** | The witness vote is turned on or off to keep the total odd |

With four nodes split two and two across sites, the **witness in a third location** decides which site survives a link failure, the same tie-breaker logic as the observer in Oracle Data Guard ([[data-guard-design]]).

Operations: `Test-Cluster` before building or changing; **Cluster-Aware Updating (CAU)** drains, patches and reboots nodes one by one; on vSphere, use **anti-affinity rules** so cluster nodes never share a host ([[vmware-vsphere]]).

```powershell
Test-Cluster -Node SQLN1,SQLN2
New-Cluster -Name SQLCL01 -Node SQLN1,SQLN2 -StaticAddress 10.10.1.50
Set-ClusterQuorum -CloudWitness -AccountName <storageaccount> -AccessKey <key>
Get-ClusterNode | ft Name,State,NodeWeight,DynamicWeight
```

SQL Server uses WSFC in two ways: **Failover Cluster Instances** (shared storage, one instance moves) and **Always On Availability Groups** (each replica has its own storage, databases replicate) ([[sql-server]]).

## 2. Exchange Database Availability Groups (DAG)

A DAG is a set of up to **16 mailbox servers**, each able to host a copy of each mailbox database. It uses WSFC components for membership and heartbeat (recent versions can run without a cluster administrative access point), and **Active Manager** decides which copy is active.

- **Log shipping** replicates database changes to passive copies; failover is automatic and per database.
- A **lagged copy** delays replay (up to 14 days) to protect against logical corruption: a built-in "time machine".
- **Datacenter Activation Coordination (DAC) mode** prevents split-brain in multi-site DAGs.
- Good practice: Exchange Native Data Protection (multiple copies + lagged copy) can reduce reliance on traditional backup, but most organisations keep backups for compliance.

Exchange Server 2016 and 2019 reached end of support in October 2025; Exchange Server Subscription Edition (SE) is the on-prem successor, and most organisations have moved mailboxes to Exchange Online.

## 3. Hybrid identity: on-prem AD to Entra ID

```mermaid
flowchart LR
  AD[(On-prem AD)] -- sync users, groups,<br/>password hashes --> EC[Entra Connect Sync<br/>or Cloud Sync]
  EC --> EID[Microsoft Entra ID]
  EID --> M365[Microsoft 365 · Azure · SaaS apps]
  EID -. Conditional Access, MFA .-> U[Users]
```

| Sign-in method | How it works | Trade-off |
|---|---|---|
| **Password hash sync (PHS)** | A hash of the password hash is synced; Entra ID authenticates | Simplest, resilient (works if on-prem is down), enables leaked-credential detection. **Microsoft's recommended default** |
| **Pass-through authentication (PTA)** | Entra ID forwards the password check to on-prem agents | Passwords validated on-prem; depends on agents and AD availability |
| **Federation (AD FS)** | Entra ID redirects to on-prem AD FS | Most complex; legacy reasons (smart cards, third-party MFA). Microsoft encourages moving off it |

Entra Connect Sync runs on a Windows server (a **Tier 0** asset: it holds rights to AD and Entra ID; [[ad-operations-security]]). **Cloud Sync** is a lighter agent-based alternative. After sync, **Conditional Access** policies (MFA, compliant devices, location) enforce zero-trust rules for cloud apps ([[zero-trust-security]]).

::: remember PHS first
**Password hash sync: simplest, survives an on-prem outage, detects leaked passwords.** Add PTA or federation only for a specific requirement.
:::

## 4. Senior interview questions, with answers

**"Design a highly available SQL Server on Windows for an ERP-adjacent system."**
Two or three nodes in a WSFC across two sites with a cloud witness in a third; Always On Availability Group with synchronous commit between local replicas and asynchronous to DR; listener for client redirection; anti-affinity on the hypervisor; CAU for patching; tested failover runbook with RPO/RTO from the BIA ([[bia-dr-strategy]]).

**"A two-node cluster lost one node and then the whole cluster went down. Why?"**
Without a witness, one surviving node holds one of two votes, which is not a majority. Fix: add a witness (cloud or file share) so the survivor plus witness keep quorum; dynamic quorum also helps in sequential failures.

**"How would you move a company from AD FS to cloud authentication?"**
Inventory relying parties and claims rules on AD FS; enable password hash sync (also as a backup); use **staged rollout** to move groups of users to PHS or PTA; move app integrations to Entra ID; then decommission AD FS, reducing a high-value attack surface.

**"Why is the Entra Connect server Tier 0?"**
It can write to AD and holds credentials with directory synchronisation rights; compromising it can compromise both on-prem and cloud identity.

```flashcards
What is quorum in WSFC? | A majority of votes must be reachable for the cluster to run.
Best witness for a stretched cluster? | Cloud witness (Azure Storage) in a third location.
What does dynamic quorum do? | Removes votes of departed nodes so the cluster survives sequential failures.
Exchange DAG component that picks the active copy? | Active Manager.
Purpose of a lagged database copy? | Protect against logical corruption by delaying replay (up to 14 days).
Microsoft's recommended hybrid sign-in method? | Password hash sync.
Why is the Entra Connect server Tier 0? | It holds directory sync rights to AD and Entra ID.
```

## References

- Microsoft Learn, *Failover Clustering overview*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-clustering-overview)
- Microsoft Learn, *Understanding cluster and pool quorum*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/storage/storage-spaces/quorum)
- Microsoft Learn, *Deploy a cloud witness for a failover cluster*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/failover-clustering/deploy-cloud-witness)
- Microsoft Learn, *Database availability groups* (Exchange Server): [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/high-availability/database-availability-groups/database-availability-groups)
- Microsoft Learn, *Choose the right authentication method for your Microsoft Entra hybrid identity solution*: [learn.microsoft.com](https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/choose-ad-authn)
- Microsoft Learn, *Exchange Server supportability matrix* / end of support: [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/plan-and-deploy/supportability-matrix)
