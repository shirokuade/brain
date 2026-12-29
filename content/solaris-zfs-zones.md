---
title: SPARC deep dive 2: Solaris administration (ZFS, zones, boot environments, SMF, DTrace)
group: erp
summary: The Solaris tools that a platform team uses every day: ZFS with settings for Oracle, zones, patching with a way back, services that repair themselves, and questions to a running system. With commands and their reasons.
order: 2.2
tags: solaris, zfs, zpool, arc, zil, recordsize, logbias, zones, kernel zones, beadm, boot environment, sru, ips, pkg, smf, svcadm, dtrace
links: oracle-sparc-solaris, sparc-ldoms, sparc-m12-xscf, sparc-to-x86-migration, linux-performance, linux-rhel, storage-fundamentals, oracle-database-rac
---

*Part 2 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Previous: [[sparc-ldoms|logical domains]]. Next: [[sparc-m12-xscf|the M12-2S machine]].*

The estate that I oversaw included about 80 Solaris servers. Solaris is a well-ordered system: a few strong tools which fit together. If you come from Linux, read this page as a translation.

::: gap Interview the copy of me
- Did our SAP and Oracle hosts use ZFS or UFS/ASM on NetApp LUNs? Any ZFS tuning stories?
- Were SAP application servers in zones or in separate LDoms?
- What was our Solaris patching cadence, and did we ever roll back with beadm?
:::

## 1. ZFS: disks become one pool

Other systems have disks, then volumes, then file systems, each with its own size. ZFS has a **pool**. All file systems share its free space.

Two principles carry it:

- **Each block has a checksum,** kept apart from the block. If a disk returns wrong data silently, ZFS notices. With a mirror, it repairs the block.
- **Never overwrite.** New data goes to a new place, and then a pointer moves. So the disk is always consistent, and a snapshot costs nothing at first. (NetApp works on the same principle: [[ontap-internals]].)

### For an Oracle database

Following Oracle's guidance for Solaris 11.1 and later:

```bash
# Data files: small random reads. Block size equal to the database block
zpool create dbpool mirror c0t1d0 c0t2d0 mirror c0t3d0 c0t4d0
zfs create -o recordsize=8k -o logbias=throughput dbpool/data

# Redo: its own pool, with a separate small log device
zpool create redopool c0t5d0s1 log c0t5d0s0
zfs create -o recordsize=1m -o logbias=latency redopool/redo

# Archived logs: large, sequential, compress well
zpool create archivepool c0t6d0
zfs create -o compression=on -o recordsize=1m archivepool/archive
```

| Setting | Reason |
|---|---|
| `recordsize=8k` for data | With 128 KB records, changing 8 KB means reading and writing 128: **16 times** the work |
| `logbias=latency` for redo | A commit is waiting |
| `logbias=throughput` for data | Nobody waits for the single write |
| Separate pool for redo | Reports do not disturb commits |
| Mirrors, not RAID-Z | Better for many small random reads |

Set `recordsize` **before** creating the files. It applies to new files only.

**Memory.** ZFS uses free memory as a cache (ARC), and a database does the same with its own. Two caches for the same data waste memory. On Solaris 11.4, `user_reserve_hint_pct` reserves a percentage for applications, and replaces the older `zfs_arc_max`. A server with 256 GB and a database memory of 154 GB would reserve about 60%. Increase it only in a maintenance window, as Oracle advises.

**Free space.** Oracle's tuning guide says to keep pools below 90%. Many teams set the alarm at 80%, because ordering takes time.

**On an array.** If a NetApp system provides the disks, the array has the redundancy. ZFS on a single disk still *detects* damage but cannot repair it.

## 2. Zones: containers since 2005

A zone has its own processes, users, addresses and file systems, and shares the kernel with its host. A **kernel zone** has its own kernel.

```bash
zonecfg -z app1 'create; set zonepath=/zones/app1; set autoboot=true;
  add capped-cpu; set ncpus=8; end;
  add capped-memory; set physical=64g; end'
zoneadm -z app1 install && zoneadm -z app1 boot
zlogin app1
zoneadm list -cv
```

| | Zone | Kernel zone | Logical domain |
|---|---|---|---|
| Kernel | Shared | Own | Own |
| Patched separately | No | Yes | Yes |
| Good for | Many equal services | Different versions | Databases, strict separation |

**Compared with Docker:** a zone is a small *server* that lives for years. A container is a *package* that is replaced at each release. The technology is related, but the habit is different. If you explain this difference, you show that you understand both ([[kubernetes]]).

## 3. Patching with a way back

