---
title: Oracle licensing deep dive: the letter, the count, and saving without a surprise
group: erp
summary: What happens when Oracle asks for a review, how to count your own licences before anybody else does, why dropping half of them may save nothing, how cores change when they move to the cloud, the quiet bill for Java, and seven interview questions.
order: 6.1
tags: oracle licensing, licence audit, glas, lms, effective licence position, support repricing, matching service level, cloud licensing, vcpu, byol, ula, java se, employee metric, compliance, negotiation, interview questions
links: oracle-licensing, contract-negotiation-exit, vmware-broadcom-changes, sparc-to-x86-migration, oracle-data-guard, infrastructure-business-case, service-owner-year, sparc-ldoms, capacity-forecast-practice
---

*A deep dive that continues [[oracle-licensing|Oracle licensing for architects]].*

How cores are counted, what partitioning is accepted and which traps there are is in the [[oracle-licensing|overview]]. This page is about the situations in which you need it. The company and the quantities are invented. The rules come from Oracle's public documents. Most of these say themselves that they aren't part of the contract. **Your contract counts.**

## 1. The letter

One morning there's a friendly letter: Oracle would like to check whether usage and contract fit together. According to [Oracle's own description](https://www.oracle.com/corporate/license-management-services/faq/), the review has four phases: kickoff, assessment, report, close. It uses its own tools and compares the result with the contracts. If something is missing, you buy it, possibly with support for the past, or remove it and pay for the time of use.

What typically goes wrong isn't the licence. It's the first week:

| Reflex | Better |
|---|---|
| The database administrator answers helpfully the same evening | **One** contact person. Everyone else refers to them |
| Scripts are run at once, everywhere | First read the contract: what must be delivered, by when, for which programs? |
| Something is "quickly switched off" | Change nothing without a record. It looks like hiding, and the history is stored anyway |
| Panic or defiance | It's a commercial process with a right to it. Be polite, exact and unhurried |

And one distinction: a formal review under the contract isn't the same as a seller's mail with *"let's have a look at your Java use together"*. You must answer the first. The second you may decline politely.

## 2. Count before others do

Once a year, take a day and make your own balance. For each product three columns: what do we *have*, what do we *use*, what's the *difference*?

An invented example:

| System | Cores | Factor | Needed | Note |
|---|---|---|---|---|
| ERP production, 2 servers | 32 | 0.5 | 16 | |
| Standby at the second site | 16 | 0.5 | 8 | Fully subject to licence |
| Test, on shared VMware (6 hosts of 32) | 192 | 0.5 | **96** | According to Oracle's reading |
| **Needed: Enterprise Edition** | | | **120** | |
| **Owned** | | | **30** | |

The ERP isn't the problem. The *test environment* is, which somebody moved to the general cluster because there was room. At a list price of $47,500 that's an argument about 4.3 million dollars, over a machine with 8 GB.

This is what it looks like in reality: the expensive gap is hardly ever where the experts are looking. So ask three questions with it:

1. Where's Oracle software **installed**, even if it isn't running?
2. Which **options** has somebody used, perhaps only once? (Query in the [[oracle-licensing|overview]].)
3. What's **changed** since last year: hosts, clusters, copies, new companies in the group?

The remedy for the example costs little: two small hosts of their own for the tests, or a recognised partition ([[sparc-ldoms]]). *Before* a letter comes, it's a normal change. Afterwards it's a negotiation.

## 3. Half the licences, the same bill

You've moved to faster servers and need only 50 licences and no longer 100. So the support costs half as much? Look at Oracle's [support policies](https://www.oracle.com/assets/057419.pdf). Two rules work against you:

**The set.** All licences of one program form a set, and all must have the same level of support. "Support for 50, the other 50 without" isn't possible. What isn't to be supported has to be *given back*.

**The new price.** If you give back a part, the support for the rest is calculated anew, at today's list price less the standard discount, and not with your special discount from then. It never becomes more than you paid before for everything.

```text
Bought then     100 licences, list 47,500, 50% discount   = 2,375,000
Support            22%                                    =   522,500 a year

Given back 50. Rest at today's list price without your discount:
                50 × 47,500 × 22%                          =   522,500 a year
Saving                                                     =         0
```

*(Simplified, with an unchanged list price and no standard discount.)* **50 licences gone, and not a cent saved.** The larger your discount was, the stronger the effect.

What you can do:

- Look at *which order* the licences come from. The recalculation concerns the affected order, so giving back one complete order may be better than a part of each.
- Use the licences that become free for another system, before that one buys new ones.
- Negotiate it at the time of the next large purchase, and not on its own.
- And never say "we'll save half" to the finance director before Oracle has confirmed the number in writing.

Leaving support entirely and coming back later is expensive as well: 150% of the last annual fee for the missed time.

## 4. The same database in the cloud

For AWS, Azure and Google, Oracle has [rules of its own](https://oracle.com/a/ocom/docs/cloud-licensing-070579.pdf) (as of September 2026):

- Two virtual processors (vCPU) count as **one licence**, if multi-threading is on, which is the normal case.
- The **core factor doesn't apply**.

Compare that with your own room:

```text
Own room    16 licences ÷ 0.5  =  32 real cores
Cloud       16 licences × 2    =  32 vCPU  =  16 real cores
```

**The same licences carry half the computing power.** This isn't in any calculator of the cloud providers, and it has overturned more than one migration plan. What reduces it: a smaller machine that fits the real load, a managed service in which the licence is included, or Oracle's own offers inside the other clouds. For the last ones other rules apply. Have them explained in writing.

And whoever has an unlimited agreement (*ULA*): according to the same document, what runs in these clouds can't be counted in at the end when the number of licences is fixed. So *before* the end of such an agreement, look closely at what is running where.

## 5. The quiet bill: Java

```mermaid
flowchart TD
  A[Java on a server] --> B{From Oracle?}
  B -->|no, for example<br/>OpenJDK from others| F[Free. Note who<br/>delivers updates]
  B -->|yes| C{Part of a licensed<br/>Oracle product?}
  C -->|yes| G[Usually included<br/>for this purpose]
  C -->|no| D{Which version<br/>and which update?}
  D -->|25, today| H[Free until<br/>October 2028]
  D -->|21, updates from<br/>October 2026| I[Subscription<br/>needed]
```

Many companies have more Java than Oracle databases and don't know it. Two things make it dangerous:

- **It counts people and not computers.** The subscription is measured by the number of *employees* of the company, no matter how many use it. A single forgotten server can therefore concern the whole staff.
- **It changes through an update.** For version 21, [free updates ended with September 2026](https://blogs.oracle.com/java/jdk-21-approaches-end-of-permissive-license). Whoever automatically installs the next one has accepted different terms without noticing.

In October 2026 Oracle [lowered the price for smaller companies](https://blogs.oracle.com/java/new-lower-smb-pricing-and-easier-online-purchasing-of-java-se-universal-subscription). For 2,000 employees the list says 10,000 + 1,500 × 147.20 = **about $231,000 a year**. For many applications a free distribution of OpenJDK does the same job. So: make a list, exchange, block Oracle's downloads for employees, and ask the application vendors which Java they support. It's a project of three months with a very good return.

## 6. A year without surprises

| When | What |
|---|---|
| January | Own balance: owned, used, difference |
| March | Changes planned in the infrastructure: whoever moves an Oracle server asks *first* |
| Each quarter | Check used options, Java list |
| 4 months before renewal | Decide what's no longer needed, talk to Oracle |
| Always | Contracts, orders and proof of partitions in **one** place that three people know |

The most effective single measure is the second one. One line in the form for changes: *"Does this concern a server with Oracle software?"*

## Seven interview questions

**1. Oracle announces an audit. What do you do in the first week?**
"One contact person, contract on the table, clarify scope and deadlines in writing. In parallel, our own count, internally. Nothing gets switched off and nothing gets sent before we've understood it ourselves. Then we cooperate, factually and on time."

**2. How do you reduce Oracle costs?**
"First the number of cores, with faster processors and clear partitions. Then options and editions that nobody needs. Then support, but there I check the rules on repricing first, because fewer licences don't automatically mean a smaller bill. In the end the question of whether every database has to be Oracle."

**3. Can we run Oracle on our VMware cluster?**
"Technically yes. In Oracle's view, all hosts on which it *could* run then count. The contract may be read differently, but that's a dispute I don't want to have by accident. I'd take a small separate cluster, or have it confirmed in writing."

**4. Is moving to the cloud good for our Oracle licences?**
"Not by itself. In AWS, Azure and Google two vCPUs need one licence and the core factor isn't applied. So the same licences carry only about half the cores of an x86 server at home. It has to be worth it for other reasons."

**5. The database team wants the Diagnostics Pack.**
"It may be worth its price, because it shortens the search for faults a great deal. But it's counted for all cores of the database. I'd calculate it for the two systems where it helps, and make sure it's switched off on the others."

**6. How do you know that you're compliant?**
"Because we count it ourselves once a year, and every change to a server with Oracle passes by one question. I know the difference, and for each gap there's a plan. Complete certainty exists only with a written confirmation."

**7. What was your experience with Oracle licensing?**
"I worked with the platform in the ERP migration, with Oracle databases on Solaris servers. There the choice of processors and partitions decides the cost for years." *(Then only what you can prove: before and after, who negotiated. Give no savings figure without evidence.)*

::: gap Interview the copy of me
- ✏️ Has there been a review or an audit in my time? What did it show?
- ✏️ How many licences did we need before and after the migration, and what became of the support?
- ✏️ Who with us would answer the letter today?
:::

::: remember One voice, own count, ask before giving back
**One** person speaks. **Count** yourself first. And before you **give back**, ask what the rest will cost.
:::

```flashcards
First step when an audit letter arrives? | One contact person, then read the contract: scope and deadlines.
Where are the expensive gaps usually? | Where nobody looks, such as a test system on a shared cluster.
Why can halving the licences save nothing? | Support for the rest is repriced at list price, up to the old total.
What is a licence set? | All licences of one program. They must all have the same support level.
Licences for 32 vCPU on AWS, Azure or Google with multi-threading? | 16.
How much computing power do the same licences carry there, compared with x86 at home? | About half the real cores.
What does the Java subscription count? | All employees of the company, not computers.
What happened to Oracle's Java 21 updates after September 2026? | They're no longer free for general commercial use.
```

## References

- Oracle, *License Management Services: FAQ*: [oracle.com](https://www.oracle.com/corporate/license-management-services/faq/)
- Oracle, *Software Technical Support Policies* (7 November 2025): [oracle.com](https://www.oracle.com/assets/057419.pdf)
- Oracle, *Licensing Oracle Software in the Cloud Computing Environment* (September 2026): [oracle.com](https://oracle.com/a/ocom/docs/cloud-licensing-070579.pdf)
- Oracle (2026), *JDK 21 approaches end of permissive license*: [blogs.oracle.com](https://blogs.oracle.com/java/jdk-21-approaches-end-of-permissive-license)
- Oracle (October 2026), new pricing for the Java SE Universal Subscription: [blogs.oracle.com](https://blogs.oracle.com/java/new-lower-smb-pricing-and-easier-online-purchasing-of-java-se-universal-subscription)
