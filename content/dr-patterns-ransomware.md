---
title: DR deep dive 3: DR patterns per layer, cloud DR and recovering from ransomware
group: practice
summary: Recovery built layer by layer, four cloud strategies with their real limits, and why an attack needs a different plan from a fire. Includes the Maersk case, a clean-recovery sequence and restore arithmetic.
order: 5.3
tags: dr, dr patterns, dns, active directory, network, replication, cloud dr, pilot light, warm standby, multi-site, azure site recovery, ransomware, cyber recovery, isolated recovery environment, immutable backup, clean room, forest recovery
links: bcp-dr-fundamentals, bia-dr-strategy, dr-test-playbook, dr-interview, oracle-data-guard, snapmirror-dr, srm-deep-dive, netbackup-backup, zero-trust-security, windows-server-ad, azure-architecture, netbackup-internals
---

*Part 3 of the [[bcp-dr-fundamentals|business continuity and DR chapter]]. Previous: [[dr-test-playbook|running a test]]. Next: [[dr-interview|questions and answers]].*

A fire destroys your systems and leaves your copies innocent. An attacker leaves your systems running and makes every copy suspicious. Good recovery design needs an answer for both, and the two answers are not the same.

::: gap Interview the copy of me
- Did our DR design include immutable or offline backup copies? Separate credentials for backup admins?
- Was a ransomware scenario ever tabletopped?
:::

## 1. Recovery has an order

```mermaid
flowchart BT
  N[1. Network<br/>links, firewalls, names, time] --> I[2. Identity<br/>directory, certificates]
  I --> D[3. Data<br/>storage, databases]
  D --> C[4. Compute<br/>hosts, virtual machines]
  C --> A[5. Applications]
  A --> U[6. Access<br/>users, partners]
```

| Layer | Usual method | What catches people out |
|---|---|---|
| **Network** | Prepared networks and rules at both sites | Firewall rules that were changed at one site only |
| **Names (DNS)** | Short lifetime of records, or a global load balancer | Clients that keep the old address for a day |
| **Identity** | Domain controllers *running* at the second site | Administrators' second sign-in factor depends on the first site |
| **Databases** | The database's own replication ([[oracle-data-guard]], [[sql-server]]) | Copies of the disks without consistency |
| **Virtual machines and files** | Storage or host replication with an orchestration tool ([[snapmirror-dr]], [[srm-deep-dive]]) | New machines that nobody added to the plan |
| **Applications** | Same version and settings at both sites | Licences tied to a server |
| **Access** | Remote access and partner links at the second site | Partners who allow one address only |

Do not copy one database by two methods at once. If the storage copies it *and* the database copies it, you have two versions of the truth, and the choice will be made under stress.

### Circular dependencies

Look for loops: the password safe needs the directory, and restoring the directory needs a password from the safe. The backup server signs in through the domain that it should restore. The runbook lies on the file share that is gone. Break each loop with something simple. A sealed envelope and a printed copy are respectable technology.

## 2. Four strategies in the cloud

The names come from an AWS paper and are useful everywhere:

| Strategy | Always running | Typical recovery | Cost |
|---|---|---|---|
| **Backup and restore** | Nothing | Hours to days | Lowest |
| **Pilot light** | The data copy only | Tens of minutes to hours | Low |
| **Warm standby** | A small complete system | Minutes | Medium |
| **Active at several sites** | Everything | Close to zero | Highest |

Pilot light and warm standby are easy to confuse. A warm standby can serve a request *now*, slowly. A pilot light cannot serve any until something has been started.

**Azure Site Recovery** copies virtual machines to another region and starts them in a defined order. According to Microsoft's documentation:

- Crash-consistent recovery points are created every five minutes, and this cannot be changed.
- Application-consistent points are *off by default*, and can be made at most once an hour.
- Recovery points are kept for one day by default, and for up to 15 days with managed disks.
- Capacity in the other region is **best effort**, unless you pay for a capacity reservation.

The last point deserves a decision and not a footnote. If a region fails, everyone fails over at the same time. And 15 days is not enough for an attacker who has been inside for a month, so Site Recovery does not replace a backup.

## 3. Why an attack is different

| | Fire or power loss | Ransomware |
|---|---|---|
| Cause | Known at once | Must be investigated |
| The copy at the second site | Good | Possibly encrypted, possibly prepared by the attacker |
| Administrator accounts | Trusted | Not trusted |
| First action | Fail over quickly | **Stop the spread**, then think |
| Restore point | The latest | The latest *clean* one |
| Can you use the old hardware? | No | Yes, after investigation and rebuilding |

**Replication is a delivery service.** It carries the encrypted blocks to the second site as faithfully as the good ones.

### A case worth knowing: Maersk, 2017

