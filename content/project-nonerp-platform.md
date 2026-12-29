---
title: Building the non-ERP server platform ($6.7M)
group: career
summary: Project manager and technical lead for 1,200 VMs on 192 HPE blades and 2 PB NetApp across a primary data center and a DR site.
order: 4
years: 2016–2018
tags: vmware, hpe blade, netapp, data center, dr, project, sizing, procurement
links: career-journey, era-infra-engineer, vmware-vsphere, vmware-srm, hpe-blade-fujitsu, netapp-ontap, vdi-horizon, splunk-observability, capacity-planning, procurement-vendor-management, project-management-pmp
---

The first big project I led. Pertamina needed **one standard platform for all non-ERP workloads** (directory, mail, file, web, databases and line-of-business apps) spread over **two data centers**. I was **project manager and technical lead (2016–2017)**: I designed and built the primary data center and DR site.

```numbers
$6.7M | project value (IDR 110bn)
1,200 | virtual machines
192 | HPE blade servers
2 PB | hybrid NetApp storage
2 | data centers (primary + DR)
7 | engineers I supervised
```

## The architecture

```mermaid
flowchart TB
  subgraph DC1["Primary data center"]
    direction TB
    V1[vCenter + vSphere clusters<br/>HA · DRS · vMotion] --- B1[HPE BladeSystem enclosures<br/>Virtual Connect]
    B1 --- S1[(NetApp hybrid storage<br/>SSD + HDD)]
    V1 --- VDI1[VMware Horizon VDI]
  end
  subgraph DC2["DR data center"]
    V2[vSphere clusters] --- B2[HPE blades] --- S2[(NetApp)]
  end
  S1 == SnapMirror replication ==> S2
  V1 -. SRM recovery plans .-> V2
  LOG[Splunk: centralised logs<br/>real-time dashboard] --- DC1
  LOG --- DC2
```

## What I did

- **Design**: workload inventory, sizing, cluster layout, storage tiers, DR approach.
- **Procurement**: terms of reference, technical specifications, RFP/RFQ, vendor evaluation (see [[procurement-vendor-management]]).
- **Delivery**: led a team of 7 through commissioning, automation and handover to operations.
- **Monitoring**: centralised infrastructure logs from both data centers into **Splunk** with a real-time dashboard for anomaly detection ([[splunk-observability]]).
- Launched a stable **VDI** service on VMware Horizon ([[vdi-horizon]]).

## Typical practice: how a 1,200-VM platform is sized
*How practitioners usually do it. Replace with my real numbers when confirmed.*

1. **Inventory** every workload: vCPU, RAM, disk, IOPS, growth.
2. Choose a **consolidation ratio**: general-purpose server workloads often run at 3–5 vCPU per physical core; memory is usually not over-committed for production.
3. **N+1 per cluster**: keep enough spare capacity to restart the VMs of a failed host (vSphere HA admission control).
4. **Separate clusters** by workload type and licensing (e.g. a cluster for licensed databases, to limit what has to be licensed).
5. **Storage tiers** by IOPS and latency: flash for databases, HDD for capacity.
6. **Headroom**: 20–30% for growth through the depreciation period.
7. **Failure domains**: a blade enclosure is a shared failure domain. Spread each cluster's hosts across enclosures.

::: remember The sizing chain
**Inventory → Ratio → N+1 → Clusters → Tiers → Headroom → Failure domains.** ("I Rarely Need Clusters That Have Faults.")
:::

## How to tell it (STAR)

::: story Situation → Task → Action → Result
**S:** Non-ERP workloads were spread over ageing, inconsistent servers in two data centers.
**T:** As PM and technical lead, design and deliver one standard platform with a DR site, on budget.
**A:** Sized from inventory, ran a competitive tender, built VMware clusters on HPE blades with NetApp replication to DR, centralised logs in Splunk, and led a team of 7 through commissioning.
**R:** A $6.7M platform of about 1,200 VMs, 192 blades and 2 PB of storage, running against a 99.9% availability target, and a stable VDI service.
:::

::: gap Interview the copy of me
- Real consolidation ratio and number of clusters/hosts per cluster?
- Which vendors bid, and why did HPE and NetApp win?
- One problem during the build (firmware, Virtual Connect, storage performance?) and how I solved it.
- Was VMware SRM used here or only later? (I worked with SRM; see [[vmware-srm]].)
:::

```flashcards
Value and scale of the non-ERP platform? | $6.7M · 1,200 VMs · 192 HPE blades · 2 PB NetApp · 2 DCs.
Why N+1 in a vSphere cluster? | So HA can restart a failed host's VMs on the remaining hosts.
Why is a blade enclosure a failure domain? | Hosts share its power, cooling, midplane and interconnects.
What replicated data to the DR site? | NetApp SnapMirror (storage-level replication).
```

## References

- VMware vSphere Availability guide (HA, admission control): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-availability.html)
- NetApp SnapMirror overview: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/data-protection/snapmirror-replication-concept.html)
- HPE Support Center (BladeSystem c7000 manuals; search "c7000"): [support.hpe.com](https://support.hpe.com/)
