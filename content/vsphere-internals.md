---
title: VMware deep dive 1: how vSphere works inside
group: infra
summary: What really happens inside an ESXi host: how processors are shared, how memory is taken back, the road from a virtual disk to the array, how HA decides that a host is dead, and why vMotion works. With calculations you can repeat.
order: 1.1
tags: vmware, vsphere, esxi, cpu scheduler, cpu ready, co-stop, numa, tps, ballooning, memory compression, swap, vmfs, psa, nmp, round robin, queue depth, vaai, vds, nioc, ha, fdm, isolation, admission control, drs, vmotion
links: vmware-vsphere, vsphere-design-operations, vmware-srm, srm-deep-dive, vmware-interview, storage-fundamentals, san-fibre-channel, capacity-planning, linux-performance
---

*Part 1 of the [[vmware-vsphere|VMware chapter]]. Next: [[vsphere-design-operations|design, sizing and troubleshooting]].*

Most vSphere advice comes as rules: small machines, no memory overcommitment for databases, do not switch off admission control. Each rule is the shadow of a mechanism. When you know the mechanism, you can also tell when the rule does *not* apply.

I worked with vSphere as project manager and technical lead for a platform of 1,200 virtual machines ([[project-nonerp-platform]]). The explanations below come from VMware's documentation, and the example numbers are invented.

## 1. Processors: waiting is invisible from inside

The ESXi scheduler places **virtual CPUs** on **physical cores**. A virtual CPU is always in one of a few states:

| State | Meaning | `esxtop` |
|---|---|---|
| **Run** | Working on a core | `%RUN` |
| **Ready** | Has work, but no core is free | `%RDY` |
| **Co-stop** | Paused, because its sisters have fallen behind | `%CSTP` |
| **Wait** | Idle, or waiting for disk or network | `%WAIT` |

**Ready** is the state to watch. The guest operating system cannot see it. From inside, the machine is just slow, while its own CPU meter may show 60%.

### Convert the number correctly

vCenter shows ready time in milliseconds, summed over all virtual CPUs. The real-time chart covers 20 seconds:

> ready % per virtual CPU = milliseconds ÷ 20,000 ÷ number of virtual CPUs × 100

A machine with 4 virtual CPUs shows 4,000 ms. That is 20% for the whole machine and **5% for each virtual CPU**. The same 4,000 ms on the *daily* chart, where each point covers 300 seconds, is only 0.3%. Many false alarms begin with the wrong interval.

**Why oversized machines suffer.** A machine with 8 virtual CPUs needs its CPUs to advance at about the same speed. ESXi does not demand that all eight start together (this is called *relaxed co-scheduling*), but a leader that runs too far ahead is stopped. On a busy host, eight are harder to place than two. Reducing an oversized machine often makes it *faster*.

## 2. Memory: how a host takes back what it promised

A host may promise more memory than it owns. When it runs short, it takes memory back, beginning with the gentlest method:

| Method | How it works | Pain |
|---|---|---|
| **Page sharing** | Identical pages are stored once. Between different machines this has been off by default for security reasons since 2014 | None |
| **Ballooning** | A driver inside the guest asks for memory, and the guest gives up what it needs least | Low to medium |
| **Compression** | Pages are compressed and kept in memory | Medium |
| **Host swapping** | Pages are written to disk, chosen *without* knowing what matters to the guest | Severe |

The balloon looks strange, but it is clever. The host does not know which pages are important. The guest does. So the host lets the guest choose. If VMware Tools is missing, this step disappears, and the host goes faster to the painful ones.

**Reservations** guarantee physical memory. Databases need them, because a database cache on swap is worse than no cache at all. If you reserve everything for everyone, however, you have bought one physical server per workload again.

vSphere 9 adds **memory tiering**, which uses a local NVMe drive as a second, slower memory. It suits machines with much memory that is rarely touched, and it is a different thing from swapping, because the host decides by observing how pages are used.

### NUMA

A server with two sockets has two memory areas. Each socket reaches its own memory quickly, and the other one more slowly. ESXi tries to keep a machine within one area. With 2 × 32 cores and 1 TB, one area has 32 cores and 512 GB. A machine with 24 virtual CPUs and 600 GB does not fit, because of its *memory*. It works, but part of its memory is distant. Check both numbers before you approve a large machine.

## 3. Storage: a road with several queues

```mermaid
flowchart LR
  G[Guest<br/>queue 64] --> K[VMkernel<br/>queue per device]
  K --> P[Path choice<br/>round robin]
  P --> H[Adapter] --> F[Network or fabric] --> A[(Array)]
```

Every arrow has a queue. Latency appears at the first one that is full. `esxtop` divides the time:

| Value | Where the time was spent |
|---|---|
| **DAVG** | Outside the host: fabric and array |
| **KAVG** | Inside the hypervisor. Should be close to zero |
| **GAVG** | What the guest feels: the sum |

Little's law gives the limit. One virtual disk with a queue of 64 and a latency of 1 ms can deliver at most 64 ÷ 0.001 = **64,000 operations per second**. At 5 ms, it is 12,800. If a database needs more, spread it over several disks and controllers, or increase the queue. The paravirtual adapter (**PVSCSI**) has 64 per disk and 254 for each adapter by default, and can be raised to 254 and 1,024.

**VMFS** is a file system that many hosts open at once. Locks exist for each file, so only one host runs a given machine. This shared access is the foundation for vMotion and HA.

**Path choice.** Round robin sends 1,000 operations down one path before it changes. Some array vendors recommend changing after every operation. Follow the vendor's document for *your* array ([[san-fibre-channel]]).

