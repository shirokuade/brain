---
title: Red Hat Enterprise Linux in production
group: infra
summary: Chapter hub. What makes Enterprise Linux an enterprise product, the first five minutes on a sick server, the traps with memory and disk, which release to choose with dates, and how a container is only a process.
order: 10
tags: linux, rhel, red hat, systemd, lvm, selinux, dnf, kernel tuning, hugepages, cgroups, containers
links: linux-server-year, linux-boot-storage, linux-security-patching, linux-database-tuning, era-infra-engineer, project-itsm-private-cloud, oracle-sparc-solaris, kubernetes, ai-platform-architecture
---

I administered production **Red Hat Enterprise Linux**, and in the $2.4M service-request project we commissioned the **RHEL servers** that carried application and database ([[project-itsm-private-cloud]]). The AI stack I work on now stands on Linux as well ([[ai-platform-architecture]]).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[linux-boot-storage|Boot, systemd, storage, multipath]] | From firmware to login, unit files, growing disks online, rescue |
| 2 | [[linux-security-patching|SELinux, hardening, patching]] | Reading denials, baselines, patch rings, upgrades |
| 3 | [[linux-database-tuning|Tuning Linux for databases]] | HugePages arithmetic, limits, disks for Oracle |
| 4 | [[linux-server-year|150 servers through one year]] | Releases, access, certificates, timers, four faults |
| Also | [[linux-performance|Performance method]] | From symptom to cause |

## What you pay for

The kernel is free. The subscription buys **time and certainty**. Fixes are moved back into the version you already run, so security improves while behaviour stays the same. This is why a RHEL kernel looks old and isn't: version `4.18.0-553` contains years of later fixes. A scanner that reads only the version number will report holes that were closed long ago. Check the advisory, not the number:

```bash
rpm -q --changelog kernel | grep CVE-2026-        # is this fix in my package?
dnf updateinfo list --security                    # what is missing
```

Vendors such as Oracle and SAP certify against these stable releases, which often decides the choice.

## Which release?

| Release | Full support ends | Maintenance ends | Advice |
|---|---|---|---|
| **RHEL 7** | August 2019 | June 2024 | Migrate; treat what remains as a risk with an owner |
| **RHEL 8** | May 2024 | May 2029 | Fine to run; not for new systems |
| **RHEL 9** | May 2027 | May 2032 | Widely certified, safe default |
| **RHEL 10** | May 2030 | May 2035 | New systems, once your vendors support it |

Confirm on [Red Hat's life-cycle page](https://access.redhat.com/support/policy/updates/errata) before you put a date in a contract. In April 2026 Red Hat also announced an option for a [14-year life cycle](https://redhat.com/en/about/press-releases/red-hat-enhances-enterprise-stability-red-hat-enterprise-linux-extended-life-cycle-premium), which matters for industrial systems.

## The first five minutes on a sick server

```bash
uptime                       # load, and did it restart?
dmesg -T | tail -30          # disk errors, killed processes
free -m                      # look at "available", not "free"
df -h ; df -i                # space, and inodes
systemctl --failed
journalctl -p err --since "1 hour ago"
vmstat 1 5                   # r: waiting for CPU, b: waiting for disk, si/so: swapping
ss -s                        # connections
```

Read before you act. **Restarting destroys the evidence.** If you must restart to save the service, copy the output first.

Four classic misunderstandings:

- **"Memory is full."** Linux uses free memory as a file cache and gives it back on request. `available` is the honest number.
- **"Load is 40, the processor is overloaded."** On Linux, load also counts processes waiting for disk. Load 40 with an idle processor means a storage problem.
- **"The disk is full, but I deleted the file."** A program still holds it open. `lsof +L1` finds it, and restarting that program frees the space.
- **"The disk isn't full, but writing fails."** Millions of tiny files used up the inodes. `df -i` shows it.

## Permission denied, although permissions are right

That is usually **SELinux**, which checks not only who you are but what *kind* of program touches what kind of file. Switching it off is the popular answer and the wrong one. In most cases a file has the wrong label because it was moved, not copied:

```bash
ausearch -m avc -ts recent          # what was denied
restorecon -Rv /var/www/html        # give files their proper labels
```

More in [[linux-security-patching]].

## From process to container

```mermaid
flowchart LR
  P[A normal process] --> N[Namespaces<br/>limit what it sees]
  N --> G[Cgroups<br/>limit what it uses]
  G --> C[We call it<br/>a container]
  C --> K[Kubernetes sets<br/>the limits]
  K --> O[Above the memory<br/>limit: killed]
```

There is no container object in the kernel. There is a process with a restricted view and a budget. When memory passes the limit, the kernel kills it, with no warning and no chance to save. Choosing that limit well is the problem behind my research ([[vera-paper]], [[kubernetes-memory-internals]]).

::: remember Look, copy, then touch
**Look** at load, memory, disk and log. **Copy** what you saw. Only **then touch** anything.
:::



```flashcards
Why does a RHEL kernel version look old? | Red Hat moves fixes back into a stable version.
Which column of free tells the truth? | available.
Load is high and the processor idle: what does it mean? | Processes are waiting for disk.
Space isn't released after deleting a file? | A process still holds it open; find it with lsof +L1.
Usual cause of an SELinux denial after moving files? | Wrong labels; restorecon repairs them.
What is a container for the kernel? | A process with namespaces and cgroup limits.
```

## References

- Red Hat, *RHEL Life Cycle*: [access.redhat.com](https://access.redhat.com/support/policy/updates/errata)
- Red Hat, *RHEL documentation*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/)
- Linux kernel, *Control Group v2*: [docs.kernel.org](https://docs.kernel.org/admin-guide/cgroup-v2.html)
- Gregg, B. (2017), *Linux Load Averages: Solving the Mystery*: [brendangregg.com](https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html)
