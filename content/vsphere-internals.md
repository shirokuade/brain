---
title: VMware deep dive 1: how vSphere works inside
group: infra
summary: The mechanisms behind every vSphere design rule. The CPU scheduler and CPU ready, memory reclamation (TPS, ballooning, compression, swap) and NUMA, the storage stack (VMFS, multipathing, queues, VAAI), virtual networking, and how HA, DRS and vMotion actually work.
order: 1.1
tags: vmware, vsphere, esxi, cpu scheduler, cpu ready, co-stop, numa, tps, ballooning, memory compression, swap, vmfs, psa, nmp, round robin, queue depth, vaai, vds, nioc, ha, fdm, isolation, admission control, drs, vmotion
links: vmware-vsphere, vsphere-design-operations, vmware-srm, srm-deep-dive, vmware-interview, storage-fundamentals, san-fibre-channel, capacity-planning, linux-performance
---

*Part 1 of the [[vmware-vsphere|VMware chapter]]. Next: [[vsphere-design-operations|design, sizing and troubleshooting]].*

I ran and designed vSphere platforms from 2014, up to the [[project-nonerp-platform|1,200-VM non-ERP platform]]. Most vSphere "best practices" are consequences of a handful of internal mechanisms. Learn the mechanisms and the rules stop being a list to memorise.

## 1. CPU: scheduling vCPUs onto cores

ESXi's scheduler maps **virtual CPUs** onto **physical cores** (or hyper-threads). A VM gets CPU time only when the scheduler finds free physical CPUs for its vCPUs.

- **CPU ready** (`%RDY` in esxtop, "Ready" in vCenter) is time a vCPU **wanted to run but had to wait** for a physical CPU. It is the clearest sign of CPU overcommit.
- **Co-stop** (`%CSTP`) appears when a multi-vCPU VM's vCPUs drift too far apart and the scheduler pauses the leading ones to let the others catch up (ESXi uses **relaxed co-scheduling**, so this is much rarer than in early versions).

Consequence: **oversized VMs hurt themselves and their neighbours**. An 8-vCPU VM that needs 2 vCPUs still makes the scheduler find room for 8, which raises ready time. Right-sizing is a performance fix, not just a cost fix.

## 2. Memory: overcommit and reclamation

ESXi can give VMs more configured memory than the host has. When the host runs short, it reclaims memory in increasing order of pain:

| Technique | How | Cost |
|---|---|---|
| **Transparent Page Sharing (TPS)** | Identical memory pages stored once | Little; since 2014 sharing **between** VMs is disabled by default for security (salting), so it mostly works within a VM |
| **Ballooning** | The VMware Tools balloon driver inside the guest asks the guest OS for memory, which the guest frees from its least-useful pages | Guest may page to its own disk |
| **Compression** | Pages compressed in host memory instead of swapped | CPU cost, small latency |
| **Host swapping** | Pages written to the VM's swap file on the datastore | **Severe** latency: avoid |

::: remember Production rule
**Don't overcommit memory for production databases.** Use memory reservations for critical VMs (Oracle SGA, SQL Server buffer pools, SAP) so they never balloon or swap.
:::

**NUMA:** modern servers have several memory nodes, each local to a CPU socket. ESXi tries to keep a VM's vCPUs and memory on one node. A VM with more vCPUs or memory than one NUMA node becomes "wide" and ESXi presents a **virtual NUMA topology** to the guest. Sizing VMs to fit inside a NUMA node, when possible, avoids remote memory access.

## 3. Storage: from VM to LUN

```mermaid
flowchart LR
  VM[Guest OS<br/>vSCSI / PVSCSI] --> VMK[VMkernel storage stack]
  VMK --> PSA[Pluggable Storage Architecture<br/>NMP: SATP + PSP]
  PSA --> HBA[HBA queue]
  HBA --> FAB[FC / iSCSI fabric]
  FAB --> ARR[(Array LUN<br/>VMFS datastore)]
```

