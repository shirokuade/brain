---
title: Linux deep dive 2: SELinux, hardening, patching and major-version upgrades
group: infra
summary: Keeping a RHEL estate secure and current. SELinux modes, contexts and troubleshooting without turning it off, firewalld, SSH and sudo hardening, CIS benchmarks with OpenSCAP, a patching process with Satellite or Ansible and live kernel patching, in-place upgrades with Leapp, and the RHEL lifecycle.
order: 10.2
tags: linux, rhel, selinux, enforcing, context, restorecon, semanage, audit2allow, firewalld, ssh hardening, sudo, cis benchmark, openscap, patching, dnf, satellite, ansible, kpatch, leapp, in-place upgrade, lifecycle, cve
links: linux-rhel, linux-boot-storage, linux-database-tuning, zero-trust-security, itil-incident-problem-change, nis2-dora-compliance, terraform-iac
---

*Part 2 of the [[linux-rhel|Linux chapter]]. Previous: [[linux-boot-storage|boot and storage]]. Next: [[linux-database-tuning|tuning for databases]].*

Unpatched and misconfigured servers are where most intrusions start. Regulations such as NIS2 make patch and vulnerability management an auditable obligation ([[nis2-dora-compliance]]). This page is typical practice for a RHEL estate, using Red Hat documentation.

## 1. SELinux: understand it, don't disable it

SELinux is **mandatory access control**: even a root-owned process can only touch what its **type** is allowed to. If a web server is compromised, SELinux confines it to web content.

```bash
getenforce                         # Enforcing / Permissive / Disabled
ls -Z /var/www/html                # file contexts, e.g. httpd_sys_content_t
ps -eZ | grep httpd                # process domain, e.g. httpd_t
```

**Troubleshooting a denial (the right way):**

```bash
ausearch -m AVC -ts recent              # what was denied
sealert -a /var/log/audit/audit.log     # human explanation and suggested fix
# common fixes, in order of preference:
restorecon -Rv /srv/app                 # wrong label after copying/moving files
semanage fcontext -a -t httpd_sys_content_t "/srv/app(/.*)?" && restorecon -Rv /srv/app
setsebool -P httpd_can_network_connect on   # a documented boolean exists for the need
semanage port -a -t http_port_t -p tcp 8081 # service on a non-standard port
# last resort: a local policy module, after reviewing exactly what it allows
audit2allow -a -M myapp && semodule -i myapp.pp
```

Most denials are **mislabelled files** (copied with `mv` from a home directory) or **non-standard ports**, not policy bugs. Use **permissive mode for one domain** (`semanage permissive -a httpd_t`) to debug instead of disabling SELinux for the whole server.

## 2. Baseline hardening

| Area | Practice |
|---|---|
| **SSH** | Key-based login, `PermitRootLogin no`, restrict `AllowGroups`, MFA or bastion for admins |
| **sudo** | Named admin accounts in a group, commands logged; no shared root password use |
| **firewalld** | Default-deny zones; open only needed services (`firewall-cmd --add-service=https --permanent`) |
| **Services** | Disable what isn't needed (`systemctl list-unit-files --state=enabled`) |
| **Logging** | auditd rules for privileged commands; ship logs to the SIEM |
| **Identity** | Join to central identity (IdM/FreeIPA or AD via SSSD) instead of local accounts |
| **Crypto** | System-wide crypto policies (`update-crypto-policies --set DEFAULT` or `FUTURE`) |

Measure it against a benchmark: **CIS Benchmarks** or the DISA STIG, scanned and remediated with **OpenSCAP** (`oscap xccdf eval --profile cis ...`) or Ansible roles. Build the baseline into the golden image or provisioning code so every new server starts compliant ([[terraform-iac]]).

## 3. A patching process that survives audits

```mermaid
flowchart LR
  A[Advisories<br/>RHSA, CVE scores] --> T[Test ring<br/>dev/test servers]
  T --> P1[Ring 1<br/>non-critical prod]
  P1 --> P2[Ring 2<br/>critical prod in<br/>maintenance windows]
  P2 --> R[Report<br/>compliance %, exceptions]
```

- **Content control**: Red Hat **Satellite** content views (or curated repositories) freeze a tested set of packages, so ring 2 gets exactly what ring 1 tested.
- **Automation**: Ansible or Satellite remote execution for `dnf update`, with pre-checks (disk space, cluster state) and post-checks (services, application health).
- **Risk-based priority**: critical, internet-exposed and actively exploited vulnerabilities first (e.g. the CISA Known Exploited Vulnerabilities catalogue), with SLA targets per severity.
- **Live kernel patching** (`kpatch`) applies critical kernel fixes without reboot, buying time until the next window.
- **Change management**: standard changes for routine patching, normal changes for risky ones ([[itil-incident-problem-change]]).

```bash
dnf updateinfo list --security          # pending security advisories
dnf update --security -y                # only security fixes
dnf needs-restarting -r                 # does this host need a reboot?
```

## 4. Major-version upgrades and lifecycle

RHEL major releases have a **10-year** lifecycle (Full Support about 5 years, then Maintenance Support), with **Extended Life-cycle Support** available after. RHEL 7 reached the end of Maintenance Support in June 2024; RHEL 8 and 9 are current, and RHEL 10 was released in 2025.

**Leapp** performs in-place upgrades one major version at a time (7→8→9):

```bash
leapp preupgrade        # report of inhibitors: unsupported drivers, packages, config
leapp upgrade           # then reboot into the upgrade environment
```

Practice: fix every inhibitor in the pre-upgrade report, take a VM snapshot or backup, test on a clone first, and prefer **rebuild and migrate** for servers with heavy customisation; in-place is fastest for many simple servers.

::: remember SELinux fix order: "Label, Boolean, Port, Module"
Most problems are **labels** (`restorecon`), then a **boolean**, then a **port** definition. A custom **module** is last.
:::

```flashcards
SELinux mode for debugging one service? | Per-domain permissive: semanage permissive -a <domain>.
Most common SELinux denial cause? | Wrong file labels after moving/copying files.
Fix labels? | restorecon -Rv <path> (with semanage fcontext for permanent rules).
Tool to scan against CIS benchmarks? | OpenSCAP (oscap).
List pending security updates? | dnf updateinfo list --security.
Check if a reboot is needed? | dnf needs-restarting -r.
Kernel fixes without reboot? | kpatch (live patching).
Tool for in-place RHEL major upgrades? | Leapp.
RHEL lifecycle length? | 10 years (plus optional extended support).
```

## References

- Red Hat, *RHEL 9: Using SELinux*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/using_selinux/index)
- Red Hat, *RHEL 9: Security hardening*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/security_hardening/index)
- Red Hat, *Upgrading from RHEL 8 to RHEL 9* (Leapp): [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/upgrading_from_rhel_8_to_rhel_9/index)
- Red Hat, *Red Hat Enterprise Linux Life Cycle*: [access.redhat.com](https://access.redhat.com/support/policy/updates/errata)
- Center for Internet Security, *CIS Benchmarks*: [cisecurity.org](https://www.cisecurity.org/cis-benchmarks)
- CISA, *Known Exploited Vulnerabilities Catalog*: [cisa.gov](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
