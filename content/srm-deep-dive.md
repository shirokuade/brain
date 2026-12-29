---
title: VMware deep dive 3: Site Recovery Manager in depth
group: infra
summary: How SRM turns replicated VMs into a push-button DR plan. Architecture, array-based vs vSphere Replication, protection groups, recovery plans with priorities and IP changes, test recovery in an isolated network, planned migration vs disaster recovery, reprotect and failback, and the operational habits that make it work.
order: 1.3
tags: srm, site recovery manager, live site recovery, vsphere replication, array-based replication, sra, snapmirror, protection group, recovery plan, priority group, ip customization, test recovery, planned migration, reprotect, failback, rpo, rto
links: vmware-srm, vmware-vsphere, vsphere-internals, vsphere-design-operations, vmware-interview, netapp-ontap, bcp-dr-fundamentals, project-bcp-chargeback, data-center-migration-playbook
---

*Part 3 of the [[vmware-vsphere|VMware chapter]]. Previous: [[vsphere-design-operations|design and troubleshooting]]. Next: [[vmware-interview|interview questions]]. Quick recall: [[vmware-srm]].*

I worked with **VMware SRM** for DR of the virtualised estate, and led a full DR test that met its recovery-time target ([[project-bcp-chargeback]]). SRM is where DR stops being a document and becomes an executable plan.

## 1. Architecture

```mermaid
flowchart LR
  subgraph A["Protected site"]
    VCA[vCenter A] --- SRMA[SRM server A]
    VMS[Protected VMs] --> ARRA[(Array A)]
  end
  subgraph B["Recovery site"]
    VCB[vCenter B] --- SRMB[SRM server B]
    PH[Placeholder VMs] --> ARRB[(Array B)]
  end
  SRMA <-- paired --> SRMB
  ARRA -- array replication via SRA<br/>or vSphere Replication --> ARRB
```

- **One SRM server (appliance) per site**, each paired with its site's vCenter. The pair is configured as a **site pair**.
- **Replication** is separate from orchestration:
  - **Array-based replication** (e.g. NetApp SnapMirror) controlled through the vendor's **Storage Replication Adapter (SRA)**. Replicates whole datastores; scales well; RPO set by the array schedule (or synchronous).
  - **vSphere Replication** (host-based, per VM). No array dependency, choose RPO per VM (minutes to 24 hours), good for smaller sites or mixed storage.
- **Placeholder VMs** at the recovery site reserve the inventory slots that real VMs will occupy at failover.

SRM became **VMware Live Site Recovery**, and in version 9.1 **VCF Protection and Recovery**: one appliance for SRM and vSphere Replication. The standalone appliances are deprecated there and [can't be upgraded in place](https://knowledge.broadcom.com/external/article/444864/vcf-protection-and-recovery-91-transitio.html). The concepts are unchanged ([[vmware-srm]], [[vmware-broadcom-changes]]).

## 2. Protection groups and recovery plans

| Object | What it is |
|---|---|
| **Protection group** | Set of VMs replicated together: for array-based replication, all VMs on a set of replicated datastores; for vSphere Replication, chosen VMs |
| **Recovery plan** | The runbook SRM executes: which protection groups, in what order, with which network mappings, IP changes and scripts |
| **Priority groups (1–5)** | VMs in priority 1 start first (e.g. DNS, AD), then 2 (databases), 3 (applications), and so on |
| **Dependencies** | Within a priority group, VM B waits for VM A |
| **IP customisation** | New IP, gateway and DNS per VM at the recovery site (individually or via subnet mapping rules), unless networks are stretched |
| **Callouts / scripts** | Run commands or pause for a manual step (e.g. "confirm the database is open") |

::: remember Plan order = dependency order
**Infrastructure first** (DNS, AD, DHCP), then **data** (databases), then **apps**, then **front ends**. A recovery plan is a dependency graph written as priority groups.
:::

## 3. The four operations

| Operation | When | What happens |
|---|---|---|
| **Test** | Any time, no impact | Snapshots of replicas are presented at the recovery site and VMs boot in an **isolated test network** ("bubble"); replication continues |
| **Cleanup** | After a test | Test VMs powered off, snapshots discarded, ready for the next test |
| **Planned migration** | Controlled move (maintenance, data-centre migration) | Shuts down protected VMs cleanly, does a **final sync**, recovers at the other site; **stops if any step fails** |
| **Disaster recovery** | Protected site is lost | Recovers with whatever was last replicated; **continues past errors** at the protected site |

After either real operation, **Reprotect** reverses replication direction so the old protected site becomes the recovery site; running the plan again is the **failback**.

## 4. Designing a recovery plan (typical practice)

1. **Tier applications** by RTO/RPO with the business ([[bcp-dr-fundamentals]]): tier 1 recovered in the first hours, tier 3 days later or rebuilt.
2. **Map dependencies**: an application is useless without its database, DNS, AD, and external interfaces.
3. **Decide networking**: stretched VLANs keep IPs (simpler for applications, harder for networking); re-IP needs DNS updates and application configuration checks.
4. **Databases**: protect them with their own replication (Data Guard, SQL AG) where possible, and use SRM priority groups or callouts to wait until the database is open ([[oracle-data-guard]]).
5. **Size the recovery site**: enough capacity to run tier 1 and 2 at least, often by shutting down non-production that normally runs there.
6. **Test quarterly** with SRM's test mode, and run a **real planned migration** at least yearly.

## 5. What goes wrong (and the habit that prevents it)

| Problem | Prevention |
|---|---|
| New VMs created on replicated datastores aren't in any recovery plan | Weekly report of unprotected VMs; make protection part of the provisioning workflow |
| IP customisation wrong after network changes | Re-run test recoveries after every network change |
| Test passes but real DR fails because AD/DNS weren't in the bubble | Include infrastructure VMs (or test copies) in test networks |
| Recovery site capacity quietly consumed by other workloads | Capacity reservation and review |
| Replication lag beyond RPO not noticed | Alerts on replication status and lag |
| Runbook steps outside SRM (firewalls, DNS, partner notifications) forgotten | A DR runbook wrapping SRM, owned and rehearsed by people |

::: tip Interview angle: "How did your DR test meet its RTO?"
Structure the answer as: tiering agreed with the business, a recovery plan built from dependencies, test runs in isolated networks to tune timing, then the real test with measured RTO per tier. ✏️ Add our numbers: how many VMs, duration, the issues found and fixed. The 17-hour full DR test is in [[project-bcp-chargeback]].
:::

::: gap Interview the copy of me
- Array-based (SnapMirror + SRA) or vSphere Replication? How many protection groups and plans?
- Stretched networks or re-IP?
- What did the first test recovery reveal?
:::

```flashcards
Two replication options with SRM? | Array-based replication via SRA, or vSphere Replication.
What is a protection group? | VMs replicated and recovered together.
What are priority groups? | Five start-order tiers within a recovery plan.
Test recovery impact on production? | None: runs on snapshots in an isolated network while replication continues.
Planned migration vs disaster recovery? | Planned migration syncs and stops on errors; DR continues past errors with last replica.
What does Reprotect do? | Reverses replication so you can fail back.
Most common SRM gap in operations? | New VMs not added to protection groups/recovery plans.
```

## References

- Broadcom TechDocs, *VMware Live Recovery / Site Recovery Manager* documentation (installation, administration, recovery plans): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/live-recovery.html)
- NetApp, *ONTAP SnapMirror replication* concepts: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/data-protection/snapmirror-replication-concept.html)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
