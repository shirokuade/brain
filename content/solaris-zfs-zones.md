---
title: SPARC deep dive 2: Solaris administration (ZFS, zones, boot environments, SMF, DTrace)
group: erp
summary: The Solaris 11 toolkit a platform team uses every day, explained with commands. ZFS pools and datasets tuned for Oracle, zones and kernel zones, safe patching with boot environments and SRUs, SMF services, and DTrace one-liners for performance problems.
order: 2.2
tags: solaris, zfs, zpool, arc, zil, recordsize, logbias, zones, kernel zones, beadm, boot environment, sru, ips, pkg, smf, svcadm, dtrace
links: oracle-sparc-solaris, sparc-ldoms, sparc-m12-xscf, sparc-to-x86-migration, linux-performance, linux-rhel, storage-fundamentals, oracle-database-rac
---

*Part 2 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Previous: [[sparc-ldoms|LDoms]]. Next: [[sparc-m12-xscf|M12 hardware, PPARs and XSCF]].*

With about 80 Solaris servers in the estate I worked on, Solaris administration was a team discipline, not a curiosity. Most of these tools have Linux descendants (ZFS on Linux, containers, systemd, eBPF), which makes them a good bridge in interviews: *"I ran this ten years before it was called cloud-native."*

## 1. ZFS: storage without volume managers

ZFS merges the volume manager and file system. You give it disks; it builds a **pool**; you create **datasets** (file systems or volumes) that share the pool's space. Every block is **checksummed**, and writes are **copy-on-write**: new data goes to new blocks and the pointer flips atomically, so the on-disk state is always consistent and snapshots are nearly free.

```bash
zpool create oradata mirror c0t1d0 c0t2d0 mirror c0t3d0 c0t4d0   # striped mirrors
zfs create -o recordsize=8k  -o logbias=throughput oradata/data   # data files
zfs create -o recordsize=128k -o logbias=latency   oraredo/redo   # redo, separate pool
zfs set compression=lz4 oradata/archive
zfs snapshot oradata/data@before_patch
zfs clone oradata/data@before_patch oradata/data_test              # instant writable copy
zpool status -x ; zpool iostat -v 5
```

### Tuning ZFS for Oracle (typical practice from Oracle's guidance)

| Setting | Why |
|---|---|
| `recordsize` = database block size (often 8 KB) for data files | Avoids read-modify-write of large records for small random I/O |
| Separate pool (or at least dataset) for **redo** with `logbias=latency` | Redo writes are small, sequential and latency-critical |
| `logbias=throughput` on data files | Data-file writes bypass the intent log and go straight to the pool |
| Fast **separate log device** (SLOG) if many synchronous writes | The ZFS intent log (ZIL) absorbs synchronous writes on low-latency media |
| Limit the **ARC** (ZFS read cache in RAM) on database servers | Otherwise ZFS and the Oracle SGA compete for memory. Solaris 11.2+ uses `user_reserve_hint_pct` instead of the old `zfs_arc_max` |
| Keep pools **below about 80% full** | Copy-on-write needs free space; performance degrades as pools fill |

When the storage is a NetApp or other array LUN, the array already provides RAID, so many teams build ZFS pools on single LUNs and rely on the array for redundancy (losing ZFS self-healing, keeping checksums for detection).

## 2. Zones: containers since 2005

A **non-global zone** is an isolated Solaris environment sharing the kernel of the **global zone**: its own processes, users, network stack and file systems, with resource caps. Solaris 11.2 added **kernel zones**, which run their own kernel (closer to a lightweight VM) and can be live-migrated.

```bash
zonecfg -z sapapp1 'create; set zonepath=/zones/sapapp1; set autoboot=true;
  add capped-cpu; set ncpus=8; end; add capped-memory; set physical=64g; end'
zoneadm -z sapapp1 install
zoneadm -z sapapp1 boot
zlogin sapapp1
zoneadm list -cv

# Kernel zone
zonecfg -z kz1 create -t SYSsolaris-kz
```

| | Non-global zone | Kernel zone | LDom |
|---|---|---|---|
| Kernel | Shared with global zone | Own kernel | Own kernel |
| Overhead | Lowest | Low | Low (firmware) |
| Patch independently | No (follows global zone) | Yes | Yes |
| Oracle licensing | Capped zones can count as hard partitions under Oracle's policy | Per Oracle policy | Hard partition (whole cores) |

Solaris 11 also offers **immutable zones** (read-only root file system), a security pattern now familiar from container images.

