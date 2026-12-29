---
title: Data-center migration playbook
group: practice
summary: The repeatable method behind moving ERP and non-ERP estates between data centers or to the cloud: discovery, move groups, migration methods, rehearsals, cutover and hypercare.
order: 6
tags: migration, data center migration, cutover, runbook, move groups, 7r, rehost, replatform, rollback, hypercare, cloud migration
links: project-erp-migration, cross-tenant-migration, oracle-data-guard, bcp-dr-fundamentals, project-management-pmp, sap-infrastructure, vmware-srm
---

I managed the **$13.6M migration of ERP and non-ERP environments to a new data center with minimal downtime** ([[project-erp-migration]]) and designed a **cross-tenant Azure migration** ([[cross-tenant-migration]]). This is the general playbook, written as typical practice.

## The playbook

```mermaid
flowchart TB
  D[1 Discover<br/>inventory, owners, dependencies,<br/>interfaces, licences] --> G[2 Group<br/>move groups by dependency<br/>and business calendar]
  G --> M[3 Choose method per system<br/>replicate, rebuild, backup/restore]
  M --> R[4 Rehearse<br/>mock cutovers, timed runbook]
  R --> C[5 Cutover<br/>freeze, sync, switch, test]
  C --> GN{Go / no-go}
  GN -->|go| H[6 Hypercare<br/>war room, quick fixes]
  GN -->|no-go| RB[Rollback]
  H --> X[7 Decommission old<br/>after sign-off]
```

## Migration methods

| Method | Downtime | Use when |
|---|---|---|
| **DB replication + switchover** (Data Guard, AG) | Minutes | Critical databases ([[oracle-data-guard]]) |
| **Storage replication** (SnapMirror) | Short | Many VMs/files on the same array family |
| **VM replication / live migration** (vMotion, HCX, SRM planned migration) | Minimal | Virtualised estates |
| **Rebuild + data copy** | Planned window | Platform change (e.g. SPARC → x86, on-prem → cloud) |
| **Backup / restore** | Longest | Small or non-critical systems |

For cloud migrations, the **"7 Rs"** classify options: retire, retain, rehost, relocate, replatform, refactor, repurchase.

## The cutover runbook

Every line has: **step, owner, start time, duration, check, rollback step**. Typical spine:

1. Change freeze and communication.
2. Stop interfaces and batch jobs in the right order.
3. Final sync / switchover.
4. Repoint DNS, load balancers, firewalls.
5. Start applications; technical smoke tests.
6. Business validation by key users with prepared test scripts.
7. Go/no-go decision by named owners at a planned time.

::: remember The three things that save cutovers
**A timed runbook, a rehearsed rollback, and a named go/no-go owner.**
:::

## Classic failure points

Hidden dependencies (an old interface nobody listed), hard-coded IPs, certificate and licence bindings to hostnames, time zone and NTP, DNS TTLs, firewall rules, and **people fatigue** in long cutovers (plan shifts).

::: gap Interview the copy of me
- Real numbers for the ERP cutover: window length, rehearsals, any no-go or rollback?
- The dependency we discovered late, and how we handled it.
:::

```flashcards
What should every runbook line have? | Step, owner, time, duration, check, rollback.
The 7 Rs? | Retire, retain, rehost, relocate, replatform, refactor, repurchase.
Why lower DNS TTLs before cutover? | So clients switch to new addresses quickly.
Why rehearse? | To time the runbook, find gaps, and prove the window and rollback.
```

## References

- AWS Prescriptive Guidance, *Migration strategies (7 Rs)*: [docs.aws.amazon.com](https://docs.aws.amazon.com/prescriptive-guidance/latest/large-migration-guide/migration-strategies.html)
- Microsoft Cloud Adoption Framework, *Migrate*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/)
