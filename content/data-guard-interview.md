---
title: Data Guard deep dive 5: senior interview questions with full answers
group: erp
summary: Twelve questions an interviewer for a senior infrastructure, DBA-adjacent or architect role might ask about Oracle Data Guard, each with a full model answer, the trap behind it, and links to the detail.
order: 5.5
tags: data guard, interview, questions, answers, architect, dba, dr, rpo, rto, switchover, failover, split brain, licensing
links: oracle-data-guard, data-guard-internals, data-guard-build, data-guard-design, data-guard-operations, bcp-dr-fundamentals, project-erp-migration
---

*Part 5 of the [[oracle-data-guard|Data Guard chapter]]. Previous: [[data-guard-operations|operations and troubleshooting]].*

Each answer is written the way a senior candidate would say it: a direct answer first, then the reasoning, then a real-world caveat. Where my own experience fits, the answer points to a STAR story; fill in the gaps marked ✏️ with real details before an interview.

---

### 1. "Explain Data Guard to a non-technical manager in one minute."

**Answer.** "We keep a second copy of the database in another data centre. Every change made in production is recorded in a log, and that log is streamed to the copy and replayed there continuously, so the copy is seconds or less behind. If the main site fails, we promote the copy and the business keeps running. We can also swap roles on purpose, which is how we move data centres or patch with very short outages."

**Trap:** going straight into redo and RFS. A manager wants *what it protects, how much it costs us if it fails, and how long recovery takes*.

### 2. "What is the difference between switchover and failover?"

**Answer.** Switchover is a **planned** role swap with **zero data loss**: the primary sends its last redo, both databases change roles, and the old primary immediately becomes a standby. Failover is **unplanned**: the primary is gone, the standby applies whatever redo it has and becomes primary. Data loss is zero in SYNC configurations and equal to the transport lag in ASYNC ones. Afterwards the old primary must be **reinstated** (fast with Flashback Database) or rebuilt.

**Detail:** [[data-guard-operations]].

### 3. "The standby is 20 minutes behind. How much data would we lose?"

**Answer.** "It depends which lag. **Transport lag** is redo the standby hasn't received; that is our data-loss exposure. **Apply lag** is redo it has received but not yet applied; that costs failover time, not data. Twenty minutes of apply lag with near-zero transport lag means we lose nothing, but failover will take longer while it catches up. I'd check `V$DATAGUARD_STATS` before answering."

**Trap:** answering "20 minutes". **Detail:** [[data-guard-internals]].

### 4. "Why not just use storage replication instead of Data Guard?"

