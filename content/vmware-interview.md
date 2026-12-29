---
title: VMware deep dive 4: interview questions with full answers
group: infra
summary: Ten questions for senior infrastructure, platform and architect roles about vSphere, HA, performance, SRM and the Broadcom changes, with model answers and traps.
order: 1.4
tags: vmware, interview, questions, answers, vsphere, ha, drs, cpu ready, admission control, srm, dr, broadcom, licensing
links: vmware-vsphere, vsphere-internals, vsphere-design-operations, srm-deep-dive, vmware-broadcom-changes, project-nonerp-platform
---

*Part 4 of the [[vmware-vsphere|VMware chapter]]. Previous: [[srm-deep-dive|SRM in depth]].*

### 1. "A VM is slow. How do you troubleshoot it?"

**Answer.** Layer by layer, with data. In esxtop or vCenter: CPU ready and co-stop for scheduling contention; balloon and swap counters for host memory pressure; DAVG vs KAVG to tell array latency from host queuing; packet drops for network. If the host is clean, go inside the guest with the USE method. And always ask what changed: a new VM on the host, a backup snapshot, a storage firmware update. **Detail:** [[vsphere-design-operations]].

### 2. "What is CPU ready, and what causes it?"

**Answer.** Time a vCPU was ready to run but waited for a physical CPU. Causes: too much vCPU overcommit on the host, oversized multi-vCPU VMs, CPU limits, or DRS disabled so hot hosts don't get balanced. Fixes: right-size VMs, rebalance or add hosts, remove limits.

### 3. "How does vSphere HA decide what to do when a host stops responding?"

**Answer.** The primary FDM agent loses network heartbeats from that host and checks its datastore heartbeats. If datastore heartbeats continue, the host is isolated or partitioned rather than dead; the host itself checks isolation by pinging its isolation address and applies the isolation response, such as power off, so its VMs can restart elsewhere. If the host is truly dead, the primary restarts its VMs on other hosts in priority order, which works only if admission control reserved the capacity.

### 4. "Why not disable admission control to get more capacity?"

**Answer.** Because then HA can't guarantee restarts. The spare capacity is the insurance premium. If the business wants more usable capacity, the honest options are more hosts, right-sizing VMs, or accepting a lower availability target in writing.

### 5. "How would you size a new vSphere platform for 1,000+ VMs?"

**Answer.** Start from measured peak demand, not configured sizes: CPU GHz, active and configured memory, storage capacity, IOPS and latency, over at least a month including peaks. Apply target utilisation, split into clusters by purpose and licensing, add N+1 or N+2 per cluster, add growth. Check whether CPU or memory is the binding constraint. Then validate with the vendor and run a pilot. That's how the 1,200-VM platform was approached. ✏️ Add our real cluster layout.

### 6. "When would you not virtualise a workload?"

**Answer.** When licensing makes virtualisation expensive (Oracle on VMware counts every host the VM can run on unless isolated in a dedicated cluster), when the workload needs hardware features or latency that virtualisation compromises (some real-time or very large in-memory systems), or when a certified platform requires bare metal. Even then, the answer is often "a dedicated cluster", not "no virtualisation".

### 7. "Explain your DR approach for the virtualised estate."

**Answer.** Tier applications by RTO and RPO with the business. Replicate with SnapMirror (array-based) or vSphere Replication. Orchestrate with SRM recovery plans built from dependencies: infrastructure, then databases, then applications. Databases with their own replication where possible. Test in SRM's isolated mode regularly, run a real planned migration yearly, and measure RTO. **Detail:** [[srm-deep-dive]].

### 8. "SRM planned migration vs disaster recovery?"

**Answer.** Planned migration shuts down protected VMs, does a final sync and stops at the first error, so no data is lost. Disaster recovery uses the last replica and continues past errors, because the protected site may be gone. After either, reprotect reverses replication so you can fail back.

### 9. "What did the Broadcom acquisition change, and what would you do about it?"

**Answer.** Subscription-only licensing, products consolidated into VMware Cloud Foundation and vSphere Foundation, per-core licensing with minimums, and big cost increases for many customers. I'd run it as a sourcing project: inventory cores and features actually used, model five-year scenarios (stay and right-size, hosted VMware in cloud, alternative hypervisor, containers), pilot an alternative including backup and DR, and negotiate with a credible plan B. **Detail:** [[vmware-broadcom-changes]].

### 10. "Tell me about the largest VMware platform you built."

**Answer structure (STAR).** Situation: non-ERP platform for the company's business applications. Task: as PM and technical lead, design and deliver it. Action: inventory-based sizing, competitive tender, VMware clusters on HPE blades with NetApp replication to DR, Splunk logging, team of 7. Result: about 1,200 VMs, 192 blades, 2 PB storage, a $6.7M platform at a 99.9% availability target, and a stable VDI service. ✏️ Add a concrete problem you solved. See [[project-nonerp-platform]].

## References

- Broadcom TechDocs, *vSphere* and *vSphere Availability*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Broadcom TechDocs, *VMware Live Recovery*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/live-recovery.html)
- Oracle, *Partitioning Policy*: [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
