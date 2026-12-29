---
title: Engineered systems deep dive: patching, ageing and leaving a SuperCluster
group: erp
summary: Life with a cabinet in which everything depends on everything. A patch weekend with its arithmetic, the check before a storage server is switched off, what the end of support really means, an inventory of what holds you there, the numbers for the farewell, and seven interview questions.
order: 3.2
tags: oracle supercluster, exadata, engineered system, full stack patch, rolling patch, asm redundancy, end of support, third-party maintenance, hybrid columnar compression, migration, risk, interview questions
links: oracle-supercluster, exadata-smart-scan, sparc-to-x86-migration, oracle-licensing, oracle-licence-review, oracle-data-guard, rac-operations, infrastructure-business-case, service-owner-decisions, sparc-ldoms, risk-in-numbers
---

*A deep dive that continues [[oracle-supercluster|Oracle SuperCluster]] and [[exadata-smart-scan|storage that answers questions]].*

I have worked with Oracle SuperCluster. What's inside the cabinet and why it is fast is explained in the two pages above. This one is about the years after the installation: patching, growing old, saying goodbye. The figures are invented and the procedure is typical practice. For a real machine, the current notes from Oracle's support are what counts.

## 1. One cabinet, one calendar

With ordinary servers you patch the storage in March and the database in May. In an engineered system the parts have been tested *together*, and so they're updated together. Oracle delivers this as a **Quarterly Full Stack Download Patch**: storage servers, network switches, operating system, database software, in one matching set.

That's a gift, because nobody has to test combinations. And it's a duty, because leaving out one part takes you to a combination that nobody has tested. The question isn't "do we install the patch?", it's "**can our organisation provide the evenings?**"

### The arithmetic of a weekend

A cabinet with six storage servers, two network switches and two database domains, one per server:

| Step | Per part | Number | Rolling | All at once, with an outage |
|---|---|---|---|---|
| Storage servers | 2 h | 6 | 12 h | 2.5 h |
| Switches | 1 h | 2 | 2 h | 2 h |
| Operating system in the domains | 2 h | 2 | 4 h | 2 h |
| Database software | 1.5 h | 2 | 3 h | 1.5 h |
| Checks before and after | | | 3 h | 3 h |
| **Total** | | | **24 h** | **11 h** |

*Rolling* means one part after another, while the users work. It sounds like the obvious choice. But it takes twice as long, and during this time the system has **less protection and less power**. So the choice is a real one:

- Rolling, over several quiet evenings, if the business can't accept an outage.
- With an outage, if there's a real maintenance window. It's shorter, simpler, and there are fewer states in between.

Whatever you choose: test system first, two weeks of waiting, then the recovery site, then production. If the recovery site is patched first, you also have a place to go if the evening goes wrong.

## 2. Before you switch off a storage server

Data are stored twice or three times, on different storage servers. ASM, the database's own storage manager, takes care of this. While one server is being patched, its copies are missing:

```mermaid
flowchart TB
  A{All disks healthy,<br/>no rebalancing running?} -->|no| X[Stop.<br/>Repair first]
  A -->|yes| B{May this server go<br/>without data loss?}
  B -->|no| X
  B -->|yes| C[Take it out, patch,<br/>bring it back]
  C --> D{All copies<br/>complete again?}
  D -->|no, wait| D
  D -->|yes| E[Next server]
```

The system answers the second question itself. On the storage server:

```text
cellcli -e list griddisk attributes name, asmmodestatus, asmdeactivationoutcome
```

`Yes` in the last column means: the others hold a copy. If one line says something else, the evening is over for now.

**The dangerous mistake is impatience.** The first server is back, all lights are green, so on with the second. But the copies on the first are still being brought up to date. If the second goes now, there are blocks with *no* current copy, and databases stop. The arrow "no, wait" in the picture is the most important one.

**And two copies or three?** With two, a single disk failure during patching can be enough for a loss, because the other copy is the one being patched. With three, there's always one left. That costs a third of the usable space. For the database with the invoices, it's usually worth it. For the test system it isn't.

