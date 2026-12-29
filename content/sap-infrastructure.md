---
title: SAP infrastructure for non-SAP people
group: erp
summary: SAP explained from the server room. Which parts can be multiplied and which cannot, how business volume becomes hardware, what to agree with the Basis team, and what the 2027 deadline means for infrastructure.
order: 1
tags: sap, erp, netweaver, ascs, ers, saps, sap basis, ecc, s4hana, hana, sizing, high availability
links: sap-daily-operation, sap-ha-dr, sap-cutover-runbook, s4hana-hana-infrastructure, sap-interview, project-erp-migration, project-itsm-private-cloud, oracle-sparc-solaris, oracle-database-rac, oracle-data-guard, cisco-networking-aci, data-center-migration-playbook
---

You do not need to know how to post an invoice in SAP to build a good platform for it. You need to know which processes may exist only once, what the database expects, and what the month-end closing does to the storage.

I designed and delivered the **SAP ERP recovery site (2019 to 2020) and the new primary site (2020 to 2021)** on Oracle SPARC and Solaris servers with NetApp storage, Veritas NetBackup and Cisco ACI, sized to SAP's performance and availability requirements. I then coordinated network, application and **SAP Basis** teams through cutover ([[project-erp-migration]]).

::: gap Interview the copy of me
- SAP landscape size: how many systems/SIDs, which modules, how many users?
- Was ASCS clustered with Solaris Cluster or another tool?
- What did SAP Basis need from me during cutover, and what went wrong?
:::

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[sap-ha-dr|High availability and recovery]] | Single points of failure, virtual host names, recovery layer by layer |
| 2 | [[sap-cutover-runbook|The cutover runbook]] | Weeks of preparation, the weekend itself, the decision to turn back |
| 3 | [[s4hana-hana-infrastructure|S/4HANA and HANA]] | Memory sizing, replication, SAP on Azure |
| 4 | [[sap-interview|Questions and answers]] | Ten questions |
| 5 | [[sap-daily-operation|Living with a running system]] | Slow transactions, month end, system copies, patching with Basis |

## One system, three layers

```mermaid
flowchart TB
  U[Users] --> W[Web Dispatcher<br/>or logon group]
  W --> P1[Application server 1]
  W --> P2[Application server 2]
  W --> P3[Application server 3]
  P1 --> M[ASCS<br/>message server and lock table]
  P2 --> M
  P3 --> M
  M -.->|copy of the lock table| E[ERS<br/>on another host]
  P1 --> D[(Database)]
  P2 --> D
  P3 --> D
  F[Shared files<br/>/sapmnt, transports] --- P1
```

| Part | How many | Protection |
|---|---|---|
| **Application servers** | As many as you like | Run one more than you need |
| **ASCS**, message and lock service | Exactly one active | Cluster it, with ERS holding a copy of the locks |
| **Database** | One | Cluster and standby ([[oracle-database-rac]], [[oracle-data-guard]]) |
| **Shared files** | One | Highly available file storage |

The **lock table** deserves a sentence of its own. When a user edits an order, SAP records a logical lock in memory, not in the database. If the lock service dies and its table is lost, two people may change the same order, or open transactions must be cancelled. ERS exists to keep a second copy of that table elsewhere.

::: remember Protect the singles, multiply the rest
**Singles:** ASCS, database, shared files. **Rest:** application servers. Every SAP availability design is a version of this sentence.
:::

A **SID** is the three-letter name of one system. A landscape normally has development, quality and production for each product, and changes travel through them as *transports*. Ten products therefore mean about thirty systems. Count systems and not products when you plan storage, backup and cutover time.

## From business volume to hardware

SAP measures capacity in **SAPS**. One hundred SAPS equal **2,000 fully processed order line items per hour**, in a standard benchmark. The unit does not depend on the hardware, so two very different servers can be compared.

A worked example with invented numbers:

| Step | Calculation | Result |
|---|---|---|
| Peak hour | 600,000 line items | |
| Needed at 100% load | 600,000 ÷ 2,000 × 100 | 30,000 SAPS |
| Plan for 65% load | 30,000 ÷ 0.65 | 46,000 SAPS |
| Growth of 10% a year for 3 years | × 1.33 | **about 61,000 SAPS** |
| Database share, *assumed* 25% | | 15,000 |
| Application share | | 46,000 |

With servers of 12,000 SAPS each, the application layer needs four servers and a fifth for failure. For an existing system, measured data beats this estimate. Ask for the busiest hour of the last year-end closing, not for an average Tuesday.

## What to agree with the Basis team

- **Host names.** SAP stores them in many places. Use virtual names from the beginning, so that a system can move without being renamed.
- **Licence key.** It is tied to a hardware key. The recovery site needs its own, requested *before* the test.
- **Interfaces.** Banks, tax authorities and partners often accept connections only from known addresses.
- **Batch jobs.** After a copy or a failover, jobs start by themselves. Stop them first, or invoices are sent twice.
- **Who declares success.** Basis can confirm that the system runs. Only the business can confirm that it is right.

## The deadline

| Version | Mainstream maintenance ends |
|---|---|
| ECC 6.0, enhancement packages 0 to 5 | 31 December 2025, already past |
| ECC 6.0, enhancement packages 6 to 8 | **31 December 2027** |
| Optional extended maintenance, at extra cost | 31 December 2030 |
| S/4HANA | Committed until at least 2040 |

**S/4HANA runs only on the HANA database**, and HANA runs on Linux on Intel-compatible servers or IBM Power. A company on ECC with Oracle and SPARC therefore changes three things together: the application, the database and the hardware architecture. SAP also offers it as a hosted service under the RISE programme.

For infrastructure people, the most visible change is **memory**. HANA keeps its data in memory, so servers are sized in terabytes of RAM, and a restart must load data before full speed returns. The method is in [[s4hana-hana-infrastructure]], and the route away from SPARC is in [[sparc-to-x86-migration]].

## Common misunderstandings

| Belief | Better |
|---|---|
| "Add application servers and it gets faster" | Only if they are the bottleneck. A slow query stays slow |
| "The cluster is our recovery plan" | A cluster in one building disappears with the building |
| "Copy the disks and start it elsewhere" | Names, licence, interfaces and jobs need work first |

```flashcards
Which SAP parts exist only once? | ASCS (message and lock service), the database and the shared files.
What does ERS protect? | A copy of the lock table, so that locks survive a failure of ASCS.
What is 100 SAPS? | 2,000 fully processed order line items per hour in the standard benchmark.
600,000 line items in the peak hour: SAPS at full load? | 30,000.
Which database does S/4HANA need? | SAP HANA only, on Linux with Intel-compatible or IBM Power servers.
When does mainstream maintenance end for ECC 6.0 with enhancement packages 6 to 8? | 31 December 2027.
Why stop batch jobs after copying a system? | They would start by themselves and could send documents twice.
```

## References

- SAP, *Benchmark and SAPS definition*: [sap.com](https://www.sap.com/about/benchmark.html)
- SAP, *Quick Sizer*: [sap.com](https://www.sap.com/about/benchmark/sizing.quick-sizer.html)
- SAP News (2020), *Maintenance commitment for S/4HANA and Business Suite 7*: [news.sap.com](https://news.sap.com/2020/02/sap-s4hana-maintenance-2040-clarity-choice-sap-business-suite-7/)
- DealIQ, *SAP ECC end of mainstream maintenance*: [dealiqinc.com](https://dealiqinc.com/vendors/sap/ecc-end-of-maintenance/)
- IBM, *SAP HANA on IBM Power*: [ibm.com](https://www.ibm.com/products/power/sap-hana)
