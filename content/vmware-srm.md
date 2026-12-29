---
title: VMware Site Recovery Manager (SRM)
group: infra
summary: How SRM orchestrates disaster recovery for VMs with recovery plans, protection groups and non-disruptive tests.
order: 2
tags: vmware, srm, live site recovery, disaster recovery, replication, recovery plan, failover, failback
links: srm-deep-dive, vmware-vsphere, project-nonerp-platform, project-bcp-chargeback, bcp-dr-fundamentals, netapp-ontap
---

**Site Recovery Manager** automates the failover of virtual machines from a protected site to a recovery site. Replication itself is done either by the storage array (array-based replication, e.g. NetApp SnapMirror through a *Storage Replication Adapter*) or by **vSphere Replication**. SRM adds the **orchestration**: which VMs come up, in what order, with which IP addresses. Broadcom has since renamed it **VMware Live Site Recovery**.

```mermaid
flowchart LR
  subgraph PS[Protected site]
    VC1[vCenter] --- SRM1[SRM server]
    VMs[Protected VMs] --- A1[(Storage array)]
  end
  subgraph RS[Recovery site]
    VC2[vCenter] --- SRM2[SRM server]
    PH[Placeholder VMs] --- A2[(Storage array)]
  end
  A1 == array replication via SRA<br/>or vSphere Replication ==> A2
  SRM1 <--> SRM2
```

**Deep dive:** [[srm-deep-dive|SRM in depth: architecture, recovery plans, test vs planned migration vs DR, what goes wrong]].

## Key concepts

| Concept | Meaning |
|---|---|
| **Protection group** | A set of VMs replicated and failed over together (often per datastore/consistency group) |
| **Recovery plan** | The runbook: protection groups, **priority groups 1–5** for start order, dependencies, IP customisation, scripts, prompts |
| **Test recovery** | Brings VMs up in an **isolated test network** from a snapshot, without stopping production or replication |
| **Planned migration** | Graceful move with final sync; no data loss |
| **Disaster recovery** | Unplanned failover when the protected site is gone |
| **Reprotect** | Reverses replication direction after failover, ready for failback |

::: remember The SRM lifecycle
**Protect → Test → Recover → Reprotect → Failback.** Test is non-disruptive, which is why SRM made regular DR testing realistic.
:::

## Why it matters for my DR work

A full DR test like my [[project-bcp-chargeback|17-hour exercise]] needs a repeatable order of recovery: infrastructure services (DNS, AD) first, then databases, then applications, then validation. SRM recovery plans encode that order. For Oracle-based ERP, database recovery usually runs through [[oracle-data-guard|Data Guard]] instead, with SRM or scripts handling the VM tier.

::: gap Interview the copy of me
- Which systems were protected with SRM, and with which replication (SnapMirror SRA or vSphere Replication)?
- How long did a test recovery take, and how often did we test?
- What broke during a test that taught me something?
:::

```flashcards
Does SRM replicate data? | No. It orchestrates; replication is array-based (via SRA) or vSphere Replication.
What is a priority group? | Start-order tier (1–5) in a recovery plan.
Why can SRM tests run during the day? | Test recovery uses an isolated network and snapshots, so production keeps running.
What does reprotect do? | Reverses replication so the original site becomes the recovery site, ready for failback.
SRM's new name under Broadcom? | VMware Live Site Recovery.
```

## References

- VMware Live Site Recovery / Site Recovery Manager documentation: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/live-recovery.html)
- NetApp Storage Replication Adapter for SRM: [docs.netapp.com](https://docs.netapp.com/us-en/ontap-tools-vmware-vsphere/index.html)
