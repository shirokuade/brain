---
title: DR deep dive 3: DR patterns per layer, cloud DR and recovering from ransomware
group: practice
summary: The building blocks of a DR architecture, layer by layer (identity, network, data, compute, applications), the four cloud DR strategies, Azure Site Recovery, and why ransomware changes DR design (isolated recovery copies, clean rooms, recovering Active Directory first).
order: 5.3
tags: dr, dr patterns, dns, active directory, network, replication, cloud dr, pilot light, warm standby, multi-site, azure site recovery, ransomware, cyber recovery, isolated recovery environment, immutable backup, clean room, forest recovery
links: bcp-dr-fundamentals, bia-dr-strategy, dr-test-playbook, dr-interview, oracle-data-guard, snapmirror-dr, srm-deep-dive, netbackup-backup, zero-trust-security, windows-server-ad, azure-architecture
---

*Part 3 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Previous: [[dr-test-playbook|running a DR test]]. Next: [[dr-interview|interview questions]].*

## 1. DR is a stack, recovered bottom-up

```mermaid
flowchart BT
  NET[1. Network and connectivity<br/>WAN, firewalls, VPN, DNS] --> ID[2. Identity<br/>AD / Entra ID, PKI, NTP]
  ID --> DATA[3. Data<br/>databases, file systems, object storage]
  DATA --> COMP[4. Compute<br/>VMs, SPARC domains, containers]
  COMP --> APP[5. Applications<br/>SAP, ITSM, business apps]
  APP --> ACC[6. User access and interfaces<br/>VDI, web, partners]
```

| Layer | Typical DR mechanism | Pitfall |
|---|---|---|
| **Network** | Stretched or pre-built DR subnets; firewall rules mirrored; DNS with low TTLs or global load balancing | Firewall rules drift between sites |
| **Identity** | Domain controllers running at DR (AD replicates natively); PKI and NTP available at DR | DR plan that assumes AD is up when AD is the thing that failed |
| **Databases** | Native replication: **Data Guard**, SQL AGs, HANA System Replication ([[oracle-data-guard]]) | Storage-level copies of databases without consistency |
| **Files and VMs** | **Storage replication** (SnapMirror, [[snapmirror-dr]]) or vSphere Replication, orchestrated by **SRM** ([[srm-deep-dive]]) | New VMs not added to protection |
| **Backups** | Copies offsite or in the cloud, ideally immutable ([[netbackup-backup]]) | Backups reachable with the same admin credentials as production |
| **Applications** | Pre-installed at DR, same versions; config with virtual hostnames | Licences tied to hardware or hostnames |
| **Access** | VDI and remote access at DR; partner interfaces | Partners' allow-lists only include primary IPs |

::: remember Identity before everything
**No DNS and no directory, no recovery.** Put domain controllers, DNS and PKI at the top of every recovery plan, and test them in isolation, because almost every other system authenticates through them.
:::

## 2. Cloud DR: four strategies

AWS's disaster-recovery whitepaper names four strategies that apply to any cloud (and to on-prem too):

| Strategy | What runs in the DR region normally | RPO / RTO | Cost |
|---|---|---|---|
| **Backup and restore** | Nothing but backups | Hours / hours–days | Lowest |
| **Pilot light** | Core data replicated and minimal core services (e.g. database) running; rest provisioned at failover | Minutes / tens of minutes–hours | Low |
| **Warm standby** | A scaled-down but fully functional copy | Seconds–minutes / minutes | Medium |
| **Multi-site active/active** | Full production in both | Near zero / near zero | Highest |

**Azure Site Recovery (ASR)** replicates VMs (Azure-to-Azure, VMware or physical to Azure) and orchestrates recovery plans with ordering and scripts, much like SRM, with recovery capacity paid for mainly when used. It is a common way for organisations without a second data centre to get warm DR quickly ([[azure-architecture]]).

## 3. Why ransomware changes DR design

Classic DR assumes the primary is **destroyed** (fire, flood, power). Ransomware leaves the primary **intact but untrusted**, and replication faithfully copies the encryption to the DR site within minutes. So:

| Classic DR assumption | Ransomware reality |
|---|---|
| Replica at DR is good | Replica may be encrypted or contain the attacker's persistence |
| Fail over quickly | First **contain** and **investigate**; you may not know when the attacker got in |
| Admin credentials work | Admin credentials may be compromised; attackers target backup consoles |
| Recover the latest point | Recover the **latest clean** point, which may be days old |

Design responses that practitioners and agencies such as CISA recommend:

1. **Immutable and isolated copies**: locked snapshots, immutable backup storage, and an offline or logically air-gapped copy under **separate credentials** (a "cyber recovery vault").
2. **Isolated recovery environment ("clean room")**: a separate network where backups are restored, scanned and validated before going back into production.
3. **Recover identity first and carefully**: Microsoft documents an **Active Directory forest recovery** procedure; many organisations keep an offline, known-good DC backup specifically for this.
4. **Prioritise ruthlessly**: the BIA tiers ([[bia-dr-strategy]]) decide what is rebuilt first when everything is down.
5. **Exercise it**: a ransomware scenario in tabletop and technical tests ([[dr-test-playbook]]).
6. **Prevent and detect**: MFA, tiered admin, segmentation and EDR reduce the chance of needing all this ([[zero-trust-security]]).

::: tip Interview angle
"Is your DR plan ransomware-ready?" A strong answer separates **availability DR** (site loss, replication, fast failover) from **cyber recovery** (immutable, isolated copies, clean-room validation, AD-first recovery), and admits that replication alone doesn't protect against ransomware.
:::

::: gap Interview the copy of me
- Did our DR design include immutable or offline backup copies? Separate credentials for backup admins?
- Was a ransomware scenario ever tabletopped?
:::

```flashcards
Recovery order bottom-up? | Network, identity, data, compute, applications, access.
Why identity first? | Nearly every system authenticates through AD/DNS/PKI.
Four cloud DR strategies? | Backup and restore, pilot light, warm standby, multi-site active/active.
What is pilot light? | Core data and minimal core services running in DR; the rest scaled up at failover.
Why doesn't replication protect against ransomware? | It replicates the encryption too.
What is a clean room in cyber recovery? | An isolated environment to restore and validate backups before production.
Microsoft procedure for rebuilding AD after compromise? | Active Directory forest recovery.
```

## References

- AWS, *Disaster Recovery of Workloads on AWS: Recovery in the Cloud* (whitepaper): [docs.aws.amazon.com](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)
- Microsoft, *Azure Site Recovery overview*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/site-recovery/site-recovery-overview)
- Microsoft, *Active Directory Forest Recovery Guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/forest-recovery-guide/ad-forest-recovery-guide)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
- NIST SP 800-34 Rev. 1: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final)
