---
title: Blade servers deep dive 2: replacing 64 blades, from the measurement to the empty rack
group: infra
summary: Support for the c7000 generation has run out. How to size the new hosts from measurements instead of from the old list, why memory and not the processor decides, what happens to the licences, the order in which you empty an enclosure, what to wipe at the end, and seven interview questions.
order: 5.06
tags: blade, c7000, bl460c, end of support, hardware refresh, host sizing, consolidation, evc, vmotion, licensing cores, decommissioning, ilo security, rack servers, synergy, interview questions
links: blade-design-operations, hpe-blade-fujitsu, vsphere-design-operations, vmware-broadcom-changes, vcf-migration-path, capacity-forecast-practice, infrastructure-business-case, dc-move-execution, san-troubleshooting, tender-in-practice, project-nonerp-platform, engineered-system-lifecycle
---

*Part 2 of the deep dive on [[hpe-blade-fujitsu|HPE and Fujitsu servers]]. Previous: [[blade-design-operations|enclosure-aware design, firmware and failures]].*

I designed and built a platform on 192 HPE blades in two data centres ([[project-nonerp-platform]]). Every such platform reaches the day when it has to go. This page describes that work for a smaller, invented estate: **64 blades in four enclosures with 480 virtual machines**. The method is typical practice.

## 1. The date has passed

