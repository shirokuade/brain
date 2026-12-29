---
title: Server hardware: HPE BladeSystem and Fujitsu modular servers
group: infra
summary: Blade enclosures, Virtual Connect, modular x86 servers, firmware discipline and failure domains. The physical layer under the virtual one.
order: 5
tags: hpe, blade, c7000, synergy, virtual connect, oneview, ilo, fujitsu, primergy, irmc, x86, hardware
links: project-nonerp-platform, vmware-vsphere, oracle-sparc-solaris, capacity-planning, procurement-vendor-management
---

The [[project-nonerp-platform|non-ERP platform]] ran on **192 HPE blade servers**, and I also worked with **Fujitsu modular servers**. Knowing hardware well matters even in a cloud era: it is how you reason about failure domains, firmware risk and real capacity.

## HPE BladeSystem in one picture

```mermaid
flowchart TB
  subgraph ENC[HPE BladeSystem c7000 enclosure · 10U]
    direction LR
    B1[Blade 1] --- B2[Blade 2] --- B3[…] --- B16[Blade 16]
  end
  ENC --- OA[Onboard Administrator<br/>enclosure management]
  ENC --- VC[Virtual Connect modules<br/>LAN + SAN, server profiles]
  ENC --- PSU[Shared power supplies & fans]
  VC --> LAN[Core network]
  VC --> SAN[FC / iSCSI storage]
```

| Concept | Why it matters |
|---|---|
| **Up to 16 half-height blades** per c7000 | Density: fewer cables, less rack space, shared power and cooling |
| **Virtual Connect** | Virtualises MAC/WWN addresses in *server profiles*, so a blade can be replaced without re-zoning the SAN or changing network config |
| **Onboard Administrator / iLO** | Out-of-band management of enclosure and each server |
| **Shared midplane, power, interconnects** | The enclosure is a **failure domain**: spread cluster hosts across enclosures |
| **HPE Synergy + OneView** | The successor generation: composable infrastructure, templates via API |

## Fujitsu modular servers

Fujitsu's **PRIMERGY** family includes rack, tower, blade (BX) and multi-node / scale-out (CX) systems, managed with **iRMC** (integrated Remote Management Controller) and ServerView. Fujitsu also co-developed and manufactured the **SPARC M10/M12** servers that Oracle sold, which links this page to [[oracle-sparc-solaris]].

::: gap Interview the copy of me
- Which Fujitsu models did I run, for which workloads? PRIMERGY BX/CX, or the SPARC M12 that Fujitsu builds?
- One hardware incident (firmware bug, Virtual Connect issue, failed midplane?) and the lesson.
:::

## Hardware discipline (typical practice)

- **Firmware baselines**: run validated firmware/driver bundles (HPE Service Pack for ProLiant) matched to the hypervisor compatibility guide; upgrade enclosure by enclosure.
- **Hardware compatibility list (HCL)**: check every component against the VMware/OS HCL before buying.
- **Spares and support level**: 4-hour onsite support for production; a few spare blades for fast swap.
- **Lifecycle**: plan refresh at end of support, typically 5–7 years; align with depreciation.

::: remember Blades in one line
**Dense, shared, profiled.** Dense racks, shared enclosure (a failure domain), and server profiles that make the hardware replaceable.
:::

```flashcards
How many half-height blades fit in a c7000? | 16.
What does Virtual Connect virtualise? | MAC addresses and WWNs, via server profiles, so blades are swappable.
Fujitsu's remote management controller? | iRMC.
Why spread a vSphere cluster across enclosures? | An enclosure failure would otherwise take down the whole cluster.
```

## References

- HPE BladeSystem c7000 enclosure documentation: [hpe.com support](https://support.hpe.com/)
- HPE Synergy and OneView: [hpe.com/synergy](https://www.hpe.com/us/en/integrated-systems/synergy.html)
- Fujitsu PRIMERGY servers (now sold by Fujitsu subsidiary Fsas Technologies): [fujitsu.com/primergy](https://www.fujitsu.com/primergy)
