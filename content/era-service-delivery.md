---
title: IT Service Delivery Lead: owning services end to end
group: career
summary: Owning three services in eleven offices with a team of about twenty: what changes when you answer for outcomes instead of servers, how vendor reviews really work, and the measures that tell the truth.
order: 8
years: 2023–2024
tags: service owner, itil, bmc remedy, helix, cctv, vss, multimedia, network, vendor management, sla, edge ai, tensorflow
links: career-journey, project-bcp-chargeback, era-kth, itil4-service-management, service-ownership-lifecycle, procurement-vendor-management, edge-ai-vss, project-management-pmp
---

In 2023 I moved from infrastructure into **shared services** and became responsible for three services that people touch every day. Nobody notices a storage array. Everybody notices when the meeting-room screen stays black with the board already seated.

```numbers
3 | services
11 | offices, including headquarters
~20 | people in the delivery team
```

| Service | What users expect | What makes it hard |
|---|---|---|
| **CCTV and video surveillance** | The recording exists when it's needed | A failed camera is silent until someone asks for the film |
| **IT multimedia** | The meeting starts on time | The failure happens in front of an audience |
| **Office network rollouts** | It works on the first day | Building work, cabling and people move at different speeds |

## What I did

- Owned **planning, solution design, material specification and procurement, implementation and handover** to operations.
- Ran **ITIL incident, problem and change management** on **BMC Remedy/Helix** ([[itil-incident-problem-change]]).
- **Chaired vendor service reviews**, escalated missed SLAs, and gave performance data to procurement for renewals.
- Introduced process improvements and efficiency measures for the surveillance team.
- Developed a **pricing and chargeback framework** for the services ([[chargeback-finops]]).
- Built a **real-time dashboard** that tracked service income and performance against SLA targets.
- Designed an **edge-computing solution with TensorFlow** to detect security breaches in real time ([[edge-ai-vss]]).

## A service in many places

Eleven offices don't behave like one large office. Each has its own building, supplier visits and definition of urgent. *Typical practice* that keeps them together:

- **One standard room and one standard camera kit**, with two or three sizes. Every exception needs its own spare parts, forever.
- **A named contact in each office** who can look at the equipment. Half of all remote faults end with "is the light on?".
- **Different promises for different distances.** Four hours on site is fair near headquarters. Elsewhere, a spare unit in a cupboard is faster than any contract.

## The silent failure

Surveillance has a trap that server people recognise. If 2,000 cameras are 99% available, 20 aren't recording right now, and **nobody will complain**. The fault is discovered when an incident happens in front of one of them. So measure what matters directly: not "is the camera online?" but "**can we play back yesterday at 14:00?**", tested on a sample every day. It is the same idea as testing a restore rather than trusting a backup ([[netbackup-backup]]).

*The camera numbers are illustrative.*

## Vendor reviews that change something

A review where the vendor reads its own green slides changes nothing. What works in practice:

```mermaid
flowchart LR
  D[Our data,<br/>not theirs] --> P[Two or three<br/>patterns] --> A[Actions with<br/>name and date]
  A --> N{Done by<br/>next review?}
  N -->|yes| I[Close and thank]
  N -->|no| E[Escalate as<br/>the contract says]
  I --> R[(Record for<br/>the renewal)]
  E --> R
```

1. **Bring your own numbers**, per office. An average of 95% can hide one office at 60%.
2. **Discuss patterns, not tickets.** "Seven of twelve late visits were on a Friday" can be solved. "Ticket 48213" can only be excused.
3. **Escalate in the way the contract describes**, early and without drama. An escalation that comes as a surprise was badly prepared.
4. **Keep the record.** Renewal is the moment when performance has weight ([[procurement-vendor-management]]).

## Incident, problem, change

A projector lamp fails. Replacing it is an **incident**. Seeing that the same model fails every five months in every office is a **problem**. Moving all rooms to laser projectors, planned and approved, is a **change**. Teams that do only the first are busy all year, and the number of failures stays the same.

::: remember Fire, cause, cure
**Incident:** put the fire out. **Problem:** find why it keeps starting. **Change:** cure it without lighting another.
:::

::: story STAR: "How did you manage a vendor who missed SLAs?"
**S:** Vendors delivered parts of three services in eleven offices, and some SLAs were missed.
**T:** Bring the service back to what was agreed.
**A:** Chaired the service reviews, tracked performance against the SLA, escalated the misses, and gave the record to procurement for the renewal.
**R:** *(fill in: SLA attainment before/after, or what changed in the renewal).*
:::

::: gap Interview the copy of me
- Team size: ~20 in the delivery team; the full CV also mentions 41 people across 11 offices. Which is which?
- A real vendor escalation: who, what SLA, what result?
- The edge-AI detector: what did it detect, on what hardware, how many cameras?
- One improvement metric I introduced (MTTR, backlog, camera uptime?).
:::

```flashcards
Best measure for a surveillance service? | Whether yesterday's recording can be played, tested on a sample.
Why report SLA per office instead of an average? | An average hides the office that suffers.
Incident, problem, change in three verbs? | Restore, find the cause, cure it safely.
What gives a vendor's performance record its weight? | The renewal decision.
Why limit the number of standard room types? | Each exception needs its own parts, knowledge and support.
```

## References

- AXELOS (2019). *ITIL Foundation, ITIL 4 Edition.* TSO. ISBN 9780113316076.
- BMC Helix ITSM documentation: [docs.bmc.com](https://docs.bmc.com/xwiki/bin/view/Service-Management/IT-Service-Management/BMC-Helix-ITSM)
