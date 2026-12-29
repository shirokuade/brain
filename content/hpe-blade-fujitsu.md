---
title: HPE BladeSystem and Fujitsu modular servers
group: infra
summary: Chapter hub and quick recall. The physical layer under a 1,200-VM platform, why an enclosure is one machine as far as failure is concerned, and what blade thinking still teaches in a cloud era.
order: 5
tags: hpe, bladesystem, c7000, virtual connect, onboard administrator, ilo, synergy, oneview, fujitsu, primergy, bx900, bx400, irmc, firmware, failure domain
links: blade-to-rack-refresh, blade-design-operations, project-nonerp-platform, vmware-vsphere, oracle-sparc-solaris, sparc-m12-xscf, capacity-planning, procurement-vendor-management, san-fibre-channel
---

The [[project-nonerp-platform|non-ERP platform]] ran on **192 HPE blade servers** across two data centres, and I also worked with **Fujitsu modular servers**. If all 192 were half-height blades, they would fill exactly **twelve** c7000 enclosures. That is a useful way to see the platform: not 192 servers, but about a dozen shared chassis on which 1,200 virtual machines depended.

::: tip Go deeper
[[blade-design-operations|Blade design and operations]] covers enclosure-aware cluster design with worked numbers, Virtual Connect in depth, the firmware runbook, failure cases and interview answers. [[blade-to-rack-refresh|Replacing 64 blades]] covers the end of support, sizing the new hosts, and emptying the enclosures.
:::

## Inside a c7000 enclosure

```mermaid
flowchart TB
  subgraph ENC["HPE BladeSystem c7000 · 10U"]
    direction TB
    B["Up to 16 half-height<br/>or 8 full-height blades"]
    MID["Midplane<br/>every signal passes here"]
    B --- MID
    MID --- IC["8 interconnect bays<br/>LAN and SAN modules in pairs"]
    MID --- PW["Up to 6 power supplies<br/>up to 10 fans"]
    MID --- OA["1 or 2 Onboard Administrators"]
  end
  IC --> LAN[Data centre LAN]
  IC --> SAN[SAN fabrics A and B]
```

| Part | What it does | What to ask in a design review |
|---|---|---|
| **Blade** | Processors, memory, small local disk, mezzanine adapters | Which mezzanine slot maps to which interconnect bay? |
| **Interconnect bays** | Switches, pass-through or Virtual Connect modules | Are they in redundant pairs, with separate uplinks? |
| **Virtual Connect** | Gives each bay a **server profile** with its network identity | Who owns it, the server team or the network team? |
| **Onboard Administrator (OA)** | Manages the enclosure: power, cooling, inventory, access to each blade's iLO | Is there a second one? It is an option, not standard |
| **iLO** | Remote console and power for one server | Is it on an isolated management network? |

## Fujitsu's equivalent

| | HPE | Fujitsu PRIMERGY |
|---|---|---|
| Large chassis | c7000, 16 half-height blades | **BX900**, 18 server blades |
| Small chassis | c3000, 8 half-height blades | **BX400**, 8 server or storage blades |
| Enclosure management | Onboard Administrator | Management blade (MMB) |
| Server management | iLO | **iRMC** |
| Virtual network identity | Virtual Connect | ServerView Virtual-IO Manager |
| Fleet software | OneView | ServerView, later Infrastructure Manager |

The ideas transfer almost one to one, which is the practical value of having used both. Fujitsu also designed the processor in the **SPARC M12**, so one vendor name covers two very different worlds in my career ([[sparc-m12-xscf]]). That UNIX line has an end date: Fujitsu announced in 2022 that it would stop selling UNIX servers in 2029 and end support in 2034 ([TechRadar](https://www.techradar.com/news/fujitsu-is-ending-its-mainframe-and-unix-services)).

## Why blades won, and why many moved on

Blades solved the problems of their time: hundreds of cables, scarce rack space, and servers that took a week to connect. Their price was a **shared fate** and a **vendor lock** on every module in the chassis.

Two things changed. Rack servers became dense enough that a few large hosts replaced a chassis, and 25/100 GbE reduced cabling to two or four links per server. HPE's follow-on is **Synergy**, whose 12000 frame takes up to **12 half-height or 6 full-height** compute modules ([specifications](https://www.hpe.com/us/en/collaterals/collateral.c04815113.html)) and is driven by templates through OneView. GPU servers, with their power and cooling needs, have pushed new builds back to rack form.

::: remember Dense, shared, profiled
**Dense** saves space. **Shared** means one failure domain. **Profiled** means the identity belongs to the slot, not to the metal.
:::

```flashcards
Half-height blades in a c7000? | 16 (or 8 full-height).
Enclosures needed for 192 half-height blades? | 12.
What does a Virtual Connect server profile hold? | Network identity: MAC addresses, WWNs and connections, tied to a bay.
Is a second Onboard Administrator standard? | No, it is an option worth specifying.
Server blades in a Fujitsu BX900 and BX400? | 18 and 8.
Fujitsu's counterpart to iLO? | iRMC.
Half-height modules in an HPE Synergy 12000 frame? | Up to 12.
```

::: gap Interview the copy of me
- Which Fujitsu models did I run, for which workloads? PRIMERGY BX/CX, or the SPARC M12 that Fujitsu builds?
- One hardware incident (firmware bug, Virtual Connect issue, failed midplane?) and the lesson.
:::

## References

- HPE, *BladeSystem c7000 Enclosure QuickSpecs* (copy hosted by a reseller): [andovercg.com](https://andovercg.com/datasheets/hpe-BladeSystem-c7000-Enclosure-c04128339.pdf)
- HPE, *Synergy 12000 Frame QuickSpecs*: [hpe.com](https://www.hpe.com/us/en/collaterals/collateral.c04815113.html)
- Fujitsu, *PRIMERGY BX2580 M2 system configurator* (blades per BX900 and BX400 chassis): [sp.ts.fujitsu.com](https://sp.ts.fujitsu.com/dmsp/Publications/public/cnfgBX2580M2.pdf)
- Fujitsu (2010), *PRIMERGY BX400 Opens Up Blade Computing*: [fujitsu.com](https://www.fujitsu.com/lu/about/resources/news/press-releases/2010/Fujitsu-s-PRIMERGY-BX400-Opens-Up-Blade-Computing-for.html)
