---
title: SAP deep dive 4: interview questions with full answers
group: erp
summary: Ten questions an interviewer for an SAP infrastructure, ERP platform or migration lead role might ask, with model answers grounded in my ERP programme and the traps to avoid.
order: 1.4
tags: sap, interview, questions, answers, ha, dr, ascs, ers, cutover, migration, s/4hana, hana, sizing, saps
links: sap-infrastructure, sap-ha-dr, sap-cutover-runbook, s4hana-hana-infrastructure, project-erp-migration, data-guard-interview, rac-interview
---

*Part 4 of the [[sap-infrastructure|SAP chapter]]. Previous: [[s4hana-hana-infrastructure|S/4HANA and HANA]].*

### 1. "Walk me through the SAP ERP infrastructure you designed."

**Answer structure.** Start from the business (finance, procurement, supply chain for a large energy company), then the layers: SAP application servers and ASCS, Oracle database, SPARC/Solaris compute with LDoms, NetApp storage, NetBackup, Cisco ACI. Then the sites: DR first, then a new primary, then the migration. Close with outcomes: $13.6M programme, minimal downtime, DR in place from day one. ✏️ Add the numbers that make it real: systems, users, database size. See [[project-erp-migration]].

### 2. "Why did you build the DR site before the new primary?"

**Answer.** It gave production a safety net during the riskiest period. With DR live, the old primary was protected while we built and tested the new primary, and the migration had a proven fallback. It also let us validate the new hardware generation, storage and network design on a site that wasn't yet carrying production.

### 3. "How do you make SAP highly available?"

**Answer.** Protect the singletons and multiply the rest. ASCS runs in a cluster with ERS replicating the lock table, so locks survive failover; the database is protected with RAC and/or Data Guard; shared file systems sit on highly available NFS; application servers run N+1 with logon groups. Everything relocatable uses virtual hostnames. Then test it: failover tests per component, not just a slide. See [[sap-ha-dr]].

### 4. "What's in your cutover runbook for an SAP migration?"

**Answer.** Weeks before: interface inventory, target baseline, replication, at least one timed mock cutover, partners informed. On the night: lock users, suspend batch with BTCTRNS1, empty update and RFC queues (SM13, SM58, SMQ1/SMQ2), stop SAP, final sync and switchover, DNS switch, start SAP, technical checks (SM21, ST22, SM59, SMLG, licence), release batch, key-user business tests, go/no-go against pre-agreed criteria, with rollback possible until business transactions start. See [[sap-cutover-runbook]].

### 5. "What's the most common thing that goes wrong in SAP migrations?"

**Answer.** Interfaces and hidden dependencies, more than the database. A partner's firewall that only allows the old IP, a hard-coded host in a file interface, a printer, a certificate bound to a hostname, a batch chain that nobody documented. The fix is early discovery, notifying partners weeks ahead, and testing interfaces in the mock cutover. Second place: SAP licence keys on new hardware.

### 6. "How do you size an SAP system?"

**Answer.** From measured workload where it exists: EarlyWatch Alert, ST03N, OS and database statistics, peak periods. Convert to SAPS (100 SAPS = 2,000 fully processed SD order line items per hour), add growth and headroom, then map to hardware with SAP-certified benchmark results. Size storage for latency and IOPS, especially redo, not just capacity. For HANA, size memory first using SAP's sizing report.

### 7. "What's the difference between ENSA1 and ENSA2?"

**Answer.** Both protect the enqueue lock table with replication. In ENSA1, ASCS must fail over to the node where ERS is running to recover the lock table. In ENSA2, ASCS can fail over to any node and fetches the locks from the replicator, which makes clusters with more than two nodes simpler. ENSA2 is the default for S/4HANA.

### 8. "We're on ECC with Oracle. What's your view on moving to S/4HANA?"

**Answer.** It's a business transformation with an infrastructure deadline: ECC mainstream maintenance ends after 2027. The approach (greenfield, brownfield via DMO, or selective) drives everything. Infrastructure-wise, it means moving to HANA on Linux, sized by memory, with HSR for HA and DR, either on-prem with TDI, on a hyperscaler, or under RISE. I'd avoid a double migration: don't move ECC to new Oracle hardware if S/4 is close. See [[s4hana-hana-infrastructure]].

### 9. "How do you test SAP DR credibly?"

**Answer.** A full test includes business and interface checks, not just "the database opened". Switch the database, promote replicated file systems, start SAP at DR with the DR licence key, switch DNS, run technical checks, then have key users post real transactions and test critical interfaces. Measure RTO and data loss against targets, switch back, and report. Alternate snapshot-standby tests with real switchovers.

### 10. "Tell me about coordinating 300 engineers at go-live."

**Answer structure (STAR).** Situation: the ERP move to the new data centre. Task: run cutover and go-live without losing control. Action: ✏️ how the command structure worked (cutover lead, workstream leads for network, storage, database, SAP Basis, applications), checkpoint cadence, the communication channel, go/no-go. Result: ✏️ minimal downtime, 2,000+ users validated, issues in hypercare. This is a leadership story as much as a technical one.

## References

- SAP Help Portal: [help.sap.com](https://help.sap.com/docs/)
- SAP, *Benchmarks* (SAPS definition): [sap.com](https://www.sap.com/about/benchmark.html)
- SAP News (ECC maintenance timeline, 2020): [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
