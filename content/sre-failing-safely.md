---
title: SRE deep dive 1: releasing and failing safely
group: practice
summary: The mechanics behind the vocabulary. What an error budget policy says, how a canary turns a disaster into a footnote, why three polite retries become 64 requests, how one slow database empties a whole web server, and who does what in an incident.
order: 10.1
tags: sre, error budget policy, canary, shadow mode, progressive delivery, retry, exponential backoff, jitter, timeout, deadline, circuit breaker, load shedding, graceful degradation, cascading failure, dependencies, incident commander, littles law
links: sre-bridge, sre-in-a-traditional-company, sla-slo-kpi, alerting-on-call, kubernetes-operations, capacity-planning, itil-incident-problem-change, observability-opentelemetry, vera-methods-results, rac-internals
---

*Part 1 of the [[sre-bridge|SRE chapter]]. Next: [[sre-in-a-traditional-company|SRE in a traditional company, with interview questions]].*

The [[sre-bridge|overview]] translates the words. This page shows the machinery, with numbers you can check yourself. The method comes from Google's two public books. The services and figures are invented.

## 1. A budget needs a policy

The objective is 99.9% over 30 days. The budget is therefore 43 minutes. And then? Without an answer that was written *before*, the first bad week becomes a discussion about whose release was more important.

