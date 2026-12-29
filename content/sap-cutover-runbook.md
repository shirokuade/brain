---
title: SAP deep dive 2: the data-centre cutover runbook
group: erp
summary: Moving a production SAP system to a new data center, step by step. The weeks before, the controlled stop with the right transactions, the switch, the checks, the decision, and the first two weeks after.
order: 1.2
tags: sap, cutover, runbook, migration, go-live, sm13, smq1, smq2, sm58, sm37, btctrns1, btctrns2, su10, sm02, sick, sm21, st22, sm59, smlg, stms, idoc, go/no-go, rollback, hypercare
links: sap-infrastructure, sap-ha-dr, s4hana-hana-infrastructure, sap-interview, project-erp-migration, data-center-migration-playbook, oracle-data-guard, risk-management, stakeholder-management
---

*Part 2 of the [[sap-infrastructure|SAP chapter]]. Previous: [[sap-ha-dr|high availability and recovery]]. Next: [[s4hana-hana-infrastructure|S/4HANA and HANA]].*

A cutover is a short event with a long preparation. When it goes well, it is dull, and that is the aim.

I managed a migration of ERP and non-ERP systems to a new data center, with about **300 engineers and more than 2,000 users** at go-live ([[project-erp-migration]]). The runbook here is the **general structure** used for such moves of SAP on Oracle, with invented times. It is not our original document.

::: gap Interview the copy of me
- Actual downtime window and how it compared to the rehearsal.
- How many mock cutovers did we run? What did the first one reveal?
- Hardest interface or partner during cutover?
- Was a rollback ever close? What were our go/no-go criteria?
:::

## 1. The weeks before

| Weeks before | Work | Reason |
|---|---|---|
| 12 to 8 | List every **interface**, job chain, printer, certificate and fixed address | These cause most surprises |
| 8 | New platform ready, and its speed compared with the old one | A slower new site is a failed project |
| 6 | Continuous copy of database and files is running | At cutover, only the last seconds move |
| 6 to 2 | **Rehearsals** with a stopwatch, at least one complete | Produces the real runbook |
| 4 | Partners informed. They add the new addresses | Banks may need weeks |
| 2 | Shorter lifetime for names (DNS), change freeze | Clients forget the old address faster |
| 1 | Criteria for go and no-go signed, test scripts and rota ready | At 03:00, nobody should have to invent a criterion |

**How to find interfaces that nobody remembers.** Documentation shows perhaps two thirds. The rest appears in the network: record all connections to the SAP servers for one complete month, because some run only at month-end. Then ask the owner of each unknown address.

::: remember Nothing for the first time
On cutover night, no step is done for the first time, no command is typed from memory, and no decision lacks an owner.
:::

## 2. The night

```mermaid
gantt
  dateFormat HH:mm
  axisFormat %H:%M
  title Illustration, with invented times
  section Stop
  Message, lock users          :a1, 20:00, 30m
  Jobs, updates, queues        :a2, after a1, 45m
  Stop SAP                     :a3, after a2, 15m
  section Move
  Database role change         :a4, after a3, 20m
  Files, names, addresses      :a5, after a4, 40m
  section Start
  SAP and technical checks     :a6, after a5, 60m
  section Prove
  Business tests               :a7, after a6, 120m
  Decision                     :a8, after a7, 15m
  section Open
  Interfaces, jobs, users      :a9, after a8, 30m
```

From 20:00 to 02:15, that is 6 hours and 15 minutes. The database needs 20 minutes of it.

### Stop, and leave nothing in the pipes

| Step | Tool | Ready when |
|---|---|---|
| Tell users | `SM02` | The message is visible |
| Lock users, except the team | `SU10` or `EWZ5` | Only listed users can sign in |
| Suspend planned jobs | Report `BTCTRNS1` | No new job starts |
| Let running jobs end | `SM37` | None is active |
| Stop incoming interfaces | At the middleware | No new message arrives |
| **Update requests** | `SM13` | None waiting or failed |
| **Asynchronous calls** | `SM58`, `SMQ1`, `SMQ2` | Empty, or listed |
| Business messages | `WE02`, `BD87` | Processed, or listed |
| Stop SAP | `sapcontrol -nr <NN> -function StopSystem` | All processes ended |