::: remember Wait for the copies, not for the lamp
A server that's running again isn't yet a server that's **complete** again. Ask for the state of the copies, then go on.
:::

## 3. What "end of support" really means

Sales of the last generation, M8, ended in June 2019, and premier support after five years, in June 2024, according to [an Oracle ACE's account](https://ermanarslan.blogspot.com/2024/03/oracle-supercluster-m8-end-of-life-eol.html). The machine doesn't know about this. It runs on the next morning as before. What changes is what happens **on a bad day**:

| Subject | Before | Afterwards |
|---|---|---|
| Broken disk | New one within hours | It may have to come from another region |
| Security hole | Patch in the quarterly set | No guarantee |
| New database version | Tested and released | Perhaps never for this platform |
| Unknown fault | Development helps | Known solutions only |
| Auditor | No question | "Show us your risk decision" |

Three ways to live with it for a limited time:

1. **Pay Oracle for longer support**, as far as it's offered. Ask in writing what's included: parts, response time, security patches.
2. **A specialised company** for the hardware. Often cheaper. It can replace disks, but it can't write a security patch for Oracle's software.
3. **Your own spare parts.** Disks, power supplies, a network card, in your own cupboard. Buy them while they still exist.

Reduce the attack surface at the same time: no direct access from user networks, administration only through a jump server, and everything that isn't needed gets switched off ([[segmentation-in-practice]]).

What isn't acceptable is the fourth way: doing nothing and saying nothing. An old platform is a **risk decision with an end date and a signature** ([[risk-in-numbers]]).

> We operate the platform until 31 December 2027 without security patches from the manufacturer. Reason: the ERP replacement ends in September 2027. Measures: isolated network, parts in stock, recovery site tested twice a year. Remaining risk: high. Accepted by: the head of finance.

## 4. What holds you there?

Before anyone calculates the price of the new platform, make a list of what the old one does silently. These four things are the ones that surprise people:

**Compressed tables.** Hybrid Columnar Compression only works on Oracle's own storage. Elsewhere you get the error [ORA-64307](https://docs.oracle.com/en/error-help/db/ora-64307). This finds the tables:

```sql
SELECT owner, compress_for, COUNT(*) AS tables
FROM   dba_tables
WHERE  compress_for LIKE 'QUERY%' OR compress_for LIKE 'ARCHIVE%'
GROUP  BY owner, compress_for;
-- partitions separately: DBA_TAB_PARTITIONS and DBA_TAB_SUBPARTITIONS
```

**Reports that live on Smart Scan.** The query for this is in [[exadata-smart-scan|the page on Smart Scan]]. Take the 20 largest reports and run them once with the function switched off, on the test system:

```sql
ALTER SESSION SET cell_offload_processing = FALSE;
```

If a report takes 4 minutes with it and 90 without, you know now what you'd otherwise learn on the first month end.

**The applications in the other domains.** They run on Solaris and SPARC. Is there a version for Linux? Who has the source code? Is the supplier still in business?

**Scripts and habits.** Start scripts, backup jobs, monitoring, the person who knows all this. A simple method: for one full month, record which jobs run and who signs in.

## 5. The farewell in numbers

*An invented database. 40 TB in the cabinet, of which 25 TB are history, compressed five to one.*

```text
Current data             15 TB   →   15 TB
History, uncompressed    25 TB   →  125 TB
Together                          140 TB instead of 40 TB
```

That's the number that turns a budget upside down if it appears late. Three ways to make it smaller:

| Way | Effect on the 125 TB | Price |
|---|---|---|
| Delete what may be deleted | Perhaps half. Ask finance and legal about retention periods | Conversations |
| Move history out, into files or an archive | Nearly all | Reports need a second path |
| Ordinary compression, for example 2.5 to 1 | 50 TB | Processor time, and for some kinds a licence |

The first is the cheapest and the least popular. Begin with it early, because it needs decisions from people outside IT.

**Time for copying.** 140 TB over a connection that really delivers 1 GB per second take 39 hours. That doesn't fit into a weekend. So copy the history weeks beforehand, since it no longer changes. On the weekend, only the current data move, or only the last changes ([[sparc-to-x86-migration]]).

**Way back.** Keep the old machine for one month end, switched on, not only "available". Agree beforehand who pays for this month.

## 6. Buy such a system again?

The experience leads to a fair question. Engineered systems solve a real problem: nobody has to argue about whose fault it is. They create another: everything grows old on the same day.

| Buy it if… | Rather not if… |
|---|---|
| Large Oracle databases are the core of the business | Oracle is meant to disappear within five years |
| The large reports measurably profit from it | Most queries read single rows |
| A team can keep the patch calendar | Nobody gets the evenings |
| The date of departure is in the plan **from the start** | "We'll see" |

The last line is worth the most. Write into the purchase document when the system will be replaced, what it will cost to leave, and who will remember it.

## 7. Interview questions

**"What is special about operating an engineered system?"**
"The parts are tested together and must be updated together. So the patch calendar is the heart of operations. In exchange there's one manufacturer and no argument about responsibility."

**"How do you patch storage servers without an outage?"**
"One at a time. Before each I check that the others hold all copies. Afterwards I wait until the copies are complete again. That waiting is the part that can't be shortened."

**"Rolling or with an outage?"**
"I calculate both. Rolling takes about twice as long and has less protection meanwhile. If the business can give a real window, the outage is often the calmer choice."

**"The manufacturer ends support. What do you do?"**
"I find out what really stops: parts, patches, new versions. Then a plan to leave with a date, measures until then, and a signed risk decision. The machine still runs, so without a date nothing happens."

**"What is most often forgotten when leaving Exadata or SuperCluster?"**
"Compression. The data can grow several times in size elsewhere. And reports that were fast only because the storage did the filtering."

**"How do you prove that the new platform is fast enough?"**
"With the 20 largest reports and a complete month end, on a copy with real data. I test beforehand on the old system with the special functions switched off. Then I know what they're contributing."

**"Would you recommend a single vendor for everything?"**
"If the workload fits and the exit is planned. The advantage is clear responsibility. The price is dependence, and I'd like to know that price before signing."

::: gap Interview the copy of me
- ✏️ How did a patch weekend go with us, and how many people were there?
- ✏️ Did we patch rolling or with an outage, and why?
- ✏️ Which generation was it, and what happened to it?
- ✏️ Which reports would have been slow without Smart Scan?
:::

```flashcards
Why are the parts of an engineered system patched together? | They are tested as one set. A single part would create an untested combination.
Six storage servers at two hours each: how long rolling? | 12 hours, without checks and waiting.
What do you check before switching off a storage server? | That all disks are healthy and the others hold every copy (asmdeactivationoutcome = Yes).
What is the dangerous mistake after the first server? | Continuing before its copies are complete again.
What does a third-party maintenance company not provide? | Security patches for Oracle's software.
Which error appears when columnar compression is used on other storage? | ORA-64307.
25 TB compressed five to one: how large elsewhere? | 125 TB.
How do you test a report without Smart Scan? | ALTER SESSION SET cell_offload_processing = FALSE, on a test system.
```

## References

- Arslan, E. (2024), *Oracle SuperCluster M8: End of Life*: [ermanarslan.blogspot.com](https://ermanarslan.blogspot.com/2024/03/oracle-supercluster-m8-end-of-life-eol.html)
- Oracle Support, *Patching best practices for the Quarterly Full Stack Download Patch* (sign-in needed): [support.oracle.com](https://support.oracle.com/knowledge/Sun%20Microsystems/1569461_1.html)
- Oracle, *ORA-64307*: [docs.oracle.com](https://docs.oracle.com/en/error-help/db/ora-64307)
- AWS Prescriptive Guidance, *Hybrid Columnar Compression* when leaving Exadata: [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/oracle-exadata-blueprint/hcc.html)
- Oracle, *Exadata documentation*: [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
