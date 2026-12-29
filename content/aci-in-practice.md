---
title: Networking deep dive: living with an ACI fabric
group: infra
summary: After the migration weekend. From VLANs to real groups with ESGs, a missing contract found in six steps, updating a fabric that everything depends on, the mistakes that take down more than one switch, and seven interview questions.
order: 12.1
tags: cisco aci, apic, epg, esg, endpoint security group, contract, vzany, troubleshooting, zoning rule, pctag, contract_parser, upgrade, maintenance group, vlan pool, snapshot, automation, interview questions, network operations
links: cisco-networking-aci, san-troubleshooting, segmentation-in-practice, dc-move-planning, vcf-architecture, terraform-in-practice, project-erp-migration, itil-incident-problem-change, sre-failing-safely, hpe-blade-fujitsu
---

*A deep dive that continues [[cisco-networking-aci|networking: from CCNA to ACI]]. Its sister page is about [[san-troubleshooting|storage networks]].*

The data-centre migration I led used Cisco ACI ([[project-erp-migration]]). How our fabric was set up in detail isn't described here. This page collects typical practice from Cisco's documentation, with an invented company. The words tenant, bridge domain, EPG and contract are explained in the [[cisco-networking-aci|overview]].

## 1. The morning after

After most migrations, a fabric looks like this: each old VLAN has become one bridge domain and one EPG, and a rule called **vzAny** allows everybody to talk to everybody. It works. It was the right way for the weekend.

And then it stays like that for six years. The company has bought a system that can control who talks to whom, and uses it as an expensive switch.

The way out used to be hard work, because an EPG is tied to its bridge domain. Regrouping meant touching the network. Since ACI 5 there's a second kind of group, the **ESG**, *endpoint security group*:

| | EPG | ESG |
|---|---|---|
| Groups by | Where something is plugged in (VLAN, port) | What it *is* (address, name of the machine, tag) |
| Reaches across | One bridge domain | All bridge domains of a routing area (VRF) |
| Meant for | The network | Security |

Cisco's [design guide](https://www.cisco.com/c/en/us/td/docs/dcn/whitepapers/cisco-aci-esg-design-guide.html) recommends handling all security in ESGs and leaving EPGs as a matter of cabling. **No contracts between an ESG and an EPG.** The way there has four steps:

```mermaid
flowchart LR
  A[1. All EPGs<br/>into one<br/>large ESG] --> B[2. One application<br/>gets its own<br/>ESG by tag] --> C[3. Contracts<br/>between the<br/>ESGs] --> D[4. Tighten:<br/>exact ports]
```

Step 1 changes nothing for the users and replaces the big "everybody may" rule. But the switches renumber the groups internally, and traffic can stop briefly. So it's done in a maintenance window. After that you can bring application after application out of the large group, with weeks in between. Which one first, and how you find out who talks to whom, is in [[segmentation-in-practice]].

## 2. "It's the network": a missing contract in six steps

*Monday, 09:10. The new reporting server can't reach the database. "A firewall is blocking us."*

