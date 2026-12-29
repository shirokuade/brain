---
title: VMware deep dive 2: designing, sizing and troubleshooting vSphere clusters
group: infra
summary: From inventory to a running platform. Sizing a 1,000+ VM estate, cluster and host design, admission control math, lifecycle and patching, backup with VADP, and a step-by-step esxtop troubleshooting method with the thresholds practitioners use.
order: 1.2
tags: vmware, vsphere, sizing, cluster design, consolidation ratio, admission control, vlcm, patching, vadp, cbt, esxtop, troubleshooting, performance, %rdy, davg, kavg, mctlsz, swcur
links: vmware-vsphere, vsphere-internals, srm-deep-dive, vmware-interview, project-nonerp-platform, hpe-blade-fujitsu, netapp-ontap, netbackup-backup, capacity-planning, vmware-broadcom-changes
---

*Part 2 of the [[vmware-vsphere|VMware chapter]]. Previous: [[vsphere-internals|how vSphere works inside]]. Next: [[srm-deep-dive|Site Recovery Manager in depth]].*

::: evidence What is mine and what is typical
My CV confirms I was **project manager and technical lead for a platform of about 1,200 VMs on 192 HPE blades with 2 PB of NetApp across two data centres** ([[project-nonerp-platform]]). The sizing method, thresholds and procedures below are **standard practice**, labelled as such, and use illustrative numbers.
:::

## 1. Sizing from inventory (typical practice, worked example)

Suppose discovery finds **1,200 VMs** with these measured totals (peak, not configured):

| Resource | Measured peak demand | Notes |
|---|---|---|
| CPU | 1,800 GHz | From vCenter/vROps or performance tools over 30+ days including month-end |
| Memory | 9.6 TB active, 14 TB configured | Production databases get full reservations |
| Storage | 900 TB used, growth 25%/year | Plus IOPS and latency profile per tier |

**CPU.** A host with 2 × 24 cores at 2.6 GHz gives about 125 GHz. Target **70% utilisation** at peak after N+1, so plan ~87 GHz usable per host: 1,800 / 87 ≈ 21 hosts of demand, before HA spare and growth.

**Memory.** With 1.5 TB per host and no overcommit for production (some modest overcommit for dev/test), 14 TB configured / ~1.3 TB usable ≈ 11 hosts. **CPU is the binding constraint here**, which is typical for general workloads with modern memory sizes; databases often flip it.

**Add HA and growth.** Split into clusters (for example production, non-production, VDI, management), add **N+1 per cluster** (or N+2 for large clusters, to allow maintenance during a failure), add 3-year growth. That is how a design arrives at numbers like "192 blades": many clusters, each with spare capacity, plus VDI, which is very host-hungry.

::: remember Size on demand, protect with spare, grow on purpose
Peak **measured** demand × headroom → hosts; then **+1 (or +2) per cluster** for HA; then growth. Never size from configured vCPUs alone.
:::

## 2. Cluster design choices

| Decision | Typical choice | Why |
|---|---|---|
| Separate management cluster | Yes, small (3–4 hosts) | vCenter, NSX managers, backup proxies shouldn't depend on the cluster they manage |
| Cluster size | 8–32 hosts | Larger clusters waste less on HA spare; smaller ones limit blast radius and licence scope |
| Separate Oracle/SQL clusters | Often | Database licensing on VMware counts all hosts the VM could run on ([[oracle-licensing]]) |
| Admission control | Percentage-based, reserving at least one host's worth (more for large clusters) | Restarts actually succeed |
| DRS | Fully automated, moderate threshold | Balance without vMotion storms |
| Anti-affinity rules | For clustered pairs (DCs, SAP app servers, SQL AG nodes) | One host failure can't take both |

**Admission control math:** in a 10-host cluster, tolerating one host failure means reserving 10% of CPU and memory; tolerating two means 20%. Hosts must also be the same size, or the percentage must cover the largest host.

## 3. Lifecycle and patching

