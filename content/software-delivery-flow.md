---
title: Software projects 1: from a wish to a release
group: practice
summary: Software delivery for somebody who comes from infrastructure. How to cut work so that it can be finished, why fewer things at once is faster, a forecast with an honest percentage, how a change reaches production, and how to change a database table without stopping the company.
order: 1.5
tags: software project, agile, scrum, kanban, backlog, user story, flow metrics, work in progress, throughput, cycle time, monte carlo, forecast, trunk-based development, ci/cd, azure devops, feature flag, expand and contract, database migration, definition of done
links: project-management-pmp, software-team-lead, pm-schedule, era-ai-platform, azure-app-service, sre-bridge, sre-failing-safely, terraform-in-practice, sql-server, stakeholder-management, capacity-planning, app-service-release
---

*Part 1 of the software chapter. Next: [[software-team-lead|leading a development team]].*

Today I lead the delivery of finance and procurement applications, from requirements to go-live ([[era-ai-platform]]). I came from data centres, and the largest surprise in that move is this: **a server arrives finished. Software never does.** So the skill isn't to plan the end, but to be able to stop at any time with something useful.

The invented example in this page is an application for purchase requests with 2,000 users. The methods are typical practice.

## 1. Cut the cake from top to bottom

An infrastructure person builds in layers: first the network, then the server, then the database. In software this is a trap. After three months the database is beautiful, the interface doesn't exist, and nobody can try anything.

Cut **vertically**. Each slice goes through all layers and does one small thing for one real person:

| Slice | What it can do | What you learn |
|---|---|---|
| 1 | *One* department enters a request, *one* manager says yes or no | Login, rights, hosting, release: everything works once |
| 2 | Attach a file, e-mail to the manager | Do people use it at all? |
| 3 | Amounts above €10,000 go to a second manager | The real rules of finance |
| 4 | Send the order to the ERP system | The most difficult interface |

And here is the infrastructure instinct that you should *keep*: ask which slice is the most dangerous. It's number 4. So try a tiny piece of it in week one: a single order, by hand, into the test system. Pretty screens can wait. An interface that doesn't exist can't.

A good slice fits into a few days, and it has an example that everybody can check:

> *Given a request for €12,000, when the first manager approves it, then it waits for the second one, **and the ERP system has received nothing yet**.*

One such sentence replaces two pages of specification, because the tester, the developer and the finance department read the same thing.

## 2. Fewer things at once is faster

A team finishes 4 items a week and has 24 in progress. How long does one take? It's Little's law again, the same formula as for disks and web servers ([[capacity-planning]]):

```text
Average time = items in progress ÷ items finished per week

24 ÷ 4 = 6 weeks
12 ÷ 4 = 3 weeks        same team, same work, half of the waiting
```

Nobody has worked faster. There's simply less lying around half-finished. So the most effective sentence of a project manager isn't "please start with this as well". It is **"what can we finish first?"**

