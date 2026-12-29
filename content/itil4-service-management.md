---
title: ITIL 4 service management (and what ITIL Version 5 changes)
group: practice
summary: The ITIL 4 value system in plain words, the practices I ran, why averages mislead in service reports, and what ITIL Version 5 changes.
order: 2
tags: itil, itil 4, itil 5, itsm, incident, problem, change enablement, service level, value chain, guiding principles, bmc
links: itsm-platform-rollout, era-service-delivery, service-ownership-lifecycle, project-itsm-private-cloud, procurement-vendor-management, sre-bridge, certifications, ai-governance
---

*This page is the overview. A deep dive follows: [[itsm-platform-rollout|replacing the service desk platform for 50,000 users]].*

Users do not want a server. They want payroll to run on Friday. Service management is the discipline of staying organised around that outcome, and ITIL is its most widely used vocabulary.

I hold **ITIL 4 Foundation (2025)**. As a service delivery lead I ran incident, problem and change management on **BMC Remedy/Helix** for services across 11 offices ([[era-service-delivery]]). Earlier I managed the **$2.4M modernisation of the BMC platform for 50,000 users** ([[project-itsm-private-cloud]]).

## The value system on one page

```mermaid
flowchart LR
  D[Demand or<br/>opportunity] --> S
  subgraph S[Service value system]
    G[Governance and<br/>guiding principles] --> C[Value chain<br/>plan, improve, engage,<br/>design and transition,<br/>obtain or build,<br/>deliver and support]
    C --> P[34 practices]
    P --> I[Continual improvement]
    I --> C
  end
  S --> V[Value for users]
```

The value chain is not a sequence. A new laptop and a new ERP module take different routes through the six activities. Each route is a **value stream**, and drawing one is often the most useful ITIL exercise there is. In most organisations it shows that the work takes hours and the waiting takes days.

### Four dimensions: what gets forgotten

Every service has **people and organisation**, **information and technology**, **partners and suppliers**, and **value streams and processes**. Take a new self-service portal. The technology works, but nobody trained the service desk, the supplier contract excludes support, and approvals still travel by email. Three dimensions of four were missed.

### Seven principles, as questions

| Principle | Question to ask in the meeting |
|---|---|
| Focus on value | Who benefits, and how would they notice? |
| Start where you are | What already works? Have we measured it? |
| Progress iteratively with feedback | What is the smallest useful piece? |
| Collaborate and promote visibility | Who will be surprised by this? |
| Think and work holistically | What else does it touch? |
| Keep it simple and practical | Which step could we remove? |
| Optimise and automate | Have we fixed the process *before* automating it? |

::: remember "Vain Starts Produce Clumsy, Half-Kept Outcomes"
**V**alue · **S**tart where you are · **P**rogress iteratively · **C**ollaborate · **H**olistic · **K**eep it simple · **O**ptimise and automate.
:::

## Incident, problem, change: three different clocks

```mermaid
flowchart LR
  E[User or alert] --> I[Incident<br/>restore service now]
  I -->|cause unknown<br/>or keeps returning| P[Problem<br/>find the cause]
  P --> K[Known error<br/>with workaround]
  K --> C[Change<br/>fix it safely]
  C -->|a failed change<br/>creates| I
```

- An **incident** is finished when the user can work again, even if nobody knows why it broke.
- A **problem** is finished when the cause is removed or knowingly accepted.
- A **change** is finished when it has been verified, not when it has been deployed.

Mixing them up causes familiar trouble. If engineers look for the root cause while users wait, the outage lasts longer. If tickets close at restoration and no problem record is opened, the same incident returns next month. [[itil-incident-problem-change]] covers each process in depth.

Priority comes from **impact × urgency**, never from who is shouting. One director's broken laptop has high urgency and low impact. A slow payroll system two days before payday has high impact and rising urgency.

## Why the average lies

Ten incidents took 1 hour each, except one that took 30 hours.

- Mean: (9 × 1 + 30) ÷ 10 = **3.9 hours**, a duration that no user experienced
- Median: **1 hour**, which hides the disaster
- Share resolved within a 4-hour target: **90%**, which looks almost fine

Report the median, the share within target **and** the worst cases with their stories. Then ask users. A service can meet every target and still frustrate people, which is known as the watermelon effect: green outside, red inside. [[sla-slo-kpi]] shows how to choose better measures.

## ITIL Version 5

PeopleCert introduced **ITIL (Version 5)** in early 2026, with publications and exams arriving in phases.

| Changes | Stays |
|---|---|
| Scope is digital **products and services** together | Seven guiding principles |
| A lifecycle of eight activities: discover, design, acquire, build, transition, operate, deliver, support | Four dimensions |
| Guidance on AI and its governance | The names of the 34 practices |
| More weight on experience | Continual improvement |

ITIL 4 certificates remain valid and count as the entry point for the advanced Version 5 modules. PeopleCert plans to run both side by side and to withdraw the ITIL 4 modules on 31 December 2027. A one-day *Foundation Bridge* leads to the Version 5 Foundation certificate, and passing any Version 5 exam also renews an ITIL 4 certificate. The largest visible change is that *design* and *transition* are now separate, and *operate* has its own place.

## Common misunderstandings

| Belief | Better |
|---|---|
| "ITIL means a weekly change board" | ITIL 4 asks for the right authority for each type of change. Low-risk changes can be pre-approved and automated |
| "ITIL and DevOps conflict" | Fast, small, tested changes are a form of good change enablement ([[sre-bridge]]) |
| "We must implement all 34 practices" | Start with the one that hurts most |
| "The tool is the process" | A new tool on an unclear process gives faster confusion |

```flashcards
When is an incident finished? | When service is restored, even if the cause is unknown.
When is a change finished? | When its result has been verified.
What sets priority? | Impact combined with urgency.
Four dimensions of service management? | Organisations and people; information and technology; partners and suppliers; value streams and processes.
What is the watermelon effect? | Reports are green while users are unhappy: green outside, red inside.
Eight activities in ITIL Version 5? | Discover, design, acquire, build, transition, operate, deliver, support.
Is an ITIL 4 certificate still valid under Version 5? | Yes, and it counts towards the advanced Version 5 modules. ITIL 4 modules are planned to end on 31 December 2027.
```

## References

- AXELOS (2019). *ITIL Foundation: ITIL 4 Edition.* TSO. ISBN 9780113316076.
- PeopleCert, ITIL frequently asked questions: [peoplecert.org](https://peoplecert.org/help-and-support/faq-itil)
- ITSM.tools (2026), *ITIL (Version 5) explained*: [itsm.tools](https://itsm.tools/itil-version-5-explained-key-changes-lifecycle-ai-governance/)
- InvGate (2026), *ITIL 5 vs ITIL 4: what changed*: [invgate.com](https://blog.invgate.com/itil-5-what-changes)
