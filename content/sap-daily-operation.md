---
title: SAP deep dive: living with a running system
group: erp
summary: What the infrastructure team does for SAP between the projects. Reading a slow transaction like a receipt, why a slow database looks like missing work processes, preparing month end, refreshing the test system without sending real invoices, patching with Basis, and seven interview questions.
order: 1.5
tags: sap, sap basis, performance, st03n, sm50, work process, response time, month-end closing, system copy, system refresh, bdls, patching, operations, interview questions
links: sap-infrastructure, sap-ha-dr, sap-cutover-runbook, s4hana-hana-infrastructure, sap-interview, san-troubleshooting, rac-design-performance, netapp-operations, project-erp-migration, capacity-forecast-practice, itil-incident-problem-change
---

*A deep dive that continues [[sap-infrastructure|SAP infrastructure for non-SAP people]].*

The project ends with a party, and then the system runs for ten years. This page is about those years, seen from the server room. I built SAP platforms and worked with the SAP Basis team during the cutover ([[project-erp-migration]]). The daily situations below are typical practice with invented figures. They are not records of a particular system.

## 1. "SAP is slow"

This sentence contains no information yet. Three questions turn it into something you can work with:

- **Who?** One person, one office or everybody?
- **What?** One transaction, or all of them?
- **Since when?** Since this morning, since the last transport, always at month end?

| Answer | Look first at |
|---|---|
| One person | Their computer, their network, their selection ("all invoices since 2015") |
| One office | The network connection |
| One transaction, everybody | The program, a missing index, old statistics |
| Everything, everybody | Database, storage, or the central services |

Only the last line is clearly a matter for infrastructure. But the call comes to infrastructure in all four cases, so it's worth knowing them.

### The time as a receipt