## 3. Patching safely: IPS, SRUs and boot environments

Solaris 11 patches arrive as **Support Repository Updates (SRUs)** through the IPS package system. The key safety net is the **boot environment (BE)**: `pkg update` clones the root ZFS dataset, patches the clone, and makes it the default for the next boot. The running system is untouched until you reboot.

```bash
pkg update --be-name s11.4-sru81 --accept     # patch into a new BE
beadm list                                     # see old and new BEs
init 6                                         # reboot into the new BE
# Problem after patching? Roll back in one command:
beadm activate s11.4-sru80 && init 6
```

::: remember Patch the clone, boot the clone, keep the original
Boot environments turn OS patching from "hope" into "reboot to roll back". This is the same idea as immutable images and blue/green deployment.
:::

For SAP systems the order is: test SRU in non-production BEs, check SAP and Oracle support notes for the release, patch DR first, run a DR test, then patch production in its window.

## 4. SMF: services that restart themselves

The **Service Management Facility** manages services with dependencies and automatic restart (systemd took many of the same ideas).

```bash
svcs -xv                      # what is broken and why
svcadm enable  network/ssh
svcadm restart system/name-service/cache
svcadm clear   svc:/application/sapstart:default   # clear maintenance state after fixing
svccfg -s sapstart listprop   # inspect configuration
```

## 5. DTrace: ask the kernel questions

DTrace instruments the live kernel and applications with no restart and negligible overhead when not in use. A few one-liners every Solaris admin keeps handy:

```bash
dtrace -n 'syscall:::entry { @[execname] = count(); }'                     # who makes system calls
dtrace -n 'io:::start { @[execname, args[2]->fi_pathname] = sum(args[0]->b_bcount); }'  # who does I/O to which file
dtrace -n 'profile-997 /arg1/ { @[execname, ustack(5)] = count(); }'       # where user CPU goes
```

Linux's **eBPF** tools (bpftrace, BCC) took much of their design from DTrace; Brendan Gregg wrote the best-known toolkits for both ([[linux-performance]]).

## 6. Day-two checklist (typical practice)

- `zpool status -x` and FMA fault reports (`fmadm faulty`) daily, alerting on anything not healthy.
- `svcs -xv` empty on every host.
- SRU level and BE list tracked per host; at least one previous BE kept.
- Explorer / support data collected regularly for Oracle Support cases.
- Capacity: pool usage under 80%, ARC behaviour reviewed on database hosts.

::: gap Interview the copy of me
- Did our SAP and Oracle hosts use ZFS or UFS/ASM on NetApp LUNs? Any ZFS tuning stories?
- Were SAP application servers in zones or in separate LDoms?
- What was our Solaris patching cadence, and did we ever roll back with beadm?
:::

```flashcards
What makes ZFS snapshots nearly free? | Copy-on-write: old blocks are simply kept.
ZFS recordsize for Oracle data files? | Match the database block size (often 8 KB).
What is the ARC? | ZFS's in-memory read cache; limit it on database servers.
Zone vs kernel zone? | A zone shares the global kernel; a kernel zone runs its own kernel.
What does pkg update create in Solaris 11? | A new boot environment with the patches applied.
Command to roll back to the previous OS image? | beadm activate <old-BE> then reboot.
Command to list broken services? | svcs -xv.
Linux descendant of DTrace? | eBPF (bpftrace, BCC).
```

## References

- Oracle Solaris 11.4 documentation library (*Managing ZFS File Systems*, *Creating and Using Oracle Solaris Zones*, *Creating and Using Oracle Solaris Kernel Zones*, *Creating and Administering Oracle Solaris Boot Environments*, *Managing System Services*): [docs.oracle.com](https://docs.oracle.com/en/operating-systems/solaris/oracle-solaris/11.4/)
- Bonwick, J. et al. (2003). *The Zettabyte File System.* Proceedings of the 2nd USENIX Conference on File and Storage Technologies (FAST), work-in-progress paper.
- Cantrill, B., Shapiro, M., Leventhal, A. (2004). *Dynamic Instrumentation of Production Systems.* USENIX Annual Technical Conference. [usenix.org](https://www.usenix.org/conference/2004-usenix-annual-technical-conference/dynamic-instrumentation-production-systems)
- Price, D. & Tucker, A. (2004). *Solaris Zones.* USENIX LISA '04. [usenix.org](https://www.usenix.org/conference/lisa-04/solaris-zones-operating-system-support-consolidating-commercial-workloads)
