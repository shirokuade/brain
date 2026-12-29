---
title: Data-center migration playbook
group: practice
summary: A method for moving a live estate: finding what nobody documented, grouping by dependency, choosing a method by data size and allowed outage, rehearsing with a stopwatch, and deciding to go back in time.
order: 6
tags: migration, data center migration, cutover, runbook, move groups, 7r, rehost, replatform, rollback, hypercare, cloud migration
links: dc-move-planning, dc-move-execution, project-erp-migration, cross-tenant-migration, oracle-data-guard, bcp-dr-fundamentals, project-management-pmp, sap-infrastructure, vmware-srm
---

*This page is the overview. Two deep dives follow: [[dc-move-planning|the plan behind the plan]] and [[dc-move-execution|the weekend, and closing the old room]].*

I managed the **$13.6M migration of ERP and non-ERP systems to a new data centre with minimal downtime** ([[project-erp-migration]]) and designed a [[cross-tenant-migration|cross-tenant Azure migration]]. This page is the general method, as typical practice with invented numbers.

A migration looks like moving equipment. It is really an exam on **how well you know your own systems**.

## 1. Discover: three lists that never agree

Take the asset register, what the network actually sees, and what the owners say. The differences are the interesting part:

- **On the network, not in the register:** a forgotten server that prints invoices.
- **In the register, not on the network:** retired, or used once a year. Find out which *before* December.
- **Neither, but the owner is worried:** a spreadsheet on a shared folder that runs a department.

Record connections for at least one full month, so month-end is included. For each system write: owner, users, dependencies in both directions, data size and daily change, longest allowed outage, and fixed things such as addresses, certificates and licences tied to a host.

**Then retire.** Anything nobody claims is cheaper to switch off than to move.

## 2. Group by who talks to whom

An application and its database in different cities may be slow even if everything works:

```text
A screen makes 400 small database calls, one after another
Same building   0.3 ms each → 0.12 s
Between sites   8 ms each   → 3.2 s
```

Bandwidth can't cure this, since the time is distance. So *chatty* systems move together, on the same night. Start with a group that is real but harmless. The first wave exists to teach you, and the most critical one comes when the team is practised and not yet tired.

## 3. Choose a method for each system

```mermaid
flowchart TB
  Q1{Same kind of<br/>platform?} -->|no| RB[Rebuild and<br/>copy the data]
  Q1 -->|yes| Q2{Copy time fits<br/>in the outage?}
  Q2 -->|yes| BR[Backup and restore<br/>simple and safe]
  Q2 -->|no| Q3{Database with its<br/>own replication?}
  Q3 -->|yes| DG[Data Guard,<br/>availability group]
  Q3 -->|no| SR[Storage or VM<br/>replication]
```

The deciding calculation is short:

```text
Copy time = data ÷ real throughput
4 TB over 1 Gbit/s at 70%:  4,000,000 MB ÷ 87.5 MB/s = 12.7 hours
Allowed outage: 6 hours → a restore isn't possible, replicate
```

Then check that replication can **keep up**: 300 GB of changes a day is 3.5 MB/s on average, and perhaps ten times that during the nightly batch. Prefer the simplest method that fits. Clever methods fail in clever ways.

## 4. Rehearse with a stopwatch

The first rehearsal finds missing steps. The second gives times you can believe. Have the steps performed by those who will do them, from the written runbook only. If someone says "and then I just quickly…", that is a missing line.

| # | Step | Owner | Start | Min | Check | Way back |
|---|---|---|---|---|---|---|
| 14 | Stop bank interface | Integration | 22:10 | 10 | No files for 5 min | Start it again |
| 15 | Switch database roles | DBA | 22:20 | 15 | New site is primary | Switch back |
| 16 | Point names to the new site | Network | 22:35 | 10 | Answers from three offices | Old record |

## 5. Decide in time

```text
Window ends                              06:00
Going back takes (measured in rehearsal)  1 h 30
Margin                                    0 h 30
Last honest decision                     04:00
```

Fix this time beforehand, and name **one** person who decides. At 03:50, after seven hours, everybody will feel that the solution is ten minutes away. This is exactly why the rule must be older than the night.

Also decide what makes going back impossible. Once users have entered new data at the new site, a return means losing or moving it. The moment you open the doors is the real point of no return, so test with a few business users first.

## 6. After the move

Keep extra support for one or two weeks, including the first month-end. Keep the old site intact and switched off, not deleted. Then **close it properly**: contracts, power, monitoring, licences and wiped disks. The savings in the business case start only here, and many projects never reach this line.

## What goes wrong, in order of frequency

1. A connection nobody listed.
2. A fixed address in a configuration file, or at a partner who changes firewalls on Thursdays only.
3. Names cached longer than expected. Lower the lifetime *days* in advance, since the old value has to expire first.
4. A certificate or licence bound to the old host.
5. Tired people. Plan shifts, food and a rule that nobody works more than twelve hours.

::: remember Know it, group it, copy it early, practise, and keep the door open
The technique is ordinary. The discipline isn't.
:::

::: gap Interview the copy of me
- Real numbers for the ERP cutover: window length, rehearsals, any no-go or rollback?
- The dependency we discovered late, and how we handled it.
:::

```flashcards
Three sources for discovery? | The register, the network, and the owners.
Why move chatty systems together? | Distance adds time to each call, and bandwidth can't fix it.
4 TB at 87.5 MB/s: how long? | About 12.7 hours.
How is the last go/no-go time found? | End of window minus time to go back minus a margin.
What is the true point of no return? | When users enter new data at the new site.
Why lower DNS lifetimes days before? | The old, longer value must expire first.
```

## References

- AWS Prescriptive Guidance, *Migration strategies*: [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html)
- Microsoft, *Cloud Adoption Framework: Migrate*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/)
- Limoncelli, T., Hogan, C., Chalup, S. (2016). *The Practice of System and Network Administration*, 3rd ed. Addison-Wesley. ISBN 9780321919168.
