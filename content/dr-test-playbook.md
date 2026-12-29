---
title: DR deep dive 2: planning and running a full DR test
group: practice
summary: A reusable playbook for testing recovery, up to a full interruption of production. Choosing the test, getting permission, writing success and stop criteria, running the day, measuring honestly, and using what broke.
order: 5.2
tags: dr test, full interruption, parallel test, tabletop, scenario, success criteria, abort criteria, test director, runbook, evidence, rto measurement, lessons learned, improvement
links: bcp-dr-fundamentals, bia-dr-strategy, dr-patterns-ransomware, dr-interview, project-bcp-chargeback, srm-deep-dive, data-guard-operations, sap-ha-dr, itil-incident-problem-change, risk-management, rman-restore-drill
---

*Part 2 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Previous: [[bia-dr-strategy|impact analysis]]. Next: [[dr-patterns-ransomware|patterns, cloud and ransomware]].*

::: evidence What is mine and what is typical
My CV confirms that I **led the business continuity plan for a secondary data center and a 17-hour recovery test with business users that met the recovery-time target**. The project included resilience and reliability tests and full interruption tests with written scenarios, and it identified weaknesses for improvement ([[project-bcp-chargeback]]). The playbook below is **general practice**, not a record of that test. All times and figures are illustrative.
:::

::: gap Interview the copy of me
- Which scenario did the 17-hour test use, and which systems/tiers were in scope?
- What were the RTO targets, and how close did we come?
- The top three weaknesses found, and what changed afterwards?
- Did we fail back the same day?
:::

## 1. Climb the ladder

| Test | What it proves | Risk | How often (typical) |
|---|---|---|---|
| **Plan review** | The document is current | None | Every quarter |
| **Tabletop** | People know their roles and can decide | None | Twice a year |
| **Component** | One database or server group recovers | Low | Every month |
| **Parallel** | Systems start at the second site while production continues | Low, if isolated | Twice a year |
| **Full interruption** | The business can *work* without the first site | Real | Yearly, or less often |

Do not begin at the top. A team that has never recovered a single database will learn that on the most expensive day possible. And do not stop at the parallel test. It cannot reveal that an application still quietly reads a file from the old site, because the old site is still there.

**Isolation** is the danger of the parallel test. If a copied system can reach the real network, it may send real orders or emails. Check the isolation *before* starting anything.

## 2. Permission and criteria, six to ten weeks before

**Approval in writing**, from someone who can accept the business risk. It names the date, the window and the possible consequences.

**Success criteria** that a stranger could check:

> Key users can post an invoice at the second site within 8 hours of the declaration. No more than 15 minutes of data is lost. All 20 business test cases are completed.

**Stop criteria**, equally precise:

> If the ERP database is not open 5 hours after the declaration, or if data is found to be inconsistent, we return to the primary site.

Work backwards to find the latest decision time. Suppose that the business needs production on Monday at 07:00, and returning takes 6 hours plus 2 hours of reserve. The last moment to decide is **Sunday at 23:00**. Write the time on the wall. Late in a long test, everyone is tired and believes that success is ten minutes away.

**A change freeze** for everything else, and a change record for the test itself ([[itil-incident-problem-change]]).

## 3. Scenarios

"The data center is gone" is the classic scenario, and it is only one of several:

| Scenario | What it exercises that others do not |
|---|---|
| Site lost without warning | The decision, and work with incomplete information |
| Storage fails, servers are fine | Choosing between local repair and moving |
| The network between sites is cut | Two sites that both think they are in charge |
| Ransomware | Clean copies, sign-in from zero ([[dr-patterns-ransomware]]) |
| The key engineer is unavailable | The quality of the runbook |

The last one costs nothing. Send the specialist for coffee, and let someone else follow the document.

For one database, a small version of such a test takes about one working day ([[rman-restore-drill]]).

## 4. Roles

| Role | Does | Does not |
|---|---|---|
| **Test director** | Keeps time, decides, may stop the test | Type commands |
| **Workstream leads** | Network, storage, platforms, databases, applications | Change the plan alone |
| **Timekeeper** | Writes down each step with start and end | Judge |
| **Business users** | Do real work from the test cases | Accept "it should work" |
| **Communicator** | Informs everybody at fixed times | Speculate |
| **Suppliers on call** | Help within an agreed time | |

