---
title: SAP deep dive 2: the data-centre cutover runbook
group: erp
summary: An hour-by-hour runbook for moving a production SAP ERP to a new data centre, with the SAP transactions used at each step. Preparation weeks before, controlled shutdown (users, batch, update and RFC queues, IDocs), database switch, technical start-up checks, business validation, go/no-go and rollback.
order: 1.2
tags: sap, cutover, runbook, migration, go-live, sm13, smq1, smq2, sm58, sm37, btctrns1, btctrns2, su10, sm02, sick, sm21, st22, sm59, smlg, stms, idoc, go/no-go, rollback, hypercare
links: sap-infrastructure, sap-ha-dr, s4hana-hana-infrastructure, sap-interview, project-erp-migration, data-center-migration-playbook, oracle-data-guard, risk-management, stakeholder-management
---

*Part 2 of the [[sap-infrastructure|SAP chapter]]. Previous: [[sap-ha-dr|HA and DR design]]. Next: [[s4hana-hana-infrastructure|S/4HANA and HANA infrastructure]].*

I managed the migration of the ERP and non-ERP environments into a new data centre, with about **300 engineers** involved and **2,000+ users** validating at go-live ([[project-erp-migration]]). The runbook below is the **standard structure practitioners use** for an SAP-on-Oracle data-centre move, with the SAP transactions each step relies on. Replace the ✏️ marks with our real timings.

## Weeks before: make cutover boring

| When | Activity | Why |
|---|---|---|
| T-12 to T-8 weeks | Inventory every **interface** (banks, tax, logistics, partners), batch chain, printer, certificate, hard-coded IP | Interfaces cause most go-live surprises |
| T-8 weeks | Target platform built and burned in; performance baseline vs old site | Prove the new site is at least as fast |
| T-6 weeks | Database replication started (e.g. Data Guard standby at the new site, [[oracle-data-guard]]); file-system replication for `/sapmnt`, transports, interface directories | Cutover only needs a final sync |
| T-6 to T-2 weeks | **Mock cutovers** (at least one full rehearsal, ideally two), every step timed | Produces the real runbook and the downtime estimate |
| T-2 weeks | Partners notified of new IPs; firewall allow-lists updated; DNS TTLs lowered | External parties are slow to change |
| T-1 week | Go/no-go criteria signed off; key-user test scripts ready; hypercare roster | Decisions made in advance, not at 3 a.m. |

::: remember Rehearse until the runbook is boring
The cutover weekend should contain **no first-time activities**. Every step was timed in a mock, and every decision has a named owner and a pre-agreed criterion.
:::

## Cutover timeline (typical structure, ✏️ fill in our timings)

```mermaid
gantt
  dateFormat  HH:mm
  axisFormat  %H:%M
  title Cutover night (illustrative)
  section Business
  Announce downtime, lock users        :a1, 18:00, 30m
  section SAP Basis
  Stop batch, drain update and RFC queues :a2, after a1, 60m
  Stop SAP application                 :a3, after a2, 20m
  section Database
  Final sync and switchover            :a4, after a3, 40m
  section Infrastructure
  DNS / virtual IP switch, file systems :a5, after a4, 30m
  section SAP Basis
  Start SAP, technical checks          :a6, after a5, 90m
  section Business
  Key-user validation                  :a7, after a6, 180m
  Go / no-go decision                  :milestone, after a7, 0m
```

### Phase 1: controlled shutdown of the old system

| Step | SAP transaction / tool | Check |
|---|---|---|
| Send system message to users | `SM02` | Message visible on logon |
| Lock dialog users (except admins and cutover team) | `SU10` (mass change) or `EWZ5` | Only allowed users can log on |
| Suspend batch jobs | report `BTCTRNS1` (via `SE38`/`SA38`) | Jobs move to "suspended", nothing new starts |
| Let running jobs finish or cancel per plan | `SM37` | No jobs in "active" |
| Stop inbound interfaces at the middleware/partner side | (PI/PO, file adapters) | No new messages arriving |
| **Empty the update queue** | `SM13` | No pending or failed update records |
| **Empty tRFC and qRFC queues** | `SM58`, `SMQ1` (outbound), `SMQ2` (inbound) | Queues empty or documented |
| Check IDoc status | `WE02` / `BD87` | No IDocs waiting to be processed |
| Check work processes are idle | `SM50` / `SM66` | No long-running processes |
| Stop SAP (application servers, then ASCS) | `sapcontrol -nr <NN> -function StopSystem` | All instances down |

