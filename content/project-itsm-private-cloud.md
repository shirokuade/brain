---
title: ITSM platform, private-cloud automation and VDI
group: career
summary: A $2.4M service-request platform for 50,000 users and a self-service portal that cut provisioning time by 87%: two projects that turned infrastructure into a service, with the sizing arithmetic behind them.
order: 5
years: 2018–2020
tags: bmc, itsm, remedy, helix, vrealize, aria, self-service, vdi, horizon, rhel, oracle, all-flash
links: itsm-platform-rollout, career-journey, project-nonerp-platform, project-erp-migration, vrealize-automation, vdi-horizon, linux-rhel, oracle-database-rac, netapp-ontap, itil4-service-management, capacity-planning, chargeback-finops, sre-bridge
---

Until 2018 my projects produced infrastructure. These two produced something people could **ask for**. That is a bigger change than it sounds, because a server only has to work, while a service has to be understood by someone who will never see the server.

```mermaid
flowchart LR
  A[Service-request platform<br/>$2.4M, 50,000 users] --> S((Infrastructure<br/>as a service))
  B[vRealize portal<br/>87% less provisioning time] --> S
  S --> C[Later: price list<br/>and chargeback]
```

## 1. The service-request platform

I was project manager (2018–2019) for the **BMC ITSM shared-service pilot** and the **$2.4M modernisation** that followed, for Pertamina's shared-services organisation: a request platform for **50,000 users**. I led the team through design and **capacity sizing** of the critical systems, and we commissioned **Red Hat Enterprise Linux** servers as the base for applications and databases. In the same period I delivered **all-flash storage** and an **Oracle database backend migration** to improve performance and reliability.

### What do 50,000 users mean for a server?

*Typical practice, with assumed percentages.* The number of users is almost useless by itself. What matters is how many are active **at the same moment**, and that follows from Little's law: *concurrent = arrivals per hour × time each one stays*.

```text
Users                                  50,000
Active in the busiest hour, 8%          4,000
Average visit                              10 minutes
Concurrent sessions  4,000 × 10 ÷ 60 =    667
Page requests, one each 20 s  667 ÷ 20 =   33 per second
```

So "50,000 users" becomes "about 700 sessions and 33 requests a second". That is a modest system for normal days. Then ask what isn't normal: the Monday after a password policy changes, or a portal announcement sent to everybody at once. If 20% arrive within ten minutes, the same formula gives 10,000 sessions. **Size for the normal peak, and design how the system behaves in the abnormal one:** a queue, a static page, a staggered announcement.

The database deserves separate attention. Ticket systems do many small random reads and writes, exactly where flash storage helps most. Moving from about 8 ms to under 1 ms per read changes a screen that needs 200 reads in sequence from 1.6 seconds to 0.2 ([[storage-fundamentals]]).

How to get people to *use* such a platform is the subject of [[itsm-platform-rollout]].

## 2. The self-service portal: 87% faster

I launched a private-cloud initiative on **VMware vRealize**: a **self-service portal** with **automated provisioning of servers and databases**, and an **automated disposal process** for unused resources. Provisioning time fell by **87%**.

What does 87% mean? The new time is 13% of the old one, so delivery became about **7.7 times faster**. If a request took five working days, it now takes about five hours. Cuts of that size rarely come from faster machines. They come from removing the waiting between teams, which [[vrealize-automation]] explains step by step.

```mermaid
sequenceDiagram
  participant U as Requester
  participant P as Portal
  participant W as Workflows
  participant I as Infrastructure
  U->>P: Choose a server or database and a size
  P->>W: Start the standard build
  W->>I: Create and configure
  I-->>U: Ready to use
  Note over P,I: When no longer used: automated disposal
```

The **disposal** half is the part I'd defend first. Without it, a fast portal fills the storage faster than the old process ever could.

## 3. Also in these years

I coordinated with **banking partners** during the deployment of an SAP finance module, to keep connectivity stable and transactions reliable ([[sap-infrastructure]]). The virtual desktop service, launched with the [[project-nonerp-platform|non-ERP platform]], later grew from **30 to 300 dedicated desktops** ([[vdi-horizon]]).

## The lesson that lasted

A portal, a price list and a service owner are three views of one idea: **the people who use infrastructure should be able to see it, choose it and give it back.** Today the industry calls this platform engineering. The languages are Terraform and Kubernetes, and the questions are the same ([[sre-bridge]], [[terraform-iac]]).

::: remember Users, active, at once
**Users** are a number for the slide. **Active users** are a number for the licence. **Users at once** are the number for the server.
:::

::: story In STAR form
**S:** Servers and databases were provisioned slowly, and unused resources stayed allocated.
**T:** Offer them as self-service, without losing control of capacity.
**A:** Launched a vRealize portal with automated provisioning for servers and databases, plus an automated disposal process.
**R:** Provisioning time down 87%, with better use of resources.
:::

::: gap Interview the copy of me
- The before/after provisioning time behind "−87%".
- How many ITSM app/DB nodes, and what went wrong at go-live?
- Why dedicated (persistent) desktops rather than floating pools?
- Banking integration: host-to-host, SFTP, or VPN? What could fail?
:::

```flashcards
ITSM project value and audience? | $2.4M, 50,000 users.
Little's law for sessions? | Concurrent = arrival rate × time each session lasts.
4,000 visits an hour of 10 minutes each: how many at once? | About 667.
An 87% cut in time equals what speed-up? | About 7.7 times faster (1 ÷ 0.13).
What is vRealize Automation called in VCF 9? | VCF Automation; it was Aria Automation in between.
Which half of a self-service portal is easy to forget? | Disposal of what is no longer used.
```

## References

- Little, J. D. C. (1961). *A Proof for the Queuing Formula: L = λW.* Operations Research 9(3): [doi.org/10.1287/opre.9.3.383](https://doi.org/10.1287/opre.9.3.383)
- BMC Helix ITSM documentation: [docs.helixops.ai](https://docs.helixops.ai/bin/Service-Management/IT-Service-Management/BMC-Helix-ITSM)
- Skelton, M., Pais, M. (2019). *Team Topologies.* IT Revolution Press. ISBN 9781942788812.