The NotPetya malware spread through Maersk's worldwide network within minutes, using a stolen administrator credential. It reached about 49,000 laptops and devices, and made some 1,200 applications inaccessible. The company's copies of Active Directory were believed lost. One survived because an office in West Africa had been **offline during a power cut**. (Published accounts differ on whether it was in Ghana or Nigeria.)

The lessons are not about luck:

1. The domain controllers were backups *of each other*. Nothing was truly separate.
2. Without a directory, almost nothing else could be restored.
3. Basic technology returned after about two weeks, and full scale took weeks more.
4. Afterwards the company set a target of 24 hours for its core services.

An offline copy of the directory, made on purpose, costs almost nothing.

### What the surveys say

Sophos asked 2,158 organisations that had been hit in the previous year. In 2026, 66% of those whose data was encrypted recovered from backups, and 48% paid. The average cost of recovery was $1.7 million. Vendor surveys should be read with care, but the direction is clear: backups that survive are the difference.

## 4. Building copies that survive

| Rule | Meaning |
|---|---|
| **3-2-1-1-0** | Three copies, two kinds of storage, one elsewhere, one that cannot be changed or is offline, zero errors in restore tests |
| **Separate identity** | The backup system does not trust the normal domain. Its administrators have other accounts |
| **Two people to delete** | Destructive commands need a second approval |
| **Time that cannot be moved** | Locks end by time, so the storage must not accept a false clock |
| **Longer than the attacker's patience** | Keep monthly copies for months, not only days |

"Cannot be changed" must also hold against an administrator with a stolen password. Test this by *trying to delete one yourself* ([[netbackup-operations]], [[s3-operations-security]]).

What the backup software itself does with these copies, from the job to the catalog, is in [[netbackup-internals]].

## 5. Recovering cleanly

```mermaid
flowchart TD
  A[Contain<br/>cut connections, keep evidence] --> B[Find out<br/>since when, how far]
  B --> C[Build a clean room<br/>separate network,<br/>new administrator accounts]
  C --> D[Restore the directory<br/>from an offline copy,<br/>change all privileged secrets]
  D --> E[Restore systems by tier]
  E --> F{Scan and check}
  F -- clean --> G[Connect to the<br/>new production network]
  F -- suspicious --> H[Older copy, or rebuild<br/>the system and restore data only]
  H --> F
```

**Rebuild systems, restore data.** An operating system can be installed again from a trusted source. Data can only come from the backup. Restoring a complete server image also restores the attacker's back door.

**Directory first.** Microsoft publishes a guide for recovering an Active Directory forest. Its main ideas are to restore one trusted controller for each domain, clean out the others, reset the sensitive accounts, including `krbtgt` twice, and add new controllers. Rehearse this in a laboratory every year ([[ad-operations-security]]).

**Decide beforehand** who may cut the company off from the internet, who talks to the police and the authorities, and what the position on payment is. Under NIS2, the first warning is due within 24 hours ([[nis2-dora-compliance]]).

### Can you restore everything in time?

500 TB of backups and restore speed of 2 GB/s:

500,000 GB ÷ 2 = 250,000 seconds ≈ **69 hours** of pure copying. Scanning and checking often double it. So plan the first **5%**: 25 TB with the directory, the ERP and the bank connection take less than 4 hours. That list must exist before the attack, and the impact analysis is where it comes from ([[bia-dr-strategy]]).

::: remember Fire: be fast. Attack: be clean.
**Fire:** fail over, latest copy. **Attack:** contain, latest *clean* copy, new accounts. If you do not know which one you are facing, assume the second.
:::

```flashcards
Order of recovery, from the bottom? | Network, identity, data, compute, applications, access.
Pilot light or warm standby: which can serve a request immediately? | Warm standby.
Is failover capacity guaranteed in Azure Site Recovery? | No, it is best effort unless you buy a capacity reservation.
Why does replication not help against ransomware? | It copies the encrypted data as well.
What saved Maersk's directory in 2017? | One copy had been offline during a power cut.
What does the second 1 in 3-2-1-1-0 mean? | One copy that is offline or cannot be changed.
Why rebuild servers but restore data? | A server image may contain the attacker's back door; data has no other source.
500 TB at 2 GB/s: restore time? | About 69 hours, before scanning and checks.
```

## References

- AWS, *Disaster recovery options in the cloud*: [docs.aws.amazon.com](https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html)
- Microsoft, *Azure-to-Azure disaster recovery: common questions*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/site-recovery/azure-to-azure-common-questions)
- Microsoft, *Active Directory Forest Recovery Guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/forest-recovery-guide/ad-forest-recovery-guide)
- CSO Online (2019), *Rebuilding after NotPetya: How Maersk moved forward*: [csoonline.com](https://www.csoonline.com/article/3444620/rebuilding-after-notpetya-how-maersk-moved-forward.html)
- Sophos, *The State of Ransomware 2026*: [sophos.com](https://www.sophos.com/en-us/blog/sophos-state-of-ransomware-2026)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
