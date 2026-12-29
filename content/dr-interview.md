---
title: DR deep dive 4: interview questions with full answers
group: practice
summary: Eight questions on business continuity and disaster recovery for senior infrastructure, service-owner and architect roles, with model answers built on my DR site design and 17-hour full DR test.
order: 5.4
tags: dr, bcp, interview, questions, answers, rto, rpo, bia, dr test, ransomware, cloud dr
links: bcp-dr-fundamentals, bia-dr-strategy, dr-test-playbook, dr-patterns-ransomware, project-bcp-chargeback, project-erp-migration, data-guard-interview
---

*Part 4 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Previous: [[dr-patterns-ransomware|DR patterns and ransomware]].*

### 1. "How do you decide RTO and RPO for a system?"

**Answer.** I don't decide them; the business does, through a business impact analysis. Process owners rate impact over time and set the maximum tolerable disruption; RTO and RPO are set safely inside that. IT's job is to say what each target costs and to prove we can meet it. When the cost is too high, the business either funds it or formally accepts a longer target. **Detail:** [[bia-dr-strategy]].

### 2. "Tell me about the DR test you led."

**Answer (STAR).** Situation: a secondary data centre that had never been proven to run the business. Task: lead a realistic test with business users and meet the agreed RTO. Action: scoped the test with application owners, defined scenarios and success criteria, ran pre-checks on replication and backups, executed a full-interruption failover over a 17-hour window with internal teams and vendors, had business users validate, and recorded every weakness. Result: RTO targets met and a list of weaknesses that became tracked improvements. ✏️ Add the scenario, number of systems and the top findings. **Detail:** [[dr-test-playbook]], [[project-bcp-chargeback]].

### 3. "What usually breaks in a first full DR test?"

**Answer.** Rarely the replication itself. It's the dependencies around it: DNS, Active Directory, certificates and licences tied to primary hosts, hard-coded IPs, partner allow-lists, runbook steps that drifted, and steps only one person knows. And failback, which is often never rehearsed.

### 4. "How would you design DR for an ERP system?"

**Answer.** Layer by layer: the database with native replication (Data Guard, SYNC or FASTSYNC for metro distances, ASYNC for long distances), shared files and interfaces with storage replication, SAP application servers pre-built at DR with virtual hostnames, licence keys for DR hardware, network and partner access prepared. Then a tested runbook with business validation. **Detail:** [[sap-ha-dr]].

### 5. "Is replication enough to protect against ransomware?"

**Answer.** No. Replication copies encryption to the DR site within minutes. You need immutable, isolated copies under separate credentials, a clean environment to validate restores, and a plan to rebuild identity (Active Directory) first. I'd treat cyber recovery as a separate capability from availability DR, and exercise both. **Detail:** [[dr-patterns-ransomware]].

### 6. "How do you keep a DR plan from going stale?"

**Answer.** Tie it to change management: any change to infrastructure, networks or applications triggers a DR impact check. Automate what you can (SRM plans, monitoring replication lag, reports of unprotected VMs). Test regularly at different levels: component tests continuously, parallel tests quarterly, a full test yearly, tabletops for the crisis team. Track findings as problems with owners.

### 7. "When would you recommend cloud DR?"

**Answer.** When an organisation lacks a second data centre, when the DR site's hardware refresh is due, or when tier-2 and tier-3 systems can tolerate pilot-light or warm-standby recovery. Azure Site Recovery or equivalent gives orchestrated recovery with capacity paid mainly when used. Watch licensing, data residency, network bandwidth for replication, and identity and network design in the cloud landing zone.

### 8. "What did you learn from DR work that you'd bring here?"

**Answer.** Three things: DR is a business decision before it's a technical one; a test that finds nothing found nothing; and the boring dependencies (DNS, identity, licences, partners) decide whether recovery works. ✏️ Add a specific example from the 17-hour test.

## References

- ISO 22301:2019: [iso.org](https://www.iso.org/standard/75106.html)
- NIST SP 800-34 Rev. 1: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- NIST SP 800-84: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/84/final)
