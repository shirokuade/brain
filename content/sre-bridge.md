---
title: Bridge to SRE and platform engineering
group: practice
summary: How fourteen years of data-center operations translate into SRE and platform-engineering language: SLOs, error budgets, toil, incidents, and an honest gap list.
order: 10
tags: sre, site reliability engineering, platform engineering, slo, sli, error budget, toil, postmortem, devops, dora
links: era-infra-engineer, project-itsm-private-cloud, vrealize-automation, itil4-service-management, kubernetes, splunk-observability
---

Many European infrastructure roles are now titled **SRE**, **platform engineer** or **cloud operations**. Most of what I did maps directly; the vocabulary differs. This page is the translation table plus the honest gaps.

## Translation table

| What I did (ITIL / data-center language) | SRE / platform language |
|---|---|
| 99.9% availability SLA, monthly SLA report ([[era-infra-engineer]]) | **SLO** with an **SLI**, error budget |
| Incident management, major incident bridge | Incident response, incident commander |
| Problem management, root-cause analysis | **Blameless postmortem** |
| Change enablement, CAB | Change management via CI/CD, progressive delivery |
| vRealize self-service with leases ([[vrealize-automation]]) | **Internal developer platform**, golden paths, toil reduction |
| Capacity planning and procurement | Capacity planning, autoscaling ([[kubernetes]]) |
| Splunk dashboards and alerts | Observability, symptom-based alerting ([[splunk-observability]]) |
| DR test with full interruption | Disaster recovery testing, game days, chaos engineering |
| Runbooks and SOPs | Runbooks, automation of runbooks |

```mermaid
flowchart LR
  SLI[SLI<br/>what we measure<br/>e.g. % successful requests] --> SLO[SLO<br/>target<br/>e.g. 99.9% / 30 days]
  SLO --> EB[Error budget<br/>0.1% = 43 min/month]
  EB -->|budget left| SHIP[Ship features faster]
  EB -->|budget spent| FIX[Freeze risky change,<br/>invest in reliability]
```

::: remember SRE in one line
**"Hope is not a strategy"**: measure reliability (SLI), agree a target (SLO), spend the remainder (error budget) on change, and automate away toil.
:::

## Toil, as Google defines it

Work that is **manual, repetitive, automatable, tactical, without enduring value, and grows linearly with the service**. Google's SRE book recommends keeping toil under 50% of an SRE's time. My −87% provisioning project was a toil-reduction project.

## DORA's four key metrics

Deployment frequency · Lead time for changes · Change failure rate · Time to restore service. (DORA has since added rework rate / reliability measures in later reports.) Useful in interviews about delivery performance.

## Honest gaps (and plan)

 In short: production Kubernetes operations at scale, Terraform at scale, CI/CD pipelines I built myself, Go, and AWS. Strengths that are rarer: real DR tests, mission-critical UNIX and databases, vendor and cost management.

```flashcards
SLI vs SLO vs SLA? | SLI = measurement; SLO = internal target; SLA = contract with consequences.
Error budget at 99.9% over 30 days? | About 43 minutes.
Google's toil cap for SREs? | Under 50% of time.
DORA four key metrics? | Deployment frequency, lead time for changes, change failure rate, time to restore.
```

## References

- Beyer, B., Jones, C., Petoff, J., Murphy, N. R. (2016). *Site Reliability Engineering.* O'Reilly. [sre.google/books](https://sre.google/books/)
- Forsgren, N., Humble, J., Kim, G. (2018). *Accelerate.* IT Revolution.
- DORA research program: [dora.dev](https://dora.dev/)