**Array offloads** (VAAI) ask the array to copy or clear blocks itself. A clone of 100 GB then crosses the network as a few commands and not as 100 GB of data, twice.

## 4. Network

A **standard switch** is configured on each host. A **distributed switch** is configured once for all, which removes the classic fault "vMotion works to every host but one". Traffic types such as management, vMotion, storage and machines are separated by VLAN.

For combining network cards, the default method assigns each virtual machine to one card. One machine therefore never gets more than one card's speed, but the switch needs no special configuration. *IP hash* can spread one machine over several cards, and requires a matching configuration on the physical switch. If only one side is changed, connections fail in confusing ways.

## 5. HA: how to be sure that someone is dead

On each host runs a small agent. One of them is elected **primary**. It needs to tell three situations apart, because the wrong conclusion would start a machine twice.

```mermaid
flowchart TD
  L[No network heartbeat<br/>from a host] --> D{Still writing to the<br/>heartbeat datastores?}
  D -- no --> X[Host is dead<br/>restart its machines]
  D -- yes --> I{Can the host reach its<br/>isolation address?}
  I -- no --> S[Isolated<br/>host applies its<br/>isolation response]
  I -- yes --> P[Partitioned<br/>two groups, each with<br/>its own primary]
```

The **isolation response** is a real design decision:

| Choice | Good when | Danger |
|---|---|---|
| **Leave running** | Management network and machine network are separate | Users may be cut off while the machine lives on |
| **Power off or shut down** | Loss of management means loss of storage or users too | An error in the management network stops healthy machines |

The isolation address is the default gateway, unless you set others. If that router is replaced one evening, a whole cluster may believe that it is alone. Add a second address.

File locks are the last protection. Two hosts cannot run the same machine from the same disk file.

### What admission control really counts

This surprises experienced people. The percentage method counts **reservations**, and not actual use. A machine without reservations counts as 32 MHz of processor and only its small memory overhead. A cluster without any reservations can therefore pass the check, although real demand would never fit on the remaining hosts. Machines would restart and then run terribly.

The setting *Performance degradation VMs tolerate* closes the gap. DRS checks whether the machines would still receive the same resources after one host fails. The default of 100% means that it never warns. Set it lower, for example to 25%. It only **warns**, and does not block.

## 6. vMotion: copying something that keeps changing

vMotion copies memory while the machine continues to write. Then it copies the pages that changed, then those that changed during *that* copy, and so on.

Take 64 GB of memory, a network that carries 1.1 GB per second, and a machine that changes 0.2 GB per second:

| Round | To copy | Time | Changed meanwhile |
|---|---|---|---|
| 1 | 64 GB | 58 s | 11.6 GB |
| 2 | 11.6 GB | 10.6 s | 2.1 GB |
| 3 | 2.1 GB | 1.9 s | 0.4 GB |
| 4 | 0.4 GB | 0.35 s | 0.07 GB |
| Switch | 0.07 GB | about 0.06 s | Machine is paused |

In total about 71 seconds, and a pause that nobody notices. Now let the machine change 1.2 GB per second. Each round leaves *more* than the one before, and the copy never finishes. ESXi then slows the machine down on purpose until it converges. So for large, busy databases: a faster vMotion network, or a quieter hour.

**DRS** uses vMotion to give each machine what it is entitled to. It balances *machine satisfaction* and not equal graphs, so hosts with 50% and 70% load can be perfectly fine.

::: remember Four questions behind every rule
**Who waits?** (ready time) · **Who chooses what to give up?** (balloon or swap) · **Which queue is full?** (DAVG or KAVG) · **How do we know that it is dead?** (heartbeats)
:::

```flashcards
4,000 ms ready on the 20-second chart, 4 virtual CPUs: percent per virtual CPU? | 5%.
Why is ballooning better than host swapping? | The guest chooses which memory it needs least.
A queue of 64 at 1 ms latency: maximum operations per second? | 64,000.
High KAVG or high DAVG: which one points to the array? | DAVG.
What does percentage-based admission control count? | Reservations, not real use.
What does HA use besides the network to judge a host? | Heartbeats on shared datastores.
When does vMotion not converge by itself? | When memory changes faster than the network can copy it.
Why add a second isolation address? | If the default gateway disappears, healthy hosts may think they are isolated.
```

## References

- VMware, *vSphere Availability: admission control by percentage*: [docs.vmware.com](https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-availability/GUID-FAFEFEFF-56F7-4CDF-A682-FC3C62A29A95.html)
- Epping, D. (April 2026), *Performance degradation VMs tolerate*: [yellow-bricks.com](https://www.yellow-bricks.com/2026/04/08/vsphere-ha-setting-performance-degradation-vms-tolerate/)
- Broadcom KB 387750, *Understanding CPU ready values*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/387750/understanding-the-cpu-ready-values-in-th.html)
- Broadcom KB 322784, *Host isolation response types*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/322784/vmware-vsphere-high-availability-host-is.html)
- Broadcom KB 343323, *Large-scale workloads with intensive I/O (PVSCSI)*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/343323/largescale-workloads-with-intensive-io-p.html)
- Waldspurger, C. (2002), *Memory Resource Management in VMware ESX Server*, OSDI: [usenix.org](https://www.usenix.org/conference/osdi-02/memory-resource-management-vmware-esx-server)
- VMware, *vSphere 9 FAQ* (memory tiering): [vmware.com](https://www.vmware.com/docs/vsphere9-faq)
