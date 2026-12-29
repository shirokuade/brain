---
title: Infrastructure & systems engineer at Pertamina
group: career
summary: Two years of running directory, mail, databases, Linux, storage and backup against a 99.9% target, and what that number really demands from a design.
order: 3
years: 2014–2016
tags: pertamina, operations, windows server, active directory, exchange, sql server, rhel, sla
links: career-journey, era-dimension-data, project-nonerp-platform, windows-server-ad, sql-server, linux-rhel, vmware-vsphere, netbackup-backup, sre-bridge
---

On 1 February 2014 I joined **Pertamina**, Indonesia's state-owned energy company, ranked [171st in the Fortune Global 500 for 2025](https://www.cnnindonesia.com/ekonomi/20250729205648-625-1256412/pertahankan-performa-pertamina-raih-peringkat-171-fortune-global-500). My team ran the general-purpose servers and storage: in practice, everything that wasn't SAP.

## What I did

- Ran servers and storage against a **99.9% availability** target.
- Commissioned infrastructure for **Active Directory, email, file sharing, virtualisation, storage, web and database servers, and backup**.
- Handled daily operations on **Windows Server, Red Hat Enterprise Linux and SQL Server**: performance, deployment, patching, backup and restore.

## What 99.9% allows

```numbers
8 h 46 m | a year
43.8 min | a month
10.1 min | a week
```

One unplanned reboot of a physical server, with memory checks and services starting, can take 15 minutes: a third of the month. So a single server can't honestly carry this target. The number *is* a design instruction.

**In series, availability multiplies.** A web server, a database and storage at 99.9% each give 0.999³ = **99.7%**, or 26 hours a year.

**In parallel, failure multiplies.** Two servers at 99% each, where either is enough, give 1 − 0.01² = **99.99%**. That holds only if they fail *independently*. Two VMs on one host, two hosts in one enclosure, or two nodes running the same bad patch don't.

```mermaid
flowchart TB
  Q[99.9% promised] --> A[Fail less<br/>redundant hosts,<br/>paths, power]
  Q --> B[Notice sooner<br/>monitoring that<br/>someone believes]
  Q --> C[Recover faster<br/>restores that<br/>were practised]
  Q --> D[Maintain without<br/>stopping: vMotion,<br/>rolling patches]
```

Teams invest mostly in the first box. The others are often cheaper. With one failure a month, cutting repair time from 60 minutes to 30 takes a service from missing the target to meeting it, without buying anything.

::: remember The ladder of nines
**99% is 3.65 days a year. 99.9% is 8.8 hours. 99.99% is 53 minutes. 99.999% is 5 minutes.** Each step allows a tenth of the downtime of the one before.
:::

## A week in this kind of job

*Typical practice.* Patch a group of servers on Tuesday, after the test group ran for a week. Find out why a mailbox database grew. Restore a file someone deleted in March. Explain to a developer that the database isn't slow, one query is. Replace a disk, and check that the rebuild finished. Write down what you learned, since next time it will be someone else at three in the morning.

It looks unglamorous, and it is the best preparation for architecture. **I now design for the person who will hold the pager**, because I started on that side of the work. The SRE discipline later gave these habits names: error budget, toil, blameless review ([[sre-bridge]]).

| Layer | Chapter |
|---|---|
| Directory, DNS, group policy | [[windows-server-ad]] |
| Databases | [[sql-server]] |
| Linux | [[linux-rhel]] |
| Virtual machines | [[vmware-vsphere]] |
| Backup | [[netbackup-backup]] |

::: gap Interview the copy of me
- A real outage from this period: what broke, how I found it, how long it took to fix?
- What did I automate first (scripts in VBScript or PowerShell, UiPath)?
:::

```flashcards
Downtime allowed at 99.9% per month? | About 43.8 minutes.
Three components at 99.9% in series? | About 99.7%.
Two independent servers at 99%, either is enough? | 99.99%.
What breaks the parallel calculation in practice? | Shared failure causes: same host, enclosure, patch or power.
SLA versus SLO? | An SLA is the agreement with consequences; an SLO is the internal target, usually stricter.
What is an error budget? | The unreliability the target allows, available to spend on change.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 3 *Embracing Risk* and ch. 4 *Service Level Objectives*: [sre.google](https://sre.google/sre-book/embracing-risk/)
- Treynor, B. et al. (2017). *The Calculus of Service Availability.* ACM Queue 15(2): [queue.acm.org](https://queue.acm.org/detail.cfm?id=3096459)
- CNN Indonesia (2025), Pertamina's Fortune Global 500 ranking: [cnnindonesia.com](https://www.cnnindonesia.com/ekonomi/20250729205648-625-1256412/pertahankan-performa-pertamina-raih-peringkat-171-fortune-global-500)
