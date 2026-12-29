---
title: Windows deep dive 2: running, troubleshooting and securing Active Directory
group: infra
summary: The operating manual. Health checks with dcdiag and repadmin, Group Policy processing and troubleshooting, moving and seizing FSMO roles, backup and forest recovery, the tiered administration model, the attack paths ransomware uses against AD, and the hardening that blocks them.
order: 8.2
tags: active directory, dcdiag, repadmin, gpresult, group policy, loopback, fsmo seize, system state backup, authoritative restore, forest recovery, tiered admin, paw, laps, krbtgt reset, kerberoasting, golden ticket, ransomware, protected users, hardening
links: windows-server-ad, ad-internals, windows-clustering-hybrid-identity, zero-trust-security, dr-patterns-ransomware, netbackup-backup, itil-incident-problem-change
---

*Part 2 of the [[windows-server-ad|Windows Server and AD chapter]]. Previous: [[ad-internals|AD internals]]. Next: [[windows-clustering-hybrid-identity|clustering and hybrid identity]].*

Active Directory is the **keys to the kingdom**: if it's down, nobody logs in; if it's compromised, attackers own everything joined to it. This page is the typical operating and security practice, building on the AD troubleshooting workshop I attended and the estate I ran.

## 1. Health checks (daily or weekly)

```powershell
dcdiag /e /q                          # all DCs in the enterprise, only errors
repadmin /replsummary                 # replication failures and largest deltas per DC
repadmin /showrepl * /csv > repl.csv  # per-partner detail
repadmin /queue                       # pending inbound replication
netdom query fsmo                     # who holds the five FSMO roles
w32tm /monitor                        # time offsets across DCs
Get-ADReplicationFailure -Target corp.example -Scope Domain
```

Look for: replication errors (e.g. 8606 lingering objects, 1722 RPC unavailable, 8453 access denied), DCs not replicating for longer than a day, time offsets, and the SYSVOL (DFSR) state.

## 2. Group Policy: how it applies, and how to debug it

Processing order is **LSDOU**: Local, Site, Domain, OU (parent to child); **later wins**. Modifiers: **Enforced** (link can't be overridden), **Block Inheritance**, **security filtering** and **WMI filters**, and **loopback processing** (apply user settings based on the computer's OU, used for kiosks, RDS and VDI; [[vdi-horizon]]).

```powershell
gpresult /h report.html          # what applied to this user/computer and why
gpupdate /force
Get-GPResultantSetOfPolicy -ReportType Html -Path rsop.html
```

Common causes when "the policy doesn't apply": the object is in a different OU, security filtering excludes it (since MS16-072 the computer account needs read access), a WMI filter evaluates false, SYSVOL hasn't replicated, or slow-link detection skipped it.

::: remember LSDOU
**Local, Site, Domain, OU: the last one applied wins**, unless a link above is **Enforced**.
:::

## 3. FSMO roles: transfer vs seize

- **Transfer** when both DCs are healthy: `Move-ADDirectoryServerOperationMasterRole -Identity DC2 -OperationMasterRole PDCEmulator,RIDMaster`.
- **Seize** only when the holder is permanently gone: the same command with `-Force`. A DC whose role was seized must **never** come back online with that role; clean up its metadata.
- Impact if a holder is down: PDC emulator affects time, password changes and lockouts quickly; RID master only when DCs run out of RID pools; schema and domain naming only for rare changes.

## 4. Backup and recovery

