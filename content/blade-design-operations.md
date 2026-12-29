---
title: Blade servers deep dive: enclosure-aware design, firmware and failures
group: infra
summary: Designing and running virtualisation on blades. Spreading clusters across enclosures with real arithmetic, power redundancy, how Virtual Connect behaves when an uplink fails, a firmware upgrade runbook, failure cases with diagnosis, retiring a blade estate, and interview answers.
order: 5.05
tags: blade, c7000, failure domain, ha admission control, power redundancy, virtual connect, flexnic, smartlink, server profile, boot from san, firmware, spp, baseline, evacuation, refresh, interview
links: blade-to-rack-refresh, hpe-blade-fujitsu, vsphere-design-operations, vsphere-internals, san-fibre-channel, capacity-planning, project-nonerp-platform, procurement-vendor-management, itil-incident-problem-change, risk-management
---

*Part 1 of the deep dive on [[hpe-blade-fujitsu|HPE and Fujitsu servers]]. Next: [[blade-to-rack-refresh|replacing the blades]].*

The numbers below are illustrative and the practice is typical for the industry. The one fixed point from my own work is the scale: 192 blades in two data centres carrying about 1,200 virtual machines ([[project-nonerp-platform]]).

## 1. Spread the cluster, then check the arithmetic

Sixteen half-height bays invite a tidy mistake: one sixteen-host cluster per enclosure. An enclosure rarely fails completely, but a midplane fault, a bad firmware push or a power mistake affects **all** of it.

| 16-host cluster placed over | Hosts lost with one enclosure | Capacity lost | Can HA restart everything? |
|---|---|---|---|
| 1 enclosure | 16 | 100% | No |
| 2 enclosures | 8 | 50% | Only if the cluster never runs above 50% |
| 4 enclosures | 4 | 25% | Yes, with 25% reserved |
| 8 enclosures | 2 | 12.5% | Yes, close to ordinary N+2 |

**Set the software to match the hardware.** vSphere HA doesn't know what an enclosure is. With four hosts per enclosure in a sixteen-host cluster, reserve **25%** in admission control. The default of tolerating one host reserves 6.25%, which leaves most of the affected machines unable to restart after an enclosure loss.

Then place the pairs. Two domain controllers, or two nodes of a SQL cluster, need rules that keep them in different **enclosures**, not merely on different hosts. Use host groups per enclosure and VM-to-host rules, because a plain anti-affinity rule only separates hosts ([[vsphere-design-operations]]).

## 2. Power: read the redundancy mode, not the number of supplies

A chassis with six supplies can be run in different modes:

| Mode | Survives | Usable from six 2,650 W supplies |
|---|---|---|
| **N+1** | One failed supply | 5 × 2,650 = 13.3 kW |
| **N+N** (feeds A and B) | Loss of a whole power feed | 3 × 2,650 = 7.95 kW |

Example: sixteen blades drawing 350 W each need 5.6 kW. Allow about 1 kW for fans, interconnects and management and the total is 6.6 kW. That fits N+N with 17% to spare. Swap in faster processors that draw 450 W and the total becomes 8.2 kW, **over the N+N limit**. The enclosure still runs, but it has quietly lost its protection against a failed feed. Check this before every blade upgrade, and check the rack circuit and cooling at the same time.

## 3. Virtual Connect in depth

Virtual Connect sits between the blades and the data-centre switches. To the network it looks like a host with many addresses, not like another switch, so it takes no part in spanning tree.

**Profiles.** Each profile assigns MAC addresses, WWNs and network connections to a **bay**. When a blade dies, you insert a spare, power it on, and it takes over the identity. SAN zoning, LUN masking and DHCP reservations stay valid. With **boot from SAN** the replacement even starts the same operating system. That turns a hardware failure into a twenty-minute swap.

**FlexNICs.** One physical port is presented as up to four adapters with adjustable bandwidth, so management, vMotion, storage and VM traffic each get their own. With converged modules, one of the four can carry Fibre Channel over Ethernet or iSCSI.

**The failure to design for** is an uplink loss that the server can't see:

```mermaid
flowchart LR
  VM[ESXi host] -->|link still up| VC[Virtual Connect module]
  VC -. uplink down .-> SW[Core switch]
  VC -->|SmartLink turns<br/>the server port off| VM
  VM ==>|traffic moves| VC2[Partner module] --> SW2[Core switch B]
```

Without **SmartLink** the internal link stays up while traffic goes nowhere, and ESXi has no reason to fail over. With it, the module drops the server-facing port when all its uplinks are gone, and NIC teaming reacts at once. Test it by pulling the uplinks, not by reading the configuration.

## 4. Firmware: the real risk in a blade estate

Everything in the enclosure has firmware, and the parts must agree: Onboard Administrator, Virtual Connect, iLO, system ROM, network and storage adapters, and the drivers in ESXi. Most serious blade incidents are **combinations** nobody tested.

**Runbook** (typical practice):