SAP records for each step where the time went. Transaction **ST03N** shows it. [SAP's own guidance](https://help.sap.com/doc/saphelp_nw73/7.3.16/en-US/c4/3a6af1505211d189550000e829fbbd/content.htm) for the older NetWeaver systems gives these orientation values for a step in dialogue:

| Part | What it means | Guideline |
|---|---|---|
| Total | From the arrival to the answer | About 1 second |
| **Wait** | Waiting for a free work process | Under 1% |
| **Load** | Loading programs into memory | Under 10% |
| **CPU** | Calculating | About 40% |
| **Database** | Waiting for the database | About 40% |

Two examples:

```text
             Total    Wait    Load    CPU     Database
System A     2.4 s    0.02    0.06    0.25    2.00     → 83% database
System B     2.0 s    1.10    0.05    0.40    0.40     → 55% waiting
```

**System A** spends its time in the database. The CPU share is about 10%. If it falls below 5%, SAP's guidance suspects a bottleneck in storage or the database. Your next look goes to the slowest SQL and to disk times.

**System B** calculates and reads normally, but the steps stand in a queue *before* the work begins. All work processes are busy. Why?

## 2. The queue at the counter

An application server has a fixed number of **work processes**, like counters in a post office. Each handles one step and is then free for the next user. That's why 60 counters can serve over a thousand people who mostly think and type.

How many are busy? The calculation is called *Little's law*. 1,200 people each work through a step, then think for 30 seconds:

```text
Answer in 1.0 s:   1,200 ÷ (30 + 1.0)  = 38.7 steps/s  × 1.0 s  =  39 busy
Answer in 2.5 s:   1,200 ÷ (30 + 2.5)  = 36.9 steps/s  × 2.5 s  =  92 busy
```

The system has 60 dialogue processes. In the morning, 39 are busy and everything is fine. Then the database becomes slower, and the same people doing the same work need 92. Only 60 exist, so a queue forms.

::: remember Full counters are often a symptom
If all work processes are busy, first ask **what they're waiting for**. More counters don't help if every clerk is standing in front of the same locked cupboard.
:::

Adding work processes would even do harm: more simultaneous requests to a database that's already slow, and more memory on the application server. The view for this is **SM50** (one server) or **SM66** (all servers). It shows what each process is doing right now. If 50 of 60 read the same table, you have your answer.

### Five views for infrastructure people

You don't need to operate SAP. But if you know these names, you can ask Basis precise questions:

| Transaction | Shows | Ask |
|---|---|---|
| **ST03N** | Where the time went | "Is it database time or wait time?" |
| **SM66** | All work processes now | "What are they waiting for?" |
| **SM12** | Locks on business data | "Is there an old lock from this morning?" |
| **SM13** | Updates that failed | "Were postings cancelled after the failure?" |
| **SM37** | Background jobs | "Which job ran at 09:40?" |

After each unplanned restart, SM13 is the most important one. The system is running, but were all postings written?

## 3. One case from beginning to end

*Monday, 09:35.* Everything is slow for everybody. Average answer: 2.6 seconds instead of 0.8.

1. **09:40, Basis:** 78% database time, processes occupied. So the database is slow and the rest follows from it.
2. **09:45, database:** nothing changed over the weekend. Reads from disk take 14 ms instead of 1 to 2 ms, for *all* tables.
3. **09:50, storage:** the volume isn't busier than usual, but the same disks serve another system. There, a full backup has been running since Saturday. It normally ends on Sunday night.
4. **09:55:** the backup is stopped. Ten minutes later the reads take 2 ms.
5. **Afterwards:** why did the backup take so long? A tape drive had failed on Saturday. The alarm went to a mailbox that nobody reads on weekends.

So "SAP is slow" was a tape drive. The chain had five links, each belonged to another team, and each team's own monitoring looked almost normal. It took 20 minutes, because the first step was a **number** (78% database time) and not a discussion.

What changes: the backup gets a limited bandwidth, a job that's still running at 06:00 raises an alarm, and the alarm goes to the on-call phone.

## 4. Month end

Each month, the load comes on the same date. Even so, it surprises people. Prepare it like this:

| When | What |
|---|---|
| 10 days before | Compare last month's peak with the capacity. Ask finance: anything special, a new company, a year end? |
| 5 days before | **Change freeze** for SAP, database, storage and network |
| 2 days before | Check free space for logs, archive area and temporary files |
| During | Backups at limited speed, no tests on shared storage, one named contact |
| 2 days after | Lift the freeze. Note the peak, for the forecast |

The archive area deserves its own line. During the closing the database writes several times as many logs as usual. If the area is full, an Oracle database **stops accepting changes** until there's space. The system isn't broken, it's waiting. But for the user, that's the same.

Batch jobs often depend on each other. The night has a window from 22:00 to 04:00, six hours, and the chain takes 4 hours 50 minutes. That sounds fine. But if the chain grows by 3% a month, it's over six hours after eight months. Put the *length* of the chain in the monthly report, not only "successful".

## 5. Refreshing the test system

Every few months, the test system should get current data from production. For infrastructure it's a copy. For the business it can be dangerous, because the copy is **a complete production system that believes it is production**. It knows the banks, the suppliers' addresses and all jobs.

```mermaid
flowchart TB
  A[1 Save settings<br/>of the test system] --> B[2 Copy the database<br/>storage clone or restore]
  B --> C[3 Start isolated<br/>no way out, no jobs]
  C --> D[4 Clean and rename<br/>jobs, queues, partners]
  D --> E[5 Mask personal data<br/>reset passwords]
  E --> F[6 Open connections<br/>one at a time]
```

**Step 2 is about time and space.** A database of 6 TB, restored at 400 MB per second, takes a good four hours. A storage clone is ready within minutes and at first needs almost no space, because it shares the unchanged blocks ([[netapp-operations]]). It grows with each change. With 3% new data a day, it has 2.5 TB of its own after two weeks. And it lives on the same disks as production, so a load test in the clone is noticeable there. Many teams therefore clone from the recovery site.

**Step 3 decides whether it's an accident or not.** The copy must not reach anything while its settings still say "production". Block it in the *network*, not only in SAP. A setting in SAP is overwritten by the copy, but a firewall rule isn't. And prevent the background jobs from starting, or the payment run begins in the test system at 02:00.

**Step 4** belongs to Basis. SAP offers a [task list for it](https://learning.sap.com/learning-journeys/managing-the-sap-system-landscape/performing-the-abap-post-copy-automation_c289b5ae-fa9a-42f8-9907-7d2728535bef) that removes old jobs, queues and print requests, sets up the licence, profiles and transports, and runs **BDLS**. That is the conversion of the system's logical name in all tables. On large tables it can take hours, so plan it.

**Step 5** is a duty. Production contains salaries, bank accounts and addresses. In a test system, where developers have wide rights, they're poorly protected. Under the GDPR, personal data in a copy is still personal data.

Write the sequence down as a runbook and measure each step. The second refresh should be faster than the first.

## 6. Patching: one weekend, four teams

An SAP system has layers with their own calendars: firmware, operating system, database, SAP kernel, SAP application. The wish "we'll patch everything this weekend" has a disadvantage. If it's slow on Monday, you have five suspects.

Three rules help:

1. **The same order in each environment:** development, quality, two weeks of waiting, production. The same package, not a newer one.
2. **One or two layers per date.** Firmware and operating system fit together. Don't mix the database with an SAP kernel change.
3. **Use the cluster for it.** Patch the passive side, switch, patch the other ([[sap-ha-dr]]). This makes each patch also a test of the switch. A cluster that's never switched is a hope.

Before starting, agree on the time of the decision: "At 02:00 we decide whether we continue or go back." Going back needs its own time. If it takes 90 minutes and users come at 06:00, 04:30 is the very last moment, and 02:00 leaves room for surprises.

## 7. Who does what

Most friction comes from questions that nobody has answered beforehand. A table that each side signs is worth more than any tool:

| Task | Infrastructure | Basis | Business |
|---|---|---|---|
| File system 85% full | **Extends it** | Says what's growing | |
| Database parameter | Is informed | **Proposes and changes** | |
| Restart of an application server | Is informed | **Does it** | Is informed |
| Restore after a user error | Provides the copy | Restores | **Decides** which data are right |
| Kernel update | Snapshot before | **Does it** | Tests |
| Start of the recovery site | **Servers, storage, network** | **SAP and connections** | **Decides, then checks** |

Bold means: this team is responsible. In the last line there are three, and that's why it has to be practised ([[dr-test-playbook]]).

A short weekly meeting, 20 minutes, with always the same four questions: What happened? What's changing? What's growing? What does the business plan? The fourth is the one that prevents surprises.

## 8. Interview questions

**"Users say that SAP is slow. How do you begin?"**
"Who, what, since when. If everybody is affected, I ask Basis for the split of the response time. Mostly database time leads me to SQL and storage. Mostly waiting leads me to the work processes, and to the question of what they're waiting for."

**"All dialogue work processes are busy. Do you add more?"**
"Not at first. If the answer time doubles, the same users occupy about twice as many processes. I look at what they're waiting for. If the database is slow, more processes make it worse."

**"What is dangerous about a system copy?"**
"The copy believes it's production. It may send payments or messages. So I block it in the network, keep jobs from starting, and open connections one at a time after the cleaning."

**"How do you prepare for month end?"**
"With a freeze, a check of free space, especially for database logs, limited backups, and a contact person. Afterwards I note the peak, so that next year's capacity isn't a guess."

**"How do you work with Basis?"**
"With a written division of tasks and numbers instead of opinions. I bring disk times and network data, they bring the split of the response time. If we look at the same minute, we usually find it quickly."

**"The infrastructure is green, but users complain."**
"Green often means 'below the threshold'. I compare with last week at the same time. A disk that takes 14 ms instead of 2 may still be under the limit, and it makes everything slow."

**"Who decides after a failure that SAP is working again?"**
"Basis confirms the technology. The business confirms the content: are the last postings there, are the interfaces complete? I ask for both before I close the incident."

::: gap Interview the copy of me
- ✏️ Which "SAP is slow" case do I remember, and what was the cause?
- ✏️ How was the test system refreshed, and how long did it take?
- ✏️ Who was responsible for what between Basis and infrastructure?
- ✏️ What was different at year end?
:::

```flashcards
Which three questions turn "SAP is slow" into something useful? | Who, what, and since when?
Which transaction shows where the response time went? | ST03N.
CPU share below 5% of the response time: what does SAP's guidance suspect? | A bottleneck in storage or the database.
1,200 users, 30 s thinking, 2.5 s answer: busy work processes? | About 92. With 1 s it is 39.
All work processes busy: first question? | What are they waiting for?
Why is a system copy dangerous? | It believes that it is production and may send payments or messages.
Where do you isolate a copy? | In the network, because settings inside SAP are overwritten by the copy.
What does BDLS do? | It converts the logical system name in all relevant tables after a copy.
```

## References

- SAP Help, *Response time: rules of thumb* (NetWeaver 7.3): [help.sap.com](https://help.sap.com/doc/saphelp_nw73/7.3.16/en-US/c4/3a6af1505211d189550000e829fbbd/content.htm)
- SAP Learning, *Performing the ABAP post-copy automation*: [learning.sap.com](https://learning.sap.com/learning-journeys/managing-the-sap-system-landscape/performing-the-abap-post-copy-automation_c289b5ae-fa9a-42f8-9907-7d2728535bef)
- SAP Help, *ABAP Post-Copy Automation Configuration Guide*: [PDF](https://help.sap.com/doc/37e468f227374f2d91b48b2dd26b956b/latest/en-US/ABAP_Post-Copy_Automation_Configuration_Guide.pdf)
