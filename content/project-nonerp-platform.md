---
title: Building the non-ERP server platform ($6.7M)
group: career
summary: Project manager and technical lead for 1,200 virtual machines on 192 HPE blades with 2 PB of NetApp storage in two data centres, what the numbers say when you divide them, and how such a platform is sized.
order: 4
years: 2016–2018
tags: vmware, hpe blade, netapp, data center, dr, project, sizing, procurement
links: career-journey, era-infra-engineer, vmware-vsphere, vmware-srm, hpe-blade-fujitsu, netapp-ontap, vdi-horizon, splunk-observability, capacity-planning, procurement-vendor-management, project-management-pmp
---

This was the first large project I led. Pertamina needed **one standard platform for its general-purpose systems** in two data centres. In 2016–2017 I was **project manager and technical lead**, and I designed and built the primary data centre and the recovery site.

```numbers
$6.7M | project value (IDR 110 billion)
1,200 | virtual machines
192 | HPE blade servers
2 PB | hybrid NetApp storage
2 | data centres
```

## The architecture

```mermaid
flowchart TB
  subgraph DC1["Primary data centre"]
    V1[vSphere clusters] --- B1[HPE blades] --- S1[(NetApp hybrid storage<br/>flash and disk)]
    V1 --- VDI1[Horizon desktops]
  end
  subgraph DC2["Recovery site"]
    V2[vSphere clusters] --- B2[HPE blades] --- S2[(NetApp)]
  end
  S1 ==>|replicated data| S2
  LOG[Splunk<br/>one view of both sites] --- DC1
  LOG --- DC2
```

## What I did

- **Designed** the platform and its two sites.
- Handled **procurement**: terms of reference, technical specifications, requests for proposal and quotation, budget estimates and vendor evaluation ([[procurement-vendor-management]]).
- **Led delivery**, from commissioning to operations.
- Launched a stable **virtual desktop** service ([[vdi-horizon]]).
- Brought the logs of infrastructure devices in both data centres into **Splunk**, with a real-time dashboard ([[splunk-observability]]).

## Divide the numbers, and they start talking

| Calculation | Result | What it suggests |
|---|---|---|
| 1,200 VMs ÷ 192 blades | 6.25 per blade | Low, and that is a question worth asking |
| 2 PB ÷ 1,200 VMs | 1.7 TB per VM | Much more than operating systems: files, databases, copies |
| $6.7M ÷ 1,200 ÷ 60 months | about $93 per VM a month | Purchase cost only, over an assumed five years |

An interviewer who knows VMware will notice 6.25, since general-purpose hosts often carry far more. The usual reasons are that **two sites** each need capacity, that clusters keep spare hosts, that some hosts serve databases or desktops, and that a platform is bought for its later years. I should answer with the real split and not with a general reason, which is why it's in the box below.

## How a platform like this is sized

*Typical practice, with invented inputs.*

```text
Primary site: 800 VMs, on average 4 vCPU and 12 GB, 25% growth planned

vCPU     800 × 4 × 1.25           = 4,000
Cores    4,000 ÷ 4 vCPU per core  = 1,000
Memory   800 × 12 GB × 1.25       = 12,000 GB

Blade with 28 cores and 256 GB, about 230 GB usable
By processor   1,000 ÷ 28   = 36 blades
By memory     12,000 ÷ 230  = 53 blades   ← memory decides
Clusters of 14, one spare each (13 working)
53 ÷ 13 = 5 clusters of 14 = 70 blades
```

Two lessons repeat in almost every design. **Memory usually runs out before processor.** And the spare capacity isn't waste: it is what lets you patch hosts at noon and survive a failure at midnight.

Then three decisions that a spreadsheet won't make for you:

1. **Failure domains.** One c7000 enclosure holds up to 16 half-height blades behind shared power and switches. Spread each cluster over several enclosures, or one midplane fault takes the entire cluster ([[blade-design-operations]]).
2. **Licence boundaries.** Databases licensed by physical core belong in their own small cluster ([[oracle-licensing]]).
3. **Recovery size.** The second site needs capacity for what must run in a disaster, not for everything. Deciding *what must run* is a business conversation ([[bcp-dr-fundamentals]]).

::: remember Count, convert, spare, spread
**Count** the workload, **convert** it into cores and memory, add a **spare** per cluster, then **spread** over enclosures.
:::

::: story In STAR form
**S:** General-purpose systems needed one standard platform in two data centres.
**T:** As project manager and technical lead, design it, buy it and deliver it.
**A:** Designed both sites, wrote the specifications and ran the vendor evaluation, led commissioning, launched virtual desktops and brought monitoring into one place.
**R:** A $6.7M platform with 1,200 VMs on 192 blades and 2 PB of storage.
:::

::: gap Interview the copy of me
- Real consolidation ratio and number of clusters/hosts per cluster?
- Which vendors bid, and why did HPE and NetApp win?
- One problem during the build (firmware, Virtual Connect, storage performance?) and how I solved it.
- Was VMware SRM used here or only later? (I worked with SRM; see [[vmware-srm]].)
:::

```flashcards
Value and scale of the platform? | $6.7M, 1,200 VMs, 192 HPE blades, 2 PB NetApp, two data centres.
Which resource usually runs out first in a virtual platform? | Memory.
Why spread a cluster over enclosures? | An enclosure is a shared failure domain.
Average VMs per blade here, and the question it raises? | 6.25. Explain spare capacity, two sites and special clusters.
What decides the size of the recovery site? | Which services must run in a disaster.
```

## References

- Broadcom, *vSphere Availability*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/8-0/vsphere-availability.html)
- NetApp, *SnapMirror asynchronous disaster recovery*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/data-protection/snapmirror-disaster-recovery-concept.html)
- HPE Support Center (BladeSystem c7000 manuals): [support.hpe.com](https://support.hpe.com/)
