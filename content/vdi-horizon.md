---
title: VDI with VMware Horizon
group: infra
summary: Virtual desktops, how Horizon brokers them, persistent vs non-persistent pools, and why storage IOPS decide whether users are happy.
order: 3
tags: vdi, horizon, virtual desktop, connection server, uag, instant clone, persistent, boot storm, omnissa
links: project-itsm-private-cloud, project-nonerp-platform, vmware-vsphere, netapp-ontap, capacity-planning
---

**Virtual Desktop Infrastructure (VDI)** runs users' desktops as VMs in the data center and streams the screen to any device. I launched a stable VDI service on the [[project-nonerp-platform|non-ERP platform]] and later scaled it **ten times, from 30 to 300 dedicated desktops**, so developers could work on proprietary code that never left the data center ([[project-itsm-private-cloud]]).

```mermaid
flowchart LR
  U[User device<br/>Horizon Client / browser] -->|Blast / PCoIP| UAG[Unified Access Gateway<br/>DMZ, external access]
  UAG --> CS[Connection Server<br/>broker, entitlement, AD auth]
  U -. internal .-> CS
  CS --> P1[Pool: dedicated<br/>persistent desktops]
  CS --> P2[Pool: floating<br/>instant clones]
  P1 --- ESX[vSphere cluster] --- ST[(Flash storage)]
  P2 --- ESX
```

## Persistent vs non-persistent

| | Dedicated (persistent) | Floating (non-persistent) |
|---|---|---|
| User gets | The same VM every time; installs survive | A fresh VM from a golden image each login |
| Good for | Developers, power users with custom tools | Task workers, call centres, labs |
| Storage | Higher (full disks per user) | Lower (clones + profile management) |
| Patching | Per VM (or tooling) | Update the golden image once |

Developers usually need **persistent** desktops, which is consistent with the "dedicated desktops" on my CV.

## What makes VDI succeed (typical practice)

- **IOPS, not capacity**: *boot storms* and *login storms* (everyone at 8 am) hit storage hard. All-flash or flash caching is now the norm.
- **Right-size vCPU/RAM** per persona, and watch CPU ready time on hosts.
- **Profile and app management** (Dynamic Environment Manager, App Volumes) for non-persistent pools.
- **Security**: disable clipboard, USB and drive redirection where data must stay inside; segment the network.
- **User experience monitoring**: login time and protocol latency are the KPIs users feel.

::: remember VDI pain = "the 3 L's"
**Login storms, Latency, Licensing.** Solve the first with flash, the second with protocol tuning and proximity, the third early in the business case.
:::

## Industry context

Broadcom sold VMware's End-User Computing division (Horizon, Workspace ONE) to KKR in 2024; it now operates as **Omnissa**. Horizon is the same product under a new owner.

::: gap Interview the copy of me
- Why did demand jump from 30 to 300? Who were the users?
- How did we handle storage performance at 300 desktops?
- Which redirection policies did we lock down to protect code?
:::

```flashcards
Horizon component that brokers sessions? | Connection Server.
Component for secure external access? | Unified Access Gateway (UAG), in the DMZ.
Boot storm? | Many desktops booting or logging in at once, spiking storage IOPS.
Who owns Horizon now? | Omnissa (spun out of Broadcom's VMware EUC business, 2024).
```

## References

- Omnissa Horizon documentation: [docs.omnissa.com](https://docs.omnissa.com/)
- KKR completes acquisition of VMware EUC (Omnissa), July 2024: [omnissa.com](https://www.omnissa.com/)
