---
title: Zero trust and infrastructure security basics
group: practice
summary: Zero trust without slogans: how one stolen password becomes a disaster, which control stops it at each step, what an infrastructure team can do first, and how to tell whether it works.
order: 14
tags: zero trust, security, identity, mfa, conditional access, pam, segmentation, microsegmentation, patching, ransomware, immutable backup, nist 800-207
links: segmentation-in-practice, security-incident-48-hours, windows-server-ad, azure-architecture, cisco-networking-aci, netbackup-backup, nis2-dora-compliance, ai-governance, vdi-horizon
---

Security has been part of the platforms I worked on: the directory ([[windows-server-ad]]), network segmentation with ACI ([[cisco-networking-aci]]), desktops that keep code inside the data centre ([[vdi-horizon]]) and backups ([[netbackup-backup]]). In 2018 I also took the Certified Ethical Hacker course and exam. The course makes one thing clear: **an attacker needs only one forgotten door.** For years this was mostly a stolen password. In Verizon's 2026 study, exploited weaknesses came first for the first time, with [31% of breaches](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds). Both lead to the same place: once inside, the attacker looks for an administrator's account.

*Two deep dives follow: [[segmentation-in-practice|segmentation without stopping the company]] and [[security-incident-48-hours|the first 48 hours of an attack]].*

## Follow one attack

```mermaid
flowchart LR
  A[Stolen password] --> B[Log in to VPN] --> C[Look around<br/>the network] --> D[Find an admin's<br/>session on a server] --> E[Domain admin] --> F[Delete backups] --> G[Encrypt everything]
```

No step needs genius. Each succeeds because something trusted something else without asking. Now place one control at each step:

| Step | What stops it |
|---|---|
| Stolen password | Multi-factor sign-in that can't be phished: passkeys or security keys |
| VPN | Access to one application, from a healthy device, not to a network |
| Looking around | Segmentation: a user's laptop can't reach a server's management port |
| Admin session on a server | Tiers: domain administrators never sign in to ordinary servers |
| Domain admin | Rights granted for an hour, with approval, and recorded |
| Backups deleted | Copies that no administrator can delete before a date |
| Encryption | A restore that was practised |

That table *is* zero trust. NIST's [SP 800-207](https://doi.org/10.6028/NIST.SP.800-207) says it formally: no trust because of network location, access per session, decided by policy from identity, device and context. The [CISA maturity model](https://www.cisa.gov/zero-trust-maturity-model) arranges the work in five pillars: identity, devices, networks, applications and workloads, and data.

You don't need every control to be perfect. An attacker needs the whole chain, and you need to break it **once**, then notice.

## The three places to start

**1. Administrator accounts.** Few people, large effect. Separate accounts for administration, used from separate clean workstations, in tiers:

| Tier | Contains | Its administrators may sign in to |
|---|---|---|
| 0 | Domain controllers, certificate authority, **backup and virtualisation management** | Tier 0 only |
| 1 | Servers and applications | Tier 1 only |
| 2 | User devices | Tier 2 only |

The bold part is often missed. Whoever controls vCenter can copy a domain controller's disk and read every password hash in it. The hypervisor and the backup server are as sensitive as the directory itself ([[ad-operations-security]]).

**2. Management networks.** Hypervisor consoles, storage controllers, iLO and switch management shouldn't be reachable from an office desk. It is an afternoon of firewall rules and one of the best returns in security.

**3. Backups that survive an administrator.** The pattern 3-2-1-1-0: three copies, two kinds of media, one elsewhere, **one that can't be changed**, zero errors when restoring ([[netbackup-operations]]).

## Segmentation without stopping the company

*Typical practice.* The usual failure is to write rules first and discover the applications afterwards. Reverse it:

1. **Observe** traffic for several weeks, including a month-end.
2. **Group** by application, not by address.
3. **Write** rules, and run them in *log only* mode.
4. **Enforce** one application at a time, beginning with one whose owner is patient.
5. **Keep** a documented way to open a rule quickly at night, with automatic expiry.

## Patching by real risk

There are far more vulnerabilities than time. CISA keeps a list of those **known to be exploited**. Let it set the order:

| Situation | Target |
|---|---|
| Exploited now, reachable from the internet | Within days |
| Exploited now, internal | Within two weeks |
| Severe, no known exploitation | Next monthly round |
| The rest | Normal cycle |

*Example targets; agree your own.* Report the **age of the oldest open critical item**. An average of "96% patched" hides the server that everyone is afraid of.

## Does it work?

Products can be bought, but the property has to be tested. Five questions for a quarterly hour:

1. From a normal laptop, can I open the hypervisor's login page?
2. How many people have permanent domain administrator rights?
3. If the backup administrator's account were stolen, could every copy be deleted?
4. How long until someone notices a new administrator account?
5. When did we last restore the directory itself?

::: remember Identity, path, privilege, copy
Check **who**, limit the **path**, lend **privilege** for a short time, and keep a **copy** nobody can destroy.
:::

```flashcards
Zero trust in one sentence? | Network location gives no trust; every access is decided from identity, device and context.
Five CISA pillars? | Identity, devices, networks, applications and workloads, data.
Why is vCenter a tier 0 system? | It can copy a domain controller's disk, with every password hash.
First step of segmentation? | Observe real traffic, including month-end.
What does the second "1" in 3-2-1-1-0 mean? | One copy that is immutable or offline.
Better patch measure than percentage? | Age of the oldest open critical vulnerability.
```

## References

- Verizon (May 2026), on the *2026 Data Breach Investigations Report*: [verizon.com](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds)
- NIST SP 800-207 (2020), *Zero Trust Architecture*: [doi.org](https://doi.org/10.6028/NIST.SP.800-207)
- CISA, *Zero Trust Maturity Model* 2.0: [cisa.gov](https://www.cisa.gov/zero-trust-maturity-model)
- CISA, *Known Exploited Vulnerabilities Catalog*: [cisa.gov](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
- Microsoft, *Enterprise access model*: [learn.microsoft.com](https://learn.microsoft.com/en-us/security/privileged-access-workstations/privileged-access-access-model)
