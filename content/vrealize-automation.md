---
title: vRealize / Aria Automation: self-service private cloud
group: infra
summary: Blueprints, catalogues, approvals, leases and orchestration workflows, and how they cut provisioning time by 87%.
order: 4
tags: vrealize, aria automation, vro, orchestrator, self-service, private cloud, blueprints, leases, platform engineering
links: project-itsm-private-cloud, project-bcp-chargeback, vmware-vsphere, chargeback-finops, sre-bridge, kubernetes
---

**vRealize Automation (vRA)**, renamed **VMware Aria Automation** in 2022, turns a vSphere estate into a self-service private cloud. I implemented it at Pertamina and **cut server provisioning time by 87%** ([[project-itsm-private-cloud]]).

## The moving parts

```mermaid
flowchart LR
  CAT[Service catalogue<br/>Linux VM · Windows VM · DB] --> BP[Blueprint / cloud template<br/>image, size, network, policies]
  BP --> POL{Approval &<br/>governance policies}
  POL --> VRO[Orchestrator workflows<br/>vRO]
  VRO --> INT1[vSphere: clone & customise]
  VRO --> INT2[IPAM / DNS]
  VRO --> INT3[Active Directory join]
  VRO --> INT4[Backup registration]
  VRO --> INT5[Monitoring / CMDB]
  INT1 --> LEASE[Lease & expiry → reclaim]
```

| Term | Meaning |
|---|---|
| **Catalogue item** | What users can request |
| **Blueprint / cloud template** | Declarative definition of the machine and its settings (YAML in newer versions) |
| **Business group / project** | Who may request what, with quotas |
| **Approval policy** | Who must approve, for which sizes or costs |
| **Lease** | How long a resource lives before reminders and automatic reclaim |
| **vRealize Orchestrator (vRO)** | Workflow engine that integrates external systems |
| **vRealize Operations (vROps)** | Capacity and performance analytics, right-sizing |

## Why −87% is believable

Manual provisioning is mostly **waiting**: ticket queues, handoffs between the VM, network, AD and backup teams. Automation removes the handoffs, so a multi-day process becomes minutes of machine time plus any approval. The automated **disposal** process mattered just as much: it stopped sprawl and returned capacity.

::: remember The modern name for what I built
An **internal developer platform**: a paved road with self-service, guardrails and lifecycle. Today the same idea is built with Terraform modules, Kubernetes operators and portals like Backstage. Say that sentence in platform-engineering interviews. See [[sre-bridge]].
:::

```flashcards
vRealize Automation's current name? | VMware Aria Automation.
What does vRO do? | Runs integration workflows (IPAM, AD, backup, CMDB) during provisioning.
What prevents VM sprawl? | Leases with expiry, reminders and automated reclaim.
Where does most manual provisioning time go? | Waiting in queues and handoffs between teams.
```

## References

- VMware Aria Automation documentation: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/aria/aria-automation.html)
- CNCF Platforms White Paper (2023): [tag-app-delivery.cncf.io](https://tag-app-delivery.cncf.io/whitepapers/platforms/)