For a test longer than about 12 hours, plan **two shifts** with an overlap of 30 minutes. Tired people make mistakes on the way back, when everyone relaxes.

## 5. The day

```mermaid
gantt
  dateFormat HH:mm
  axisFormat %H:%M
  title Illustration of a full interruption test in a 17-hour window
  section Prepare
  Checks and go decision      :a1, 06:00, 60m
  section Recover
  Stop primary and declare    :a2, after a1, 30m
  Network, names, sign-in     :a3, after a2, 45m
  Storage and databases       :a4, after a3, 90m
  Applications by tier        :a5, after a4, 105m
  Technical checks            :a6, after a5, 30m
  section Use
  Business test cases         :a7, after a6, 240m
  section Return
  Reverse copy and return     :a8, after a7, 300m
  Final checks                :a9, after a8, 120m
```

In this illustration the window is 17 hours, but the **recovery time is about 5 hours**. It runs from the stop at 07:00 to the end of the technical checks at 12:00, plus the first successful business transaction. Keep the two numbers apart in every report.

**One hour before:** replication is current, the last backup is readable, administrators can sign in at the second site *without* the first one, licences and certificates are valid there, suppliers answer the phone.

**During recovery:** follow the runbook as it is written. When a step is wrong, write down the correction and continue. Silent improvisation destroys the most useful result of the day.

**During use:** business users work from written cases with expected results. Mark or record test transactions, so they can be reversed if necessary.

**Return:** data created at the second site must be copied back first. Then switch in a controlled way, and check again. Many teams rehearse only the way out.

## 6. Measure honestly

| Measure | From | To |
|---|---|---|
| **Actual recovery time** | The interruption | The first real business transaction completed by a user |
| **Actual data loss** | The last transaction found at the second site | The last one entered at the first |
| **Decision time** | The interruption | The declaration |

Measure data loss with a simple method: before the interruption, a script writes a row with the time into a small table every minute. At the second site, read the newest row.

Starting the clock at the *declaration* gives a better number and hides the slowest step. If you use it, say so. If everyone knew the date in advance, say that too: the real event will begin with confusion that this test did not have.

## 7. The report

1. One sentence for management: the capability is confirmed, partly confirmed or not confirmed.
2. Table of targets and results for each service.
3. Business test cases, signed by those who carried them out.
4. **Findings**, each with an owner and a date.
5. What was *not* tested, and why.

Number 5 is rarely written, and always appreciated by an auditor.

### What first tests usually find

- Names and addresses of the old site inside configuration files
- A certificate, licence or password that only works at the first site
- Partners who accept connections from one address only
- A start order that nobody wrote down
- A second site that is smaller than the first after three years of growth
- One person who knows the answer

::: remember No findings, no test
A test that found nothing was too gentle, or nobody dared to write it down. Celebrate findings. Each one was going to be an extra hour on a much worse day.
:::

## 8. After the test

Put the findings into the normal problem and change process, with dates. Repeat the *failed parts* within three months instead of waiting for next year's test. Compare the results over the years: decision time, recovery time, number of findings that return. A finding that appears twice is a management problem and not a technical one.

```flashcards
Which test shows that nothing depends on the old site? | Only a full interruption.
Main danger of a parallel test? | Copied systems reach the real network and send real orders or messages.
Production needed Monday 07:00, 6 hours to return, 2 in reserve: latest decision? | Sunday 23:00.
When does the actual recovery time end? | When a user completes the first real business transaction.
Simple way to measure data loss? | Write a time stamp every minute, and read the newest one at the second site.
Why should the runbook be followed as written? | Improvising hides its errors, which are the main result of the test.
What should the report say that is often missing? | What was not tested, and why.
Is the length of the test the recovery time? | No. The test also includes preparation, business work and the return.
```

## References

- NIST SP 800-84, *Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/84/final)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- ISO 22301:2019, with its requirements for an exercise programme: [iso.org](https://www.iso.org/standard/75106.html)
- ISO 22398:2013, *Guidelines for exercises*: [iso.org](https://www.iso.org/standard/50294.html)
