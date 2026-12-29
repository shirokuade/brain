---
title: VMware vSphere: the virtualisation core
group: infra
summary: Chapter hub and quick recall. ESXi, vCenter, HA, DRS, vMotion and how a production cluster is designed. The platform under almost everything I built from 2014 to 2023.
order: 1
tags: vmware, vsphere, esxi, vcenter, ha, drs, vmotion, cluster, broadcom, vcf
links: vsphere-internals, vsphere-design-operations, srm-deep-dive, vmware-interview, vmware-broadcom-changes, project-nonerp-platform, era-infra-engineer, vmware-srm, vdi-horizon, vrealize-automation, hpe-blade-fujitsu, netapp-ontap, capacity-planning, kubernetes, certifications
---

**vSphere** is VMware's server-virtualisation suite: the **ESXi** hypervisor on each physical host, managed centrally by **vCenter Server**. I administered it from 2014, designed clusters for the [[project-nonerp-platform|1,200-VM platform]], passed the **VMware vSphere 6.7 Foundations exam (2019)**, and completed official VMware training (vSphere Fast Track 6.5, Horizon 7 Install, Configure, Manage; both 2018).

## This chapter

This page is the quick-recall summary. The deep dives:

| Part | What you'll learn |
|---|---|
| 1. [[vsphere-internals|How vSphere works inside]] | CPU scheduler and ready time, memory reclamation and NUMA, storage stack and queues, HA/DRS/vMotion mechanics |
| 2. [[vsphere-design-operations|Design, sizing and troubleshooting]] | Worked sizing for 1,200 VMs, cluster choices, admission control math, lifecycle, VADP backup, esxtop method and thresholds |
| 3. [[srm-deep-dive|Site Recovery Manager in depth]] | Replication options, protection groups, recovery plans, test vs planned vs DR, reprotect, what goes wrong |
| 4. [[vmware-interview|Interview questions]] | Ten questions with model answers |
| Related: [[vmware-broadcom-changes|VMware after Broadcom]] | Licensing changes and exit options |

## The building blocks

```mermaid
flowchart TB
  VC[vCenter Server<br/>inventory, templates, permissions,<br/>HA/DRS config, vMotion] --> CL1
  VC --> CL2
  subgraph CL1[Cluster A: general purpose]
    H1[ESXi host] --- H2[ESXi host] --- H3[ESXi host] --- H4[ESXi spare N+1]
  end
  subgraph CL2[Cluster B: licensed DB]
    H5[ESXi host] --- H6[ESXi host] --- H7[ESXi spare]
  end
  CL1 --- DS[(Shared datastores<br/>NFS / VMFS on FC or iSCSI)]
  CL2 --- DS
  CL1 --- NET[Distributed switch<br/>port groups / VLANs]
```

| Feature | What it does | Remember it as |
|---|---|---|
| **vMotion** | Live-migrates a running VM to another host with no downtime | *Move* |
| **Storage vMotion** | Live-migrates a VM's disks to another datastore | *Move the disks* |
| **HA** (High Availability) | Restarts VMs on surviving hosts when a host fails (minutes of downtime) | *Restart* |
| **FT** (Fault Tolerance) | Keeps a shadow VM in lock-step for zero downtime (limited vCPU) | *Twin* |
| **DRS** | Balances load across hosts using vMotion; affinity/anti-affinity rules | *Balance* |
| **Distributed switch** | One virtual switch config for the whole cluster | *One network* |
| **Templates / content library** | Standard VM images | *Copy* |

::: remember M-R-T-B
**vMotion Moves, HA Restarts, FT Twins, DRS Balances.** If an interviewer asks "what happens when a host dies?", the answer is **HA restarts**, not vMotion (a dead host can't migrate anything).
:::

## Designing a production cluster (typical practice)

1. **Admission control**: reserve capacity for host failures (e.g. "tolerate 1 host failure" or a % of resources) so HA can always restart VMs.
2. **Anti-affinity rules** for redundant pairs (two domain controllers, two app nodes) so one host failure doesn't take both.
3. **Separate clusters** where licensing depends on physical cores (Oracle, SQL Server, Windows Datacenter).
4. **Networking**: separate VLANs/port groups for management, vMotion, storage and VM traffic; redundant uplinks.
5. **Storage**: multipathing, datastore sizing, and monitoring of latency (not just capacity).
6. **Patching**: rolling host maintenance mode via DRS/vMotion, using vSphere Lifecycle Manager.

## Industry context: VMware after Broadcom

Broadcom completed its acquisition of VMware in **November 2023**, moved products to **subscription licensing** and bundled them into **VMware Cloud Foundation (VCF)** and **vSphere Foundation**. Many enterprises reassessed their virtualisation strategy afterwards (alternatives: Nutanix, Microsoft Hyper-V/Azure Local, Red Hat OpenShift Virtualization, public cloud). Being able to discuss that trade-off is a strong interview signal for infrastructure roles in 2026.

::: tip Interview angle
"I know vSphere deeply and I've watched the licensing change. The question I'd ask is which workloads really need a hypervisor, which can move to containers, and which belong in public cloud." That links to [[kubernetes]] and [[azure-architecture]].
:::

```flashcards
What restarts VMs after a host failure? | vSphere HA. vMotion needs a running source host.
What does DRS use to balance load? | vMotion, guided by resource usage and affinity rules.
What is admission control? | HA reserving spare capacity so failed-host VMs can always restart.
Why separate a cluster for Oracle? | Oracle licenses by physical cores the VM could run on; a small dedicated cluster limits licensing.
When did Broadcom complete the VMware acquisition? | November 2023.
```

## References

- VMware vSphere documentation (Broadcom TechDocs): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Broadcom press release on completing the VMware acquisition (22 Nov 2023): [broadcom.com](https://investors.broadcom.com/news-releases/news-release-details/broadcom-completes-acquisition-vmware)
- Epping, D. & Denneman, F. *VMware vSphere Clustering Deepdive* (HA, DRS, storage DRS). [yellow-bricks.com](https://www.yellow-bricks.com/)