| Scenario | Method |
|---|---|
| One DC dies | Build a new DC and let it replicate; don't restore |
| Object deleted by mistake | **AD Recycle Bin** (`Restore-ADObject`), or **authoritative restore** of system state with `ntdsutil` |
| Whole forest corrupt or encrypted | **Forest recovery**: restore one DC per domain from a known-good backup, in isolation, then rebuild the rest (Microsoft's AD Forest Recovery Guide) |

Back up **system state** of at least two DCs per domain, keep copies **offline or immutable** ([[netbackup-backup]]), and **test** forest recovery in an isolated network. Backups older than the tombstone lifetime are useless for AD.

## 5. The tiered administration model

Attackers move from a phished workstation to the domain by harvesting cached **admin credentials**. The fix is to separate privilege by tier:

| Tier | Assets | Rule |
|---|---|---|
| **Tier 0** | DCs, AD, PKI, identity sync servers, the hypervisors and backup systems that host them | Tier 0 admins log on only to Tier 0, from **privileged access workstations (PAWs)** |
| **Tier 1** | Servers and applications | Separate admin accounts; never log on to workstations |
| **Tier 2** | Workstations, users | Helpdesk accounts; no server rights |

Microsoft now frames this as the **Enterprise Access Model** (control, management, data/workload planes), but the tier principle is the same: **credentials must never flow downward**.

## 6. How ransomware attacks AD, and the defences

| Attack | What it does | Defence |
|---|---|---|
| **Credential theft** (LSASS dumping, pass-the-hash) | Reuses admin hashes | Tiering, **Credential Guard**, **LAPS** for unique local admin passwords, Protected Users group |
| **Kerberoasting** | Requests service tickets for SPN accounts and cracks them offline | Long random passwords or **gMSAs** for service accounts; AES only |
| **Golden ticket** | Forges TGTs with a stolen krbtgt key | Protect Tier 0; reset **krbtgt twice** (with replication between) after compromise |
| **DCSync** | Abuses replication rights to pull password hashes | Audit who has "Replicating Directory Changes All" |
| **GPO abuse** | Pushes ransomware to every machine via Group Policy | Limit GPO edit rights; monitor GPO changes |

Detection: Windows security event logs to the SIEM (e.g. 4624/4625 logons, 4768/4769 Kerberos, 4728/4732 group changes) and tools such as Microsoft Defender for Identity ([[splunk-observability]]). The recovery side is in [[dr-patterns-ransomware]].

::: gap Interview the copy of me
- Did we run a tiered admin model or LAPS? Any AD incident (replication, time, lockouts) I resolved?
- How were DC backups done and was forest recovery ever tested?
:::

```flashcards
GPO processing order? | Local, Site, Domain, OU (LSDOU); last applied wins unless Enforced.
Command to see applied GPOs? | gpresult /h report.html.
When do you seize rather than transfer FSMO? | Only when the role holder is permanently gone.
Restore a single deleted user? | AD Recycle Bin or authoritative restore.
What's a PAW? | Privileged access workstation, used only for Tier 0/1 admin.
Defence against Kerberoasting? | gMSAs or long random service-account passwords, AES only.
Response to a golden ticket compromise? | Reset krbtgt twice, allowing replication between resets.
What does LAPS solve? | Shared local admin passwords enabling lateral movement.
```

## References

- Microsoft Learn, *Active Directory Forest Recovery Guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/forest-recovery-guide/ad-forest-recovery-guide)
- Microsoft Learn, *Securing privileged access: Enterprise access model*: [learn.microsoft.com](https://learn.microsoft.com/en-us/security/privileged-access-workstations/privileged-access-access-model)
- Microsoft Learn, *Best practices for securing Active Directory*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/plan/security-best-practices/best-practices-for-securing-active-directory)
- Microsoft Learn, *Windows LAPS overview*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview)
- Microsoft Learn, *Repadmin* and *Dcdiag* command references: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/repadmin)
- MITRE ATT&CK, *Steal or Forge Kerberos Tickets* (T1558): [attack.mitre.org](https://attack.mitre.org/techniques/T1558/)
- Australian Signals Directorate, CISA, NSA and partners (2024), *Detecting and mitigating Active Directory compromises*: [cyber.gov.au](https://www.cyber.gov.au/resources-business-and-government/maintaining-devices-and-systems/system-hardening-and-administration/system-hardening/detecting-and-mitigating-active-directory-compromises)
