---
title: Private cloud, chargeback and the 17-hour DR test
group: career
summary: As infrastructure and cloud architect I built a VMware private cloud with SDN and backup, priced it with finance, and led a full DR test that met its recovery-time target.
order: 7
years: 2022–2023
tags: private cloud, sdn, nsx, chargeback, showback, finops, bcp, dr test, rto, rpo, srm
links: career-journey, project-erp-migration, era-service-delivery, bcp-dr-fundamentals, chargeback-finops, vmware-srm, vmware-vsphere, vrealize-automation, netbackup-backup, service-ownership-lifecycle, capacity-planning
---

By 2022 the estate I helped run was large: about **1,200 VMs, ~200 hypervisor hosts, 80 Oracle Solaris servers, ~3 PB of storage and ~1 PB of backup** across two data centers. My job as **Infrastructure and Cloud Architect** was to make it behave like a cloud: self-service, priced, and provably recoverable.

## 1. The private cloud

- Built a **VMware private cloud with software-defined networking and integrated backup**.
- Positioned IT as an **internal service provider to subsidiaries**, with a service catalogue.

```mermaid
flowchart TB
  CAT[Service catalogue<br/>VM · DB · storage · backup · VDI] --> PORTAL[Self-service portal<br/>vRealize / Aria Automation]
  PORTAL --> SDDC
  subgraph SDDC[Software-defined data center]
    C[vSphere compute] --- N[Software-defined network<br/>segments, distributed firewall]
    C --- S[(NetApp storage tiers)]
    C --- B[Integrated backup<br/>NetBackup]
  end
  SDDC --> M[Metering: usage per business unit] --> F[Pricing & chargeback with finance]
```

## 2. Pricing and chargeback

Created a **pricing and chargeback model with finance**, so that business units saw (and paid for) what they consumed. Deep dive: [[chargeback-finops]].

::: remember Chargeback in four steps
**Catalogue → Cost pool → Unit rate → Meter.** Start with *showback* (show the bill) before *chargeback* (send the bill).
:::

## 3. The BCP / DR test: 17 hours, RTO met

Led the **business continuity plan for the secondary data center** and a **17-hour disaster-recovery test with business users** that **met the recovery-time target**. It was a **full interruption test** with formulated scenarios, resilience and reliability tests, and a list of weaknesses fed back into improvements.

```mermaid
flowchart LR
  P[Plan<br/>scope, scenarios,<br/>success criteria] --> PRE[Pre-checks<br/>replication healthy,<br/>backups verified]
  PRE --> X[Declare disaster<br/>primary treated as lost]
  X --> REC[Recover at DR<br/>storage → DB → apps]
  REC --> UAT[Business users<br/>test scenarios]
  UAT --> FB[Failback<br/>or stay]
  FB --> L[Lessons learned<br/>gaps → change requests]
```

Why "full interruption" is impressive: it is the most realistic and the riskiest test type. See the test ladder in [[bcp-dr-fundamentals]].

::: story STAR: "Tell me about a DR test"
**S:** The secondary data center existed, but nobody had proved it could run the business.
**T:** Plan and lead a realistic test with business users and meet the agreed recovery-time objective.
**A:** Defined scope, scenarios and success criteria with application owners; verified replication and backups; ran the failover over a 17-hour window with internal teams and vendors; had business users validate; recorded every weakness.
**R:** 100% of RTO targets met, and a list of procedure and system weaknesses that became improvement actions.
:::

::: gap Interview the copy of me
- Which systems were in scope? What were the RTO and RPO targets per tier?
- Why 17 hours: does it include failback?
- The top 2–3 weaknesses found, and what was fixed. **This is the best part of the story.**
- Was VMware SRM used for orchestration? Which SDN product (NSX? Cisco ACI)?
- Chargeback: real invoices or showback? How did business units react?
:::

```flashcards
RTO vs RPO? | RTO = how long until it's back. RPO = how much data you can lose, measured in time.
Most realistic DR test type? | Full interruption: production is actually taken down.
Showback vs chargeback? | Showback shows costs; chargeback actually bills them to the consumer.
Scale of the estate in 2022? | ~1,200 VMs, ~200 hosts, 80 Solaris servers, ~3 PB storage, ~1 PB backup.
```

## References

- ISO 22301:2019 Business continuity management systems: [iso.org](https://www.iso.org/standard/75106.html)
- NIST SP 800-34 Rev. 1, *Contingency Planning Guide for Federal Information Systems*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
- FinOps Foundation, *FinOps Framework*: [finops.org/framework](https://www.finops.org/framework/)
