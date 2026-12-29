---
title: Incident, problem and change management in practice
group: practice
summary: The three ITIL practices that decide whether operations feel calm or chaotic. How they link, what good looks like, major incidents, CAB vs automated change, and the metrics to watch.
order: 11
tags: itil, incident management, problem management, change enablement, major incident, cab, rca, known error, mttr, change failure rate
links: itil4-service-management, service-ownership-lifecycle, sla-slo-kpi, sre-bridge, project-itsm-private-cloud, era-service-delivery, linux-performance
---

I ran these practices as a service owner across many offices ([[era-service-delivery]]) and built the platform for the ITSM tool itself ([[project-itsm-private-cloud]]). This page explains how the three practices fit together and what good practitioners do.

## How the three connect

```mermaid
flowchart LR
  EV[Event / user report] --> INC[Incident<br/>restore service fast]
  INC -- recurring or major --> PRB[Problem<br/>find root cause]
  PRB --> KE[Known error<br/>+ workaround]
  KE -- permanent fix --> CHG[Change<br/>implement safely]
  CHG -- failed change --> INC
  KE -. workaround .-> INC
```

::: remember Restore, Remove, Release
**Incident** restores service. **Problem** removes the cause. **Change** releases the fix safely. Mixing these goals (hunting root cause while users are down) is the classic mistake.
:::

## Incident management

- **Priority = impact × urgency**, set on a matrix agreed with the business.
- **Major incident** process: a named major incident manager, a bridge call, a communications lead, status updates on a fixed rhythm (e.g. every 30 minutes), and a review afterwards.
- **Functional escalation** (to a more skilled team) vs **hierarchical escalation** (to management) are different things.
- Good practice from SRE: separate **incident commander**, **operations lead** and **communications lead** roles (Google SRE book).

## Problem management

- **Reactive**: triggered by a major incident or repeat incidents.
- **Proactive**: trend analysis finds weak spots before they fail.
- Techniques: 5 Whys, Ishikawa (fishbone), fault-tree analysis, timeline reconstruction.
- **Blameless** post-incident reviews focus on systems and decisions, not people; this is what makes engineers tell the truth.
- Output: a **known error** record with a workaround, and a change to fix it permanently.

## Change enablement

ITIL 4 renamed "change management" to **change enablement**: the goal is to maximise successful changes, not to block them.

| Change type | Approval | Example |
|---|---|---|
| **Standard** | Pre-authorised, low risk, repeatable | Add a VM from a template, a routine patch |
| **Normal** | Assessed by a change authority (often a CAB) | Storage firmware upgrade, network redesign |
| **Emergency** | Expedited authority | Fix for an active major incident |

Evidence from the DORA research: heavyweight external approval (a CAB for every change) is **not** associated with better stability, while peer review and automated testing are. A mature target: move most changes to *standard* through automation, and keep the CAB for genuinely risky ones.

## Metrics that matter

| Practice | Metric |
|---|---|
| Incident | MTTR (mean time to restore), % resolved at first line, major incidents per month |
| Problem | Number of open known errors, repeat incidents eliminated |
| Change | Change failure rate, % standard changes, emergency change ratio |

```flashcards
Goal of incident management? | Restore normal service as quickly as possible.
Goal of problem management? | Find and remove the root causes of incidents.
What is a known error? | A problem with a documented root cause and/or workaround.
Three ITIL change types? | Standard, normal, emergency.
What did DORA find about external change approval boards? | Not associated with better stability; peer review and automation work better.
```

## References

- AXELOS/PeopleCert, *ITIL 4 practice guides*: [peoplecert.org](https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 14, *Managing Incidents*: [sre.google](https://sre.google/sre-book/managing-incidents/)
- Forsgren, N., Humble, J., Kim, G. (2018). *Accelerate.* IT Revolution. DORA research programme: [dora.dev](https://dora.dev/)