- **vSphere Lifecycle Manager** (vLCM) images define the ESXi version, vendor add-ons and firmware per cluster, and remediate hosts one at a time (enter maintenance mode, DRS evacuates VMs, patch, reboot, exit).
- Patch **vCenter first**, then hosts; check the interoperability matrix for backup, SRM, storage plug-ins and drivers before upgrading anything.
- Keep a **patch cadence** (for example quarterly, plus emergency patches for critical security advisories) as part of change enablement ([[itil-incident-problem-change]]).

## 4. Backup: VADP and CBT

Image-level backup products (NetBackup, Veeam and others) use **VADP** (vSphere APIs for Data Protection): they take a VM snapshot, read the disks through the API, then delete the snapshot. **Changed Block Tracking (CBT)** lets incremental backups read only changed blocks. Operational rules practitioners follow:

- Use **application-consistent** snapshots (VSS on Windows, pre/post scripts or agents for databases), or back up databases natively (RMAN, SQL backups) and use image backups for the OS.
- **Monitor snapshot age and size**: a forgotten snapshot grows until the datastore fills and VMs freeze.
- Integrate with storage snapshots where possible for large VMs ([[netbackup-backup]], [[netapp-ontap]]).

## 5. Troubleshooting with esxtop (method and thresholds)

```mermaid
flowchart TD
  S[VM is slow] --> C{CPU?<br/>esxtop c}
  C -- %RDY high --> CO[Overcommit: right-size VMs,<br/>rebalance, add hosts]
  C -- %CSTP high --> WV[Too many vCPUs: reduce]
  C -- fine --> M{Memory?<br/>esxtop m}
  M -- MCTLSZ / SWCUR > 0 --> MR[Host memory pressure:<br/>reservations, add memory, move VMs]
  M -- fine --> D{Disk?<br/>esxtop d / u / v}
  D -- DAVG high --> AR[Array or fabric: check storage]
  D -- KAVG high --> QQ[Host queuing: queue depth,<br/>PVSCSI, multipathing]
  D -- fine --> N{Network?<br/>esxtop n}
  N -- drops --> NW[Uplinks, teaming, NIOC]
  N -- fine --> G[Look inside the guest OS<br/>USE method]
```

| esxtop metric | Rule-of-thumb warning level (community guidance) | Meaning |
|---|---|---|
| `%RDY` | > 10% per VM (≈ 5% per vCPU is already worth a look) | CPU contention |
| `%CSTP` | > 3% | Too many vCPUs for the workload |
| `MCTLSZ` | > 0 | Balloon driver active: host memory pressure |
| `SWCUR` / `SWR/s` | > 0 | Host swapping: serious |
| `DAVG/cmd` | > 20–25 ms | Array or fabric latency |
| `KAVG/cmd` | > 2 ms | Queuing in the VMkernel |
| `%DRPTX` / `%DRPRX` | > 1% | Network packet drops |

Thresholds are rules of thumb, not limits: compare with each workload's baseline. Inside the guest, continue with the USE method ([[linux-performance]]).

::: gap Interview the copy of me
- How many clusters did the 1,200-VM platform have, and what were they for?
- Host model and spec (HPE BL-series blades?), consolidation ratio achieved?
- A performance incident I solved with esxtop or vROps?
:::

```flashcards
Sizing input: configured vCPUs or measured demand? | Measured peak demand (with headroom).
Why a separate management cluster? | Management tools shouldn't depend on the cluster they manage.
Admission control reserve for 1 failure in a 10-host cluster? | 10% of CPU and memory.
What does VADP do? | Lets backup tools snapshot and read VM disks through vSphere APIs.
What is CBT? | Changed Block Tracking: incrementals read only changed blocks.
esxtop sign of host swapping? | SWCUR or SWR/s above zero.
High KAVG means? | Queuing in the ESXi host (queue depth, multipathing, controller).
```

## References

- Broadcom TechDocs, *vSphere* documentation (Resource Management, Availability, Lifecycle Manager, Monitoring and Performance): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Broadcom TechDocs, *vSphere Availability 8.0*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-availability.html)
- Epping, D. *Yellow Bricks* (esxtop metrics and thresholds, HA deep dives): [yellow-bricks.com](https://www.yellow-bricks.com/)