::: tip Why queues matter
Update records (`SM13`) and RFC queues hold business documents that are **committed from the user's point of view but not yet fully written**. Moving the database with entries still in these queues risks losing or duplicating postings. Empty them, or record exactly what is in them so it can be checked after start-up.
:::

### Phase 2: move the data

1. Final redo shipped and applied; **Data Guard switchover** to the new site, or the final step of whichever method was chosen ([[oracle-data-guard]]).
2. Final storage-replication update of `/sapmnt`, transport and interface directories; break the mirror and make the target writable.
3. Switch **virtual hostnames / DNS** to the new IPs; verify name resolution from SAP hosts and from interface partners' side where possible.

### Phase 3: start-up and technical checks

| Check | Transaction / tool |
|---|---|
| Start SAP (ASCS, then application servers) | `sapcontrol ... StartSystem` |
| Installation consistency | `SICK` |
| System log and short dumps | `SM21`, `ST22` |
| All application servers registered | `SM51` |
| Logon groups and RFC server groups | `SMLG`, `RZ12` |
| RFC destinations work (including to partners) | `SM59` (connection tests) |
| Transport system | `STMS` |
| Printing | `SPAD` + test print |
| Database health | `DB02` / DBA Cockpit, alert log |
| Licence valid on the new host | `SLICENSE` (new hardware key, see [[sap-ha-dr]]) |
| Release batch jobs | report `BTCTRNS2` |
| Reopen interfaces | middleware / partners |

### Phase 4: business validation and go/no-go

Key users from finance, procurement and logistics run **pre-written test scripts**: post a vendor invoice, create a purchase order, run a delivery and goods issue, print, send a bank payment file to a test endpoint. Each result is logged. At the agreed time, the cutover lead runs the **go/no-go**: every criterion green, or the sponsor explicitly accepts the open items.

### Rollback

Rollback criteria are agreed **before** cutover (for example: critical test failing with no fix within 2 hours, or data inconsistency found). With Data Guard, rollback is a switchover back to the old site, because the old primary became the standby ([[data-guard-build]]). The **point of no return** is when business transactions start on the new site and interfaces have sent data out: after that, rolling back means reconciling data, so the decision must be made before users are let in.

## After go-live: hypercare

- Daily stand-ups for 1–2 weeks; a war-room channel; named owners for each area.
- Watch **performance** against the baseline (response times in `ST03N`), **interfaces**, **batch chains**, and **month-end** if it falls within hypercare.
- Close with a lessons-learned review and update the DR runbook with the new site's details.

## Communication plan (typical practice)

| Audience | When | What |
|---|---|---|
| Steering committee | Go/no-go points | Status, risks, decision needed |
| All users | T-2 weeks, T-1 day, start, end | Downtime window, what to expect, who to call |
| Interface partners | T-4 weeks, T-1 week, during | IP changes, test windows, contacts |
| Cutover team | Every checkpoint (e.g. hourly) | Progress vs plan, issues, next steps |

See also [[stakeholder-management]] and [[risk-management]].

::: gap Interview the copy of me
- Actual downtime window and how it compared to the rehearsal.
- How many mock cutovers did we run? What did the first one reveal?
- Hardest interface or partner during cutover?
- Was a rollback ever close? What were our go/no-go criteria?
:::

```flashcards
Transaction to send a system-wide message? | SM02.
Report to suspend all batch jobs before cutover? | BTCTRNS1 (and BTCTRNS2 to release them).
Transaction to check pending update requests? | SM13.
Outbound and inbound qRFC monitors? | SMQ1 (outbound) and SMQ2 (inbound).
Transaction for tRFC errors? | SM58.
Transaction to test RFC destinations? | SM59.
What is the point of no return in a cutover? | When business transactions and outbound interfaces run on the new site.
What must be agreed before cutover night? | Go/no-go and rollback criteria, with named decision owners.
```

## References

- SAP Help Portal, *SAP NetWeaver Application Server ABAP* administration (update management, background processing, RFC, logon groups): [help.sap.com](https://help.sap.com/docs/)
- SAP Help Portal, *System Copy and Migration* guides: [help.sap.com](https://help.sap.com/docs/)
- Oracle, *Data Guard Broker 19c* (switchover): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/dgbkr/index.html)
- AWS Prescriptive Guidance, *Migration strategies*: [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html)
