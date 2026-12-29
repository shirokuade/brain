---
title: SAP deep dive 4: interview questions with full answers
group: erp
summary: Ten questions for a lead role in SAP infrastructure or migration. Short answers, the reasoning behind them, and honest places for personal details.
order: 1.4
tags: sap, interview, questions, answers, ha, dr, ascs, ers, cutover, migration, s/4hana, hana, sizing, saps
links: sap-infrastructure, sap-ha-dr, sap-cutover-runbook, s4hana-hana-infrastructure, project-erp-migration, data-guard-interview, rac-interview
---

*Part 4 of the [[sap-infrastructure|SAP chapter]]. Previous: [[s4hana-hana-infrastructure|S/4HANA and HANA]].*

Cover the answers and speak first. ✏️ marks a detail that only you can add.

### 1. "Describe the SAP infrastructure you designed."

**Short.** Two sites for the ERP system of a large energy company: first recovery, then a new primary, and then the migration.

**Full.** Oracle SPARC servers with Solaris, NetApp storage, NetBackup and a Cisco ACI network, sized to SAP's requirements for performance and availability. I was project manager and technical lead from 2019 to 2022. The migration had a value of $13.6 million and finished with minimal downtime. ✏️ Add three numbers: systems, database size, normal number of users ([[project-erp-migration]]).

**Next question: "What was the most difficult design decision?"** ✏️ Prepare this one. It is asked almost every time.

### 2. "Why recovery site first?"

**Short.** Because the risky work afterwards then has a safety net.

**Full.** The team learns the new platform where mistakes are cheap. The primary site inherits the corrections. And during the migration, a working copy exists elsewhere. The price is that the first investment brings no visible benefit to users, so the sponsor must understand the reason. This is how I explain the order today. ✏️ Add who made the decision then, and on what grounds.

### 3. "How do you make SAP highly available?"

**Short.** Protect what exists once, and multiply the rest.

**Full.** The lock and message service runs in a cluster, and a second copy of the lock table lives on another node. The database has its own cluster or standby. Shared files are on highly available storage. There is one application server more than needed. Everything that can move has a virtual name. For proof, I open a document, stop the node, and check in `SM12` that the lock is still there ([[sap-ha-dr]]).

### 4. "What is in your cutover runbook?"

**Short.** Stop cleanly, move, check, prove, decide, open.

**Full.** Users are locked and jobs suspended. The update requests and queues are emptied, because they hold work that users believe is saved. The database changes roles, and names move. Technical checks follow while interfaces stay closed. Key users prove the business result. The sponsor decides against criteria that were signed in advance. Only then do interfaces open, because that is the point of no return ([[sap-cutover-runbook]]).

### 5. "What goes wrong most often?"

**Short.** Interfaces, not the database.

**Full.** A bank that accepts one address, a certificate for the old name, a job that nobody documented. I look for them in the network and not in documents: one full month of recorded connections, including a month-end. The second most common problem is the licence key for the new hardware, which costs one email if you think of it in time.

### 6. "How do you size SAP?"

**Short.** From the busiest measured hour, in SAPS, with a reserve for growth and failure.

**Full.** 100 SAPS equal 2,000 order lines per hour. If the busiest hour has 600,000 lines, that is 30,000 SAPS at full load, 46,000 at 65%, and about 61,000 after three years of 10% growth. Then I divide between database and application and add one server. For storage, I look at the delay of log writes first and capacity second. For HANA, memory comes first ([[sap-infrastructure]]).

### 7. "ENSA1 or ENSA2?"

ENSA1 requires that the lock service starts on the node where the copy is. ENSA2 can start on any node and fetches the copy over the network, so larger clusters are possible. It has been the default since ABAP Platform 1809. **Limit:** I know this from documentation. ✏️ Add which one your system used.

### 8. "We run ECC on Oracle. What should we do?"

**Short.** Choose the route with the business, and reduce the data now.

**Full.** Mainstream maintenance ends on 31 December 2027 for enhancement packages 6 to 8, and it has already ended for older ones. If you cannot finish before that, extended maintenance until the end of 2030 is available at extra cost. It buys time, not a solution. I would start with what helps every route: archive data, list custom programs that nobody uses, map interfaces, and stop long investments in the old platform. Then a trial conversion on a full copy gives real times instead of opinions ([[s4hana-hana-infrastructure]]).

**Be honest about HANA.** "I have built SAP on Oracle. I know HANA's replication, sizing and cluster design from study, and they follow principles that I have used for years. For the first project, I would want an experienced HANA engineer in the team."

### 9. "How do you prove recovery for SAP?"

**Short.** A user posts an invoice at the other site.

**Full.** Before the stop, I note the last document number. After recovery, I look for it, and the difference is the real data loss. Then technical checks, business scripts and one exchange with a partner. I also compare files and database, since they are copied by different methods and can have different ages ([[dr-test-playbook]]).

### 10. "How do you lead 300 engineers at go-live?"

**Short.** By making sure that each of them needs to know only three things: my step, what I wait for, and whom I tell.

**Situation.** Migration of ERP and non-ERP systems to a new data center.
**Task.** Coordinate network, application and SAP Basis teams through cutover and go-live.
**Action.** ✏️ Describe the real structure: who led each stream, how often you met, how decisions were made.
**Result.** Minimal downtime, with about 300 engineers and over 2,000 users involved. ✏️ Add the actual length of the outage, if you may share it.

::: remember Business, layers, proof
Start each answer with what the **business** needed. Continue through the **layers**. End with how you **proved** it.
:::

```flashcards
Shortest honest summary of SAP availability? | Protect what exists once, multiply the rest.
Which two things does SM12 and SM13 show? | SM12 shows locks, SM13 shows update requests.
600,000 order lines per hour equal how many SAPS at full load? | 30,000.
What does extended maintenance for ECC until 2030 give you? | Time at extra cost, not a solution.
Best preparation that helps every S/4HANA route? | Reduce the data and list unused custom code and interfaces.
What proves that a recovered SAP system works? | A business user completes a real transaction.
```

## References

- SAP, *Benchmark and SAPS definition*: [sap.com](https://www.sap.com/about/benchmark.html)
- SAP News (2020), *Maintenance commitment*: [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
- Red Hat, *HA for ABAP Platform 1809 or newer*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux_for_sap_solutions/8/html/red_hat_ha_solutions_for_sap_hana_s4hana_and_netweaver_based_sap_applications/asmb_sh_ha_sol_for_abap_ha-sol-hana-netweaver)
