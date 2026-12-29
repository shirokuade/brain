---
title: Virtual desktops with VMware Horizon
group: infra
summary: Chapter hub and quick recall. What VDI is for, how Horizon connects a person to a desktop, dedicated versus floating pools, and what growing from 30 to 300 desktops changes.
order: 3
tags: vdi, horizon, omnissa, virtual desktop, connection server, unified access gateway, blast, pcoip, dedicated, floating, instant clone, full clone
links: vdi-daily-operation, vdi-design-operations, project-itsm-private-cloud, project-nonerp-platform, vmware-vsphere, vsphere-internals, netapp-ontap, capacity-planning, zero-trust-security
---

I launched a VDI service on the [[project-nonerp-platform|non-ERP platform]] and later scaled it from **30 to 300 dedicated desktops**, so that developers could work on proprietary code that never left the data centre ([[project-itsm-private-cloud]]).

**Virtual desktop infrastructure** runs each person's desktop as a virtual machine and sends only pixels to the device in front of them. It is worth its cost for one of three reasons: **data must not leave**, **people work from devices you don't control**, or **the same desktop must be rebuilt perfectly every day**. If none applies, a managed laptop is cheaper and nicer to use.

::: tip Go deeper
[[vdi-design-operations|VDI design and operations]] has the sizing arithmetic, the protocol and port map, golden-image practice, a guide to slow logons, security controls and interview answers. [[vdi-daily-operation|A day in the life of 300 desktops]] covers running the service.
:::

## How a person reaches a desktop

```mermaid
sequenceDiagram
  participant U as User device
  participant G as Unified Access Gateway
  participant C as Connection Server
  participant A as Active Directory
  participant D as Desktop VM
  U->>G: Connect over HTTPS 443
  G->>C: Pass on the request
  C->>A: Check the user and groups
  C-->>U: List of desktops this user may open
  U->>G: Open one: display session (Blast)
  G->>D: Blast to the desktop, port 22443
  D-->>U: Pixels out, keyboard and mouse in
```

Two connections matter: the first decides **who you are and what you get**, the second carries **the screen**. Most "I can log in but I get a black screen" calls are the second one being blocked by a firewall.

From inside the office, the display session normally goes straight from the device to the desktop, so a Connection Server restart doesn't disconnect people who are already working.

## Dedicated or floating

| | Dedicated | Floating |
|---|---|---|
| The user gets | The same machine every time | Any free machine, reset after use |
| Suits | Developers, people with special tools | Call centres, training rooms, standard office work |
| Built as | Usually full clones | Instant clones from a golden image |
| Patching | Each machine, like a fleet of PCs | Replace the image once |
| Main cost | Storage and per-desktop care | Work on images, profiles and applications |
| Backup | Needed, since user state lives inside | Not needed; protect the image and the profiles |

Developers generally need dedicated desktops, because their tool chains and local state don't survive a nightly reset. The operational consequence is easy to miss: 300 dedicated desktops are **300 individual PCs to patch**, only in a better building.

## What changes from 30 to 300

| At 30 | At 300 |
|---|---|
| Spare capacity on a server cluster is enough | Desktops need their own cluster; they disturb servers and are licensed differently |
| Everybody logs in when they like | A login storm at 08:00 is a design input |
| Images are fixed by hand | Images are versioned, tested and rolled back |
| One Connection Server | At least two, load balanced, with their own recovery plan |
| Problems arrive by phone | Login time and session latency are measured |

::: remember Three L's of VDI pain
**Login storms, Latency, Licensing.** Storage and profiles answer the first, distance and protocol the second, and an early business case the third.
:::

## Who owns the product now

Broadcom sold VMware's End-User Computing business to KKR in 2024, and it now trades as **Omnissa**. Horizon continues under that name, with documentation at docs.omnissa.com. The hypervisor underneath stayed with Broadcom, so a Horizon renewal today can mean two vendors and two negotiations ([[vmware-broadcom-changes]]).

```flashcards
Three good reasons for VDI? | Data must stay inside, unmanaged devices, or desktops that must be rebuilt identically.
Login works but the screen is black. Suspect? | The display connection blocked by a firewall (22443 for Blast to the desktop).
Which pool type suits developers? | Dedicated, because tools and local state must persist.
Which pool type needs backup? | Dedicated, because user state lives inside the VM.
Does restarting a Connection Server drop direct internal sessions? | Normally no; the display session goes straight to the desktop.
Who owns Horizon? | Omnissa, formerly VMware's End-User Computing business.
```

::: gap Interview the copy of me
- Why did demand jump from 30 to 300? Who were the users?
- How did we handle storage performance at 300 desktops?
- Which redirection policies did we lock down to protect code?
:::

## References

- Omnissa Tech Zone, *Horizon 8 Architecture*: [techzone.omnissa.com](https://techzone.omnissa.com/resource/horizon-architecture)
- Omnissa Tech Zone, *Network Ports in Horizon 8*: [techzone.omnissa.com](https://techzone.omnissa.com/resource/network-ports-horizon-8)
- Omnissa, product documentation: [docs.omnissa.com](https://docs.omnissa.com/)
