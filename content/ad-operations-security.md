---
title: Windows deep dive 2: running, troubleshooting and securing Active Directory
group: infra
summary: Weekly health checks, a method for policies that do not apply, moving the special roles, restoring a whole forest, why administrators need separate accounts, and five attacks with their defences.
order: 8.2
tags: active directory, dcdiag, repadmin, gpresult, group policy, loopback, fsmo seize, system state backup, authoritative restore, forest recovery, tiered admin, paw, laps, krbtgt reset, kerberoasting, golden ticket, ransomware, protected users, hardening
links: windows-server-ad, ad-internals, windows-clustering-hybrid-identity, zero-trust-security, dr-patterns-ransomware, netbackup-backup, itil-incident-problem-change, exchange-operations
---

*Part 2 of the [[windows-server-ad|Windows Server chapter]]. Previous: [[ad-internals|how AD works inside]]. Next: [[windows-clustering-hybrid-identity|clusters and hybrid identity]].*

If Active Directory stops, nobody can work. If an attacker owns it, the attacker owns every machine that trusts it. The same system therefore needs both an operations view and a security view. The page is typical practice.

::: gap Interview the copy of me
- Did we run a tiered admin model or LAPS? Any AD incident (replication, time, lockouts) I resolved?
- How were DC backups done and was forest recovery ever tested?
:::

## 1. Ten minutes a week

```powershell
repadmin /replsummary          # who has not copied for how long?
dcdiag /e /q                   # all controllers, only problems
netdom query fsmo              # who holds the five special roles?
w32tm /monitor                 # clocks
Get-ADReplicationFailure -Target corp.example -Scope Domain
```

In the first output, look at the column "largest delta". A value of more than a day is a problem that no user reports. It stays silent until the 180 days are over ([[ad-internals]]).

## 2. "The policy does not apply"

Policies are applied in the order **local, site, domain, organisational unit**. The last one wins, unless a higher one is *enforced*.

::: remember LSDOU, the last one wins
**L**ocal, **S**ite, **D**omain, **OU**. Closest to the object is strongest, except when somebody above says "enforced".
:::

Do not guess. Ask the computer what it did:

```powershell
gpresult /h C:\temp\report.html      # what was applied, what was rejected, and why
```

| Reason in the report | Meaning |
|---|---|
| The policy is not listed | The user or computer is in another OU. User settings follow the *user* object |
| "Denied (security)" | A filter excludes it. The **computer** account also needs read permission, since an update in 2016 |
| "Denied (WMI filter)" | A condition such as the system version was false |
| Listed and applied, but without effect | A later policy overwrites it |
| Different on two computers | Their controllers do not have the same files yet |

For virtual desktops you often want user settings that depend on the *computer*. This is called loopback processing ([[vdi-horizon]]).

## 3. The special roles: move or seize

If the old controller lives, **move** the role. If it is dead forever, **seize** it (the same command with `-Force`), and the old one must never return to the network.

```powershell
Move-ADDirectoryServerOperationMasterRole -Identity DC2 -OperationMasterRole PDCEmulator
```

There is usually time. Without the PDC emulator, users notice within hours. Without the RID master, nothing happens until a controller has used its stock of numbers for new accounts. A calm decision in the morning is better than seizing a role at night while somebody is repairing the old server.

## 4. Recovery

| What happened | What to do |
|---|---|
| One controller died | Do not restore. Build a new one and let it copy |
| Somebody deleted a user | Recycle Bin: `Restore-ADObject`. Enable it *before* you need it |
| Everything is encrypted or destroyed | Recovery of the whole forest |

**The whole forest** is the case that few companies have practised. In short, Microsoft's procedure is:

1. Separate all controllers from the network. All of them: one survivor would copy the damage back.
2. Restore **one** controller per domain, from a backup made *before* the attack.
3. Let it take the special roles, and remove the entries of all others.
4. Reset the keys, including `krbtgt` twice.
5. Build all other controllers new.