Google publishes [an example policy](https://sre.google/workbook/error-budget-policy/). It's surprisingly short:

- When the budget of the last four weeks is spent, **all releases stop**, except for the most urgent faults and security fixes, until the service is back within its objective.
- One incident that costs more than **20%** of the budget needs a postmortem, with at least one action of the highest priority.
- If people disagree about the calculation, a named person decides. In the example it's the technical director.
- There are exceptions, for example when another team's fault spent the budget and *that* team has already stopped its releases.

For our 43 minutes, 20% is **8.6 minutes**. So a ten-minute outage gets a proper investigation, and a two-minute one doesn't. It's a relief: you no longer need to feel whether something was "serious".

The hardest line is the signature. A policy that no director has signed is a wish.

## 2. Canary: let 5% find the mistake

Most outages of a healthy system arrive with a change. A **canary** is a change for a small part of the traffic and for a limited time, followed by a decision.

Take a service with 10 million requests a month, so about 13,900 an hour. The budget is 10,000 failures. A bad release makes 20% of the requests fail, and it takes one hour to notice and go back:

| Release to | Failures in one hour | Share of the month's budget |
|---|---|---|
| **Everybody** | 13,900 × 20% = 2,780 | **28%** |
| **5% canary** | 13,900 × 5% × 20% = 139 | **1.4%** |

It's the same mistake, and the same hour. Only the audience is smaller.

```mermaid
flowchart LR
  A[New version] --> B[5%<br/>one hour] --> C{As good as<br/>the old one?}
  C -->|yes| D[25%] --> E[100%]
  C -->|no| F[Back to 0%]
```

Three rules make it honest ([workbook](https://sre.google/workbook/canarying-releases/)):

1. **Compare the canary with the old version at the same time.** Not with yesterday. Yesterday was a Sunday.
2. **Few measures, close to the user.** Errors and waiting time. A processor at 60% tells you nothing.
3. **One canary at a time**, or you won't know which one was ill.

And one limit that is seldom mentioned: a canary needs **traffic**. In our example, 5% is 694 requests an hour. If normally 0.1% fail, you expect about one failure, and a rise to 1% shows seven. That's visible. An internal system with 200 requests an hour gives the canary ten. Nobody can learn anything from ten. There you need more time, or a friendly department that goes first, or the third way:

::: evidence Shadow mode: a canary that can't hurt
The new version gets the real requests, and its answers are only **written down** and compared. My own VERA experiments ran like this: the recommender watched live jobs, and its limits were recorded and not applied ([[vera-methods-results]]). It's safe, and it has a price. You learn what the system *would have* decided, and not what would have happened afterwards.
:::

## 3. How politeness brings a system down

A database is briefly overloaded. Every layer above tries again, three times, because that is good manners:

```text
Browser      4 attempts
Web server   × 4
Application  × 4   =  4³  =  64 requests to the database, for ONE click
```

This is [an example from the SRE book](https://sre.google/sre-book/addressing-cascading-failures/). The database was a little too full. Now it gets up to 64 times as much. When the original cause is long gone, the retries keep it on the floor. It's called a **cascading failure**: the cure has become the disease.

Better manners:

| Rule | Why |
|---|---|
| Wait longer each time: 1 s, 2 s, 4 s | Gives the other side air |
| Add **chance** to the waiting time (*jitter*) | Otherwise 10,000 clients come back in the same second |
| Limit the attempts, and retry in **one** layer only | 4 instead of 64 |
| A **budget**: retries may be at most, say, 10% of all requests | Then retries add at most a tenth to the load |
| Don't repeat what can't succeed | "Wrong password" stays wrong |
| Repeat only what is safe to do twice | Otherwise the invoice is paid twice |

## 4. The slow neighbour is worse than the dead one

A dead database answers at once: "connection refused". A *slow* one says nothing, and everybody waits politely.

A web server gets 100 requests a second and has 200 workers. By Little's law, *busy workers = requests per second × seconds each one takes* ([[capacity-planning]]):

| Database answers in | Busy workers | Result |
|---|---|---|
| 0.1 s | 10 | Bored |
| 1 s | 100 | Half full |
| 30 s (waiting for the timeout) | **3,000** | Only 200 exist. **Full after two seconds** |

Now pages that don't need the database are dead as well. The monitoring says "web server", and the web team begins to search in the wrong place.

What helps:

- **A timeout that fits.** If a normal answer takes 0.1 seconds, a limit of 30 is not patience but an accident waiting to happen. With a limit of 1 second, at most 100 workers are busy.
- **Pass on the remaining time.** The user waits for 30 seconds at most. If you have used 7, the next service gets 23, and not a fresh 30. Otherwise it works on answers that nobody is waiting for.
- **A circuit breaker.** After many failures in a row, stop asking for a while and answer "not available" at once. Try again carefully after half a minute.
- **Separate workers** for the critical neighbour, so that it can't use all of them.
- **Do less, on purpose.** Show yesterday's stock figure with its time. Refuse the export, keep the order. *Decide which function goes first while everything is calm.* And try it out: a mode that was never used will not work on the day it's needed.

Isn't this old? Yes. A database cluster that throws out a node which has stopped answering ([[rac-internals]]) follows the same idea: **a clear end is better than a long uncertainty**.

## 5. You can't be better than your neighbours

Ten services in a row, each at 99.9%, give 0.999¹⁰ = **99.0%**. That's 7 hours a month and not 43 minutes.

Google's rule of thumb is the [**extra 9**](https://queue.acm.org/detail.cfm?id=3096459): something that you can't live without must be one nine better than your own promise. If you promise 99.9%, each critical neighbour needs 99.99%. With ten of those you arrive at 99.9%, and have no room for your own mistakes.

Few neighbours are that good. So there are only two honest answers: promise less, or turn a *critical* neighbour into a merely *useful* one. Keep a copy, use a queue, show the page without that part. Ask for every arrow in the drawing: **"What does the user see if this arrow is cut?"** If nobody knows, cut it in the test environment and look.

## 6. When it burns: roles before heroes

The best technician sees the fault, starts to repair, answers the director's call, writes to the users and forgets what they changed. Google's book separates [four roles](https://sre.google/sre-book/managing-incidents/):

| Role | Does | Doesn't |
|---|---|---|
| **Commander** | Holds the picture, decides, distributes tasks | Touch the keyboard |
| **Operations** | Is the **only** one who changes the system | Answer telephone calls |
| **Communication** | Writes to users and management at fixed times | Guess at the cause |
| **Planning** | Handover, food, the list of what is no longer normal | |

In a small team one person takes several roles. Then say it aloud: *"I'm commander **and** communication."*

When should you declare an incident? If one of three things is true: you need a second team, customers notice it, or it's still unsolved after an hour of concentrated work. Better too early. Closing a small incident costs five minutes. Building an organisation in the third hour of a large one costs much more.

::: tip Restore first, understand later
Go back to the last version, switch to the other side, turn the function off. Save logs and a memory image **before** the restart if it takes a minute, and not if it takes twenty. The cause can wait until Monday. The users can't.
:::

::: gap Interview the copy of me
- ✏️ Which of our systems waits 30 seconds for a neighbour that normally answers in 0.1?
- ✏️ A case where a slow system pulled down a healthy one. Where did we search first?
- ✏️ In our last large outage, who was commander? Did everybody know it?
:::

::: remember Small, short, clear
Release in **small** steps. Wait only a **short** time, and ask again with patience. Make **clear** who commands.
:::

```flashcards
What happens when the error budget is spent, in Google's example policy? | All releases stop, except the most urgent faults and security fixes.
A release breaks 20% of requests. How much does a 5% canary save? | The damage falls to one twentieth: here 1.4% of the budget and not 28%.
When is a canary useless? | When it gets too few requests to see a difference.
What is shadow mode? | The new version sees real requests, but its answers are only recorded.
Three layers, each with three retries: how many attempts from one click? | 4³ = 64.
Why add jitter to a retry? | So that all clients don't come back in the same moment.
100 requests a second, each waiting 30 seconds: how many workers? | 3,000.
What is the rule of the extra 9? | A critical dependency must be one nine better than your own promise.
Who may change the system in an incident? | Only the operations role.
Three signs that you should declare an incident? | A second team is needed, customers notice, or an hour without a solution.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 14, *Managing Incidents*: [sre.google](https://sre.google/sre-book/managing-incidents/), and ch. 22, *Addressing Cascading Failures*: [sre.google](https://sre.google/sre-book/addressing-cascading-failures/)
- Beyer, B. et al. (2018). *The Site Reliability Workbook*: [Canarying Releases](https://sre.google/workbook/canarying-releases/) and [Example Error Budget Policy](https://sre.google/workbook/error-budget-policy/)
- Treynor, B. et al. (2017). *The Calculus of Service Availability.* ACM Queue 15(2): [queue.acm.org](https://queue.acm.org/detail.cfm?id=3096459)
- Nygard, M. (2018). *Release It!*, 2nd ed. Pragmatic Bookshelf. ISBN 9781680502398 (circuit breaker and bulkhead).