Four numbers are enough to steer ([definitions](https://www.scrum.org/resources/blog/4-key-flow-metrics-and-how-use-them-scrums-events)):

| Number | Question |
|---|---|
| **Work in progress** | How much have we started and not finished? |
| **Throughput** | How many items do we finish in a week? |
| **Cycle time** | How long did a finished one take? |
| **Age** | How long has this open one been open? |

The last one is the most useful each morning, since it's the only one that warns *before* it's too late. An item that is nine days old when most take four needs help today.

## 3. "When will it be done?"

There are 40 items on the list. In the last ten weeks the team has finished:

```text
3  5  2  6  4  0  5  3  7  4        average 3.9 a week
40 ÷ 3.9 = 10.3                      "about ten weeks"
```

You have just made a promise with less than an even chance. Let the computer throw dice instead: draw one of the ten real weeks at random, again and again, until 40 items are finished. Repeat it 100,000 times and count:

| Finished within | Chance |
|---|---|
| 10 weeks | **48%** |
| 11 weeks | 71% |
| 12 weeks | **86%** |
| 14 weeks | about 95% |

So the answer to the director is: *"Twelve weeks, with about 85% confidence. Ten is a coin toss."* It needs no estimates, no meeting about estimates, and just a dozen lines of code. The week with zero is in it too, because holidays and illness are part of life. The infrastructure version of the same idea is in [[pm-schedule]].

Two conditions apply. The items must be cut to a roughly similar size, and the list must not grow. It will grow. So run it again every second week, and show the new date *with the reason*.

## 4. Frame and freedom

Finance wants a budget and a date. The team wants to learn on the way. Both are possible when you fix the **frame** and leave the **content** open:

| Fixed | Open |
|---|---|
| Budget, date, security rules, interfaces | Order and details of the functions |
| The **five** things without which we can't start | The thirty that would be nice |

This is what I'd call hybrid, and it makes a steering meeting simple: *"The date holds. For that, the export to Excel moves to the second release. Is that all right?"* The dangerous sentence is "the date is fixed, the budget is fixed, and we also need everything". Then only one thing can still move, quality, and it moves silently.

[Scrum](https://scrumguides.org/scrum-guide.html) offers a rhythm for it: at most a month, normally two weeks, with a goal at the beginning and a real demonstration at the end. One **product owner** decides about the order. The developers decide how much fits. Ten people or fewer. A Kanban board without fixed periods works as well, above all when much of the work is operation. The name matters little. What matters is that every second week a real user sees something **real**.

## 5. The road to production

```mermaid
flowchart LR
  A[Small change] --> B[Colleague<br/>reads it] --> C[Build, tests,<br/>security scan] --> D[Test<br/>environment] --> E[5% or one<br/>department] --> F[Everybody]
  E -->|bad| D
```

**Small and often.** The DORA research found that better teams have [three or fewer active branches and merge at least once a day](https://dora.dev/capabilities/trunk-based-development/). A branch that lives for three weeks isn't work in peace. It's a conflict that collects interest.

**Read quickly.** A change that waits two days for a reader costs two days. Forty lines get real comments. Four hundred get "looks good".

**The same package everywhere.** Build once, then carry *this* package through test and production, and change only the settings. If you build again for production, you've tested something else.

**Delivered isn't switched on.** A switch in the code (*feature flag*) allows you to deliver on Tuesday and to turn it on for one department on Thursday. And off again within a minute, without a release. Note a date for each switch by which it must be removed. Otherwise you'll have two programs in one after a year.

**Done means done.** Agree on one list for everything: tested, documented where it's needed, logs and alerts exist, somebody in operations knows about it. The people who get the calls at night should be allowed to add a line ([[sre-in-a-traditional-company]]).

One release on this road, with a fault and the way back, is played through in [[app-service-release]].

## 6. Changing the table while people work

Here the knowledge from the database world pays off. The column `approver` must become `approver_id`. Rename it in one step, and for some minutes the old program is running with the new table. Every request fails. And going back? The old program no longer fits either.

The safe way has three releases. It's called [expand and contract](https://martinfowler.com/bliki/ParallelChange.html):

| Release | Database | Program | Way back |
|---|---|---|---|
| **1. Expand** | Add `approver_id`, may be empty | Writes both, reads the old one | Easy |
| *in between* | Fill the old rows in small portions | | |
| **2. Migrate** | | Reads the new one, still writes both | Easy |
| **3. Contract** | Remove `approver` | Knows only the new one | **Only with a restore** |

Between 2 and 3, let at least one month-end pass. The rule behind it: *each version of the program must be able to live with the database of its neighbour*. Then the swap of a staging slot is harmless too ([[azure-app-service]]), and a release at two in the afternoon isn't brave but normal.

::: gap Interview the copy of me
- ✏️ How long does one change take with us, from "finished" to "in use"? On what does it wait longest?
- ✏️ Which function did we build that nobody uses?
- ✏️ What was our most difficult interface, and in which week did we try it first?
:::

::: remember Thin, few, often
Cut **thin** slices through all layers. Have **few** of them open. Release **often**.
:::

```flashcards
How do you cut software work? | Vertically: a thin slice through all layers that one real user can try.
24 items in progress, 4 finished a week: average time? | 6 weeks.
Which flow number warns before it's too late? | The age of the open items.
Average says 10.3 weeks. What was the chance of 10 weeks in the example? | About 48%.
What do you fix, and what do you leave open, in a hybrid project? | Fix budget, date, security and interfaces; leave order and details of functions open.
Three phases of a safe table change? | Expand, migrate, contract.
After which phase does going back need a restore? | Contract.
Why build only once? | Otherwise production runs something that was never tested.
```

## References

- Schwaber, K., Sutherland, J. (2020). *The Scrum Guide*: [scrumguides.org](https://scrumguides.org/scrum-guide.html)
- Scrum.org, *Four key flow metrics*: [scrum.org](https://www.scrum.org/resources/blog/4-key-flow-metrics-and-how-use-them-scrums-events)
- DORA, *Trunk-based development*: [dora.dev](https://dora.dev/capabilities/trunk-based-development/)
- Fowler, M. (site), *Parallel Change*: [martinfowler.com](https://martinfowler.com/bliki/ParallelChange.html)
