---
title: Private cloud, chargeback and the 17-hour DR test
group: career
summary: As infrastructure and cloud architect: a VMware private cloud with software-defined networking, a price list made with finance, and a 17-hour recovery test with business users that met its target.
order: 7
years: 2022–2023
tags: private cloud, sdn, nsx, chargeback, showback, finops, bcp, dr test, rto, rpo, srm
links: career-journey, project-erp-migration, era-service-delivery, bcp-dr-fundamentals, chargeback-finops, vmware-srm, vmware-vsphere, vrealize-automation, netbackup-backup, service-ownership-lifecycle, capacity-planning
---

In 2022 the estate in two data centres was large: more than **1,200 virtual machines, about 200 hypervisor hosts, 80 Oracle Solaris servers, 3 PB of storage and 1 PB of backup**. As **infrastructure and cloud architect** I worked on two questions that size makes urgent. *Who is using all this?* And *would we really get it back?*

## 1. A private cloud with a price

I built a **VMware private cloud with software-defined networking and integrated backup**, and created a **pricing and chargeback model together with finance**.

```mermaid
flowchart LR
  CAT[Catalogue<br/>what can be ordered] --> SD[Compute, network,<br/>storage and backup<br/>as one platform]
  SD --> MET[Metering<br/>who uses what] --> PR[Price list<br/>agreed with finance]
  PR -->|better decisions| CAT
```

**Software-defined networking** is what makes the rest possible. If a new system still waits a week for a VLAN and a firewall change, the cloud is only a faster way to join a queue. With the network described in software, segments and rules are created with the machine and removed with it.

**The price** changes the conversation. The same four-processor server is "small" to the person who asks and one of 1,200 to the person who runs it. A monthly figure gives them a common language. The full method, with a worked rate card and the mistake that quietly loses money, is in [[chargeback-finops]].

## 2. Seventeen hours that proved it

I led the **business continuity plan for the secondary data centre** and a **17-hour recovery test with business users**. It included resilience and reliability tests and **full interruption tests** with prepared scenarios. The **recovery-time target was met**, and we listed weaknesses in procedures and systems to improve.

Three details give that sentence its meaning.

**Full interruption** is the strictest kind of test. A paper review shows that a plan exists. A parallel test shows that a copy starts. Only an interruption shows that the business can *work* on the copy, since the original isn't there to help.

**Seventeen hours is the length of the test, not the recovery time.** People confuse them easily. The recovery time is the part between "we declare a disaster" and "users can work". The rest is preparation, business testing and return.

**Business users took part.** Technicians confirm that a service is running. Only the person who posts invoices can confirm that invoices can be posted.

```mermaid
flowchart LR
  P[Prepare<br/>scope, scenarios,<br/>success criteria] --> X[Interrupt]
  X --> R[Recover<br/>storage, database,<br/>applications]
  R --> U[Business users<br/>do real work]
  U --> F[Return]
  F --> L[Weaknesses<br/>become actions]
  X -.->|recovery time<br/>is measured here| U
```

### Reading a recovery timeline

*Illustrative, not our result.*

| Clock | Event | Counts towards recovery time? |
|---|---|---|
| 00:00 | Systems interrupted | Start |
| 00:40 | Disaster declared | Yes: people deciding is part of recovery |
| 02:10 | Databases open at the second site | Yes |
| 03:30 | Applications running | Yes |
| 04:00 | Users confirm the first business process | **End: 4 hours** |
| 04:00–10:00 | All scenarios tested | No |
| 10:00–17:00 | Return and checks | No, but it must be planned |

Notice the 40 minutes before anyone starts. In real disasters the **decision** is often the slowest step, because nobody wants to be wrong about it. A good plan names who may declare, and on what evidence.

## Why weaknesses are the best result

A test that finds nothing was probably too easy. Usual discoveries are an address written into a configuration file, a licence bound to the old server, a password known by one person on leave, and a start order nobody wrote down. Each costs an hour in a test and perhaps a day in a real event. More in [[bcp-dr-fundamentals]] and [[dr-test-playbook]].

::: remember Interrupt, recover, use, return
A recovery isn't finished when the server answers. It is finished when **someone does their job on it**.
:::

::: story In STAR form
**S:** A secondary data centre existed, and the business needed evidence that it could take over.
**T:** Lead the continuity plan and a realistic test with business users.
**A:** Prepared scenarios, ran resilience, reliability and full interruption tests over 17 hours, and coordinated internal and external parties.
**R:** The recovery-time target was met, and the weaknesses found went into improvement.
:::

::: gap Interview the copy of me
- Which systems were in scope? What were the RTO and RPO targets per tier?
- Why 17 hours: does it include failback?
- The top 2–3 weaknesses found, and what was fixed. **This is the best part of the story.**
- Was VMware SRM used for orchestration? Which SDN product (NSX? Cisco ACI)?
- Chargeback: real invoices or showback? How did business units react?
:::

```flashcards
RTO versus RPO? | RTO: how long until people can work again. RPO: how much data, measured in time, may be lost.
Was 17 hours the recovery time? | No, it was the length of the whole test.
What makes a full interruption test the strictest? | The original is really not available.
Who confirms that recovery is complete? | Business users doing real work.
Which step is often slowest in a real disaster? | The decision to declare it.
What does software-defined networking add to a private cloud? | Networks and rules are created and removed with the workload.
```

## References

- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- ISO 22301:2019, *Business continuity management systems*: [iso.org](https://www.iso.org/standard/75106.html)
- FinOps Foundation, *2026 FinOps Framework*: [finops.org](https://www.finops.org/insights/2026-finops-framework/)
