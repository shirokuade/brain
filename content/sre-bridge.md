---
title: Bridge to SRE and platform engineering
group: practice
summary: The same work under a new name: how data-centre operations map to SRE and platform engineering, how an error budget settles an argument, how to measure toil, a postmortem that helps, and where the two worlds really differ.
order: 10
tags: sre, site reliability engineering, platform engineering, slo, sli, error budget, toil, postmortem, devops, dora
links: sre-failing-safely, sre-in-a-traditional-company, era-infra-engineer, project-itsm-private-cloud, vrealize-automation, itil4-service-management, kubernetes, splunk-observability
---

*This page is the overview. Two deep dives follow: [[sre-failing-safely|releasing and failing safely]] and [[sre-in-a-traditional-company|SRE in a traditional company, with interview questions]].*

Site reliability engineering began at Google when software engineers were asked to run operations. I came from the other direction: from operations towards software. The two roads meet, and most of what differs at first is vocabulary.

## A translation table

| In the data centre | In SRE and platform teams | Really the same? |
|---|---|---|
| 99.9% availability target ([[era-infra-engineer]]) | Service level objective (SLO) | Nearly; the SLO has consequences for *us* |
| Monthly SLA report | Service level indicator, live | The live one changes decisions |
| Major-incident bridge | Incident commander and roles | Yes |
| Problem management | Blameless postmortem | Yes, if it really is blameless |
| Change board | Automated tests and gradual release | Same aim, opposite method |
| Self-service portal ([[vrealize-automation]]) | Internal developer platform | Yes |
| Full interruption test ([[project-bcp-chargeback]]) | Game day, chaos experiment | Yes; smaller and more often |
| Standard operating procedure | Runbook, then automation | The second step is the point |

## An error budget ends an old argument

Developers want to release. Operations want peace. Both are right, so the discussion never ends. An **error budget** turns it into arithmetic.

```text
Objective: 99.9% of requests succeed over 30 days
Requests:  10,000,000 → 10,000 may fail

Day 12: a release caused 6,500 failures
Left:   3,500 for 18 days
```

While budget remains, teams release. When it is spent, the next work is reliability, and nobody has to win an argument for that. The rule only works if it was agreed **before** the bad week and if a manager supports it during that week.

It also shows something surprising: a team that never uses its budget is probably **too careful**. It could have released more, or promised more.

```mermaid
flowchart LR
  SLI[Measure<br/>share of good requests] --> SLO[Objective<br/>99.9% in 30 days]
  SLO --> EB{Budget left?}
  EB -->|yes| R[Release]
  EB -->|no| F[Fix reliability first]
  R --> SLI
  F --> SLI
```

## Toil, with a stopwatch

Google defines **toil** as work that is manual, repetitive, automatable, reactive, without lasting value, and growing with the size of the service. It advises keeping it under **half** of an engineer's time ([SRE book, ch. 5](https://sre.google/sre-book/eliminating-toil/)).

```text
A manual server request: 60 minutes, 80 times a month = 80 hours
Automating it:           200 hours to build, 4 hours a month to maintain
Saves 76 hours a month → repaid in under three months
```

My self-service portal cut provisioning time by **87%** ([[project-itsm-private-cloud]]). I called it private cloud. Today it would be described as removing toil. Note the maintenance line: automation that nobody maintains becomes the next outage.

## A postmortem that helps

Compare two sentences about the same event:

> *The administrator entered the wrong command and stopped the database.*

> *The production and test consoles look identical, and the stop command asks for no confirmation.*

The first ends with a warning to a colleague. The second ends with a coloured prompt and a confirmation, and no one makes the mistake again. **Blameless** doesn't mean that nobody is responsible. It means assuming that a capable person did something reasonable with what they saw, and asking what they saw.

A useful one fits on two pages: impact in user terms, timeline, what made it possible, what limited the damage, and **three actions with owners**. Twenty actions means none.

## Measuring delivery: DORA

The research programme DORA now lists **five** measures, in two groups ([dora.dev](https://dora.dev/guides/dora-metrics/)):

| Throughput | Instability |
|---|---|
| Change lead time | Change fail rate |
| Deployment frequency | Deployment rework rate |
| Failed deployment recovery time | |

Many texts still teach four. The central finding is stable: speed and stability aren't opposites, and good teams tend to have both, because small changes are easier to check and to undo.

## Where the worlds really differ

- **Replace, don't repair.** I learned to nurse a server back to health. In a cluster you delete it and look for the cause in the logs.
- **The definition is the system.** If a change isn't in Git, it didn't happen, or worse, it did ([[terraform-iac]]).
- **Failure is normal.** A design assumes that some part is always broken, rather than trying to prevent every fault.

And one thing the older world does better: **physical limits**. Power, cooling, delivery times and licences are invisible in a cloud console until the day they aren't. This knowledge is returning with GPUs ([[gpu-infrastructure]]).

::: remember Measure, budget, automate, learn
**Measure** what users feel. **Budget** the failures. **Automate** what repeats. **Learn** without blame.
:::

```flashcards
10 million requests at 99.9%: how many may fail? | 10,000.
What does an unused error budget suggest? | The team could release faster or promise more.
Six signs of toil? | Manual, repetitive, automatable, reactive, no lasting value, grows with the service.
Google's upper limit for toil? | Half of an engineer's time.
DORA's five measures? | Lead time, deployment frequency, failed deployment recovery time, change fail rate, deployment rework rate.
What does blameless mean? | Ask what the person saw, not what is wrong with the person.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 3, 5 and 15: [sre.google](https://sre.google/sre-book/table-of-contents/)
- DORA, *Software delivery performance metrics*: [dora.dev](https://dora.dev/guides/dora-metrics/)
- Forsgren, N., Humble, J., Kim, G. (2018). *Accelerate.* IT Revolution Press. ISBN 9781942788331.
- CNCF (2023), *Platforms White Paper*: [tag-app-delivery.cncf.io](https://tag-app-delivery.cncf.io/whitepapers/platforms/)