According to a [maintenance company's overview](https://www.hardwarewartung.com/en/hpe-bladesystem-c7000-and-c7000-platinum-eol-and-eosl/), HPE's support for the c7000 enclosure ended on **15 November 2026**. The same date is given for the [last blade generation, BL460c Gen10](https://www.hardwarewartung.com/en/hpe-proliant-bl460c-gen10-eol-and-eosl/). The source sells maintenance itself, so check the date for your serial numbers with HPE.

Nothing stops on that day. But from then on the manufacturer no longer supplies firmware, and that matters more than the spare parts. A power supply can be bought used. A correction for a security hole in the management processor can't.

So there are two questions, and they shouldn't be mixed:

- **How do we get through the next 12 months?** Spare parts in your own cupboard, maintenance by a third party, management network closed off.
- **What comes afterwards?** That's the rest of this page.

For a machine bought as one cabinet, everything reaches this date at once ([[engineered-system-lifecycle]]).

## 2. Measure, don't copy

The most common mistake is a list with two columns: old server, new server. 64 blades become 64 new servers, and you pay for a size that was guessed eight years ago.

Measure for at least one month, including a month end:

| | Installed today | Really used at the peak |
|---|---|---|
| Processor | 64 × 24 cores × 2.6 GHz = 3,994 GHz | 28% → **1,118 GHz** |
| Memory | 64 × 256 GB = 16 TB | **9.2 TB** |
| Virtual machines | 480 | 7.5 per blade |

With 30% growth over five years: 1,453 GHz and 12.0 TB.

A new host in our example has 2 × 32 cores at 2.7 GHz (173 GHz) and 1 TB of memory. It should be filled to at most 60% for the processor and 75% for memory:

```text
Processor:  1,453 ÷ (173 × 0.60)     =  14.0  →  15 hosts
Memory:    11,960 ÷ (1,024 × 0.75)   =  15.6  →  16 hosts      ← decides
Reserve for a failure and for updates            +  2
                                     =  18 hosts instead of 64
```

**Memory decides**, as it usually does with virtual machines. That's a useful insight, because you can change it. With 1.5 TB per host, memory would only need 11 hosts, and then the processor would decide with 15. The best configuration is the one where both limits lie close together. Everything beyond it is money for something that you can't use.

The calculation in GHz is careful. A modern core does more per cycle than one from 2017. Take this as an additional reserve and not as a reason to buy less, unless you've measured it.

::: remember Two limits, one winner
Calculate the number of hosts **twice**, by processor and by memory. The larger number wins. Then change the configuration until the two are close.
:::

## 3. What gets better, and what gets worse

| | 64 blades | 18 rack servers |
|---|---|---|
| Machines lost if one host fails | 7 or 8 | **about 27** |
| Lost if one enclosure fails | a quarter of everything | There's no enclosure any more |
| Electricity at high load (assumed) | 4 × 6.6 = 26 kW | 18 × 0.8 = 14 kW |
| Network cables | About 32 | 18 × 4 = 72 |
| Cores to be licensed for vSphere | 64 × 2 × **16** = 2,048 | 18 × 64 = 1,152 |

Two lines deserve a second look.

**The licences.** The old processors have 12 cores, but at least 16 per processor have to be paid for ([[vmware-broadcom-changes]]). So you've been paying for 512 cores that don't exist. The new estate needs 44% fewer. In many calculations, this alone pays a good part of the hardware. For Oracle and SQL Server, calculate separately, with their own rules ([[oracle-licensing]], [[sql-server]]).

**The failure.** When a host fails, 27 machines restart instead of eight. That isn't dangerous, but it's more noticeable. So check how long the restart of 27 machines at the same time takes, and that pairs never sit on the same host ([[vsphere-design-operations]]).

### Rack, or the next blade system?

| Choose rack servers if… | Choose a composable system such as Synergy if… |
|---|---|
| About 20 hosts are enough | You continue to need 100 or more |
| You want several manufacturers in the tender | The team already works with profiles and templates |
| GPU servers will follow | Space is really scarce |

For 18 hosts, an enclosure makes little sense any more. The advantage of blades grows with the number, and the number has just shrunk to less than a third.

## 4. The connection nobody has drawn

A blade enclosure hides a lot. Inside are switches, addresses and connections that will be *visible* in the new world. Before ordering, clarify:

- **Ports.** 18 servers with four connections need 72 switch ports at 25 Gb/s. The old enclosures needed about 32 at 10 Gb/s. Are there enough free ones, and the right optics?
- **Storage network.** The blades have WWNs that Virtual Connect assigned. New servers bring their own. So zones and access rights on the storage have to be **created in advance** ([[san-troubleshooting]]).
- **Who's responsible for the network?** In the enclosure, the server team was. Now it's the network team. That's a change in people's work, and it's better to discuss it before the first cable.
- **Power and heat per rack.** 18 servers in two racks are around 7 kW each. Check it with one feed alone.

## 5. Emptying, one enclosure after another

```mermaid
flowchart TB
  A[1 New cluster beside the old one<br/>same storage, same networks] --> B[2 Ten harmless machines<br/>two weeks of watching]
  B --> C[3 Move the rest in groups<br/>by application]
  C --> D[4 Close an enclosure<br/>only when it is empty]
  D --> E{More enclosures?}
  E -->|yes| C
  E -->|no| F[5 Wipe, dismantle,<br/>clean up the records]
```

If old and new hosts see the same storage and networks, machines can move **while they're running**. The condition is that the processors understand each other. A machine started on a new processor uses commands that the old one doesn't know, and then it can't go back. *Enhanced vMotion Compatibility* sets the new cluster to the level of the old processors for the time of the move. Afterwards you raise the level, and each machine receives the new abilities after a full power-off and start.

This doesn't work between Intel and AMD. There, each machine needs a short shutdown. For 480 machines, that's a calendar with 480 entries, and it belongs in the comparison of bids ([[tender-in-practice]]).

**Go by enclosure, not by application list alone.** Four half-empty enclosures cost nearly as much electricity, maintenance and attention as four full ones. The savings only begin when the first is switched off. So plan the groups so that enclosure 4 is empty after three weeks and not all of them after four months.

### The last five machines

There are always some left. An old Windows whose owner has retired. A machine with a USB licence key. A virtual appliance that the supplier no longer supports. Look for these **at the beginning**, because they need the longest, and they alone keep an entire enclosure alive. The question that helps: "If we switch it off on Friday, who calls on Monday?" Ask, announce, switch off, wait 30 days, then delete.

## 6. Closing down properly

A server that's been switched off still contains a lot:

- [ ] Local disks and memory cards wiped, with a record for each serial number
- [ ] **iLO and enclosure management reset.** They contain accounts, certificates and perhaps the password for the directory
- [ ] Virtual Connect profiles deleted, the configuration archived
- [ ] Zones, storage access, network addresses and switch ports removed
- [ ] Monitoring, backup and inventory cleaned up
- [ ] Maintenance contracts and licences **cancelled in writing**, with the date of the last day
- [ ] Certificate from the recycling company

The sixth is forgotten most often. A maintenance contract for scrap runs politely on for years.

### Until then: protect the management

Management processors such as iLO can do everything with a server, even when it's off. Without new firmware, the only protection that remains is the network. So: their own network, reachable only through a jump server with a second factor, no access from offices, no route to the internet. Also check whether *all* of them are in it. In each estate there's at least one whose cable once went into the wrong port.

## 7. A page for the decision

> **Proposal:** Replace 64 blades with 18 rack servers in two groups, by the end of June.
> **Why now:** The manufacturer's support has ended. No more security corrections.
> **What it costs, what it saves:** Investment X. Licences for 896 cores, about 12 kW of electricity, and the maintenance of four enclosures disappear.
> **What doesn't get better:** A failed host affects 27 machines instead of 8. More cables.
> **If we wait a year:** Third-party maintenance for Y, no firmware, higher risk. Signature required.

The fourth line is unusual in such papers. It's what makes the other four credible.

## 8. Interview questions

**"How do you size a replacement platform?"**
"From measured peaks over at least a month, plus growth, and not from the old number of servers. I calculate by processor and by memory, take the larger number and add a reserve for failure and maintenance."

**"How do you replace the platform without an outage?"**
"With a second cluster beside the old one, on the same storage and networks. The processor level is set to the old generation, so that machines can move while running and also go back. Then in groups, and one enclosure after another."

**"What's the largest cost that people overlook?"**
"Software licences per core. A few strong hosts can be much cheaper than many weak ones. The second is running old and new in parallel for months."

**"What are the disadvantages of consolidating?"**
"Each failure affects more machines. I reserve capacity for it, separate pairs, and test how long the restart takes."

**"Would you still buy blades today?"**
"For a hundred or more similar servers and a team used to it, a composable system can be right. For twenty hosts, I'd take rack servers, because the failure domain is simpler and I can choose the manufacturer again each time."

**"Support has ended, but there's no money this year."**
"Then I'd make the risk visible: what's no longer available, what we do meanwhile, until when, and who signs. Spare parts, a closed management network, and a date for the next decision."

**"What do you do with systems without an owner?"**
"Look at who connects, ask, announce, switch off, wait 30 days with a backup, delete. The announcement usually finds the owner. The switch-off always does."

::: gap Interview the copy of me
- ✏️ What happened to the 192 blades after my time?
- ✏️ How did I calculate the number of hosts then, and was it right?
- ✏️ Which machine could nobody ever switch off?
- ✏️ What would I do differently in the design today?
:::

```flashcards
When did HPE's support for the c7000 enclosure end, according to the source on this page? | 15 November 2026.
Which two calculations give the number of hosts? | One by processor and one by memory. The larger number decides.
9.2 TB used, 30% growth, 1 TB hosts filled to 75%: how many hosts by memory? | 16, before the reserve.
Why do 12-core processors cost more vSphere licences than they have cores? | At least 16 cores per processor have to be licensed.
What does EVC make possible? | Moving running machines between processor generations of the same manufacturer, and back.
Why empty one enclosure at a time? | Savings only begin when an enclosure is switched off.
What does a switched-off server still contain? | Data on disks, and accounts and certificates in its management processor.
What gets worse with fewer, larger hosts? | A failure affects more machines at once.
```

## References

- Hardwarewartung.com, *HPE BladeSystem c7000: EOL and EOSL*: [hardwarewartung.com](https://www.hardwarewartung.com/en/hpe-bladesystem-c7000-and-c7000-platinum-eol-and-eosl/)
- Hardwarewartung.com, *HPE ProLiant BL460c Gen10: EOL and EOSL*: [hardwarewartung.com](https://www.hardwarewartung.com/en/hpe-proliant-bl460c-gen10-eol-and-eosl/)
- HPE, *Best practices for managing firmware* (OneView): [hpe.com](https://hpe.com/psnow/resources/ebooks/a00115977en_us_v4/s_firmware-best-practices-cic.html)
- HPE, *Synergy 12000 Frame QuickSpecs*: [hpe.com](https://www.hpe.com/us/en/collaterals/collateral.c04815113.html)