First the layers from the [[cisco-networking-aci|overview]]: link, learned address, gateway, route. All good. The message is a *timeout*, so something is dropping silently. Now ACI itself, following [Cisco's guide](https://www.cisco.com/c/en/us/support/docs/cloud-systems-management/application-policy-infrastructure-controller-apic/218030-troubleshoot-aci-security-policies-con.pdf):

**1. Which leaf switches are involved?** The one of the source and the one of the destination. The tool *Visibility & Troubleshooting* in the APIC draws the path.

**2. Is it being dropped there?** On the leaf:

```bash
show logging ip access-list internal packet-log deny | grep 10.20.30.8
```

If the packet turns up there, you have the answer within a minute: it's a missing permission and not a broken cable.

**3. Which groups does the switch think these are?** Each group has a number, the *pcTag*. It's in the APIC under *Tenant > Operational > Resource IDs*. A surprise is frequent here: the new server is in the **wrong group**, because somebody used the old template.

**4. Which rules exist between the two numbers?**

```bash
show zoning-rule scope <number of the VRF>
```

**5. Are they being hit?** This shows the rules in readable form with counters:

```bash
contract_parser.py --vrf SAP:prod
```

If the counter of the *implicit deny* goes up with each attempt, that's proof.

**6. Whose job is it now?** In this example the contract allows port 1521, but the new database listens on 1522. The network is doing exactly what it was told. So the change is requested with a reason and an owner, and not "just opened quickly".

The most valuable sentence at the end of such a morning: *"Packet dropped at 09:14:22 on leaf 103, because there's no rule from group Reporting to group Oracle for port 1522."* No opinion, no guilt, and everyone knows what to do.

## 3. Updating what everything hangs on

The usual fear: "The controller restarts, and the data centre stands still." It doesn't. The switches continue without the controller. The danger lies somewhere else. When a switch restarts, it fetches its **whole** configuration anew. Old faults that nobody noticed become real at this moment. Cisco's [advice](https://www.cisco.com/c/en/us/support/docs/cloud-systems-management/application-policy-infrastructure-controller-apic/213618-aci-upgrade-best-practices-and-troublesh.html), in the form of a list:

**In the weeks before**
- Clear up all faults, above all "encap already used". Yes, those that have been yellow for years as well.
- Each VLAN number in only **one** VLAN pool. Overlaps are a classic that works for years and then doesn't.
- Is the jump from version to version permitted, or do you need a stop in between?
- Configuration saved to *another* server. With the encryption key. Without it, passwords are missing after a restore.
- Access to the controllers' consoles tested.

**On the day**
1. All controllers fully healthy, or you don't begin.
2. Controllers first, **one after the other**. Don't restart the second one by hand because it seems to be stuck. That can damage the shared database.
3. Then the switches in at least two groups. Two leaves that carry the same servers are **never** in the same group.
4. After the first group: stop. Check from the server side. Has every server really lost only one of its two paths?

The fourth point is the real test. There's always a server with only one cable plugged in, and nobody knew. You'd rather find it by means of a list *beforehand* than in the night.

## 4. Mistakes with a large circle

The strength of a fabric is that a change applies everywhere. That's its weakness too.

| Mistake | How far it reaches | Protection |
|---|---|---|
| Shared object changed (such as a filter used by 40 contracts) | All 40 | Look at *who uses this* before each change |
| Bridge domain deleted | A whole network | Two pairs of eyes, snapshot before |
| Interface profile with a wrong range of ports | Dozens of servers | First to one leaf |
| Two sites, one controller cluster | **Both sites** | Separate change domains ([[cisco-networking-aci]]) |

A **snapshot** before every change costs ten seconds, and the APIC shows the difference between two of them. This is also a wonderful tool on the next morning: *"What has changed since yesterday at 18:00?"* answers half of all incidents.

## 5. Clicking or writing?

200 contracts by mouse means 200 slightly different contracts. ACI has a complete interface for programs, and there's a module for Terraform and for Ansible ([[terraform-in-practice]]). A sensible beginning isn't the large one:

1. **First only read.** Every night, export the configuration into version control. You have a history at once, without having changed anything.
2. **Then what's repeated:** the new network for a project, always with the same ten objects.
3. **Then the rules**, as a table that the application team can read and request changes to itself.

And one agreement: whatever is written isn't clicked any more. Otherwise the program puts it back at night, and somebody will spend a morning looking for the "ghost".

## Seven interview questions

**1. Explain ACI to me in one minute.**
"In a normal network I configure devices. In ACI I describe who may talk to whom, once, in a controller. It distributes this to all switches. The gain is consistency, and that everything's forbidden that nobody has allowed. The price is that a mistake is distributed just as consistently."

**2. What's the difference between an EPG and an ESG?**
"The EPG follows the network, the ESG follows the application. With ESGs I can group servers from several subnets without changing an address. For new security rules I'd use ESGs only."

**3. Two servers in different groups don't reach each other. How do you proceed?**
"From below: link, learned address, gateway, route. Then the deny log on the leaf, because it says at once whether a contract is missing. Then I check whether the servers are in the right groups at all, and only then the rule itself."

**4. The whole controller cluster is down. What's happening?**
"The traffic goes on, but we can't change anything. New servers may not come up properly. So it's urgent, but not a catastrophe. I'd stop all changes and moves, and get the cluster back with the manufacturer, without experiments."

**5. How do you upgrade without an interruption?**
"With preparation: no old faults, a saved configuration, every server attached twice and *proven* to be. Then the controllers one by one, then switches in groups with a stop in between. I'd announce a window anyway."

**6. Is ACI right for a company with 60 servers?**
"Probably not. It needs people who understand it, and it pays off with many changes and many networks. For 60 servers I'd take two good switches and put the money into segmentation at the firewall."

**7. What was the network's role in your data-centre migration?**
"Cisco ACI was the network layer in the new site, together with SPARC, NetApp and NetBackup. As the project manager and technical lead I coordinated network, application and SAP teams through the cutover." *(Add whether addresses stayed the same, and what the most difficult moment was.)*

::: gap Interview the copy of me
- ✏️ Did our fabric stay "one VLAN, one group" after the migration, or did it develop further?
- ✏️ Who was allowed to change contracts, and how long did a new rule take?
- ✏️ Question 7: did the servers keep their addresses?
:::

::: remember Group, log, stop, snapshot
**Group** by application. Read the deny **log** first. **Stop** after the first half of an update. Take a **snapshot** before every change.
:::

```flashcards
What does an ESG group by? | What an endpoint is (address, name, tag), across bridge domains within one VRF.
Should contracts run between an ESG and an EPG? | No. All security belongs in ESGs.
Which command shows dropped packets on a leaf? | show logging ip access-list internal packet-log deny
What does contract_parser.py show? | The rules in readable form with hit counters.
What is a pcTag? | The number by which switches identify a group.
Why do old faults matter before an upgrade? | A restarting switch loads its whole configuration anew, and hidden faults become real.
Which leaves may never be updated together? | Two that carry the same servers.
First step towards automating ACI? | Only reading: export the configuration to version control every night.
```

## References

- Cisco, *ACI Endpoint Security Group (ESG) Design Guide*: [cisco.com](https://www.cisco.com/c/en/us/td/docs/dcn/whitepapers/cisco-aci-esg-design-guide.html)
- Cisco, *Troubleshoot ACI Security Policies: Contracts*: [cisco.com](https://www.cisco.com/c/en/us/support/docs/cloud-systems-management/application-policy-infrastructure-controller-apic/218030-troubleshoot-aci-security-policies-con.pdf)
- Cisco, *ACI Upgrade Best Practices and Troubleshooting*: [cisco.com](https://www.cisco.com/c/en/us/support/docs/cloud-systems-management/application-policy-infrastructure-controller-apic/213618-aci-upgrade-best-practices-and-troublesh.html)
