---
title: Red Hat Enterprise Linux in production
group: infra
summary: Chapter hub and quick recall. The RHEL skills behind ITSM and application servers: systemd, LVM, SELinux, patching, kernel tuning for databases, and the bridge to containers.
order: 10
tags: linux, rhel, red hat, systemd, lvm, selinux, dnf, kernel tuning, hugepages, cgroups, containers
links: linux-boot-storage, linux-security-patching, linux-database-tuning, era-infra-engineer, project-itsm-private-cloud, oracle-sparc-solaris, kubernetes, ai-platform-architecture
---

I administered production **Red Hat Enterprise Linux** from 2014 and **commissioned the RHEL servers** that host the application and database tiers of the [[project-itsm-private-cloud|BMC ITSM platform]]. Linux is also the base of everything in my AI stack ([[ai-platform-architecture]]).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[linux-boot-storage|Boot, systemd, storage, multipath]] | Boot chain, unit files, LVM online growth, XFS, dm-multipath, rescue |
| 2 | [[linux-security-patching|SELinux, hardening, patching]] | SELinux troubleshooting, CIS/OpenSCAP, Satellite rings, kpatch, Leapp, lifecycle |
| 3 | [[linux-database-tuning|Tuning Linux for databases]] | Preinstall RPM, HugePages arithmetic, THP, limits, tuned, ASM devices, checklist |

## The essentials, grouped

| Area | Know these |
|---|---|
| **Services** | `systemctl status/start/enable`, unit files, `journalctl -u` |
| **Packages & patching** | `dnf`/`yum`, repositories via Satellite, `dnf updateinfo` for security errata, kernel updates need reboot (or kpatch) |
| **Storage** | LVM: physical volume → volume group → logical volume; `xfs_growfs` to extend online; multipath for SAN |
| **Security** | SELinux modes (enforcing/permissive), `audit2why`; firewalld; SSH keys; sudo |
| **Performance** | `top`/`htop`, `vmstat`, `iostat`, `sar`, `free`; load average vs CPU count; `tuned` profiles |
| **Networking** | `ip a`, `ss -tulpn`, `nmcli`, DNS in `/etc/resolv.conf` |

## Tuning for databases (typical practice)

- **HugePages** for Oracle SGA (and disable Transparent HugePages, as Oracle recommends).
- Kernel parameters (`shmmax`, `shmall`, semaphores, file handles) per the Oracle install guide, or the `oracle-database-preinstall` package.
- `ulimit` for the database user; I/O scheduler appropriate for SAN/flash.

## From Linux to containers

```mermaid
flowchart LR
  K[Linux kernel] --> NS[Namespaces<br/>isolation: pid, net, mount]
  K --> CG[cgroups<br/>limits: CPU, memory]
  NS --> C[Container]
  CG --> C
  C --> P[Kubernetes pod<br/>requests & limits]
  P --> OOM[Memory limit exceeded<br/>→ OOMKilled]
```

A container is just a Linux process with **namespaces** (what it can see) and **cgroups** (what it can use). Memory limits in Kubernetes are cgroup limits; exceeding them triggers the OOM killer, which is exactly the problem my [[vera-paper|VERA research]] tackles.

::: remember Containers in four words
**Namespaces hide, cgroups limit.**
:::

```flashcards
Extend an XFS filesystem online? | Extend the LV (lvextend), then xfs_growfs.
SELinux mode that logs but doesn't block? | Permissive.
Oracle advice on Transparent HugePages? | Disable THP; use standard HugePages for the SGA.
What enforces a container memory limit? | The cgroup memory controller; exceeding it invokes the OOM killer.
```

## References

- Red Hat Enterprise Linux documentation: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/)
- Linux kernel documentation, cgroup v2: [docs.kernel.org](https://docs.kernel.org/admin-guide/cgroup-v2.html)
