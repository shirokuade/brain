---
title: VDI deep dive: sizing, protocols, images, security and slow logons
group: infra
summary: The engineering behind a good virtual desktop. A worked sizing for 300 desktops, Horizon scale limits, the display protocol and port map, golden-image practice, finding out why logon is slow, protecting source code, recovery planning, and interview answers.
order: 3.1
tags: vdi, sizing, cpu ready, login storm, boot storm, iops, blast, pcoip, ports, golden image, instant clone, fslogix, dynamic environment manager, app volumes, gpo loopback, clipboard, usb redirection, data loss prevention, interview
links: vdi-horizon, vsphere-design-operations, vsphere-internals, storage-fundamentals, ad-operations-security, zero-trust-security, capacity-planning, bcp-dr-fundamentals, gpu-infrastructure
---

*Deep dive for the [[vdi-horizon|virtual desktop chapter]]. Next: [[vdi-daily-operation|a day in the life of 300 desktops]].* Numbers are illustrative and show the method. Practice is typical for the industry.

## 1. Sizing 300 developer desktops

Assume 4 vCPU, 16 GB and 100 GB of disk each, on hosts with two 24-core processors.

```text
CPU     300 × 4 vCPU           = 1,200 vCPU
        ÷ 6 vCPU per core      =   200 cores
        ÷ 48 cores per host    =   4.2  → 5 hosts, + 1 spare = 6

Memory  300 × 16 GB            = 4,800 GB
        ÷ 5 surviving hosts    =   960 GB per host
        + hypervisor overhead  → order 1.5 TB per host, not 1 TB

Disk    300 × 100 GB           =  30 TB provisioned (less with thin disks and dedupe)
        300 × 25 IOPS steady   = 7,500 IOPS, mostly writes
```

Three lessons sit in those lines:

- **Memory, not CPU, sets the host size.** Don't overcommit memory for desktops that hold unsaved work.
- **The ratio of 6 vCPU per core is an assumption to test.** Watch **CPU Ready**. As a working rule, above about 5% per vCPU people start to feel it. Developers who compile code need a lower ratio than office users.
- **Desktops write more than they read** once they are running, the reverse of boot. Size storage for writes and for latency.

**The login storm.** If 300 people log on within 30 minutes, that is ten a minute. With a logon taking 45 seconds of heavy work, seven or eight are in progress at any moment, which is manageable. After an outage all 300 return within five minutes: sixty a minute, and **45 at once**. Size for the return after an outage, not for a normal morning.

### Scale limits to remember

From Omnissa's [architecture guide](https://techzone.omnissa.com/resource/horizon-architecture):

| Component | Guidance |
|---|---|
| One Connection Server | Up to 4,000 sessions, or 2,000 when display traffic is tunnelled through it |
| One pod | Up to 7 Connection Servers and 20,000 active sessions |
| One vCenter Server | 20,000 instant clones or 4,000 full clones |
| Standard gateway appliance | About 2,000 sessions |

At 300 desktops no limit is close. The reason for **two** Connection Servers and **two** gateways is availability, not load. All Connection Servers of a pod must be in **one** data centre, so a second site means a second pod.

## 2. Protocol and ports

| From | To | Port | For |
|---|---|---|---|
| Internet client | Gateway | TCP 443, optional UDP 443 | Logon |
| Internet client | Gateway | TCP/UDP 8443 (or 443) | Blast display |
| Gateway | Connection Server | TCP 443 | Logon |
| Gateway or internal client | Desktop | TCP/UDP **22443** | Blast display |
| Gateway or internal client | Desktop | TCP/UDP 4172 | PCoIP, if used |
| Gateway or internal client | Desktop | TCP 32111, 9427 | USB; drives, multimedia, printing |

