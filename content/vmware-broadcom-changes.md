---
title: VMware after Broadcom (licensing changes and exit options)
group: infra
summary: What Broadcom changed after buying VMware, what is on sale in Europe at the end of 2026, how to count cores, the deadline of October 2027, and how to choose between staying, shrinking and leaving.
order: 17
tags: vmware, broadcom, licensing, vcf, vvf, subscription, per core, migration, hyper-v, nutanix, proxmox, openshift virtualization, azure vmware solution
links: vmware-vsphere, vmware-srm, vdi-horizon, vrealize-automation, procurement-vendor-management, tender-rfp-evaluation, kubernetes, data-center-migration-playbook
---

In November 2023 Broadcom completed its purchase of VMware and rebuilt the way it is sold. For many companies this turned a stable, almost invisible platform into a budget and strategy question with a deadline.

I led the design and build of an estate with **1,200 virtual machines on 192 servers** ([[project-nonerp-platform]]) and later a VMware private cloud ([[project-itsm-private-cloud]]). That was before these changes. The numbers and options below are analysis, not a project that I carried out.

## What changed

| Before | Now |
|---|---|
| Perpetual licence plus yearly support | Subscription only |
| Priced per processor | Priced **per core**, with at least 16 cores counted for each processor |
| Dozens of separate products | A few bundles, led by **VMware Cloud Foundation (VCF)** |
| Horizon desktops inside VMware | A separate company, **Omnissa** ([[vdi-horizon]]) |
| vRealize, then Aria | Part of VCF as VCF Automation and VCF Operations ([[vrealize-automation]]) |
| Site Recovery Manager | VCF Protection and Recovery ([[vmware-srm]]) |

## What is on sale at the end of 2026

This has moved several times, and older articles contradict each other. Treat the list as a snapshot and get every point in writing.

- **VCF** is the full private-cloud bundle and the centre of Broadcom's strategy.
- **vSphere Foundation (VVF)** is the smaller bundle. It was withdrawn from parts of Europe, the Middle East and Africa in December 2025, and Broadcom published no country list.
- **vSphere Standard 8 and Enterprise Plus 8** stay on sale in the European Economic Area **until 31 October 2027**. They stop at version 8. Active subscriptions to them include extended support until the subscription ends, or 31 October 2028 at the latest.
- **vSphere Express**, launched on 4 November 2026, covers up to 128 cores and is built on vSphere 9. No price has been published.

**About the "72-core minimum".** It was reported in March 2025 and withdrawn within weeks. Resellers have still quoted order minimums since then. Ask for the rule that applies to your order.

## The date that matters

```mermaid
timeline
  title VMware dates to plan around
  Nov 2023 : Broadcom completes the purchase
  Oct 2025 : vSphere 7 general support ends
  Nov 2026 : vSphere Express launched
  Oct 2027 : vSphere 8 general support ends on 11 October : Standard and Enterprise Plus 8 leave sale in the EEA
```

vSphere 9 is only available inside the bundles. Staying on VMware after October 2027 therefore means a bundle, unless you are one of the EEA customers on that extended support. A migration of several hundred machines can easily take a year, so the decision belongs well before that date.

## Count the cores first

**Licensed cores = processors × the larger of 16 and the actual cores per processor.**

| Host type | Hosts | Per host | Licensed cores |
|---|---|---|---|
| 2 × 32 cores | 20 | 64 | **1,280** |
| 2 × 12 cores | 10 | 32 (24 real) | **320** |

The ten older hosts pay for 320 cores and deliver 240. Replacing them with four hosts of 2 × 32 cores gives 256 cores. That is fewer licences *and* more capacity.

Now apply real use. If the 1,280 cores run at 35% on average and could safely run at 60%, then about 750 would do the same work, before spare capacity for failures. Shrinking the estate is a saving that needs no new vendor ([[capacity-planning]]).

::: remember Count, shrink, then compare
**Count** the cores. **Shrink** to what is needed. Only then **compare** vendors. In the other order, you pay to migrate machines that nobody uses.
:::

