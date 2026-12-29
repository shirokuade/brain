---
title: VMware deep dive 3: Site Recovery Manager in depth
group: infra
summary: Site Recovery Manager as an engineer sees it: the parts and their limits, how to group machines, a plan calculated minute by minute, address changes, tests that tell the truth, the way back, and the habits that keep a plan alive.
order: 1.3
tags: srm, site recovery manager, live site recovery, vsphere replication, array-based replication, sra, snapmirror, protection group, recovery plan, priority group, ip customization, test recovery, planned migration, reprotect, failback, rpo, rto
links: vmware-srm, vmware-vsphere, vsphere-internals, vsphere-design-operations, vmware-interview, netapp-ontap, bcp-dr-fundamentals, project-bcp-chargeback, data-center-migration-playbook
---

*Part 3 of the [[vmware-vsphere|VMware chapter]]. Previous: [[vsphere-design-operations|design and troubleshooting]]. Next: [[vmware-interview|questions and answers]]. Short version: [[vmware-srm]].*

SRM is one of the tools that I worked with. My CV also confirms a 17-hour recovery test with business users ([[project-bcp-chargeback]]), but it does not say which tool controlled which part, so that is a question below. The design advice here is general practice.

::: gap Interview the copy of me
- Array-based (SnapMirror + SRA) or vSphere Replication? How many protection groups and plans?
- Stretched networks or re-IP?
- What did the first test recovery reveal?
:::

## 1. The parts

```mermaid
flowchart LR
  subgraph A[Protected site]
    VA[vCenter] --- SA[SRM]
    VMA[Virtual machines] --> DA[(Storage)]
  end
  subgraph B[Recovery site]
    VB[vCenter] --- SB[SRM]
    PH[Placeholders] -.-> DB[(Storage)]
  end
  SA <-->|site pair| SB
  DA -->|replication| DB
```

- **Both sites have their own vCenter and SRM.** The recovery site must be able to work when the other one is silent.
- **Placeholders** are empty entries at the recovery site. They hold the place, folder, network and resource pool of each protected machine.
- **Mappings** translate networks, folders and resource pools from one site to the other. Most "strange" failures are a missing mapping.

### Two ways to copy

| | By the array | vSphere Replication |
|---|---|---|
| Unit | A whole datastore or a group of them | One machine |
| Needs | Compatible arrays and the vendor's adapter (SRA) | Only vSphere |
| Smallest data loss | Set by the array, down to zero with synchronous copy | 1 minute with the enhanced mode, 5 minutes in older ones |
| Fits | Large estates, consistent groups | Mixed storage, a few machines |
| Watch | *Everything* on the datastore is copied and must be protected | New machines need to be added one by one |

### Limits worth knowing

For Live Site Recovery, VMware documents a maximum of 5,000 protected machines for a pair, 1,500 machines in one protection group, 500 protection groups, 250 recovery plans and **10 plans running at the same time**. The limits count both directions together. A design with one plan for each of 40 applications is legal, but in a real disaster only ten would start at once.

## 2. Groups follow the storage, plans follow the business

A **protection group** is the smallest thing that can fail over. With array replication, it is all machines on certain datastores. So the *placement of machines on datastores* decides your recovery options. If payroll and a test server share a datastore, they move together.

A **recovery plan** contains one or more groups. A group may be part of several plans. That gives a useful pattern:

| Plan | Contains | For |
|---|---|---|
| ERP | ERP group | Loss of one system |
| Tier 1 | All tier 1 groups | Partial disaster |
| Whole site | All groups | Fire |

Within a plan, there are **five priority groups**. Priority 1 must be ready before priority 2 starts. **Dependencies** order machines *inside* one priority. "Ready" means that VMware Tools answers, within a time limit, and not that the application works. Add a script or a manual stop where the difference matters.

## 3. A plan calculated in minutes

An invented plan for 150 machines, at most 20 starting at the same time and 4 minutes for each start:

| Step | Calculation | Minutes |
|---|---|---|
| Storage switched to writable, rescan | Measured in tests | 15 |
| Priority 1: directory and names, 4 machines | 1 round × 4 | 4 |
| Priority 2: databases, 16 machines | 1 round × 4, + 15 for recovery | 19 |
| **Manual stop:** administrator confirms databases | | 10 |
| Priority 3: applications, 70 machines | 4 rounds × 4 | 16 |
| Priority 4: web and interfaces, 60 machines | 3 rounds × 4 | 12 |
| Address changes | About 2 extra minutes for each of 7 rounds | 14 |
| Checks | | 30 |
| **Total** | | **120** |

