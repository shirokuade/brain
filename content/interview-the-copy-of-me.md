---
title: Interview the copy of me (open questions)
group: growth
summary: The questions only I can answer. A "copy of me" interviewed my CV era by era; answering these turns typical practice into my own evidence.
order: 6
tags: interview, gaps, questions, self-interview, evidence, todo
links: how-to-use, era-dimension-data, era-infra-engineer, project-nonerp-platform, project-itsm-private-cloud, project-erp-migration, project-bcp-chargeback, era-service-delivery, era-kth, era-ai-platform
---

This knowledge base was built by "interviewing" a copy of me that only knows my CVs. Where the CV is thin, pages show **typical practice** in a labelled box, and a red box asks for the real detail. This page gathers the most important questions in one place. **Answer them in a few sentences each and the stories become mine, not generic.**

```mermaid
flowchart LR
  CV[My CVs] --> COPY((Copy of me)) --> Q[Questions per era]
  Q --> ME[Me: real details] --> PAGE[Page updated:<br/>typical practice → my evidence]
```

::: tip How to answer fast
Reply in the project chat with the era name and short answers, for example: *"ERP migration: Data Guard switchover for PRD, 2 rehearsals, 9-hour window, issue was a bank interface certificate."* I will fold them into the pages.
:::

## Priority 1: numbers interviewers will probe

| # | Question | Page |
|---|---|---|
| 1 | vRealize −87%: provisioning time before and after? | [[project-itsm-private-cloud]] |
| 2 | ERP migration: method per system, downtime window, rehearsals, any rollback? | [[project-erp-migration]] |
| 3 | DR test: systems in scope, RTO/RPO per tier, why 17 hours, top 3 weaknesses found? | [[project-bcp-chargeback]] |
| 4 | Team today: 11 direct reports or 6 plus vendors? Make every CV consistent | key numbers |
| 5 | Oracle licence saving (~50%): real? before/after cores? | [[oracle-licensing]] |

## Priority 2: era by era

**Dimension Data (2012–14)** · [[era-dimension-data]]
- One concrete incident at a bank or telco; the biggest Splunk/SolarWinds project.

**Infrastructure engineer (2014–16)** · [[era-infra-engineer]]
- A real outage: what broke, how I found it, how long the fix took.

**Non-ERP platform (2016–18)** · [[project-nonerp-platform]]
- Consolidation ratio, clusters, vendors that bid and why HPE/NetApp won, one build problem.
- Fujitsu modular servers: which models and workloads? · [[hpe-blade-fujitsu]]

**ITSM, vRealize, VDI (2018–20)** · [[project-itsm-private-cloud]]
- ITSM nodes and go-live issues; why dedicated desktops; banking integration type.

**ERP infrastructure (2019–22)** · [[project-erp-migration]]
- Which SPARC models where (M12-2S, SuperCluster, T-series)? LDoms/zones layout?
- Data Guard protection mode; ADG licensed? Snapshot standby for tests? · [[oracle-data-guard]]
- Biggest risk (COVID-era lead times?) and what I'd do differently.

**Cloud architect (2022–23)** · [[project-bcp-chargeback]]
- SRM used? SDN product (NSX or ACI)? Showback or real chargeback? Business reaction?

**Service delivery lead (2023–24)** · [[era-service-delivery]]
- ~20 vs 41 people; one vendor escalation with result; one KPI I introduced.
- Edge AI: what it detected, hardware, number of cameras, effect. · [[edge-ai-vss]]

**KTH (2024–26)** · [[era-kth]]
- Most influential course; what Swedish teamwork taught me; my part vs co-authors on VERA.

**Today (2026–)** · [[era-ai-platform]]
- AI PoC results (users, tokens/day, latency, models); platform evaluation conclusion; cross-tenant migration strategy and downtime; how I run a team of 11.

## Priority 3: the human questions

- Why do I want to leave Pertamina, and why the Nordics specifically? (Answer positively: growth, energy transition, AI.)
- What do colleagues say I'm best at, and what do they say I should improve?
- A failure I own (see story ⑫ in story bank).
- What kind of manager brings out my best work?

::: gap Status
All open. Update this page as answers arrive; remove a question once its page is updated.
:::
