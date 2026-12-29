---
title: My career journey, 2008 → today
group: career
summary: One storyline from network support to AI platforms: what each step added, the numbers that prove it, and the pattern that repeats underneath.
order: 1
years: 2008–present
tags: timeline, overview, story, pertamina, ntt, kth
links: interview-the-copy-of-me, education-its, era-dimension-data, era-infra-engineer, project-nonerp-platform, project-itsm-private-cloud, project-erp-migration, project-bcp-chargeback, era-service-delivery, era-kth, era-ai-platform
---

I have spent my career on systems other people only notice when they stop. The technology changed every few years: switches, then servers and storage, then Oracle on SPARC, then private cloud, now language models. The work underneath stayed the same. **Understand what the business can't lose, design for it, deliver it, and stay to run it.**

```numbers
12 | years in enterprise IT
$22.7M | infrastructure projects led: 13.6 + 6.7 + 2.4
2016 | leading projects since
2 | data centres designed for, twice
```

## The storyline in one picture

```mermaid
flowchart LR
  A["2008–12<br/>BSc Informatics<br/>ITS Surabaya"] --> B["2012–14<br/>Dimension Data<br/>networks, monitoring"]
  B --> C["2014–19<br/>Pertamina, non-ERP<br/>VMware, HPE, NetApp"]
  C --> D["2019–22<br/>ERP infrastructure<br/>SPARC, Oracle, ACI"]
  D --> E["2022–24<br/>Cloud architect,<br/>then service owner"]
  E --> F["2024–26<br/>MSc at KTH<br/>RL on Kubernetes"]
  F --> G["2026–<br/>Architect and PM<br/>Azure, on-prem AI"]
  classDef a fill:#fff4e6,stroke:#d9822b,color:#1d2330;
  class A,B,C,D,E,F,G a;
```

## Seven steps, and what each one added

**[[era-dimension-data|2012–2014: Dimension Data.]]** Cisco support and Splunk and SolarWinds projects for banks and telecom companies. I sat between client, engineers and sales, and learned that a design isn't finished until someone can price it.

**[[era-infra-engineer|2014–2016: engineer at Pertamina.]]** Windows, Linux, SQL Server, directory, mail and backup against a 99.9% availability target. I learned what a design feels like to the person who gets called at night.

**[[project-nonerp-platform|2016–2017: my first large project.]]** Project manager and technical lead for a $6.7M platform: 1,200 VMs, 192 HPE blades, 2 PB of NetApp storage, two data centres.

**[[project-itsm-private-cloud|2018–2019: infrastructure becomes a service.]]** A $2.4M service-request platform for 50,000 users, and a self-service portal that cut provisioning time by 87%.

**[[project-erp-migration|2019–2022: mission-critical.]]** The SAP ERP recovery site, then the new primary site, then a $13.6M migration with minimal downtime.

**[[project-bcp-chargeback|2022–2023: architect]] and [[era-service-delivery|2023–2024: service owner.]]** A private cloud with a price list, a 17-hour recovery test that met its target, then three services in eleven offices.

**[[era-kth|2024–2026: KTH]] and [[era-ai-platform|today.]]** A master's degree and a paper on teaching Kubernetes to size memory. Now I lead 11 engineers who deliver finance and procurement applications, and I run the proof of concept for an on-premises AI platform.

## The pattern underneath

The same four questions appear in every project. Only the vocabulary moves.

| Question | 2016, VMware platform | 2020, SAP on SPARC | 2026, AI platform |
|---|---|---|---|
| **How much is enough?** | vCPU, memory, IOPS | SAPS, cores, redo rate | Tokens per second, GPU memory |
| **What if it breaks?** | HA cluster, DR site | Data Guard, second site | Spare replica, fallback model |
| **Who may use it?** | Active Directory | SAP roles | Single sign-on and model permissions |
| **What does it cost, and per what?** | Per VM | Per licensed core | Per thousand tokens or per answer |

That is why the move from storage to AI was shorter than it looks. A GPU is one more scarce, expensive resource that needs sizing, sharing, protecting and paying for ([[capacity-planning]], [[ai-platform-architecture]]).

```mermaid
flowchart TB
  subgraph T["Technical depth"]
    N[Networks] --> V[Virtualisation<br/>and storage]
    V --> O[Mission-critical<br/>UNIX and Oracle]
    O --> CL[Cloud and<br/>Kubernetes] --> AI[AI platforms]
  end
  subgraph M["Delivery depth"]
    P1[Requirements<br/>and sizing] --> P2[Procurement] --> P3[Project<br/>delivery] --> P4[Service<br/>ownership]
  end
  T <-->|each decision<br/>needs both| M
```

## The mix that is mine

Many engineers can size a server. Many managers can run a tender. I have done both **for the same system**, and then answered for it once it was live. This closes the usual gaps: the specification that can't be bought, the purchase that can't be operated, and the service nobody designed for its own retirement.

::: remember The career in five words
**Network, platform, mission-critical, service, intelligence.** Each step kept the one before it.
:::

::: gap Questions to answer in my own words
- What was the single hardest week of my career, and what did I decide that week?
- Which role shaped me the most, and why?
- When did I move from "doing" to "leading", and what did I have to unlearn?
- Which number on my CV am I proudest of, and which one do I explain worst?
:::

## References

- Pertamina, company profile: [pertamina.com](https://www.pertamina.com/en)
- KTH, Master's programme in ICT Innovation: [kth.se](https://www.kth.se/en/studies/master/ict-innovation)
- Pramono, A., Ren, J., Peng, I. (2026). *VERA: Reinforcement Learning for Dynamic Memory Scaling of HPC Workloads in Kubernetes.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