`pkg update` does not change the running system. It makes a clone of the system disk, patches the clone, and marks it for the next start.

```bash
pkg update --be-name patched-2026-q4 --accept
beadm list                       # the old and the new system
init 6                           # restart into the new one

# If something is wrong:
beadm activate <old name> && init 6
```

::: remember Clone, patch, boot, keep
**Clone** the system, **patch** the clone, **boot** it, and **keep** the old one. The way back takes one restart and not one night.
:::

Two limits. Only the *system* returns, and not application data on other pools. And if an application changed its data to a new format in the meantime, the old version may not read it. For databases, therefore, separate the days for patching the system and the database.

**Order for a critical system:** test system, recovery site, production. Wait some days between them ([[data-guard-operations]]).

## 4. Services that repair themselves

The **Service Management Facility** knows the services and their dependencies. If a process dies, SMF starts it again. If this fails repeatedly, it stops trying and marks the service as `maintenance`.

```bash
svcs -xv                               # what is broken, why, and where is the log?
svcadm restart system/name-service/cache
svcadm clear svc:/application/myapp:default    # after repairing the cause
```

`svcs -xv` with no output is the nicest sight in Solaris. **Do not use `clear` before you have read the log.** Otherwise the service fails again, and the first message is buried under new ones.

## 5. DTrace: ask a running system

You can ask questions to a production system, without restarting and nearly without cost:

```bash
# Who makes the most system calls?
dtrace -n 'syscall:::entry { @[execname] = count(); }'

# Which program reads or writes which file?
dtrace -n 'io:::start { @[execname, args[2]->fi_pathname] = sum(args[0]->b_bcount); }'

# How long do disk operations take?
dtrace -n 'io:::start { t[arg0] = timestamp; }
  io:::done /t[arg0]/ { @ = quantize(timestamp - t[arg0]); t[arg0] = 0; }'
```

The third is worth learning by heart. It shows a *distribution* and not an average. "On average 2 ms" can mean that 99 of 100 operations take 0.5 ms and one takes 150. Users feel that one. On Linux, `bpftrace` and `biolatency` do the same ([[linux-performance]]).

## 6. The daily five minutes

```bash
zpool status -x        # "all pools are healthy"
fmadm faulty           # hardware that reports errors
svcs -xv               # broken services
zpool list             # space
beadm list             # is there still an old system to return to?
```

## Translation for Linux people

| Solaris | Linux |
|---|---|
| `svcs`, `svcadm` | `systemctl` |
| `pkg` | `dnf`, `apt` |
| `prstat` | `top` |
| `dladm`, `ipadm` | `ip`, `nmcli` |
| `zoneadm` | `podman`, `machinectl` |
| `truss` | `strace` |
| `fmadm faulty` | `rasdaemon`, `mcelog` |

```flashcards
What does ZFS keep for each block to detect damage? | A checksum, stored apart from the block.
8 KB changes with 128 KB records: how much more work? | 16 times.
Recommended recordsize for redo from Solaris 11.1? | 1 MB, in a separate pool with logbias=latency.
Which setting limits the ZFS cache on Solaris 11.4? | user_reserve_hint_pct.
What does pkg update change in the running system? | Nothing. It patches a clone for the next start.
What does a return to the old boot environment not undo? | Changes in application data on other pools.
Why look at a distribution and not an average latency? | A few very slow operations disappear in the average, but users feel them.
```

## References

- Oracle, *Tuning ZFS for an Oracle database*: [docs.oracle.com](https://docs.oracle.com/cd/E36784_01/html/E36845/chapterzfs-db2.html)
- Oracle, *Pool creation practices for an Oracle database* (Solaris 11.4): [docs.oracle.com](https://docs.oracle.com/en/operating-systems/solaris/oracle-solaris/11.4/manage-zfs/pool-creation-practices-oracle-database.html)
- Oracle, *user_reserve_hint_pct*: [docs.oracle.com](https://docs.oracle.com/en/operating-systems/solaris/oracle-solaris/11.4/tuning/user_reserve_hint_pct-zfs-parameter.html)
- Cantrill, B., Shapiro, M., Leventhal, A. (2004), *Dynamic Instrumentation of Production Systems*, USENIX ATC: [usenix.org](https://www.usenix.org/conference/2004-usenix-annual-technical-conference/dynamic-instrumentation-production-systems)
- Price, D., Tucker, A. (2004), *Solaris Zones*, LISA: [usenix.org](https://www.usenix.org/conference/lisa-04/solaris-zones-operating-system-support-consolidating-commercial-workloads)