**Answer.** Storage replication copies blocks without understanding them. Data Guard ships redo, so: it **validates** what it applies (a corrupt block on the primary isn't silently copied, and with ADG it can even be repaired automatically); it transfers **less data** (redo, not every changed block including temp and index churn); the standby can be **opened and checked**; and **switchover and failover are database-aware**, with no file-system recovery afterwards. Storage replication is still useful for non-database files and for estates with many small databases where per-database Data Guard is too much work. Many ERP designs use **both**: Data Guard for the database, storage replication for application and interface file systems.
**Where I fit:** ✏️ on the ERP platform, what replicated the SAP application file systems and interfaces?


### 5. "Our DR site is 900 km away and the business wants zero data loss. What do you propose?"

**Answer.** "SYNC over 900 km adds roughly 9 ms or more to every commit, which would hurt the ERP's batch jobs badly. Two options. **Far Sync**: a lightweight instance within metro distance of the primary receives redo synchronously and forwards it asynchronously to the far standby, giving zero data loss for a primary-site failure at metro-level commit latency. It needs Active Data Guard licences. Or a **local SYNC standby plus a remote ASYNC standby**, which costs a second full copy of the database but also gives a fast local failover target. I'd also confirm whether the business really means zero, or whether a few seconds is acceptable, because ASYNC to the far site alone is much simpler and cheaper."

**Detail:** [[data-guard-design]].

### 6. "How do you size the network between sites?"

**Answer.** From the **peak redo rate**, not database size. I pull `Redo Generated Per Sec` from AWR for at least a week that includes month-end, take the peak, convert MB/s to Mbit/s, and add 30–50% headroom so the link can catch up after an outage. For SYNC I also check round-trip latency, because it adds directly to commit time. I'd test the link with Oracle's `oratcptest` before go-live and keep redo traffic separate from backup traffic.

### 7. "What protection mode would you choose for an ERP system, and why?"

**Answer.** For a metro pair: **Maximum Availability with FASTSYNC**. Zero data loss in normal operation, commit latency of only the network round-trip, and if the standby or network fails the primary keeps running and resynchronises later. I'd avoid **Maximum Protection** unless there are two SYNC standbys, because with one standby any network blip stops production. For long distance: Maximum Performance (ASYNC), or Far Sync if zero data loss is mandatory.

### 8. "How do you prevent split brain?"

**Answer.** Three layers. With **Fast-Start Failover**, the observer on a third site and the standby must **both** lose contact with the primary before failover; the primary itself shuts down if it loses contact with both the observer and the standby for the threshold time (in modes where it would otherwise continue unprotected). After any failover the old primary is **reinstated**, never simply restarted, so it can't accept writes. And **role-based services** mean applications only connect to whichever database currently holds the primary role.

### 9. "Tell me about a Data Guard switchover you ran."

✏️ Use this only if the ERP migration or a DR test really used a switchover; otherwise tell the DR-site story. **Answer structure (STAR):** Situation (✏️ ERP migration to the new data centre, database size, business constraints), Task (move with a short outage and an easy rollback), Action (built the standby weeks ahead, validated with `VALIDATE DATABASE`, rehearsed the switchover, coordinated SAP shutdown and checks, ✏️ who did what), Result (✏️ outage length, any issues, rollback not needed). See [[project-erp-migration]].

### 10. "How do you test DR without risking production?"

**Answer.** Convert the standby to a **snapshot standby**, open the application against it, run test transactions and interface checks, then convert back: Oracle flashes it back and applies the redo that arrived meanwhile. No production impact, no data loss. Once or twice a year I'd also run a **real switchover**, because only that proves the network, DNS, application reconnection and the people. Measure RTO in each test and report it against the target.

### 11. "What is Active Data Guard and when is it worth paying for?"

**Answer.** A licensed option on top of Data Guard. It adds **real-time query** (standby open read-only while applying), **automatic block repair**, **Far Sync**, **DML redirection**, fast incremental backups on the standby, and **DBMS_ROLLING** for rolling upgrades. It pays off when reporting load on the standby saves primary capacity, when zero data loss over long distance requires Far Sync, or when block repair and rolling upgrades reduce downtime risk enough to justify the cost. It must be licensed on the primary and the standby. See [[oracle-licensing]].

### 12. "What goes wrong with Data Guard in real life?"

**Answer.** Rarely the technology, mostly operations: apply stopped weeks ago and nobody was alerted; archive logs deleted before they were shipped, creating an unrecoverable gap; NOLOGGING operations leaving unrecoverable blocks; parameters changed outside the Broker so switchover fails; the DR server is older and slower than production so apply can't keep up; and DR tests that never test the application, so the database fails over but SAP doesn't follow. My checklist covers each one. **Detail:** [[data-guard-operations]].

---

::: tip How to use this page
Read a question, answer out loud in under 90 seconds, then compare. The ✏️ marks are where your own numbers turn a textbook answer into a convincing one.
:::

## References

- Oracle, *Data Guard Concepts and Administration 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html).
- Oracle, *Data Guard Broker*, [Managing Fast-Start Failover](https://docs.oracle.com/en/database/oracle/oracle-database/26/dgbkr/managing-fast-start-failover.html).
- Oracle, *High Availability Overview and Best Practices 19c*, [Oracle Data Guard Best Practices](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/oracle-data-guard-best-practices.html).
- Levashina, J. et al. (2014). *The structured employment interview: Narrative and quantitative review of the research literature.* Personnel Psychology 67(1). [doi:10.1111/peps.12052](https://doi.org/10.1111/peps.12052)
