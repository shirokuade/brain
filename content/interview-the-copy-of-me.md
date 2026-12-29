---
title: Interview the copy of me (open questions)
group: growth
summary: The questions that only I can answer. A copy of me that knows only my CVs interviewed me, era by era. Each answer turns typical practice into my own evidence.
order: 6
tags: interview, gaps, questions, self-interview, evidence, todo
links: how-to-use, era-dimension-data, era-infra-engineer, project-nonerp-platform, project-itsm-private-cloud, project-erp-migration, project-bcp-chargeback, era-service-delivery, era-kth, era-ai-platform
---

This knowledge base was made by interviewing a "copy of me" that knows my CVs and nothing else. Where a CV is short, the pages describe **typical practice** and say so, and a box asks for the real detail. This page collects the questions.

```mermaid
flowchart LR
  A[My CVs] --> B[Copy of me] --> C[Questions]
  C --> D[My answers] --> E[Page changes from<br/>typical practice to evidence]
```

::: tip How to answer quickly
Two or three sentences are enough, with the name of the project. For example, invented: *"DR test: 14 systems, the longest was the interface to the bank, because a certificate was missing at the second site."* One such detail is worth more than a page of theory.
:::

## First: numbers that people will ask about

| Question | Page |
|---|---|
| Self-service portal, 87% faster: how long did it take before, and how long after? | [[project-itsm-private-cloud]] |
| ERP migration: which method for which system, how long was the interruption, was there a rehearsal? | [[project-erp-migration]] |
| Recovery test: which systems, which targets, why 17 hours, what were the three main findings? | [[project-bcp-chargeback]] |
| Team today: 11 direct reports, or 6 plus vendors? | [[era-ai-platform]] |
| Oracle licences: was there a saving, and can it be shown with cores before and after? | [[oracle-licensing]] |

## Era by era

**Dimension Data, 2012–2014** ([[era-dimension-data]])
- One real incident at a customer: what did I see first, and what was it in the end?
- The largest monitoring project with Splunk or SolarWinds?

**Infrastructure engineer, 2014–2016** ([[era-infra-engineer]])
- A real failure: what broke, how did I find it, how long did it take?

**Non-ERP platform, 2016–2018** ([[project-nonerp-platform]])
- How many virtual machines per host, before and after?
- Why did the chosen vendors win? What went wrong during the installation?
- Which Fujitsu modular servers, and for what? ([[hpe-blade-fujitsu]])

**Service management, private cloud, virtual desktops, 2018–2020** ([[project-itsm-private-cloud]])
- What was the most difficult moment of the go-live?
- Why dedicated desktops and not shared ones? ([[vdi-horizon]])

**ERP infrastructure, 2019–2022** ([[project-erp-migration]])
- Which SPARC models stood where, and how were they divided? ([[sparc-ldoms]], [[oracle-supercluster]])
- Data Guard: which protection mode, and was the standby used for reading? ([[oracle-data-guard]])
- What was the greatest risk, and what would I do differently?

**Cloud architect, 2022–2023** ([[project-bcp-chargeback]])
- Which role did SRM have in the recovery test? ([[vmware-srm]])
- Were departments really charged, or only shown the cost? How did they react? ([[chargeback-finops]])

**Service delivery, 2023–2024** ([[era-service-delivery]])
- How many people, and how were they organised over the offices?
- One conflict with a vendor and its result. One measure that I introduced.
- Cameras with AI: what did they recognise, and what changed because of it? ([[edge-ai-vss]])

**KTH, 2024–2026** ([[era-kth]])
- Which course changed how I think? What did I learn from working in Swedish teams?
- What exactly was my part in VERA? ([[vera-interview]])

**Today, since 2026** ([[era-ai-platform]])
- AI platform: how many users, which tasks, how fast, and what was decided?
- What did the comparison of platforms conclude?
- Moving between Azure tenants: how long was the interruption? ([[cross-tenant-migration]])
- How do I lead a team of 11: which meetings, how do I review, how do people grow?

## The human questions

- Why do I want to leave Pertamina, and why the Nordics?
- What do colleagues say I am good at? What would they like me to change?
- A failure that was my responsibility, and what I did the next day.
- With what kind of manager do I do my best work?

::: remember A good answer has four parts
**One situation, one number, one decision, one thing I would do differently.** The last part is what makes the first three believable.
:::

::: gap Status
All open. Update this page as answers arrive; remove a question once its page is updated.
:::
