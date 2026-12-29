---
title: Business continuity and disaster recovery fundamentals
group: practice
summary: The vocabulary and arithmetic of recovery. RPO and RTO as promises that can be calculated, how the parts of a recovery add up, which site model fits, and what a real test proves.
order: 5
tags: bcp, dr, business continuity, disaster recovery, rto, rpo, mtpd, bia, iso 22301, dr test, full interruption, failover
links: bia-dr-strategy, dr-test-playbook, dr-patterns-ransomware, dr-interview, project-bcp-chargeback, project-erp-migration, vmware-srm, oracle-data-guard, netbackup-backup, sql-server, object-storage-s3, data-center-migration-playbook, itil4-service-management
---

Everyone has a disaster recovery plan. Few have watched it run. The difference between the two is the subject of this chapter.

I led the **business continuity plan for a secondary data center**, including a **17-hour recovery test with business users that met the recovery-time target**. The work included full interruption tests with written scenarios, and recorded weaknesses in procedures and systems for improvement ([[project-bcp-chargeback]]). Before that, I designed the **recovery site for the SAP ERP** ([[project-erp-migration]]).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[bia-dr-strategy|Impact analysis and strategy]] | Finding out what matters and what it is worth |
| 2 | [[dr-test-playbook|Planning and running a test]] | Scenarios, roles, timeline, evidence |
| 3 | [[dr-patterns-ransomware|Patterns, cloud and ransomware]] | Recovery order, cloud options, clean recovery |
| 4 | [[dr-interview|Questions and answers]] | Eight questions for senior roles |

## Two plans, not one

**Business continuity** keeps the *work* going: people, places, suppliers, paper forms if necessary. **Disaster recovery** brings back the *IT*. If the ERP is down for six hours, recovery is IT's task. How the depots deliver fuel during those six hours is a question of continuity, and the server team cannot answer it.

## Four numbers

```mermaid
flowchart LR
  A[Last usable<br/>copy of data] -->|RPO<br/>data lost| B((Disaster)) -->|RTO<br/>time to restore| C[Service back] -->|catching up| D[Normal work]
  B -->|MTPD: the business cannot tolerate more| D
```

| Term | Question | Set by |
|---|---|---|
| **RPO** | How much data may we lose? | The business |
| **RTO** | How quickly must the service return? | The business |
| **MTPD** | When does the damage become unacceptable? | The business |
| **RTA, actual** | How long did it *really* take? | The test |

::: remember RPO looks back, RTO looks forward
**P** for **past**: the data behind you. **T** for **time** ahead of you. The third number, the *actual*, is the only one that is not an opinion.
:::

RTO must be shorter than MTPD, because users still need to check data and work through the backlog after the service returns.

## The arithmetic people skip

**Worst-case data loss is longer than the schedule.** If a copy starts every 60 minutes and takes 20 minutes to arrive, a disaster just before the next copy completes leaves you with data that is **80 minutes** old. "Hourly replication" is not an RPO of one hour.

**Recovery time is a chain.** An illustrative ERP recovery:

| Step | Minutes |
|---|---|
| Notice and confirm | 20 |
| Decide to fail over | **40** |
| Switch the network and names | 20 |
| Activate the database | 15 |
| Start the application servers | 25 |
| Technical checks | 20 |
| Business users confirm | 40 |
| **Total** | **180** |

The technology takes 60 minutes of these three hours. Faster replication would change nothing. A named decision maker with agreed criteria could save half an hour for no money.

**Dependencies set the order.** A system with an RTO of 2 hours cannot depend on a directory service with an RTO of 8. Name resolution, sign-in, network and storage must have the shortest targets of all.

## Matching technology to need

| Need (example) | Usual technology | Relative cost |
|---|---|---|
| Almost no loss, back in under an hour | Synchronous copy, standby already running | Very high |
| Minutes of loss, back in a few hours | Asynchronous copy, scripted start ([[oracle-data-guard]], [[vmware-srm]]) | Medium |
| A day of loss, back in days | Restore from backup ([[netbackup-backup]]) | Low |

| Site model | What is waiting there |
|---|---|
| **Hot** | Running systems with current data |
| **Warm** | Equipment and copied data, partly switched on |
| **Cold** | Space and power |
| **Cloud** | Copied data, with servers created when needed. Reserve capacity, because others will want it on the same day |

Distance is a compromise. The second site should not share the same flood, power grid or strike. Synchronous copying, however, becomes slow beyond some tens of kilometres, since every write waits for the round trip.

## What a test proves

```mermaid
flowchart LR
  A[Read the plan<br/>together] --> B[Talk through<br/>a scenario] --> C[Recover one<br/>component] --> D[Recover beside<br/>production] --> E[Full interruption:<br/>production really stops]
```

Each step costs more and proves more. A test beside production shows that the systems start. Only a full interruption shows that nothing secretly depended on the old site. It also carries real risk, so it needs sponsor approval, a tested way back and a fixed moment to decide.

The most valuable result is the list of what failed. A test without findings was probably too gentle.

Do not forget the **way home**. After days at the second site, the data there is the truth, and it must be copied back before you return. Plan it and rehearse it.

## Availability is not recovery

| Threat | Cluster | Replica at a second site | Backup kept apart |
|---|---|---|---|
| A server fails | ✔ | ✔ | Slow |
| The building is lost | ✘ | ✔ | ✔ |
| Data deleted by mistake | ✘ | ✘ copied too | ✔ |
| Ransomware | ✘ | ✘ copied too | ✔ if it cannot be changed |

## Standards

**ISO 22301:2019** describes a management system for continuity. An amendment on climate action followed in 2024, and a new edition is being drafted. **NIST SP 800-34** is a free and practical guide to contingency plans for IT systems. For energy companies and banks in Europe, continuity is also a legal duty ([[nis2-dora-compliance]]).

```flashcards
RPO or RTO: which one is about lost data? | RPO. RTO is about time until the service returns.
A copy every 60 minutes that takes 20 to arrive: worst-case loss? | About 80 minutes.
Why must RTO be shorter than MTPD? | After the service returns, people still need to check data and work through the backlog.
Often the longest part of a recovery that costs nothing to shorten? | The decision to fail over.
Which services need the shortest targets? | The ones everything depends on: network, names, sign-in, storage.
What does only a full interruption test prove? | That nothing still depends on the original site.
Why is a replica no protection against ransomware? | It copies the encrypted data too.
What is most often left out of the plan? | The return to the original site.
```

## References

- ISO 22301:2019, *Business continuity management systems*: [iso.org](https://www.iso.org/standard/75106.html), and its revision in progress: [iso.org](https://www.iso.org/standard/93606.html)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- NIST SP 800-84, *Guide to Test, Training, and Exercise Programs*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/84/final)
- Microsoft, *Disaster recovery strategies*, Azure Well-Architected Framework: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/reliability/disaster-recovery)
