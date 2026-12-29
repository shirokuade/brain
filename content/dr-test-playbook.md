---
title: DR deep dive 2: planning and running a full DR test
group: practice
summary: A playbook for a full-interruption DR test like the 17-hour test I led. Governance and approvals, scenarios and success criteria, pre-checks, roles, the timeline, abort criteria, evidence collection, the test report, and turning findings into improvements.
order: 5.2
tags: dr test, full interruption, parallel test, tabletop, scenario, success criteria, abort criteria, test director, runbook, evidence, rto measurement, lessons learned, improvement
links: bcp-dr-fundamentals, bia-dr-strategy, dr-patterns-ransomware, dr-interview, project-bcp-chargeback, srm-deep-dive, data-guard-operations, sap-ha-dr, itil-incident-problem-change, risk-management
---

*Part 2 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Previous: [[bia-dr-strategy|BIA and DR strategy]]. Next: [[dr-patterns-ransomware|DR patterns, cloud and ransomware]].*

::: evidence What is mine and what is typical
My CV confirms I **led the BCP for the secondary data centre and a 17-hour full-interruption DR test with business users that met its recovery-time target**, with scenarios, resilience tests and a list of weaknesses fed back as improvements ([[project-bcp-chargeback]]). The structure below is the **standard playbook** for such a test, written so it can be reused; replace ✏️ with our real details.
:::

## 1. Choose the right kind of test

| Test type | What happens | Risk | When |
|---|---|---|---|
| Checklist / plan review | Owners read and update their parts | None | Quarterly |
| **Tabletop** | Walk through a scenario around a table | None | Twice a year; great for crisis teams |
| Component test | Restore one system, fail over one database | Low | Continuously |
| **Parallel test** | Recover at DR while production keeps running (e.g. SRM test mode, snapshot standby) | Low | Quarterly or semi-annually |
| **Full interruption** | Production is stopped or isolated; the business runs on DR | High | Yearly at most, with strong preparation |

A full interruption is the only test that proves the **whole chain** (people, network, DNS, licences, interfaces, business procedures) under real conditions. It's also the one that can cause a real outage, so it needs the most governance.

## 2. Governance (6–10 weeks before)

- **Sponsor and approval** from business leadership: the test date, window and acceptable impact, in writing.
- **Change record** with risk assessment ([[itil-incident-problem-change]]) and a freeze on other changes.
- **Scope**: which systems, which tiers, which interfaces, which business functions validate.
- **Success criteria**, measurable: "SAP available to key users at DR within 8 hours of disaster declaration; data loss ≤ 15 minutes; 20 business test cases pass".
- **Abort and rollback criteria**: when and how to stop and return to the primary ("if tier-1 not up after 12 hours", "if data inconsistency is found").
- **Communication plan**: users, partners, vendors, executives ([[stakeholder-management]]).

## 3. Scenarios

Pick realistic, specific scenarios, not "the data centre disappears" only:

| Scenario | What it tests |
|---|---|
| Total loss of primary site | Full failover, people relocation, all tiers |
| Loss of storage system at primary | Storage-level failover, database recovery |
| Network isolation of primary | Split-brain handling, DNS, user access paths |
| Ransomware in production | Recovery from immutable copies, clean rebuild of AD ([[dr-patterns-ransomware]]) |

## 4. Roles on the day

| Role | Responsibility |
|---|---|
| **Test director** | Owns the timeline, decisions, abort calls |
| **Workstream leads** | Network, storage, virtualisation, databases, SAP Basis/applications, end-user access |
| **Recorders / timekeepers** | Log every step with timestamps: the evidence for RTO |
| **Business validators** | Run test cases at DR and sign off |
| **Communications lead** | Status updates on a fixed cadence |
| **Vendor contacts on call** | Storage, hardware, software support |

## 5. The timeline (illustrative structure)

```mermaid
gantt
  dateFormat  HH:mm
  axisFormat  %H:%M
  title Full-interruption DR test (illustrative, 17 h window)
  section Prepare
  Pre-checks and go decision          :p1, 06:00, 60m
  section Disaster
  Declare disaster, stop or isolate primary :d1, after p1, 30m
  section Recover
  Network and DNS at DR               :r1, after d1, 60m
  Storage promote, databases open     :r2, after r1, 120m
  VMs and applications by tier        :r3, after r2, 180m
  section Validate
  Technical checks                    :v1, after r3, 60m
  Business test cases                 :v2, after v1, 180m
  section Return
  Failback or stay decision           :milestone, after v2, 0m
  Failback to primary                 :f1, after v2, 240m
```

### Pre-checks (the hour that saves the day)

- Replication healthy and within RPO (Data Guard lag, SnapMirror lag, SRM status).
- Latest backups verified restorable, kept offline as a fallback.
- DR capacity free (non-production shut down if it shares DR hardware).
- Access: VPN, jump hosts, credentials and **break-glass accounts** work at DR.
- Licences and certificates valid for DR hosts ([[sap-ha-dr]]).
- Everyone on the call; vendors on standby.

### During recovery

Recorders capture: step, owner, planned vs actual start and end, issues. **RTO is measured from disaster declaration to business sign-off**, not from when the database opened.

## 6. Evidence and the report

A DR test report that auditors and executives accept typically contains:

1. Scope, scenario, participants, date and window.
2. **Measured RTO and RPO per system vs target** (table, with timestamps).
3. Business test results (pass/fail per case, signed by validators).
4. **Findings**: everything that failed, was slow, or depended on one person or an undocumented step.
5. **Improvement actions** with owners and dates, tracked as problems/changes.
6. Decision: DR capability confirmed, conditionally confirmed, or not confirmed.

::: remember A DR test that finds nothing found nothing
The value of a test is the **list of weaknesses it uncovers**. A report with zero findings usually means the test was too easy.
:::

## 7. Findings that appear in almost every first full test (typical practice)

- **Hidden dependencies**: DNS, AD/LDAP, NTP, license servers, certificate authorities, SMTP relays, file shares.
- **Hard-coded IPs** in application configs, scripts and interfaces.
- **Partner allow-lists** that only include primary-site IPs.
- **Runbook drift**: steps out of date since the last infrastructure change.
- **Key-person risk**: a step only one engineer knows.
- **Capacity**: DR hosts smaller or busier than assumed.
- **Failback** harder than failover (often not rehearsed at all).

::: gap Interview the copy of me
- Which scenario did the 17-hour test use, and which systems/tiers were in scope?
- What were the RTO targets, and how close did we come?
- The top three weaknesses found, and what changed afterwards?
- Did we fail back the same day?
:::

```flashcards
Most realistic DR test type? | Full interruption.
What must be agreed before a full test? | Scope, success criteria, abort/rollback criteria, business approval, change record.
Who owns abort decisions on the day? | The test director.
From when to when is RTO measured? | From disaster declaration to business sign-off of the recovered service.
Why have recorders? | Timestamped evidence for measured RTO and findings.
What makes a test report valuable? | Measured RTO/RPO vs targets and a list of weaknesses with owned actions.
Commonly forgotten in DR tests? | Failback.
```

## References

- NIST SP 800-84, *Guide to Test, Training, and Exercise Programs for IT Plans and Capabilities*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/84/final)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- ISO 22301:2019, clause 8.5 (exercise programme): [iso.org](https://www.iso.org/standard/75106.html)
