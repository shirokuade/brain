---
title: IT Service Delivery Lead: owning services end to end
group: career
summary: Led a team of about 20 delivering CCTV/video surveillance, IT multimedia and end-user network services to 11 offices under ITIL, and built a TensorFlow edge-AI detector.
order: 8
years: 2023–2024
tags: service owner, itil, bmc remedy, helix, cctv, vss, multimedia, network, vendor management, sla, edge ai, tensorflow
links: career-journey, project-bcp-chargeback, era-kth, itil4-service-management, service-ownership-lifecycle, procurement-vendor-management, edge-ai-vss, project-management-pmp
---

In 2023 I moved from infrastructure into **shared services** and became a **service owner**. Instead of "is the server up?", the question became "**is the service delivering value to the people who use it?**"

```numbers
3 | services owned
11 | offices incl. HQ
~20 | people in the delivery team
ITIL | incident · problem · change
```

## The services

| Service | What it covers |
|---|---|
| **CCTV / video surveillance (VSS)** | Cameras, recorders, video management, security monitoring |
| **IT multimedia** | Meeting-room and digital-media systems |
| **End-user network rollouts** | Office connectivity for users |

## What I did

- Owned **planning, solution design, material specification and procurement, implementation and handover to operations**.
- Ran **ITIL incident, problem and change management** on **BMC Remedy / Helix**.
- **Chaired vendor service reviews**, tracked SLA performance and **escalated SLA misses** until fixed; gave performance data to procurement for renewals.
- Introduced process improvements and efficiency metrics for the VSS team.
- Built a real-time dashboard tracking service consumption and income against SLA targets.
- Designed an **AI-based edge computing solution with TensorFlow** for real-time security-breach detection. Deep dive: [[edge-ai-vss]].

## The service lifecycle I ran

```mermaid
flowchart LR
  PL[Plan<br/>demand, budget] --> DS[Design<br/>solution, specs, SLA]
  DS --> PR[Procure<br/>ToR, RFP, vendor]
  PR --> IM[Implement<br/>rollout per office]
  IM --> HO[Handover<br/>to operations]
  HO --> OP[Operate<br/>incident · problem · change]
  OP --> IMP[Improve<br/>service reviews, KPIs]
  IMP --> PL
```

This maps to the ITIL 4 **service value chain** (plan, improve, engage, design & transition, obtain/build, deliver & support). See [[itil4-service-management]] and [[service-ownership-lifecycle]].

::: remember Incident vs problem, the one-liner
**Incident = put the fire out. Problem = find out why it keeps starting.** (SRE: mitigation vs postmortem.)
:::

::: story STAR: "How did you manage a vendor who missed SLAs?"
**S:** A service vendor repeatedly missed resolution SLAs at several offices.
**T:** Restore service quality without damaging the relationship or the contract.
**A:** Brought SLA data per office to the monthly service review, agreed a remediation plan with dates, escalated formally when dates slipped, and gave procurement the performance record for the renewal decision.
**R:** *(fill in: SLA attainment before/after, or what changed in the renewal).*
:::

::: gap Interview the copy of me
- Team size: ~20 in the delivery team; the full CV also mentions 41 people across 11 offices. Which is which?
- A real vendor escalation: who, what SLA, what result?
- The edge-AI detector: what did it detect, on what hardware, how many cameras?
- One improvement metric I introduced (MTTR, backlog, camera uptime?).
:::

```flashcards
What is a service owner accountable for? | The service's value end to end: design, SLA, vendors, cost, improvement.
Three ITIL practices I ran? | Incident management, problem management, change enablement.
Tool used for ITSM? | BMC Remedy / BMC Helix.
What goes into a vendor service review? | SLA/KPI performance, incidents, problems, changes, risks, improvement actions.
```

## References

- AXELOS/PeopleCert, *ITIL 4: Create, Deliver and Support* and *ITIL Foundation, ITIL 4 Edition* (2019). [peoplecert.org/ITIL](https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1)
- BMC Helix ITSM documentation: [docs.bmc.com](https://docs.bmc.com/xwiki/bin/view/Service-Management/IT-Service-Management/BMC-Helix-ITSM)
