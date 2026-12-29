---
title: VMware deep dive 2: designing, sizing and troubleshooting vSphere clusters
group: infra
summary: From an inventory to a platform that survives. A complete sizing example for 1,200 machines, cluster choices with their price, patching, image backup, what vSphere 9 removes, and a troubleshooting path with esxtop.
order: 1.2
tags: vmware, vsphere, sizing, cluster design, consolidation ratio, admission control, vlcm, patching, vadp, cbt, esxtop, troubleshooting, performance, %rdy, davg, kavg, mctlsz, swcur
links: vmware-vsphere, vsphere-internals, srm-deep-dive, vmware-interview, project-nonerp-platform, hpe-blade-fujitsu, netapp-ontap, netbackup-backup, capacity-planning, vmware-broadcom-changes
---

*Part 2 of the [[vmware-vsphere|VMware chapter]]. Previous: [[vsphere-internals|how it works inside]]. Next: [[srm-deep-dive|Site Recovery Manager]].*

::: evidence What is mine and what is typical
My CV confirms that I was **project manager and technical lead for a platform of about 1,200 virtual machines on 192 HPE blade servers with 2 PB of NetApp storage** ([[project-nonerp-platform]]). The method below is **standard practice**. The example uses the same number of machines, but its figures are invented and do not describe that platform.
:::

::: gap Interview the copy of me
- How many clusters did the 1,200-VM platform have, and what were they for?
- Host model and spec (HPE BL-series blades?), consolidation ratio achieved?
- A performance incident I solved with esxtop or vROps?
:::

## 1. Sizing: a full example

Discovery ran for 30 days, including a month-end. It measured 1,200 machines:

| Resource | Result |
|---|---|
| CPU | 1,800 GHz at the busiest shared hour |
| Memory | 14 TB configured |
| Storage | 900 TB used |

"Busiest *shared* hour" matters. Adding each machine's own peak would give a much larger number, although the peaks do not happen together.

**One host:** 2 × 24 cores at 2.6 GHz = 125 GHz. At 70% planned load, **87 GHz**. Memory of 1.5 TB at 85% gives **1.28 TB**.

**Today:**

- CPU: 1,800 ÷ 87 = 20.7, so 21 hosts
- Memory: 14 ÷ 1.28 = 10.9, so 11 hosts

The processor decides here. With large databases, it is usually memory. Always calculate both.

**In three years,** at 20% growth a year (× 1.73): 3,110 GHz, or 36 hosts.

**Then divide into clusters,** and add spare hosts to each:

| Cluster | Share | Hosts needed | Spare | Total |
|---|---|---|---|---|
| Production | 70% | 26 | 2 | 28 |
| Test and development | 30% | 11 | 1 | 12 |
| Management | Fixed | | | 4 |
| **Total** | | | | **44** |

The simple division said 21, and the platform needs 44. The difference is growth, separation and failure. This table is the best answer to the question *"why so many?"*, because each addition has a name and can be discussed.

**Buy in steps.** You need not buy the third year on day one. Order for 18 months, and make sure that racks, power, network ports and licences allow the rest.

**Storage:** 900 TB at 25% growth becomes 1,758 TB after three years. Capacity is the easy half. Operations per second and latency need their own measurement ([[storage-fundamentals]]).

## 2. Choices and what they cost

| Decision | Common choice | Price of the choice |
|---|---|---|
| Separate **management cluster** | Yes, 3 or 4 hosts | Hosts that are never busy. In return, a problem in production does not also remove your tools |
| **Cluster size** | 8 to 32 hosts | Large: less spare in percent. Small: less damage, more waste |
| **Database cluster** | Often separate | Oracle regards VMware as soft partitioning, so each host may need licences ([[oracle-licensing]]) |
| **Spare capacity** | One host, or two from about 16 hosts | 10% of a 10-host cluster |
| **Automatic balancing** | Fully automatic, medium threshold | Little. People who distrust it tend to balance by hand and forget |
| **Keep-apart rules** | Domain controllers, cluster nodes, SAP application servers | Too many rules leave DRS no solution |

Two spares in a large cluster are not luxury. While one host is being patched, the other covers a real failure.

**With 10 equal hosts,** tolerating one failure reserves 10%, and two reserve 20%. If one host is larger than the others, reserve enough for *that* one.

## 3. Patching without fear

1. Read the interoperability lists for backup, replication, storage tools and drivers.
2. Take a file-based backup of vCenter, and then update **vCenter first**.
3. Update one host in the test cluster. Wait some days.
4. Update clusters one host at a time. DRS empties the host, it restarts, and its machines return.

**How long?** 28 hosts × 45 minutes = 21 hours, one after another. With two spares, two hosts can be updated at once, in 10.5 hours. Calculate this before you promise a weekend.

Security advisories for the hypervisor need a faster lane. A hole that lets an attacker out of a virtual machine threatens everything at once. Decide now who may approve an emergency change, and within how many hours ([[itil-incident-problem-change]]).