Source: [Network Ports in Horizon 8](https://techzone.omnissa.com/resource/network-ports-horizon-8). **Close what you don't use.** A port kept shut is a stronger control than a policy setting.

**UDP matters on poor links.** TCP must resend a lost packet and hold back everything behind it, so 1–2% loss makes a desktop feel sticky. Blast over UDP copes far better. If home users complain and office users don't, check whether UDP is blocked and Blast has quietly fallen back to TCP.

**Affinity in the load balancer.** The display connection must arrive at the **same gateway** that authenticated the user, otherwise the gateway drops it. This is the classic fault after adding a second gateway: half of all sessions fail, apparently at random.

**Latency has a floor.** A Carnegie Mellon study of thin clients rated a total response under **150 ms** as crisp, and found it noticeable to annoying from there up to a second ([Tolia et al., 2006](https://www.pdl.cmu.edu/ftp/associated/tolia06-ieee.pdf)). The network round trip is only part of that total, so practitioners aim for well under 100 ms on the wire. No setting repairs distance, so place desktops near their users or near their data, and decide which matters more.

## 3. Golden images

An image is software and deserves the same discipline:

1. **Build from a script**, not from last year's image. Hand-changed images collect faults nobody can explain.
2. **Order the agents:** hypervisor tools first, then the Horizon agent, then others, following the product's documentation for that release.
3. **Optimise** with the vendor's tool. Remove scheduled tasks and background services that would run on 300 machines at the same second.
4. **Keep it small.** Applications that change often belong in a separate layer or package.
5. **Snapshot with a version name**, test with a pilot pool, then schedule the change for the whole pool.
6. **Keep the previous snapshot.** Rollback is then a pool change of minutes.

With **instant clones** the pool is rebuilt from the new snapshot. Provisioning mode B, which has no parent VMs held in memory on every host, is the documented default.

## 4. Why is logon slow?

It is the most common complaint, and it is measurable. Split the time:

```mermaid
flowchart LR
  A[Broker and<br/>power-on] --> B[Authentication<br/>DNS, domain controller] --> C[Group Policy<br/>and scripts] --> D[Profile load] --> E[Shell and<br/>start-up apps]
```

| Phase | Typical cause | Fix |
|---|---|---|
| Broker | No spare desktops powered on | Raise the number of ready spares before 08:00 |
| Authentication | Wrong site mapping, a distant domain controller | Fix AD sites and subnets ([[ad-internals]]) |
| Policy | Drive maps, printers, old logon scripts | Remove or run after logon; check with `gpresult /h` |
| Profile | Large roaming profiles, thousands of small files | Container-based profiles; exclude caches |
| Shell | Ten programs starting by themselves | Clean the image |

Take a baseline of ten logons before changing anything. Policy meant for desktops must apply to users **only while on a virtual desktop**, which is what **loopback processing** does ([[ad-operations-security]]).

## 5. Protecting source code

The aim of a developer platform is usually that code stays inside. Think in terms of **ways out**:

| Way out | Control |
|---|---|
| Clipboard | Off, or one direction only: into the desktop |
| Client drives and USB | Off by policy **and** the port closed |
| Printing | Off, or to controlled printers |
| Internet from the desktop | Proxy with an allow list; no personal mail or file sharing |
| Movement to other systems | Network segmentation per pool |
| Photographs of the screen | Can't be prevented. Watermarks discourage it and support an investigation |

Be honest with the business about the last row. VDI raises the effort and leaves evidence. It isn't a guarantee.

Then the reverse question: **who administers the platform?** An administrator with access to the hypervisor can copy a whole desktop. Apply the same tiering and logging as for domain controllers.

## 6. Recovery

Ask what users need on the day, not how to copy 300 machines.

- **Floating pools:** replicate the image, the profiles and the applications. The second site builds desktops when needed.
- **Dedicated pools:** replicate the machines, or accept rebuilding them. If code is in a repository and documents are on a share, a rebuilt desktop loses only comfort.
- **Dependencies first:** identity, DNS, certificates, licence servers, gateways. A desktop nobody can log on to isn't recovered.

And remember that VDI often **is** the continuity plan for office staff, so its recovery target should be shorter than that of the applications people open from it ([[bcp-dr-fundamentals]]).

::: remember Measure what the user feels
**Logon time, round trip, CPU Ready.** Three graphs explain nearly every complaint.
:::

## 7. Interview questions, with answers

**"You need to grow a VDI service tenfold. Where do you begin?"**
With the users. I'd group them by what they do, measure real usage on the existing desktops, and decide which group truly needs dedicated machines. Then a separate cluster sized for memory and for the return after an outage, automated images, and measurements from the first day. Growth goes in waves of 50, with a check on logon time before the next one.

**"Users say it is slow."**
I'd ask whether it is slow to log on or slow to use, for one person or for many, and in the office or at home. That separates profile and policy problems from host contention and from network trouble. Then I'd look at logon phases, CPU Ready and round-trip time, in that order.

**"VDI or laptops for 300 developers?"**
It depends on the code. If it may live on managed, encrypted laptops, laptops win on cost and experience. If a contract or regulation keeps it inside, VDI earns its price. A middle way is cloud or container-based development environments, which protect the code without streaming a whole desktop.

```flashcards
What usually sets VDI host size, CPU or memory? | Memory, because it shouldn't be overcommitted.
CPU Ready level where users start to notice? | About 5% per vCPU, as a working rule.
Sessions per Connection Server, direct and tunnelled? | 4,000 and 2,000.
May one Horizon pod span two data centres? | No; use a second pod.
Blast port on the desktop? | TCP/UDP 22443.
Half of sessions fail after adding a second gateway. Why? | Missing affinity: the display connection reaches a gateway that didn't authenticate the user.
What is loopback processing for? | Applying user policy only when the user is on a virtual desktop.
Which leak can VDI not stop? | Someone photographing the screen.
```

## References

- Omnissa Tech Zone, *Horizon 8 Architecture*: [techzone.omnissa.com](https://techzone.omnissa.com/resource/horizon-architecture)
- Omnissa Tech Zone, *Network Ports in Horizon 8*: [techzone.omnissa.com](https://techzone.omnissa.com/resource/network-ports-horizon-8)
- Microsoft Learn, *Loopback processing of Group Policy*: [learn.microsoft.com](https://learn.microsoft.com/en-us/troubleshoot/windows-server/group-policy/loopback-processing-of-group-policy)
- Tolia, N., Andersen, D. G., Satyanarayanan, M. (2006). *Quantifying Interactive User Experience on Thin Clients.* IEEE Computer 39(3). [pdl.cmu.edu](https://www.pdl.cmu.edu/ftp/associated/tolia06-ieee.pdf)