If the target is 4 hours, two hours remain for discovery and decision. The table also shows where improvement is possible. Faster machine starts would save a few minutes. A script that checks the databases would save almost ten.

## 4. New addresses, or the same ones?

| | Keep addresses (stretched network) | Change addresses |
|---|---|---|
| Applications | Notice nothing | May contain old addresses |
| Network team | Must stretch or move networks, with a risk of spreading faults | Clean separation |
| Names (DNS) | No change | Must be updated, and clients forget slowly |
| Partial failover | Difficult: where is the gateway? | Easy |

SRM can change the address of each machine, or translate a whole subnet by rule, for example `10.1.20.x` to `10.2.20.x`. Rules are better, because new machines are included automatically.

Look for addresses in configuration files *before* the first test. A simple search over all servers for `10.1.` costs one afternoon and saves several test nights.

## 5. Four operations

| Operation | Data loss | Errors at the old site |
|---|---|---|
| **Test** | None, production continues | Not relevant |
| **Planned migration** | None: machines are shut down and the last changes copied | **Stops** |
| **Disaster recovery** | Up to the last copy | **Continues** |
| **Reprotect** | None: turns the replication round | Requires both sites |

**The way back** is reprotect, then a planned migration in the other direction, then reprotect again. Three steps, not one. After a real disaster, the old site may first need new storage and a complete copy. At 100 MB per second, 100 TB takes about **11.6 days**. Plan to live at the recovery site for some weeks.

## 6. Tests that tell the truth

A test starts copies in a closed network. It is safe, and too friendly. To make it honest:

1. Put a **copy of the domain controller** and name server into the closed network. Without them, nothing can sign in. Never let this copy reach the real network.
2. Let an **application owner** sign in and do something real.
3. Let somebody **other than the author** run the plan.
4. **Write down the time** for each step, and compare with the last test.
5. Clean up, and store the report that SRM creates as evidence.

Connections to partners, licences and mail are not covered. They need the larger test in [[dr-test-playbook]].

## 7. Why plans become old

| What happens | Habit that prevents it |
|---|---|
| A machine is created, and nobody protects it | Weekly list of machines without protection. Protection is part of the order form |
| A machine is moved to an unreplicated datastore | Same list, plus an alarm |
| A disk is added on another datastore | Check that all disks of a machine belong to the group |
| A network gets a new number | A test after each network change |
| The recovery site fills up | A review every quarter |
| vCenter is upgraded, and replication stops | Read the compatibility list first ([[vmware-srm]]) |
| The plan needs a person who has left | Rotate who runs the test |

## 8. Where SRM is the wrong tool

- **Oracle and other databases with their own replication.** Data Guard checks each block and opens in minutes. Let SRM start what is around it ([[oracle-data-guard]]).
- **SPARC and other physical systems.** SRM knows only virtual machines ([[sap-ha-dr]]).
- **Ransomware.** Replication brings the damage along ([[dr-patterns-ransomware]]).
- **Applications already active at both sites.** They need load balancing and not recovery.

::: remember Placement, order, address, people
**Placement** on datastores decides what moves together. **Order** decides when it works. **Addresses** decide whether others find it. **People** decide when it starts.
:::

```flashcards
What decides which machines move together with array replication? | Which datastores they are placed on.
How many recovery plans can run at once? | 10, according to VMware's limits.
What does "ready" mean between priority groups? | VMware Tools answers. It doesn't prove that the application works.
Steps for returning home? | Reprotect, planned migration back, reprotect again.
What happens on an error: planned migration or disaster recovery? | Planned migration stops, disaster recovery continues.
100 TB at 100 MB per second: how long? | About 11.6 days.
Why place a copy of the domain controller in the test network? | Without it, nothing can sign in and the test proves little.
Why prefer subnet rules to addresses per machine? | New machines are included automatically.
```

## References

- VMware, *Live Site Recovery: operational limits*: [docs.vmware.com](https://docs.vmware.com/en/VMware-Live-Recovery/services/vmware-live-site-recovery/GUID-3AD7D565-8A27-450C-8493-7B53F995BB14.html)
- VMware, *Site Recovery Manager technical overview*: [vmware.com](https://vmware.com/docs/site-recovery-manager-technical-overview)
- Broadcom KB 444864, *Transition to VCF Protection and Recovery 9.1*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/444864/vcf-protection-and-recovery-91-transitio.html)
- NetApp, *How SnapMirror supports disaster recovery and data transfer*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/concepts/snapmirror-disaster-recovery-data-transfer-concept.html)