1. **Pick a baseline.** One vendor-tested bundle for the whole estate (HPE publishes the Service Pack for ProLiant). Check it against the VMware compatibility guide for the exact adapter and driver.
2. **Read the order of upgrade** in the release notes. Management layer, interconnects and servers have dependencies, and the order isn't the same for every release.
3. **Prove it** on one non-production enclosure, including a failover test, and leave it running for a week or two.
4. **Back up** the Onboard Administrator and Virtual Connect configurations.
5. **Upgrade one interconnect module at a time.** Confirm that every host still has both paths before touching the second.
6. **Upgrade servers one by one:** maintenance mode, upgrade, boot, check paths and adapters, return to service.
7. **Never work on both data centres in the same week.** The second site is the rollback plan.

A quick check from each ESXi host before and after:

```bash
esxcli network nic list                    # link state, driver and speed
esxcli storage core path list | grep -c "State: active"
esxcli software vib list | grep -i -E "nic|hba|fc"
```

If the number of active paths differs from the number you wrote down before starting, stop.

## 5. Failure cases

| Symptom | Likely cause | Reasoning |
|---|---|---|
| All blades in one enclosure lose one network path | An interconnect module or its uplinks | Sixteen adapters don't fail together; look for what they share |
| One blade loses both paths | The blade, its mezzanine card or its profile | Neighbours are fine, so the shared parts are fine |
| A new blade doesn't power on | Power budget reached, or the profile isn't assigned | The enclosure refuses power it can't guarantee |
| Fans run at full speed | An empty bay without a blank, or a failed fan | Air takes the open path and starves the blades |
| Storage paths flap after an upgrade | Adapter driver and firmware mismatch | Compare with a host that is still on the old version |

The habit behind the table: **ask what the affected machines share, and what the healthy ones don't.**

::: story Say it in an interview
"A blade platform taught me to draw failure domains before drawing servers. When somebody shows me redundant hosts, I ask which chassis, which power feed and which switch they share. The same question works for availability zones in the cloud."
:::

## 6. Retiring a blade estate

At the end of support the choice is wider than the next blade generation:

| Option | Good | Costly |
|---|---|---|
| Same vendor's composable platform | Familiar operations, profiles carry over in concept | New frames and modules; lock-in continues |
| Dense rack servers | Open choice, simple failure domains | More cabling; new network design |
| Hyperconverged nodes | Removes the separate SAN | Compute and storage grow together; licensing |
| Cloud | No hardware cycle | Running cost, data gravity, migration effort |

**Count licences before choosing.** vSphere is licensed per core with a 16-core minimum per processor ([[vmware-broadcom-changes]]), and Oracle rules can reach every host in a cluster ([[oracle-licensing]]). Replacing 192 older blades with a few dozen modern hosts changes the software bill as much as the hardware bill.

The whole replacement, with a calculation, is in [[blade-to-rack-refresh|part 2]].

## 7. Interview questions, with answers

**"Blades or rack servers for a new platform?"**
Rack servers in most cases today. They give simpler failure domains, vendor choice and room for GPUs. I'd choose a blade or composable platform when there is an existing investment, tight space, and a team that already automates through its profiles.

**"How do you protect against an enclosure failure?"**
Spread each cluster over at least four enclosures, reserve that share of capacity in admission control, keep redundant VM pairs in different enclosures, use N+N power on two feeds, and then test by isolating an enclosure before go-live.

**"Tell me how you'd run firmware on 192 servers."**
One validated baseline, a pilot enclosure, one interconnect at a time, rolling maintenance mode, sites in separate weeks, and an inventory report that shows drift from the baseline. The important part is the stop rule: any missing path halts the work.

```flashcards
A 16-host cluster over 4 enclosures: capacity to reserve? | 25%.
Why isn't a VM anti-affinity rule enough on blades? | It separates hosts, but two hosts can share one enclosure.
N+N versus N+1 power? | N+N survives losing a whole feed; N+1 survives one failed supply.
What does SmartLink do? | Drops the server-side link when the module loses its uplinks, so teaming fails over.
What makes swapping a dead blade quick? | The profile belongs to the bay, so MACs and WWNs stay the same.
Stop rule during a firmware upgrade? | Any missing path compared with the count taken before.
First question when several servers fail together? | What do they share?
```

## References

- HPE, *BladeSystem c7000 Enclosure QuickSpecs* (copy hosted by a reseller): [andovercg.com](https://andovercg.com/datasheets/hpe-BladeSystem-c7000-Enclosure-c04128339.pdf)
- HPE, *Smart Link* (behaviour when uplinks are lost): [hpe.com](https://hpe.com/psnow/resources/ebooks/a00115977en_us_v4/s_cicug-netoverview-enet-smartlink-about-cic.html)
- HP, *Overview of HP Virtual Connect technologies* (white paper): [cdw.com](https://webobjects.cdw.com/webobjects/media/pdf/hp/White-Paper-Overview-of-HP-Virtual-Connect-technologies.pdf)
- Broadcom, *vSphere HA admission control*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Barroso, L. A., Hölzle, U., Ranganathan, P. (2018). *The Datacenter as a Computer*, 3rd ed. Morgan & Claypool. [doi:10.2200/S00874ED3V01Y201809CAC046](https://doi.org/10.2200/S00874ED3V01Y201809CAC046)
