---
title: DR deep dive 4: interview questions with full answers
group: practice
summary: Eight questions about continuity and recovery, answered at senior level. Each answer has the short version, the reasoning, and the follow-up that usually comes next.
order: 5.4
tags: dr, bcp, interview, questions, answers, rto, rpo, bia, dr test, ransomware, cloud dr
links: bcp-dr-fundamentals, bia-dr-strategy, dr-test-playbook, dr-patterns-ransomware, project-bcp-chargeback, project-erp-migration, data-guard-interview
---

*Part 4 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Previous: [[dr-patterns-ransomware|patterns, cloud and ransomware]].*

Use these answers to check your understanding. Cover the answer, say yours aloud, and compare. Places that need a personal detail are marked ✏️.

### 1. "How do you decide RTO and RPO?"

**Short.** The business decides, after seeing the price.

**Full.** Process owners describe how the damage grows over time. From that comes the longest tolerable disruption. The recovery time must be shorter, because people still have to check data and catch up afterwards. IT then says what each target costs and proves by test whether it can be met. If the price is too high, a named business owner accepts a longer target in writing.

**Next question: "And if everyone says their system is critical?"** Ask what they did during the last outage, and calculate the cost of an hour together with finance. Offer three or four tiers instead of free numbers ([[bia-dr-strategy]]).

### 2. "Tell me about a recovery test you led."

**Situation.** The company had a secondary data center, and I led its business continuity plan.

**Task.** Show with business users that recovery meets the agreed time.

**Action.** The project included resilience and reliability tests, and full interruption tests with written scenarios. I coordinated internal and external parties. ✏️ Add: which systems, which scenario, which decision was yours.

**Result.** The 17-hour test met the recovery-time target, and we recorded weaknesses in procedures and systems for improvement. ✏️ Add: the most interesting weakness and what changed.

**Be precise about one thing:** 17 hours was the length of the test, not the recovery time. An experienced interviewer will ask ([[project-bcp-chargeback]]).

### 3. "What usually breaks in the first full test?"

**Short.** Not the replication, but what surrounds it.

**Full.** Names and addresses of the old site in configuration files. A certificate or licence that works only there. Partners that accept one address. A start order that lives in one person's head. A second site that did not grow with the first. And the way back, which was never rehearsed. All of these pass a parallel test, because the old site is still answering quietly in the background.

### 4. "Design recovery for an ERP system."

**Short.** Layer by layer, with the database using its own replication.

**Full.** First the targets, for example 8 hours and 15 minutes. Then:

- **Database:** Data Guard. Synchronous only if the distance allows it, otherwise asynchronous with monitored delay.
- **Shared files and interfaces:** storage replication, on a schedule that matches the database.
- **Application servers:** already installed at the second site, with virtual host names, so nothing has to be renamed.
- **Around it:** sign-in, names, licence keys for the second site, partner addresses, batch jobs stopped at start.
- **Runbook,** with times for each step and a named person who may declare a disaster.

I designed the recovery site for an SAP ERP on SPARC and Solaris, so this is a familiar structure ([[project-erp-migration]], [[sap-ha-dr]]). ✏️ Add: which replication was used, and the agreed targets.

**Next question: "What would you leave out if money were short?"** Reduce the size of the second site and agree on a minimum service. Do not reduce the testing.

### 5. "Is replication enough against ransomware?"

**Short.** No. It delivers the encrypted data to the second site.

**Full.** You need copies that nobody can change, not even an administrator with a stolen password, under accounts separate from the normal domain. You need a clean place to restore and inspect them. You need to rebuild the directory first. And you need a list of the first 5% of systems, because restoring everything takes days. I treat it as a second plan beside the classic one: in a fire you want to be fast, in an attack you want to be clean ([[dr-patterns-ransomware]]).

### 6. "How do you stop a plan from becoming outdated?"

**Short.** Connect it to change management, and test pieces often.

**Full.** Each change request asks: *does this affect recovery?* A weekly report compares the list of production machines with the list of protected ones, and shows what is missing. Small tests run every month. One full test takes place each year, or as often as the business accepts. Findings go into the normal problem process with owners and dates. If a finding appears twice, I raise it with management, because then the process is the problem.

### 7. "When would you use the cloud for recovery?"

**Short.** When a second data center is hard to justify, and the systems can move.

**Full.** It suits companies without a second site, or whose second site needs new hardware. It fits x86 virtual machines well and SPARC systems not at all. Before recommending it, I would check four things: the time to copy the data back, the network and sign-in design in the cloud, licence terms such as Oracle's, and capacity. Providers do not guarantee capacity in a regional failure unless you reserve it, and a reservation costs money.

### 8. "What would you do differently next time?"

**Short.** Test earlier and smaller, and measure the decision.

**Full.** A weakness found in a one-hour component test costs little. The same weakness found in the tenth hour of a full test costs a whole team's night. I would also measure the time from the event to the declaration, since it is often the longest step and never appears in technical reports. ✏️ Replace this with your own lesson from the 17-hour test. A specific, slightly uncomfortable example is better than a general truth.

::: remember Say the number, then the limits
A strong answer gives a figure and what it does *not* show: "We met the target in a planned test. A real event would also include confusion, which we didn't simulate."
:::

```flashcards
Who sets RTO and RPO? | The business, after seeing what each target costs.
Was 17 hours the recovery time? | No, it was the length of the test. The recovery-time target was met within it.
Why does a parallel test miss hidden dependencies? | The old site is still running and answers in the background.
First thing to cut when recovery is too expensive? | The scope: agree on a minimum service. Do not cut testing.
What compares production with recovery every week? | A report of machines that exist but are not protected.
Four checks before choosing cloud recovery? | Time to copy back, network and sign-in design, licences, and guaranteed capacity.
```

## References

- ISO 22301:2019: [iso.org](https://www.iso.org/standard/75106.html)
- NIST SP 800-34 Rev. 1: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- NIST SP 800-84: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/84/final)
- Microsoft, *Azure-to-Azure disaster recovery: common questions*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/site-recovery/azure-to-azure-common-questions)