Three preparations decide between one day and three weeks: a backup **which cannot be changed** and does not need AD to log in, the **recovery password** (DSRM) in a safe, and a **printed** list of controllers, addresses and steps. Ask: "Where is our recovery plan stored?" If it is on a file share that needs AD, you do not have one ([[dr-patterns-ransomware]]).

## 5. Why administrators need several accounts

An attack usually begins at a normal computer. The attacker waits until an administrator logs on there to help the user, takes the credentials from memory, and goes to the next machine. After a few steps it is the domain.

The defence is a rule about *where* an account may log on:

```mermaid
flowchart TB
  T0[Tier 0: controllers, certificates,<br/>identity sync, hypervisor, backup]
  T1[Tier 1: servers and applications]
  T2[Tier 2: workstations]
  T0 -. never log on below .-> T1
  T1 -. never log on below .-> T2
```

An administrator of tier 0 uses a separate account and a separate, clean computer. Notice what else is in tier 0: **the hypervisor and the backup system.** Whoever controls vCenter can copy the disk of a controller. Infrastructure teams forget this often, because these systems feel like "ours".

Microsoft's newer description is called the *enterprise access model*. The principle has not changed.

**If you can do only three things:**

1. Separate accounts for domain administration, and no logon with them on normal computers.
2. **Windows LAPS**: a different local password on each machine.
3. A backup of the directory that a domain administrator cannot delete.

A forgotten Exchange server is a typical way around all of this, because it is connected to the directory with extensive rights ([[exchange-operations]]).

## 6. Five attacks and their defences

| Attack | How it works | Defence |
|---|---|---|
| **Pass-the-hash** | Uses a stolen password hash without knowing the password | Tiers, Credential Guard, LAPS |
| **Kerberoasting** | Any user may request tickets for service accounts, and guesses the password offline | Managed service accounts (gMSA) with long random passwords, no RC4 |
| **Golden ticket** | With the `krbtgt` key, makes tickets for anybody | Protect controllers. After a theft, reset it **twice** |
| **DCSync** | Pretends to be a controller and asks for all hashes | Check regularly who has replication rights |
| **Policy abuse** | One policy brings malware to all computers | Few editors, alarm on each change |

**Why twice?** The account keeps the current and the previous password, so that existing tickets continue to work. After one reset, the stolen key is still the "previous" one. Between both resets, wait until all controllers have the first change and existing tickets have expired, by default 10 hours. In an active attack you do it faster and accept the interruption.

**Events that deserve an alarm:** 4728, 4732 and 4756 for privileged groups, 4769 with weak encryption, 4662 for replication rights, and 1102 for a deleted security log ([[splunk-observability]]).

```flashcards
Order of Group Policy? | Local, site, domain, OU. The last wins unless a higher one is enforced.
First command for a policy that does not apply? | gpresult /h report.html.
When is a role seized? | Only when the old holder will never return.
A single controller died. Restore it? | No, build a new one and let it replicate.
Why is the hypervisor in tier 0? | Whoever controls it can copy a controller's disk.
Why must krbtgt be reset twice? | The previous password stays valid after one reset.
What makes Kerberoasting useless? | Service accounts with long random passwords (gMSA) and no RC4.
```

## References

- Microsoft, *AD forest recovery guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/forest-recovery-guide/ad-forest-recovery-guide)
- Microsoft, *Enterprise access model*: [learn.microsoft.com](https://learn.microsoft.com/en-us/security/privileged-access-workstations/privileged-access-access-model)
- Microsoft, *Best practices for securing Active Directory*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/security-best-practices/best-practices-for-securing-active-directory)
- Microsoft, *FAQs from the field on KRBTGT reset*: [techcommunity.microsoft.com](https://techcommunity.microsoft.com/blog/coreinfrastructureandsecurityblog/faqs-from-the-field-on-krbtgt-reset/2367838)
- Microsoft, *Windows LAPS*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview)
- MITRE ATT&CK, *Steal or forge Kerberos tickets*: [attack.mitre.org](https://attack.mitre.org/techniques/T1558/)
