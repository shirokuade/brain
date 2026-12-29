---
title: ITSM platform, private-cloud automation and VDI
group: career
summary: $2.4M BMC ITSM shared-service platform for 50,000 users, a vRealize self-service portal that cut provisioning time 87%, and VDI from 30 to 300 desktops.
order: 5
years: 2018–2020
tags: bmc, itsm, remedy, helix, vrealize, aria, self-service, vdi, horizon, rhel, oracle, all-flash
links: career-journey, project-nonerp-platform, project-erp-migration, vrealize-automation, vdi-horizon, linux-rhel, oracle-database-rac, netapp-ontap, itil4-service-management, capacity-planning, chargeback-finops, sre-bridge
---

Three projects ran side by side in this period. Together they moved the team from **building infrastructure** to **offering it as a service**.

```mermaid
flowchart LR
  A[BMC ITSM platform<br/>$2.4M · 50,000 users] --> S((IT as a<br/>service))
  B[vRealize self-service<br/>−87% provisioning] --> S
  C[VDI 30 → 300<br/>dedicated desktops] --> S
```

## 1. BMC ITSM shared-service platform ($2.4M)

**What:** Project manager (2018–2019) for the **BMC ITSM shared-service pilot** and the **$2.4M ITSM modernisation**: new infrastructure for a **service-request platform for 50,000 users** in Pertamina's shared-services organisation.

**What I did**
- Led design and **capacity sizing** of the critical systems.
- Commissioned **Red Hat Enterprise Linux** servers as the base for application and database tiers ([[linux-rhel]]).
- Moved the backend to **Oracle Database** on **all-flash** storage for performance ([[netapp-ontap]]).

### Typical practice: sizing for 50,000 named users
*How practitioners usually approach it.*
- Convert **named users → concurrent users** (often a few percent to ~10% for a service portal) and transactions per hour at peak.
- Use the vendor's **sizing guide** (BMC publishes Helix/Remedy sizing guidance) for app, mid-tier and DB nodes.
- Design **HA**: at least two app/mid-tier nodes behind a load balancer, database with a standby.
- Database workloads are random-I/O heavy: **flash** gives sub-millisecond latency and predictable response times.

## 2. Private cloud automation with vRealize (−87%)

**What:** A **VMware vRealize** self-service portal (now called VMware Aria Automation) so teams could request servers and databases without manual tickets. **Provisioning time fell by 87%.** It also included an **automated disposal** process that reclaimed unused resources.

```mermaid
sequenceDiagram
  participant U as Requester
  participant P as vRealize portal
  participant A as Approver
  participant O as Orchestrator workflows
  participant I as vSphere / IPAM / AD / Backup
  U->>P: Pick catalogue item (VM, DB) + size
  P->>A: Approval policy (if needed)
  A-->>P: Approve
  P->>O: Run blueprint
  O->>I: Clone template, IP, DNS, join AD, register backup, monitoring
  I-->>U: Ready, with lease expiry date
  Note over P,I: Lease expires → reminder → automated reclaim
```

Deep dive: [[vrealize-automation]]. Why it matters today: this *is* platform engineering (an internal developer platform), before the term was popular. See [[sre-bridge]].

## 3. VDI from 30 to 300 desktops

Scaled **VMware Horizon** virtual desktops **ten times, from 30 to 300 dedicated desktops**, giving developers isolated environments so proprietary code stayed in the data center. Deep dive: [[vdi-horizon]].

## 4. SAP finance rollout: banking connectivity

Coordinated with **banking partners** during the deployment of a new SAP finance module, keeping data connectivity stable and transactions reliable. (Context for [[sap-infrastructure]].)

::: story STAR: "Tell me about something you automated"
**S:** Server requests went through tickets and manual build steps, taking days, and nobody removed servers when projects ended.
**T:** Make provisioning self-service without losing control.
**A:** Built a vRealize catalogue of standard blueprints with approval policies, wired the workflows to IP management, AD, backup and monitoring, and added leases with automated reclaim.
**R:** Provisioning time down **87%**, and capacity returned automatically when leases expired, which later fed the [[chargeback-finops|chargeback model]].
:::

::: gap Interview the copy of me
- The before/after provisioning time behind "−87%".
- How many ITSM app/DB nodes, and what went wrong at go-live?
- Why dedicated (persistent) desktops rather than floating pools?
- Banking integration: host-to-host, SFTP, or VPN? What could fail?
:::

```flashcards
ITSM project value and users? | $2.4M, 50,000 users, BMC ITSM on RHEL with an Oracle backend on all-flash.
What is vRealize Automation called now? | VMware Aria Automation (renamed in 2022; VMware is now part of Broadcom).
What stops VM sprawl in a self-service portal? | Leases with expiry, reminders and automated reclaim, plus showback.
VDI growth? | 30 → 300 dedicated Horizon desktops (×10).
```

## References

- VMware Aria Automation documentation: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/aria/aria-automation.html)
- BMC Helix ITSM documentation: [docs.bmc.com](https://docs.bmc.com/xwiki/bin/view/Service-Management/IT-Service-Management/BMC-Helix-ITSM)
- Skelton, M. & Pais, M. (2019). *Team Topologies* (platform teams and self-service). IT Revolution.
