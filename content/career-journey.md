---
title: My career journey, 2008 → today
group: career
summary: One storyline: network engineer → data-center builder → ERP platform lead → cloud & service owner → KTH researcher → AI platform architect.
order: 1
years: 2008–present
tags: timeline, overview, story, pertamina, ntt, kth
links: interview-the-copy-of-me, education-its, era-dimension-data, era-infra-engineer, project-nonerp-platform, project-itsm-private-cloud, project-erp-migration, project-bcp-chargeback, era-service-delivery, era-kth, era-ai-platform
---

My career has one thread running through it: **I design the platform, then I deliver it, then I run it as a service.** Each era added one layer: networks, then servers and storage, then mission-critical ERP, then cloud economics and service management, then research on Kubernetes efficiency, and now AI platforms and application delivery.

## The storyline in one picture

```mermaid
flowchart LR
  A["2008–12<br/>BSc Informatics<br/>ITS Surabaya"] --> B["2012–14<br/>Dimension Data / NTT<br/>Cisco · Splunk · SolarWinds"]
  B --> C["2014–19<br/>Pertamina non-ERP<br/>VMware · HPE · NetApp<br/>Windows · RHEL · SQL"]
  C --> D["2019–22<br/>ERP infrastructure<br/>SAP on SPARC/Solaris<br/>Oracle DB · NetApp · ACI"]
  D --> E["2022–24<br/>Cloud architect → Service owner<br/>BCP/DR · chargeback · ITIL"]
  E --> F["2024–26<br/>MSc KTH Stockholm<br/>RL autoscaling on Kubernetes"]
  F --> G["2026–<br/>Solution architect & PM<br/>Azure apps · on-prem AI stack"]
  classDef a fill:#fff4e6,stroke:#d9822b,color:#1d2330;
  class A,B,C,D,E,F,G a;
```

## Era by era

| Era | Role (market title) | The one thing to remember | Go deeper |
|---|---|---|---|
| 2008–2012 | BSc Informatics Engineering, ITS | Cum laude-track GPA 3.59/4; thesis on Arduino-based traffic congestion monitoring | [[education-its]] |
| 2012–2014 | Associate Engineer → Associate Consultant, Dimension Data (NTT) | Learned networks and monitoring in banks and telcos, where downtime is not tolerated | [[era-dimension-data]] |
| 2014–2016 | Infrastructure & Systems Engineer, Pertamina | Ran Windows, Linux, SQL Server, AD and mail against a 99.9% SLA | [[era-infra-engineer]] |
| 2016–2018 | Project manager & technical lead, non-ERP platform | **$6.7M**: 1,200 VMs, 192 HPE blades, 2 PB NetApp, two data centers | [[project-nonerp-platform]] |
| 2018–2020 | Systems Analyst / PM | **$2.4M** ITSM for 50,000 users; vRealize self-service **−87%** provisioning time; VDI 30 → 300 | [[project-itsm-private-cloud]] |
| 2019–2022 | PM & technical lead, ERP infrastructure | Designed SAP DR then primary site on SPARC/Solaris; **$13.6M** migration with minimal downtime | [[project-erp-migration]] |
| 2022–2023 | Infrastructure & Cloud Architect | VMware private cloud + chargeback; **17-hour DR test** met RTO | [[project-bcp-chargeback]] |
| 2023–2024 | IT Service Delivery Lead | Owned 3 services across 11 offices, ITIL, team of ~20, TensorFlow edge AI | [[era-service-delivery]] |
| 2024–2026 | MSc ICT Innovation, KTH (study leave) | **VERA** paper: RL memory scaling reclaims 31.6% headroom on GKE | [[era-kth]] |
| 2026– | Project Manager, Technical Lead & Solution Architect | Leads 11 engineers; designs on-prem AI platform (vLLM, LiteLLM, Keycloak, Langfuse) | [[era-ai-platform]] |

::: remember The career in five words
**Network → Platform → Mission-critical → Service → Intelligence.**
Each step kept the previous one: I still think about the network when I design an AI stack, and I still think about the service owner when I design a server.
:::

## The skills that compound

```mermaid
flowchart TB
  subgraph T["Technical depth"]
    N[Networking<br/>CCNA, Cisco ACI] --> V[Virtualisation & storage<br/>VMware, NetApp, HPE, Fujitsu]
    V --> O[Mission-critical UNIX & DB<br/>SPARC M12, SuperCluster, Oracle DG/ADG]
    O --> CL[Cloud & containers<br/>Azure, Kubernetes]
    CL --> AI[AI platforms<br/>vLLM, gateways, RAG]
  end
  subgraph M["Delivery & management"]
    P1[Requirements & sizing] --> P2[Procurement & vendor selection]
    P2 --> P3[Project delivery, PMP]
    P3 --> P4[Service ownership, ITIL]
    P4 --> P5[Team leadership, 11–20 people]
  end
  T -.feeds.-> M
```

The rare combination I bring: **I can size a SPARC server, write the tender for it, run the cutover weekend, and then run the service with an SLA.** Most people do one or two of those.

## What I work on next

I finished my MSc at KTH in Stockholm in 2026. My professional interest is critical platforms in energy, industry and finance, where the energy transition and AI adoption both depend on infrastructure that is designed, delivered and run well.


::: gap Questions to answer in my own words
- What was the single hardest week of my career, and what did I decide that week?
- Which role shaped me the most, and why?
- When did I move from "doing" to "leading", and what did I have to unlearn?
- Which number on my CV am I proudest of, and which one do I explain worst?
:::

## References

- Pertamina company profile and annual reports: [pertamina.com](https://www.pertamina.com/en)
- KTH, MSc ICT Innovation (EIT Digital Master School): [kth.se](https://www.kth.se/en/studies/master/ict-innovation)
- Pramono, A., Ren, J., Peng, I. (2026). *VERA: Reinforcement Learning for Dynamic Memory Scaling of HPC Workloads in Kubernetes.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
