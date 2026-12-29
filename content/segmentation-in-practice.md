---
title: Security deep dive 1: segmentation without stopping the company
group: practice
summary: A flat network with 250 servers becomes a house with doors. Which doors to build first, how to learn what talks to what, rules that say why they exist, the night on which everything was "suddenly" blocked, and how to measure success with one number.
order: 14.1
tags: segmentation, microsegmentation, zero trust, firewall, aci, nsx, management network, lateral movement, jump host, pam, east-west traffic, rule lifecycle, permissive mode, blast radius, legacy, ot, cisa
links: zero-trust-security, security-incident-48-hours, cisco-networking-aci, azure-network-deep-dive, kubernetes-security-questions, ad-operations-security, itil-incident-problem-change, dr-patterns-ransomware, nis2-dora-compliance, stakeholder-management, aci-in-practice
---

*Part 1 of the [[zero-trust-security|security chapter]]. Next: [[security-incident-48-hours|the first 48 hours of an attack]].*

I've worked with network segmentation in ACI ([[cisco-networking-aci]]). This page isn't about a product, though. It's about the *project*, because that is where segmentation fails. The company is invented, and the method is typical practice, in line with [guidance from the American agency CISA](https://www.cisa.gov/sites/default/files/2025-07/ZT-Microsegmentation-Guidance-Part-One_508c.pdf).

## 1. What do you win?

In the 2026 edition of Verizon's study of data breaches, [31% began with an exploited weakness](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds), for the first time more than with stolen passwords. And only [26% of the weaknesses known to be exploited](https://www.helpnetsecurity.com/2026/05/20/verizon-2026-dbir-findings) were completely repaired. The median time was 43 days.

Read it soberly: **some day somebody will be inside**. The question is how far they get. Let's calculate it:

```text
Flat network     one infected server reaches 249 others
With doors       the same server reaches 6: its database, two sign-in servers,
                 name service, monitoring, backup
```

Security people call it the *blast radius*. Segmentation doesn't prevent the fire. It's the fire door.

## 2. Not the finest first, but the most useful

A classic mistake is to start with 250 small zones. Begin with four doors that bring 80% of the benefit:

| Door | Between | Effort |
|---|---|---|
| **1. Management** | Office → consoles of hypervisor, storage, iLO, switches | Days |
| **2. Backup** | Everything → backup system | Days |
| **3. Office and servers** | Laptops reach applications, but no server's administration ports | Weeks |
| **4. Production and test** | Test must not reach production | Weeks |
| Later: per application | Each application has its own room | Months to years |

The first door is almost free. How many people need the hypervisor's login page? Eight. How many can open it? Try it from an ordinary laptop, today. The usual answer is: everybody.

```mermaid
flowchart LR
  O[Office] -->|443 only| A[Applications]
  O -.->|blocked| M[Management]
  J[Jump host<br/>strong sign-in,<br/>recorded] --> M
  AD[8 administrators] --> J
  A --> D[(Databases)]
  M --> D
```

## 3. Finding out who talks to whom

Between 250 servers there are 31,125 possible pairs. In reality, perhaps 900 are used. Nobody knows which. So listen before you write rules:

1. **Collect connections** for at least five weeks, so that a month-end is included. Sources: the switches (NetFlow), the hypervisor, the firewall, or `ss -tn` on the servers.
2. **Group by application**, not by address. "Invoices, web layer" survives the next move, 10.20.4.17 doesn't.
3. **Show it to the owner.** Not "please approve these 84 rules", but: *"Your application talks to these five others. Which one surprises you?"* In my invented company, someone finds a connection to a server that was switched off in 2021, and one to an address in another country.
4. **Ask about what's rare.** Year-end closing, disaster recovery test, the audit in October. Whatever doesn't happen in five weeks isn't in the data.

The surprises are a gift. Many companies earn the project's cost back here already, before the first rule.

## 4. A rule must say why it exists

```text
Bad     permit tcp 10.20.4.0/24 any

Good    From     Invoices, application layer
        To       Invoices, database
        Service  SQL, 1433
        Why      Normal operation
        Owner    Finance applications, A. Lind (invented)
        Review   March 2028
```

