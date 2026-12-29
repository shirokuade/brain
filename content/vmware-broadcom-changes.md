---
title: VMware after Broadcom (licensing changes and exit options)
group: infra
summary: What changed when Broadcom bought VMware, why it matters to every VMware estate I know, and how infrastructure leaders are responding. Subscription-only, bundles, core minimums, and the options matrix (stay, shrink, move).
order: 17
tags: vmware, broadcom, licensing, vcf, vvf, subscription, per core, migration, hyper-v, nutanix, proxmox, openshift virtualization, azure vmware solution
links: vmware-vsphere, vmware-srm, vdi-horizon, vrealize-automation, procurement-vendor-management, tender-rfp-evaluation, kubernetes, data-center-migration-playbook
---

I built and ran large VMware estates ([[vmware-vsphere]], 1,200 VMs). In November 2023 Broadcom completed its acquisition of VMware, and the commercial model changed fast. Any infrastructure interview in Europe in 2026 may ask: *"What would you do with our VMware estate?"*

## What changed

| Before | After (Broadcom) |
|---|---|
| Perpetual licences + yearly support (SnS) | **Subscription only**; perpetual licences no longer sold, SnS renewals for them ended |
| Many separately priced products | Consolidated into bundles: **VMware Cloud Foundation (VCF)** flagship, **vSphere Foundation (VVF)** for mid-size, plus vSphere Standard / Essentials Plus |
| Per-CPU licensing | **Per-core** licensing, 16-core minimum per CPU |
| Small add-on purchases | From April 2025, reports of a **72-core minimum order** (heise) |
| Horizon (VDI) and other units in VMware | Some units sold off (End-user computing became **Omnissa**, see [[vdi-horizon]]) |

The product names I used have changed too: vRealize became **Aria** ([[vrealize-automation]]), and Site Recovery Manager is now marketed under **VMware Live Recovery** ([[vmware-srm]]).

::: remember Licence the cores, not the sockets
A 2-socket host with two 32-core CPUs is now 64 cores of subscription. Model your estate's **total core count** before any renewal conversation.
:::

## The options matrix (typical practice)

```mermaid
flowchart TD
  S[VMware renewal coming] --> A{Workload type?}
  A -- critical, stable, VMware-skilled team --> STAY[Stay: right-size to VCF/VVF,<br/>negotiate multi-year]
  A -- consolidatable --> SHRINK[Shrink: fewer, denser hosts,<br/>retire idle VMs]
  A -- cloud-ready --> CLOUD[Move to public cloud<br/>or hosted VMware: AVS, GCVE]
  A -- containers / new apps --> K8S[Kubernetes; VMs via<br/>OpenShift Virtualization / KubeVirt]
  A -- price-sensitive general VMs --> ALT[Alternative hypervisor:<br/>Hyper-V, Nutanix AHV, Proxmox]
```

| Option | Pros | Cons |
|---|---|---|
| **Stay and right-size** | No migration risk; skills retained | Cost increase often large; dependency remains |
| **Hosted VMware in cloud** (Azure VMware Solution, Google Cloud VMware Engine) | Fast lift-and-shift; exit the data centre | Licensing passes through; cloud cost discipline needed |
| **Alternative hypervisor** | Licence savings | Migration effort, tool rewrite (backup, DR, automation), retraining |
| **Containers / KubeVirt** | Modernises apps | Long journey; not for every legacy VM |

::: tip How I would run it
Treat it as a sourcing project, not a technical one: inventory (cores, VMs, features actually used: DRS, vSAN, NSX, SRM), price 2–3 scenarios over five years ([[tender-rfp-evaluation]]), pilot the alternative with backup and DR included, then negotiate with a credible plan B on the table. The migration itself follows the [[data-center-migration-playbook]].
:::

```flashcards
When did Broadcom complete the VMware acquisition? | November 2023.
Flagship VMware bundle now? | VMware Cloud Foundation (VCF).
Licensing metric now? | Per core, subscription; 16-core minimum per CPU.
What happened to Horizon VDI? | The end-user computing business became Omnissa.
Most important input before renewal? | Total core count and features actually used.
```

## References

- Broadcom, *Broadcom completes acquisition of VMware* (22 Nov 2023): [investors.broadcom.com](https://investors.broadcom.com/news-releases/news-release-details/broadcom-completes-acquisition-vmware)
- Broadcom, *VMware by Broadcom business transformation*: [broadcom.com](https://www.broadcom.com/company/vmware-by-broadcom-business-transformation)
- heise online, *VMware: Companies will have to license 72 instead of 16 cores in future* (2025): [heise.de](https://heise.de/-10335733)
- Microsoft, *Azure VMware Solution*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/azure-vmware/)
- Omnissa: [omnissa.com](https://www.omnissa.com/)
