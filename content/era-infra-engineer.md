---
title: Infrastructure & systems engineer at Pertamina
group: career
summary: Running the Microsoft, Linux and database estate of Indonesia's energy company against a 99.9% availability SLA.
order: 3
years: 2014–2016
tags: pertamina, operations, windows server, active directory, exchange, sql server, rhel, sla
links: career-journey, era-dimension-data, project-nonerp-platform, windows-server-ad, sql-server, linux-rhel, vmware-vsphere, netbackup-backup, sre-bridge
---

I joined **Pertamina (Persero)**, Indonesia's state-owned integrated energy company and a Fortune Global 500 member, on **1 February 2014**, in the team that ran non-ERP servers: everything that is not SAP.

## What I did

- Administered servers and storage against a **99.9% availability KPI** for general-purpose infrastructure.
- Commissioned infrastructure for **Active Directory, email (Exchange), file sharing, virtualisation, storage, web servers, database servers and backup**.
- Day-to-day operations and troubleshooting: performance, deployment, patching, backup and restore on **Windows Server, Red Hat Enterprise Linux and SQL Server**.

## What 99.9% actually means

```numbers
8 h 46 m | downtime allowed per year at 99.9%
43.8 min | per month
10.1 min | per week
```

That budget is small. It is why the work was built on redundancy and planned maintenance:

```mermaid
flowchart TB
  SLA[99.9% availability target] --> R1[Redundancy<br/>N+1 hosts, dual paths, dual PSUs]
  SLA --> R2[Maintenance without downtime<br/>vMotion, rolling patching]
  SLA --> R3[Fast detection<br/>monitoring + alerting]
  SLA --> R4[Fast recovery<br/>tested backup & restore]
  SLA --> R5[Measurement<br/>monthly SLA report]
```

In SRE language this is an **SLO with an error budget**: once you spend the budget, you slow down change. See [[sre-bridge]].

::: remember The "nines" ladder
**99% ≈ 3.65 days/year · 99.9% ≈ 8.8 hours · 99.99% ≈ 53 minutes · 99.999% ≈ 5 minutes.** Each extra nine is ten times harder and usually much more expensive.
:::

## The technology stack (deep dives)

| Layer | Page |
|---|---|
| Directory, DNS, GPO, Exchange | [[windows-server-ad]] |
| Databases | [[sql-server]] |
| Linux servers | [[linux-rhel]] |
| Virtualisation | [[vmware-vsphere]] |
| Backup | [[netbackup-backup]] |

::: gap Interview the copy of me
- A real outage from this period: what broke, how I found it, how long it took to fix?
- What did I automate first (scripts in VBScript or PowerShell, UiPath)?
:::

```flashcards
Downtime per month at 99.9%? | About 43.8 minutes.
Downtime per year at 99.99%? | About 52.6 minutes.
SLA vs SLO? | SLA is the contract with consequences. SLO is the internal target, usually stricter.
What is an error budget? | 100% minus the SLO. It is the unreliability you are allowed to spend on change.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 3 "Embracing Risk" and ch. 4 "Service Level Objectives". Google/O'Reilly. [sre.google/sre-book](https://sre.google/sre-book/embracing-risk/)
- Pertamina in the Fortune Global 500: [fortune.com/company/pertamina](https://fortune.com/company/pertamina/global500/)
