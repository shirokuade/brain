---
title: Zero trust and infrastructure security basics
group: practice
summary: The security model modern employers expect infrastructure leads to speak. Zero trust principles, identity as the perimeter, network segmentation, privileged access, patching and ransomware-resilient backups.
order: 14
tags: zero trust, security, identity, mfa, conditional access, pam, segmentation, microsegmentation, patching, ransomware, immutable backup, nist 800-207
links: windows-server-ad, azure-architecture, cisco-networking-aci, netbackup-backup, nis2-dora-compliance, ai-governance, vdi-horizon
---

Security was part of every platform I ran: Active Directory design ([[windows-server-ad]]), ACI segmentation ([[cisco-networking-aci]]), VDI for controlled access ([[vdi-horizon]]), and backups as the last line against ransomware ([[netbackup-backup]]). **Zero trust** is the frame that ties them together.

## The principle

> "Never trust, always verify." No implicit trust from network location; every access request is authenticated, authorised and encrypted. (NIST SP 800-207)

```mermaid
flowchart LR
  U[User + device] --> PEP{Policy enforcement point}
  PEP -- ask --> PDP[Policy decision<br/>identity, device health,<br/>location, risk]
  PDP -- allow / deny --> PEP
  PEP --> R[Resource<br/>app, data, server]
  SIEM[(Logs, SIEM)] -. signals .-> PDP
```

## Old perimeter vs zero trust

| Castle and moat | Zero trust |
|---|---|
| Inside the firewall = trusted | No network is trusted |
| VPN gives broad network access | Per-application access |
| Passwords | MFA, phishing-resistant where possible |
| Flat internal network | Segmented / micro-segmented |
| Admins with standing rights | Just-in-time privileged access |

::: remember Five pillars: "I Do Need A Defence"
**I**dentity, **D**evices, **N**etworks, **A**pplications and workloads, **D**ata. Visibility, automation and governance run across all five (CISA Zero Trust Maturity Model v2.0).
:::

## Practical controls infrastructure teams own (typical practice)

1. **Tiered administration** in Active Directory: separate admin accounts and workstations for domain controllers, servers and user devices.
2. **Privileged access management (PAM)**: vaulted credentials, session recording, just-in-time elevation.
3. **Conditional access** (e.g. Entra ID): require MFA and compliant devices; block legacy authentication.
4. **Segmentation**: management networks isolated; east-west rules (ACI contracts, NSX, firewalls).
5. **Patching SLAs** by severity, tracked as a KPI.
6. **Ransomware-resilient backup**: immutable copies, separate credentials, offline/air-gapped copy, tested restores (the 3-2-1-1-0 pattern: 3 copies, 2 media, 1 offsite, 1 immutable/offline, 0 restore errors).

```flashcards
Core idea of zero trust? | Never trust by network location; verify every request.
NIST zero trust reference? | SP 800-207.
What is tiered AD administration? | Separate admin identities/workstations per tier to stop credential theft spreading.
What does 3-2-1-1-0 mean? | 3 copies, 2 media, 1 offsite, 1 immutable/offline, 0 errors on restore test.
CISA ZTMM pillars? | Identity, devices, networks, applications and workloads, data.
```

## References

- NIST SP 800-207, *Zero Trust Architecture* (2020): [doi:10.6028/NIST.SP.800-207](https://doi.org/10.6028/NIST.SP.800-207)
- CISA, *Zero Trust Maturity Model* v2.0: [cisa.gov](https://www.cisa.gov/zero-trust-maturity-model)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
- Microsoft, *Zero Trust guidance center*: [learn.microsoft.com](https://learn.microsoft.com/en-us/security/zero-trust/)