The bold lines are the heart of the evening. A user who saved an order believes that it is saved. In fact, SAP may still hold it as an *update request*, to be written a moment later. If a queue cannot be emptied, take a list and check it item by item afterwards.

**Lock with care.** If you lock all users, also remember which were locked *before*. Otherwise, you unlock people who left the company years ago.

### Move

1. Take a **marker**: the number of the last invoice, the last order and the number of rows in some important tables.
2. Change the database roles ([[data-guard-operations]]). The old primary becomes the standby, which keeps the way back open.
3. Final copy of the shared files. Make the target writable.
4. Move the virtual names and addresses.

### Start and check

| Check | Tool |
|---|---|
| Installation is consistent | `SICK` |
| System log and short dumps | `SM21`, `ST22` |
| All servers and groups present | `SM51`, `SMLG`, `RZ12` |
| Connections | `SM59` |
| Licence | `SLICENSE` |
| Transports, printing | `STMS`, `SPAD` |
| Database | Alert log, and the marker from before |

Keep jobs and interfaces **stopped** here. As soon as they start, the outside world changes, and returning becomes difficult.

### Prove

Key users follow written scripts: post an invoice, create a purchase order, issue goods, print, prepare a payment file. Ask them also to compare a report from before with one from after. "It opens" is not a test result. "The balance of account 1000 is the same" is.

## 3. The decision

| Agreed in advance | Example |
|---|---|
| **Go** | All tier-1 tests passed, or the sponsor accepts a named exception |
| **No-go** | A tier-1 test fails and has no repair within 60 minutes |
| **Latest time** | End of window minus time to return |

If users need the system at 06:00 and returning takes 90 minutes, the latest decision is at **04:30**. In our illustration, testing ends at 01:30, so there are three hours of reserve. That reserve is what makes people calm.

**The point of no return** is not a technical moment. It comes when real business data are written, or when a file leaves the company. Up to then, you can return and lose nothing. After that, you must carry the new data back.

The decision is made by the sponsor, on the recommendation of the cutover lead. Nobody votes.

## 4. The first two weeks

- A short meeting every morning, with one list of problems and one owner for each.
- Compare response times with the *same weekday* before the move (`ST03N`).
- Watch what runs seldom: the weekly job, the month-end, the quarterly tax file.
- Keep the old site unchanged until the first month-end has passed. Then remove it with a plan, not from habit.
- Write down the lessons within two weeks, before everyone has forgotten the night.
- **Update the recovery plan.** Directions have changed, and the old site may no longer protect you.

## 5. Who hears what

| Group | When | Message |
|---|---|---|
| Sponsor | At decision points | Status, risk, decision needed |
| Users | Two weeks, one week, one day before, and at the end | When, what changes, whom to call |
| Partners | 4 weeks and 1 week before | New addresses, test date |
| Team | Every hour of the night, also when nothing happened | Step, delay, next step |

"No news" at the agreed time is also a message. Silence makes managers call the engineers, who then stop working.

## Common misunderstandings

| Belief | Better |
|---|---|
| "A faster copy shortens the outage" | Only if data are copied during the outage. Checks and tests take most of the time |
| "The rehearsal went well, so we can skip the second one" | The first one finds errors. The second proves that they were corrected |
| "We can always go back" | Only until business data are written or files are sent |

```flashcards
Which transaction shows waiting update requests? | SM13.
Which report suspends planned jobs, and which releases them? | BTCTRNS1 suspends, BTCTRNS2 releases.
Transactions for outgoing and incoming queues? | SMQ1 and SMQ2.
System needed at 06:00, 90 minutes to return: latest decision? | 04:30.
What is the point of no return? | When real business data are written at the new site or files have left the company.
Why note the last invoice number before the move? | It proves afterwards that no data is missing.
Why keep interfaces closed until the decision? | Once data goes out, returning means correcting the outside world too.
How do you find forgotten interfaces? | Record network connections for a complete month and ask about each unknown one.
```

## References

- SAP Help Portal, *Administration of the Application Server ABAP*: [help.sap.com](https://help.sap.com/docs/)
- Oracle, *Data Guard role transitions*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/23/sbydb/managing-oracle-data-guard-role-transitions.html)
- Google, *Site Reliability Engineering: Reliable Product Launches*: [sre.google](https://sre.google/sre-book/reliable-product-launches/)
