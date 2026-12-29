---
title: SAP ERP infrastructure: DR site, primary site and the $13.6M migration
group: career
summary: The SAP recovery site, the new primary site and a $13.6M migration with minimal downtime. What I did, why the order of the phases matters, and the arithmetic that turns "minimal" into a number.
order: 6
years: 2019–2022
tags: sap, erp, oracle, sparc, solaris, m12-2s, supercluster, netapp, netbackup, cisco aci, migration, cutover, dr
links: career-journey, project-itsm-private-cloud, project-bcp-chargeback, sap-infrastructure, oracle-sparc-solaris, oracle-supercluster, oracle-database-rac, oracle-data-guard, oracle-licensing, netapp-ontap, netbackup-backup, cisco-networking-aci, data-center-migration-playbook, bcp-dr-fundamentals, project-management-pmp, procurement-vendor-management
---

**This is my biggest project.** SAP runs finance, procurement and supply chain at Pertamina. If it stops, invoices, purchases and deliveries stop with it. Between 2019 and 2022 I was **project manager and technical lead** for its infrastructure.

```numbers
$13.6M | ERP and non-ERP migration
3 | phases
~300 | engineers at go-live
2,000+ | users at go-live
```

## Three phases, in this order

```mermaid
timeline
  title SAP ERP infrastructure, 2019 to 2022
  2019–2020 : Recovery site designed and delivered
  2020–2021 : New primary site designed and delivered
  2021–2022 : ERP and non-ERP moved to the new data centre
```

Building the **recovery site first** looks backwards, since nobody works there. It is a good order for three reasons. The risky phases that follow happen with a working copy elsewhere. The team learns the new platform where a mistake costs less. And the primary design inherits every correction.

## The platform

```mermaid
flowchart TB
  APP[SAP application servers] --> DB[(Oracle Database)]
  DB --> SP[Oracle SPARC servers<br/>with Solaris virtual servers]
  SP --> ST[(NetApp storage)]
  ST --> BK[Veritas NetBackup]
  NET[Cisco ACI network] --- APP
  NET --- SP
  DB -.->|replication| DR[(Recovery site)]
```

| Layer | Chapter | The question that decided the design |
|---|---|---|
| SAP | [[sap-infrastructure]] | How many SAPS, and which parts are single points of failure? |
| Database | [[oracle-database-rac]], [[oracle-data-guard]] | How much data may be lost, and how fast must a role change be? |
| Servers | [[oracle-sparc-solaris]], [[oracle-supercluster]] | How many licensed cores buy the needed performance? ([[oracle-licensing]]) |
| Storage and backup | [[netapp-ontap]], [[netbackup-backup]] | What latency at peak, and how long does a restore take? |
| Network | [[cisco-networking-aci]] | Which systems must keep their addresses? |

## What I did

- **Designed and delivered** both sites, sized to SAP performance and availability requirements.
- Ran **vendor market assessments and proofs of concept**.
- **Managed the migration**, coordinating network, application and SAP Basis teams through cutover and go-live.
- Oversaw the infrastructure for **Solaris virtual servers, mission-critical servers and high-performance storage**.
- Coordinated about **300 engineers and more than 2,000 users** for the go-live.
- Reported progress and risk to management.

## How "minimal downtime" is made

*Typical practice, with invented numbers. It describes the method, not our exact runbook.*

Suppose the database is 30 TB and the link between sites is 10 Gbit/s, of which about 70% is usable: 875 MB a second.

```text
Copy everything during the outage
30,000,000 MB ÷ 875 MB/s = 34,300 s = 9.5 hours, before any check

Copy ahead, and replicate changes continuously
Final changes at cutover: 5 GB → about 6 seconds
```

The size of the database disappears from the downtime. That is the whole trick, and with Oracle it is called a **Data Guard switchover**: the old primary finishes, sends its last changes, and the two databases exchange roles without losing data. What remains in the window is human:

| Step | Minutes |
|---|---|
| Stop users, interfaces and jobs, and confirm that they stopped | 45 |
| Stop SAP | 20 |
| Change database roles | 15 |
| Change names, addresses, mounts | 30 |
| Start SAP, technical checks | 45 |
| Business users test | 90 |
| Decision, open to all | 15 |
| **Total** | **260, about 4 h 20 min** |

Look at where the time is. The database step is 6% of it. **Testing and coordination dominate**, which is why rehearsals shorten an outage more than faster hardware does. And the decision to go back must be made *before* there is no time left to do so. If going back needs 90 minutes and the window closes at 06:00, the last honest go/no-go is at 04:30.

```mermaid
flowchart LR
  D[Discover<br/>interfaces, jobs,<br/>fixed addresses] --> B[Build<br/>and measure]
  B --> R[Replicate]
  R --> M[Rehearse<br/>with a stopwatch]
  M --> C[Cut over]
  C --> G{Go?}
  G -->|yes| H[Extra support<br/>first weeks]
  G -->|no| X[Return to<br/>the old site]
```

Discovery finds what replication can't move: a bank that only accepts the old address, a job on somebody's desk, a certificate tied to a host name. The full method is in [[data-center-migration-playbook]], and the SAP steps are in [[sap-cutover-runbook]].

## Coordinating 300 engineers

At this scale the problem isn't technical knowledge. It is that 300 capable people can't all talk to each other. *Common practice* is one timed runbook, one channel for decisions, one named owner per step, and progress reported at fixed times rather than on request. Each person needs to know three things: **my step, what I wait for, whom I tell.**

::: remember Replicate, rehearse, return
**Replicate** early so that size stops mattering. **Rehearse** with a stopwatch. Keep the way to **return** open until the business says yes.
:::

::: story In STAR form
**S:** SAP needed new recovery and primary infrastructure, and a move to a new data centre, while finance and supply chain kept running.
**T:** As project manager and technical lead, design both sites and deliver the migration.
**A:** Sized SPARC, NetApp, NetBackup and Cisco ACI to SAP requirements, ran market assessments and proofs of concept, delivered the recovery site first, and coordinated network, application and SAP Basis teams through cutover.
**R:** A $13.6M migration completed with minimal downtime, with about 300 engineers and more than 2,000 users in the go-live.
:::

::: gap Interview the copy of me: the details interviewers ask for
- Migration method: Data Guard switchover, storage replication, or backup/restore? Per system?
- Length of the downtime window and number of rehearsals.
- Biggest risk and what I did about it (COVID-era hardware lead times in 2020–21?).
- Which SPARC models where: M12-2S, SuperCluster, T-series? LDoms or zones for SAP app servers?
- Did right-sizing cut Oracle licence cost (earlier notes said ~50%)? See [[oracle-licensing]].
- What would I do differently?
:::

```flashcards
Why build the recovery site first? | Later phases are protected, and the primary design inherits the lessons.
Why does database size stop mattering in a switchover? | The data was copied in advance; only the last changes move.
Largest part of a cutover window? | Testing and coordination, not the database.
Latest honest go/no-go time? | End of the window minus the time needed to go back.
What can replication not discover? | Interfaces, fixed addresses, certificates and forgotten jobs.
```

## References

- Oracle, *Data Guard Role Transitions*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/23/sbydb/managing-oracle-data-guard-role-transitions.html)
- Oracle, *Role Transition, Assessment, and Tuning* (High Availability Best Practices): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/haovw/role-transition-assessment-tuning-and-troubleshooting.html)
- SAP Help Portal: [help.sap.com](https://help.sap.com/docs/)