- **VMFS** is a clustered file system: many hosts mount the same datastore and lock individual files (VMDKs), which is what makes vMotion and HA possible.
- **Multipathing:** the Native Multipathing Plugin (NMP) uses a **SATP** (array-type plugin, e.g. ALUA) and a **PSP** (path selection policy): Most Recently Used, Fixed, or **Round Robin**, the usual recommendation for active-active and ALUA arrays such as NetApp ([[san-fibre-channel]]).
- **Queues everywhere:** guest queue, VM disk queue, device (LUN) queue, HBA queue, array port queue. Latency appears where a queue overflows. esxtop splits latency into **DAVG** (device/array), **KAVG** (VMkernel, i.e. queuing in the host) and **GAVG** (what the guest sees ≈ DAVG + KAVG).
- **VAAI** (vSphere APIs for Array Integration) offloads clones, zeroing and locking (ATS) to the array.
- **PVSCSI** controllers give higher queue depth and lower CPU for I/O-heavy VMs.

## 4. Networking

- **vSphere Standard Switch** (per host) vs **Distributed Switch** (configured once in vCenter, consistent across hosts, with features such as Network I/O Control, LACP and port mirroring).
- **NIC teaming** policies: route based on originating port ID (default, simple), physical NIC load, or IP hash (requires switch-side configuration).
- **VMkernel adapters** carry management, vMotion, storage (iSCSI/NFS) and vSAN traffic; separate them by VLAN and, ideally, by uplink priority.

## 5. HA: restarting VMs after a host failure

vSphere HA runs an agent (**FDM**) on every host. One host is elected **primary** (formerly "master"); the others are secondaries.

1. The primary monitors secondaries through **network heartbeats**, and through **datastore heartbeats** as a second channel.
2. If a host stops responding on the network but still updates its datastore heartbeat, it is **isolated or partitioned**, not dead. Each host checks its own isolation by pinging an **isolation address** (by default the management gateway).
3. An isolated host applies the **isolation response** (leave powered on, power off, or shut down) so its VMs can be restarted elsewhere without two copies running.
4. For a genuinely failed host, the primary **restarts its VMs on surviving hosts**, in order of restart priority.

**Admission control** reserves enough spare capacity (as a percentage of the cluster, by slot size, or with dedicated failover hosts) so that restarts actually succeed. Turning it off to "gain capacity" means HA will fail when it is needed. HA is a **restart**: there is an outage of a few minutes while VMs boot. **Fault Tolerance** keeps a lock-step shadow VM for zero downtime, with vCPU limits.

## 6. DRS and vMotion

**vMotion** moves a running VM between hosts: memory is copied in iterative passes while the VM runs (each pass copies pages changed since the last), then the VM is briefly stunned to copy the final dirty pages and switch execution, typically well under a second. **Storage vMotion** moves its disks between datastores the same way.

**DRS** uses vMotion to balance the cluster: it computes per-VM "happiness" (whether each VM gets the resources it's entitled to) and recommends or performs migrations according to the **migration threshold**. **Affinity and anti-affinity rules** keep VMs together (app + cache) or apart (two domain controllers, two SAP application servers) so one host failure can't take both.

```flashcards
What does CPU ready (%RDY) measure? | Time a vCPU was ready to run but waited for a physical CPU.
Why do oversized VMs hurt performance? | The scheduler must find room for all vCPUs, increasing ready time.
Memory reclamation order? | TPS, ballooning, compression, host swapping.
Why reserve memory for database VMs? | Prevent ballooning and swapping of the database cache.
DAVG vs KAVG? | DAVG = device/array latency; KAVG = queuing inside the VMkernel.
Usual PSP for ALUA arrays? | Round Robin.
How does HA tell an isolated host from a dead one? | Datastore heartbeats and the isolation address ping.
What does admission control guarantee? | Enough spare capacity for HA restarts after host failure.
How does vMotion copy memory? | Iterative pre-copy passes, then a sub-second stun for the final pages.
DRS rule to keep two DCs on different hosts? | VM anti-affinity rule.
```

## References

- Broadcom TechDocs, *vSphere Resource Management* (CPU, memory, NUMA, DRS): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Broadcom TechDocs, *vSphere Availability* (HA, admission control, FT): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-availability.html)
- Broadcom TechDocs, *vSphere Storage* (VMFS, PSA/NMP, VAAI): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Epping, D. *Yellow Bricks* (HA and DRS deep dives, esxtop guidance): [yellow-bricks.com](https://www.yellow-bricks.com/)