## The options

```mermaid
flowchart TD
  A[What do we really use?] --> B{Need NSX, vSAN,<br/>automation, DR tools?}
  B -- yes, heavily --> C[Stay on a bundle<br/>with fewer cores]
  B -- mostly plain VMs --> D{Team ready to run<br/>another platform?}
  D -- yes --> E[Another hypervisor]
  D -- no --> F[Public cloud or<br/>a hosted service]
  A --> G[New applications] --> H[Containers]
```

| Option | Strength | What people underestimate |
|---|---|---|
| **Stay, smaller** | No migration risk | Being in the same position at the next renewal |
| **Another hypervisor** (Hyper-V, Nutanix AHV, Proxmox VE, OpenShift Virtualization) | Bargaining power, often lower licence cost | Backup, monitoring, DR and automation all change with it |
| **VMware hosted in a cloud** | Machines move unchanged | Azure VMware Solution ends its licence-included offers on 30 August 2027. After that you bring your own VCF subscription |
| **Public cloud** | Ends hardware ownership | Large steady machines can cost more than at home |
| **Containers** | Good for new software | Few packaged legacy applications qualify |

Most large companies end with a mixture. Critical systems stay while general machines move.

## How to run the decision

1. **Inventory:** cores, machines, and the features really in use. Many estates pay for functions that nobody has switched on.
2. **Sort** the machines by criticality and by vendor support. Some software is certified only on certain hypervisors.
3. **Price** three scenarios over five years, including migration work, training and new backup licences ([[tender-rfp-evaluation]]).
4. **Prove** the alternative with 20 real machines, *including* backup, restore and a disaster recovery test.
5. **Negotiate** early. A tested alternative is worth more than a threat. A late renewal can also carry a surcharge.
6. **Move** in waves, as described in [[data-center-migration-playbook]].

## Common misunderstandings

| Belief | Better |
|---|---|
| "Our perpetual licences are worthless" | You may still run the versions you own. Support, new versions and most patches need a subscription |
| "Switching the hypervisor is the project" | It is the smaller part. Operations around it are the larger one |
| "Free alternatives cost nothing" | You pay in support contracts, skills and time |

```flashcards
How are cores counted for a processor with 12 cores? | As 16, the minimum per processor.
Licensed cores for 20 hosts with 2 × 32 cores? | 1,280.
When does general support for vSphere 8 end? | 11 October 2027.
Can you buy vSphere 9 as a separate product? | No, only inside bundles.
Until when are Standard 8 and Enterprise Plus 8 sold in the EEA? | 31 October 2027.
Was the 72-core minimum real? | It was reported in March 2025 and withdrawn within weeks. Get the current rule in writing.
First step before comparing vendors? | Count and shrink the estate.
What must a pilot of another hypervisor include? | Backup, restore and a disaster recovery test.
```

## References

- Broadcom (2023), *Broadcom completes acquisition of VMware*: [investors.broadcom.com](https://investors.broadcom.com/news-releases/news-release-details/broadcom-completes-acquisition-vmware)
- Broadcom (4 November 2026), *VCF portfolio updates*: [blogs.vmware.com](https://blogs.vmware.com/cloud-foundation/2026/11/04/broadcom-vcf-portfolio-updates/)
- Broadcom KB 459135, *End of general support for vSphere 8.0*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/459135/end-of-general-support-for-vsphere-80.html)
- Techzine (2025), *Broadcom discontinues vSphere Foundation in parts of EMEA*: [techzine.com](https://www.techzine.com/news/infrastructure/137261/broadcom-discontinues-vmware-vsphere-foundation-in-parts-of-emea/)
- AceMQ, a Broadcom partner, *VMware licensing changes, dated*: [acemq.com](https://acemq.com/blogs/vmware-licensing-changes-timeline/)
- Stackscale (2026), *VMware licensing in 2026*: [stackscale.com](https://www.stackscale.com/blog/vmware-licensing-2026/)
