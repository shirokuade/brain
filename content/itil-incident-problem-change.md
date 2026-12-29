---
title: Incident, problem and change management in practice
group: practice
summary: Restore, remove, release. How to run a major incident, find causes without blame, and approve changes at the speed their risk deserves, with evidence from research and a worked example.
order: 11
tags: itil, incident management, problem management, change enablement, major incident, cab, rca, known error, mttr, change failure rate
links: ticket-sorting-ai, major-incident-practice, problem-change-practice, itil4-service-management, service-ownership-lifecycle, sla-slo-kpi, sre-bridge, project-itsm-private-cloud, era-service-delivery, linux-performance
---

*This page is the overview. Two deep dives follow: [[major-incident-practice|a major incident, minute by minute]] and [[problem-change-practice|problems worth solving, changes that don't hurt]].*

Three processes decide whether operations feel calm or chaotic. They share data and sometimes people, but they pursue different goals, and most trouble begins when those goals are mixed.

I led teams that delivered incident, problem and change management for security, media and connectivity services across 11 offices ([[era-service-delivery]]). I also managed the modernisation of the BMC platform that supports them ([[project-itsm-private-cloud]]), and introduced Azure AI for automated ticket classification and suggested solutions. How such a sorter is built and tested is in [[ticket-sorting-ai]].

```mermaid
flowchart LR
  U[User or alert] --> I[Incident<br/>RESTORE]
  I -->|repeats or major| P[Problem<br/>REMOVE the cause]
  P -->|workaround| I
  P --> C[Change<br/>RELEASE the fix]
  C -->|a change that fails| I
```

::: remember Restore, Remove, Release
**Incident** restores the service. **Problem** removes the cause. **Change** releases the fix. Ask which of the three you are doing at this moment.
:::

## Incident: get people working again

| | Low urgency | High urgency |
|---|---|---|
| **High impact** | Priority 2 | **Priority 1** |
| **Low impact** | Priority 4 | Priority 3 |

A real matrix has more steps, and the business should approve it *before* the first argument about priority.

### The first hour of a major incident

| Minute | Action |
|---|---|
| 0 to 5 | Confirm the impact. Declare it. One person takes command |
| 5 to 15 | Open one call and one written log. Name a technical lead and a communicator |
| 15 | First message: what is affected, since when, and when the next message comes |
| 15 to 60 | Ask "what changed?" Try the fastest *safe* way back: roll back, fail over, restart |
| Every 30 | Send an update, even when there is no news |

The commander does not repair anything. When the commander opens a terminal, nobody is in command. Keep the evidence, such as logs or a memory dump, if that takes a minute. If it takes an hour, restore first.

Good messages state facts and the next step. "Invoice posting has been unavailable since 09:10 for all offices. We are moving to the standby database. Next update at 10:00." Do not guess causes in public.

### Where does the time go?

An outage of 150 minutes might divide like this:

| Phase | Minutes | What shortens it |
|---|---|---|
| Until someone notices | 40 | Monitoring from the user's side |
| Until the right team is called | 35 | Service map, on-call list |
| Until the cause area is known | 55 | Dashboards, a list of recent changes |
| Repair | 20 | Runbooks, automation |

Half of the outage passed before the right people were looking at it. A faster server would have saved nothing. Split your own outages in this way before you invest.

## Problem: ask how, not who

A review that looks for a guilty person finds one, and learns nothing. After that, people hide details. A **blameless** review assumes that everyone acted sensibly with what they knew, and asks what made the mistake easy.

"Five whys" is a good start, but it tends to follow a single line. Serious failures have several contributing causes. Ask four questions:

1. What triggered it?
2. What allowed it to spread?
3. Why did we not notice sooner?
4. What made recovery slow?

Each answer should lead to an action with an owner and a date. Two actions that get done are better than twelve that are recorded.

A **known error** is a cause that you understand and have not fixed yet, together with its workaround. Publish it to the service desk. Accepting a problem permanently can be a proper decision, if somebody makes it openly.

## Change: match the control to the risk

| Type | Who approves | Example |
|---|---|---|
| **Standard** | Approved once, in advance | New virtual machine from a template |
| **Normal** | The right authority for its risk: a colleague, a team or a board | Firmware upgrade on the storage |
| **Emergency** | A small group, quickly, with paperwork afterwards | A fix during a major incident |

### What the research says about approval boards

The 2019 *State of DevOps* report found that heavyweight external approval, such as a change board for everything, **hurts delivery performance**. It found no evidence that it lowers the share of failed changes. A board that sees 40 changes in an hour spends 90 seconds on each. It cannot find a technical fault in that time.

The report recommends review by colleagues, automated tests and clear rules. A board is still useful for what it does well: seeing conflicts between changes, protecting business dates and discussing the few truly risky ones.

### Smaller changes fail more gently

Ten changes released together fail together, and you must find which one was guilty. Released separately, each failure points to itself and is easy to undo. If your process makes every change expensive, people will bundle them, and the process will have created the risk that it was meant to prevent.

Every plan needs four lines: how we know it worked, how we undo it, how long undoing takes, and the **latest time to decide**.

## Measures that work as a pair

| Speed | Quality beside it |
|---|---|
| Time to restore, as a median and with the worst cases | Incidents reopened |
| Time to deliver a change | Share of changes that fail |
| Problems closed | The same incident returning within 90 days |

```flashcards
Goal of each: incident, problem, change? | Restore the service, remove the cause, release the fix safely.
What must an incident commander not do? | Repair things personally.
What belongs in the first message? | What is affected, since when, what is being done, and the time of the next message.
Four review questions? | What triggered it, what let it spread, why was it noticed late, what slowed recovery?
What is a known error? | A problem whose cause is understood but not yet fixed, with a workaround.
What did the 2019 State of DevOps report find about external approval? | It hurts delivery performance, with no evidence of fewer failed changes.
Why release changes separately? | A failure points to its own cause and is easier to undo.
Four lines in every change plan? | Success check, undo method, time to undo, latest decision time.
```

## References

- DORA, *Streamlining change approval*: [dora.dev](https://dora.dev/capabilities/streamlining-change-approval/)
- DORA (2019), *Accelerate State of DevOps 2019*: [PDF](https://dora.dev/publications/pdf/state-of-devops-2019.pdf)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 14, *Managing Incidents*: [sre.google](https://sre.google/sre-book/managing-incidents/), and chapter 15, *Postmortem Culture*: [sre.google](https://sre.google/sre-book/postmortem-culture/)
- AXELOS (2019). *ITIL Foundation: ITIL 4 Edition.* TSO.
- Cook, R. (1998). *How Complex Systems Fail*: [how.complexsystems.fail](https://how.complexsystems.fail/)
