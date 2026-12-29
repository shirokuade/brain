---
title: Data Guard deep dive 5: senior interview questions with full answers
group: erp
summary: Twelve questions about Data Guard with answers at senior level: the short sentence, the reasoning, the trap. Written for an infrastructure lead who works with database administrators.
order: 5.5
tags: data guard, interview, questions, answers, architect, dba, dr, rpo, rto, switchover, failover, split brain, licensing
links: oracle-data-guard, data-guard-internals, data-guard-build, data-guard-design, data-guard-operations, bcp-dr-fundamentals, project-erp-migration
---

*Part 5 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-operations|operations]].*

Answer aloud in less than 90 seconds, then compare. ✏️ marks a detail from your own work.

### 1. "Explain Data Guard to a manager."

"We keep a second copy of the database at another site. Every change is written in a log, and the log is sent there and repeated. If the first site fails, the copy takes over. We can also exchange the two on purpose, for maintenance or for moving to a new data center."

**Trap:** beginning with names of processes. A manager wants to know what is protected, how much could be lost and how long it takes.

### 2. "Switchover or failover?"

A switchover is planned, and loses nothing. The two databases exchange roles, and the old primary immediately follows. A failover is for a lost primary. What had not arrived is lost, and the old one must be reinstated and never simply started.

### 3. "The standby is 20 minutes behind. How much would we lose?"

**Short.** "I need to know which delay you mean."

**Full.** If the redo has *arrived* and only waits to be applied, we lose nothing, and the failover takes longer. If it has *not arrived*, twenty minutes of work are in danger, and I would call the network team now. `v$dataguard_stats` shows both ([[data-guard-internals]]).

**Trap:** answering "20 minutes".

### 4. "Why not use storage replication?"

Storage copies blocks and does not understand them, so it also copies damage. Data Guard checks what it applies, sends less, and lets you open the copy to see that it is good. Storage replication remains the right tool for files around the database, and for a large number of small databases. In an ERP design, I expect both. ✏️ Add which method your platform used for the application files.

### 5. "The recovery site is 900 km away, and the business wants no loss."

**Short.** Not by waiting for 900 km. Either a relay or a second, nearer copy.

**Full.** The distance costs at least 9 ms for each commit, and batch jobs would suffer. *Far Sync* places a small relay near the primary. Commits wait only for that, and it passes the redo on. This needs Active Data Guard. The alternative is a complete near copy plus the far one. First, however, I would ask what "no loss" is worth. If the answer is "some seconds are acceptable", the simple design is cheaper and has fewer parts ([[data-guard-design]]).

### 6. "How wide must the line be?"

From the peak of redo, including month-end, and then from the time to recover after an interruption. 25 MB/s need 200 Mbit/s just to keep up. After an outage of two hours, 180 GB are waiting. With 300 Mbit/s, that takes four hours, and with 1 Gbit/s half an hour. The size of the database is not important, except for the first copy.

### 7. "Which protection mode for an ERP?"

For two sites in the same region: Maximum Availability with FASTSYNC. The commit waits for the network and not for the remote disk, and the business continues if the line fails. I would not choose Maximum Protection with only one standby, because then a network fault stops production. For long distances: Maximum Performance.

**Honest limit:** Maximum Availability is only free of loss while both are synchronised.

### 8. "How do you prevent two primaries?"

Three layers. An observer at a third place, and the standby, must both have lost the primary. The old primary stops by itself when it has lost both. And applications use a service that exists only where the database is primary. In a manual failover, I add a fourth: somebody disconnects the old server *before* the command.

### 9. "Tell me about a role change in your experience."

✏️ **Only tell this if it happened.** If the ERP migration or a recovery test used a switchover: situation, preparation, who did what, length of the outage, one problem. If not, say so: "Our migration was a project of 300 people, and I was responsible for infrastructure and coordination. I can explain how a switchover works and what I would check." Then tell the migration story ([[project-erp-migration]]).

### 10. "How do you test without risk?"

Every quarter as a *snapshot standby*: the copy is opened, the application is tested, and then everything is turned back. Redo continues to arrive meanwhile. Once a year, a real exchange of roles for several days, because only this tests network, capacity, monitoring and people. For each test, I report the measured time against the target.

### 11. "Is Active Data Guard worth its price?"

When at least one of its functions has a calculable value: reports that free the primary, zero loss over a long distance, automatic block repair, or upgrades with little downtime. It must be licensed on both sides. A trap: opening the standby for reading while it applies uses the option, whether you bought it or not ([[oracle-licensing]]).

### 12. "What goes wrong in real life?"

Rarely the technology. Apply stopped weeks ago, and no one saw the alarm. Logs were deleted too early. A load ran without logging. A setting was changed outside the broker. The standby is the old server and too weak. And the most frequent: the database moves in one minute, and the application does not follow, because it was never part of the test ([[data-guard-operations]]).

## Say which role you had

An infrastructure lead need not pretend to be a DBA. A good sentence is: *"I designed the platform and the recovery concept, and our database team ran the commands. I know what to ask, what to measure and what it costs."* Interviewers test for limits. A clearly drawn one is a sign of experience.

::: remember Which lag? Which clock? Which licence?
Three counter-questions that show seniority. **Which lag** do you mean? **Which clock** starts and stops the recovery time? **Which licence** does that function need?
:::

```flashcards
First counter-question to "the standby is behind"? | Is it transport lag or apply lag?
Why does 900 km rule out plain SYNC? | At least 9 ms are added to each commit.
What do you do before a manual failover command? | Make sure the old primary is disconnected.
Good protection mode for two sites in one region? | Maximum Availability with FASTSYNC.
How do you test quarterly without disturbing production? | With a snapshot standby.
Most frequent weakness in tests? | The application doesn't follow the database.
```

## References

- Oracle, *Data Guard Concepts and Administration*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
- Oracle, *Managing Fast-Start Failover*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/dgbkr/managing-fast-start-failover.html)
- Oracle, *Active Data Guard FAQ*: [oracle.com](https://www.oracle.com/database/technologies/faq-active-data-guard.html)