After three years nobody dares to delete a rule without an owner. It stays, like a key whose door has been forgotten. So: no rule without a **reason, an owner and a date**. And once a year, remove those that weren't used for 180 days. First switch them to "log only" for a month, and then delete them.

## 5. Enforcing: slowly, and never on Friday

| Week | State |
|---|---|
| 1–5 | Listen |
| 6 | Rules written, in **log-only** mode. What *would* be blocked? |
| 7–10 | Each day, look at the hits. A forgotten connection becomes a rule |
| 11 | No unexplained hits for ten days, and a month-end in between? Switch to blocking |
| 12 | Next application |

Choose as the first application one that is real, harmless and has a patient owner. The first enforcement will go wrong somewhere, and it should be cheap when it does.

And prepare for the night on which "suddenly nothing works". After an enforcement, segmentation is guilty of everything, even of a full disk. Give the service desk three things:

- A page on which they can see within a minute **whether something was blocked** between A and B.
- A procedure to open a connection at night, which **expires after 72 hours** by itself, and which someone looks at the next morning.
- One name to call.

Without the second point, somebody will write "permit any any" at 3 a.m., and it will still be there in three years.

## 6. The difficult cases

**The old machine that can't do anything.** The control computer with Windows XP in the workshop can't be patched, and an agent can't be installed. That's precisely why it belongs behind a door: a small zone of its own, one connection out, nothing in. CISA makes the same point: devices like these are difficult to segment *and* need it most.

**The system that must reach everything.** Monitoring, backup, software distribution. They're the attacker's favourite, because the doors are already open for them. So turn the direction around where possible: the server reports to the monitoring, and not the other way round. Treat what remains like a domain controller ([[ad-operations-security]]).

**The laptop at home.** A VPN that opens the whole network is a long cable into the building. Better is access to *one application*, with a check of the person and the device.

**Encrypted traffic.** You see that A talks to B, but not what. For segmentation that's enough. Whoever wants to look inside needs a very good reason and a conversation with the works council.

In a Cisco ACI fabric, the groups and the log for this work have names and commands of their own ([[aci-in-practice]]).

## 7. One number for the management

Not "we have 1,400 rules". That's more of a problem than a success. Rather:

> **From an ordinary laptop, how many servers can I reach on an administration port?**
> January: 250. June: 31. December: **0**.

You can measure it with a simple scan (with written permission!), everybody understands it, and it can't be made prettier. Repeat it each quarter, since networks grow back like gardens.

::: gap Interview the copy of me
- ✏️ How did we find out in our ACI project which systems talk to each other?
- ✏️ What did we block by accident, and how did we notice?
- ✏️ Today: could I open the vCenter login page from an ordinary office computer?
:::

::: remember Listen, group, explain, enforce
**Listen** for a month-end. **Group** by application. **Explain** each rule with owner and date. **Enforce** one at a time.
:::

```flashcards
What does segmentation achieve if it doesn't prevent an intrusion? | It limits how far the attacker gets, the blast radius.
Which door do you build first? | The one to the management networks of hypervisor, storage and switches.
How long do you listen before writing rules? | At least five weeks, including a month-end, and ask about rare events.
What belongs to each firewall rule? | Reason, owner and review date.
What is log-only mode for? | It shows what would be blocked before anything is.
How do you open a connection at night safely? | With a procedure that expires by itself, for example after 72 hours.
Why is monitoring a dangerous system? | It may reach everything, so an attacker who takes it can too.
One number that shows success? | How many servers an ordinary laptop can reach on administration ports.
```

## References

- CISA (2025), *Microsegmentation in Zero Trust, Part One: Introduction and Planning*: [cisa.gov](https://www.cisa.gov/sites/default/files/2025-07/ZT-Microsegmentation-Guidance-Part-One_508c.pdf)
- Verizon (May 2026), on the *2026 Data Breach Investigations Report*: [verizon.com](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds)
- Help Net Security (May 2026), *Verizon 2026 DBIR findings*: [helpnetsecurity.com](https://www.helpnetsecurity.com/2026/05/20/verizon-2026-dbir-findings)
- NIST SP 800-207 (2020), *Zero Trust Architecture*: [doi.org](https://doi.org/10.6028/NIST.SP.800-207)