### What vSphere 9 removes

Check these before planning an upgrade:

| Item | Status in version 9 |
|---|---|
| **Baselines** in Lifecycle Manager | Removed. Clusters must use *images* |
| **Integrated Windows Authentication** for vCenter | Removed. Use LDAPS or federation |
| Storage DRS balancing by I/O load, Storage I/O Control | Removed |
| **Virtual Volumes** (vVols), Host Profiles, Auto Deploy, Enhanced Linked Mode | Deprecated |

Moving from baselines to images can be done while still on version 8, and makes the later upgrade much calmer. Dates and licence questions are in [[vmware-broadcom-changes]].

## 4. Backup of machines

Backup products read disks through VMware's data protection interface (**VADP**): make a snapshot, read, remove the snapshot. **Changed block tracking** lets the next backup read only what has changed.

Three things go wrong:

- **The snapshot remains.** It grows with each write. A machine that writes 20 GB an hour fills 500 GB of free space in about 25 hours, and then all machines on that datastore stop. Alert on any snapshot older than one or two days.
- **The copy is only crash-consistent.** For databases, use the database's own backup, and the image only for the operating system ([[oracle-rman-backup]]).
- **Removal pauses the machine.** Merging a large snapshot on a busy server can interrupt it for seconds. Cluster software may read that as a failure.

## 5. Finding the cause of slowness

```mermaid
flowchart TD
  S[A machine is slow] --> Q[What changed?<br/>One machine or many?]
  Q --> C{CPU ready high?}
  C -- yes --> C1[Smaller machines,<br/>less crowded host]
  C -- no --> M{Balloon or swap<br/>above zero?}
  M -- yes --> M1[Move machines,<br/>reserve, add memory]
  M -- no --> D{Disk latency?}
  D -- DAVG --> D1[Array or fabric]
  D -- KAVG --> D2[Queue in the host]
  D -- no --> N{Dropped packets?}
  N -- yes --> N1[Uplink, or machine<br/>short of CPU]
  N -- no --> G[Look inside the guest]
```

Start `esxtop` and press `c` (CPU), `m` (memory), `u` (devices), `v` (virtual disks) or `n` (network).

| Value | Look closer when |
|---|---|
| `%RDY` | Above about 5% per virtual CPU |
| `%CSTP` | Above about 3% |
| `MCTLSZ` | Not zero: the balloon is active |
| `SWR/s` | Not zero: the host is reading from swap *now* |
| `DAVG` | Above about 20 ms on disk systems, or far lower on flash |
| `KAVG` | Above about 1 to 2 ms |
| `%DRPRX` | Not zero for a longer time |

These limits come from the community and not from a standard. `SWCUR` above zero, by the way, may be old. It shows memory that was swapped at some time and never needed again. `SWR/s` tells whether it hurts today.

### A worked case (invented)

An application is slow every morning at 08:30. Guest CPU is 55%. The machine has 16 virtual CPUs, and vCenter shows 32,000 ms ready time on the real-time chart.

32,000 ÷ 20,000 ÷ 16 = **10% for each virtual CPU**. That is high. The machine never uses more than 5 processors at once. After it is reduced to 6 virtual CPUs, ready time falls to 1%, and the application becomes faster with *less*. Explaining this to the owner before the change is the difficult part. A graph from a similar case helps.

::: remember Measure, divide, add names
**Measure** shared peaks. **Divide** by what a host may carry. **Add** growth, separation and failure, each with its own name.
:::

```flashcards
1,800 GHz on hosts with 87 GHz usable: how many hosts before spares? | 21.
Why not add up each machine's own peak? | The peaks don't happen at the same time, so the sum is too large.
Which is updated first, vCenter or the hosts? | vCenter.
28 hosts at 45 minutes, two at a time: how long? | 10.5 hours.
What replaces baselines in vSphere 9? | Cluster images in Lifecycle Manager.
Why alert on old snapshots? | They grow until the datastore is full and all its machines stop.
SWCUR above zero but SWR/s is zero: is it hurting now? | Probably not. It is old swapped memory that isn't being read.
Can removing virtual CPUs make a machine faster? | Yes, if it was oversized and waited for processors.
```

## References

- Broadcom, *vSphere documentation*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- VMware, *Admission control by percentage*: [docs.vmware.com](https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-availability/GUID-FAFEFEFF-56F7-4CDF-A682-FC3C62A29A95.html)
- StarWind, *Deprecated and removed features in VCF 9*: [starwindsoftware.com](https://www.starwindsoftware.com/blog/vcf9-deprecated-vsphere-nsx/)
- Broadcom KB 401070, *Deprecation of Virtual Volumes*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/401070/deprecation-of-vmware-vsphere-virtual-vo.html)
- Epping, D., *Yellow Bricks* (esxtop and HA): [yellow-bricks.com](https://www.yellow-bricks.com/)
