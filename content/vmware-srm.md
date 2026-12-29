---
title: VMware Site Recovery Manager (SRM)
group: infra
summary: Site Recovery Manager in one read: what it does and doesn't do, a recovery plan with a clock, the difference between its three buttons, and the new product names and end of the standalone appliances.
order: 2
tags: vmware, srm, live site recovery, disaster recovery, replication, recovery plan, failover, failback
links: srm-deep-dive, vmware-vsphere, project-nonerp-platform, project-bcp-chargeback, bcp-dr-fundamentals, netapp-ontap
---

**VMware SRM** is one of the tools I worked with. It answers a question that every recovery document avoids: *who will press what, in which order, at four in the morning?* A document describes a recovery. SRM **performs** one, the same way each time.

The full chapter is [[srm-deep-dive]]. This page is the short version.

## What it does, and what it doesn't

SRM **orchestrates**. It doesn't copy data. Copying is done by the storage array (through an adapter from the storage vendor) or by vSphere Replication. That division explains most confusion: *how much data you lose* depends on replication, and *how long you are down* depends on the plan.

```mermaid
flowchart LR
  subgraph P[Protected site]
    V1[vCenter + SRM] --- S1[(Storage)]
  end
  subgraph R[Recovery site]
    V2[vCenter + SRM] --- S2[(Storage)]
    V2 --- PH[Placeholder VMs<br/>waiting]
  end
  V1 <-->|paired| V2
  S1 ==>|replication| S2
```

## Three buttons

| Button | When | Data loss | If a step fails |
|---|---|---|---|
| **Test** | Any day at noon | None; production isn't touched | Repair and test again |
| **Planned migration** | The site is healthy, and you want to move | None: machines stop and the last changes are copied | It **stops**, so nothing is lost |
| **Disaster recovery** | The site is gone | Whatever wasn't copied yet | It **continues**, since waiting is worse |

A test starts copies in an **isolated network**, from snapshots, while replication continues. Nobody notices. That is SRM's best gift, because recovery that can be tested at noon is recovery that gets tested.

Afterwards, **reprotect** turns the replication round, so that you can go back the same way.

## A plan with a clock

*Illustrative numbers.* 150 virtual machines, and a target of four hours.

| Priority | What starts | Minutes |
|---|---|---|
| – | Storage made writable, hosts rescan | 20 |
| 1 | Directory, DNS | 10 |
| 2 | Databases | 25 |
| 3 | Application servers | 30 |
| 4 | Web, interfaces | 15 |
| 5 | Everything else | 40 |
| – | Checks by technicians and users | 60 |
| **Total** | | **200, or 3 h 20 min** |

The margin is 40 minutes, and the **decision** to declare a disaster must fit inside it. That is why the most valuable improvement is often a phone list and a clear mandate, not faster storage.

## What a green test doesn't prove

- **The isolated network is kind.** Partners, banks and mail aren't there. Test those connections separately.
- **Addresses.** If machines receive new addresses, look for old ones written into configuration files.
- **New machines.** A VM created last week may not be in any plan. Compare the lists each month.
- **People.** The one who wrote the plan shouldn't be the one who runs the test.

For Oracle databases, Data Guard usually does the database part, and the plan waits for it ([[oracle-data-guard]]). Business users complete the picture, as in our [[project-bcp-chargeback|17-hour test]].

## What it is called now

The names changed quickly. **Site Recovery Manager** became **VMware Live Site Recovery**, within **VMware Live Recovery**. With version 9.1 it is **VCF Protection and Recovery**: one appliance that joins SRM and vSphere Replication. The standalone appliances are **deprecated** there, and they can't be upgraded in place. Broadcom's usual path goes [through version 9.0.4 first](https://knowledge.broadcom.com/external/article/444864/vcf-protection-and-recovery-91-transitio.html).

vSphere Replication changed too. The *enhanced* mode sends data directly between hosts and can reach a recovery point of **one minute**, or five with older SRM licences. It is the only supported mode [after 9.0.2.2](https://blogs.vmware.com/cloud-foundation/2025/07/08/protecting-vmware-cloud-foundation-9-upgrade-to-enhanced-vsphere-replication/), and needs port 32032 open between hosts. Plan this **before** a vCenter upgrade, or replication will stop with it ([[vmware-broadcom-changes]]).

::: remember Replication sets the loss, the plan sets the time
**RPO** comes from the copy. **RTO** comes from the order, the people and the practice.
:::

::: gap Interview the copy of me
- Which systems were protected with SRM, and with which replication (SnapMirror SRA or vSphere Replication)?
- How long did a test recovery take, and how often did we test?
- What broke during a test that taught me something?
:::

```flashcards
Does SRM copy data? | No. The array or vSphere Replication does.
Planned migration versus disaster recovery when a step fails? | Migration stops to protect data; disaster recovery continues.
Why can you test at noon? | Copies start in an isolated network from snapshots.
What does reprotect do? | Reverses replication so you can return.
Lowest recovery point with enhanced vSphere Replication? | One minute; five with older SRM licences.
SRM's name in version 9.1? | VCF Protection and Recovery, a single appliance.
```

## References

- Broadcom, *VCF Protection and Recovery 9.1: transition from standalone SRM and VR*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/444864/vcf-protection-and-recovery-91-transitio.html)
- VMware (2025), *Upgrade to Enhanced vSphere Replication*: [blogs.vmware.com](https://blogs.vmware.com/cloud-foundation/2025/07/08/protecting-vmware-cloud-foundation-9-upgrade-to-enhanced-vsphere-replication/)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
