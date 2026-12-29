---
title: VMware vSphere: the virtualisation core
group: infra
summary: The virtualisation platform behind my largest non-ERP project. What each feature really does when something fails, how to size a cluster, the settings that cause trouble, and where the product stands now.
order: 1
tags: vmware, vsphere, esxi, vcenter, ha, drs, vmotion, cluster, broadcom, vcf
links: vsphere-internals, vsphere-design-operations, srm-deep-dive, vmware-interview, vmware-broadcom-changes, project-nonerp-platform, era-infra-engineer, vmware-srm, vdi-horizon, vrealize-automation, hpe-blade-fujitsu, netapp-ontap, capacity-planning, kubernetes, certifications
---

Virtualisation solved an embarrassing problem: servers that cost a great deal and were busy 5% of the time. vSphere put many of them on one machine and then, more importantly, made it possible to **move them while they run**.

I was project manager and technical lead for the platform with **1,200 virtual machines on 192 HPE blade servers and 2 PB of NetApp storage** ([[project-nonerp-platform]]), and later designed a private cloud on VMware ([[project-itsm-private-cloud]]). I took the vSphere Fast Track and Horizon courses in 2018 and passed the vSphere 6.7 Foundations exam in 2019.

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[vsphere-internals|How it works inside]] | CPU scheduling, memory, storage path, HA and vMotion |
| 2 | [[vsphere-design-operations|Design and troubleshooting]] | Sizing, cluster choices, patching, `esxtop` |
| 3 | [[srm-deep-dive|Site recovery in depth]] | Recovery plans, tests, returning home |
| 4 | [[vmware-interview|Questions and answers]] | Ten questions |
| Related | [[vmware-broadcom-changes|VMware after Broadcom]] | Licences, dates and options |

## Who does what

```mermaid
flowchart TB
  V[vCenter<br/>management] --> H1[ESXi host 1]
  V --> H2[ESXi host 2]
  V --> H3[ESXi host 3]
  H1 --- S[(Shared storage)]
  H2 --- S
  H3 --- S
  H1 --> A[VMs]
  H2 --> B[VMs]
  H3 --> C[Room for failure]
```

**ESXi** is the hypervisor on each server. **vCenter** manages all of them. If vCenter stops, the machines keep running and HA still restarts them after a host failure. You lose management, balancing and the ability to move machines.

| Feature | What happens | Interruption |
|---|---|---|
| **vMotion** | A *running* machine moves to another host | None that users notice |
| **HA** | Machines from a *dead* host start again elsewhere | A few minutes, like a restart after a power cut |
| **DRS** | Uses vMotion to balance the load | None |
| **Fault Tolerance** | A second copy runs in step | None, but limited to small machines |
| **Storage vMotion** | Disks move while the machine runs | None |

::: remember Moves, Restarts, Balances, Twins
v**M**otion **moves**, HA **restarts**, DRS **balances**, FT **twins**. After a host failure the answer is always *restart*. A dead host cannot hand anything over.
:::

HA does not make an application highly available. It repeats the start of a machine. If the application cannot tolerate that, it needs its own cluster ([[windows-clustering-hybrid-identity]]).

## Sizing a cluster, with numbers

Two hundred machines with 4 virtual CPUs and 16 GB each. Hosts have 64 cores and 1 TB of memory.

| Resource | Needed | Per host, usable | Hosts |
|---|---|---|---|
| Memory | 200 × 16 = 3,200 GB | 1,024 × 85% = 870 GB | 3.7 → **4** |
| CPU | 800 virtual, at 4 for each core | 64 × 4 = 256 | 3.1 → 4 |
| One host may fail | | | + 1 = **5** |

Memory usually decides, because it is hard to share safely, while CPUs can be shared well. The ratio of 4:1 is a cautious start for general servers. Databases deserve far less sharing. Measure **CPU ready time** after the move. It shows how long machines waited for a processor, and it is the honest judge of your ratio.

**Admission control** reserves the spare host. With five hosts, that is 20% of capacity. Someone will ask you to use this "empty" fifth. If you agree, HA has nowhere to restart machines on the day it matters.

## Choices that matter later

- **Smaller is faster.** A machine with 16 virtual CPUs that needs 4 waits longer to be scheduled and disturbs others. Start small and grow with evidence.
- **Rules for pairs.** Tell DRS to keep two domain controllers or two web servers on different hosts.
- **Separate clusters for licensed databases.** Oracle regards VMware as soft partitioning, so the size of the cluster can decide the licence bill ([[oracle-licensing]]).
- **Snapshots are for hours.** They grow, slow the machine down, and may fill the datastore. Delete them after the change.
- **Protect vCenter and the hosts.** Attackers who reach the hypervisor can encrypt every machine at once. Use separate administrator accounts, strong sign-in and a management network ([[zero-trust-security]]).

## When a machine is slow

| Check | Points to |
|---|---|
| CPU ready above about 5% per virtual CPU | Too many virtual CPUs, or a crowded host |
| Ballooning or swapping | Too little memory on the host |
| Datastore latency above about 20 ms on old storage, or a few ms on flash | Storage or its path ([[san-fibre-channel]]) |
| Dropped packets | Network, or a machine short of CPU |
| Nothing unusual | Look inside the machine ([[linux-performance]]) |

These thresholds are common rules of thumb. A comparison with last week is worth more than any fixed limit.

## Where the product stands

Since Broadcom bought VMware in November 2023, vSphere has been sold by subscription and mostly in bundles. General support for **vSphere 8 ends on 11 October 2027**, and vSphere 9 comes only inside the bundles. Many companies are comparing alternatives. The concepts on this page, such as live migration, restart after failure, admission control and scheduling, exist in all of them, so the knowledge moves with you ([[vmware-broadcom-changes]]).

```flashcards
A host dies. Which feature brings its machines back? | HA, by restarting them. vMotion needs a living source.
What stops working when vCenter is down? | Management, DRS and starting vMotion. Machines keep running and HA still works.
200 machines of 16 GB on hosts with 870 GB usable: how many hosts? | Four, plus one for failure.
Which resource usually limits a cluster? | Memory, because it is harder to share safely than CPU.
What does CPU ready time measure? | How long a machine wanted to run but waited for a physical processor.
Why not use the spare capacity? | HA then has nowhere to restart machines after a failure.
How long should a snapshot live? | Hours, or at most a few days.
```

## References

- Broadcom, *vSphere documentation*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Broadcom KB 459135, *End of general support for vSphere 8.0*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/459135/end-of-general-support-for-vsphere-80.html)
- Epping, D., Denneman, F., *vSphere Clustering Deep Dive* and blog: [yellow-bricks.com](https://www.yellow-bricks.com/)
- Clark, C. et al. (2005). *Live Migration of Virtual Machines.* USENIX NSDI: [usenix.org](https://www.usenix.org/conference/nsdi-05/live-migration-virtual-machines)
