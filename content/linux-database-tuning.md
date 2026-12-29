---
title: Linux deep dive 3: tuning Linux for Oracle and other databases
group: infra
summary: Preparing Linux for a large database: why HugePages save gigabytes with the arithmetic shown, the changed advice on Transparent HugePages, disks for ASM, a checklist, and questions with answers.
order: 10.3
tags: linux, oracle linux, rhel, oracle database, preinstall rpm, hugepages, transparent hugepages, sga, shmmax, sysctl, limits.conf, tuned, io scheduler, udev, asm, asmlib, afd, numa, swappiness, database tuning
links: linux-server-year, linux-rhel, linux-boot-storage, linux-security-patching, linux-performance, oracle-database-rac, rac-operations, sparc-to-x86-migration, sql-server-internals
---

*Part 3 of the [[linux-rhel|Linux chapter]]. Previous: [[linux-security-patching|security and patching]]. Next: [[linux-server-year|a server year]].*

The Oracle databases of my ERP years stood on SPARC and Solaris ([[oracle-sparc-solaris]]). When such systems move, they usually move to Linux on x86 ([[sparc-to-x86-migration]]). This page is what I would check there. It comes from Oracle's and Red Hat's documents.



## 1. Begin with the package

```bash
dnf install -y oracle-database-preinstall-19c
```

It creates users and groups, and sets kernel values and limits as Oracle recommends. After that, change only what your size requires, and write down why. Copied settings from old blog posts are one of the main sources of strange behaviour: they were right for a different kernel.

## 2. HugePages, with the arithmetic

A process finds its memory through a table. Each entry describes one page and takes 8 bytes. Normally a page has 4 KB. Oracle's shared memory (SGA) is used by *all* its processes, and each has **its own table**.

For an SGA of 96 GB:

| | Pages of 4 KB | HugePages of 2 MB |
|---|---|---|
| Entries per process | 25.2 million | 49,152 |
| Table per process | **192 MB** | 384 KB |
| 500 processes that touch everything | **about 94 GB** | about 188 MB |

The tables could become as large as the database memory itself. The real effect is smaller, because not every process touches everything, but servers that become slow at 400 users and recover at 200 often have exactly this problem.

HugePages have a second advantage: they are never moved to disk.

**Setting them:**

```bash
# 96 GB / 2 MB = 49,152. A little more:
echo "vm.nr_hugepages = 49300" > /etc/sysctl.d/98-hugepages.conf
sysctl --system          # after a long uptime, memory is fragmented: better restart
grep Huge /proc/meminfo
```

```sql
ALTER SYSTEM SET use_large_pages = ONLY SCOPE = SPFILE;
```

With `ONLY`, the database refuses to start if the pages are missing. That seems strict, and it is the right choice. Otherwise it starts with normal pages, and you find out at month-end. The default outside Exadata is `TRUE`: use what is there, silently.

Three traps:

- `memlock` for the user `oracle` must be larger than the SGA.
- Automatic Memory Management (`MEMORY_TARGET`) does not work with them. Use `SGA_TARGET` and `PGA_AGGREGATE_TARGET`.
- Reserved pages belong to the database alone. If you reserve 200 GB for an SGA of 96 GB, 104 GB are lost to everybody.

### The similar name, and new advice

**Transparent HugePages** are another function: the kernel combines pages on its own, in the background. For years the rule was to switch it off for databases, because this caused sudden pauses.

**The advice has changed.** For Oracle Linux with the kernel **UEK7 or later**, Oracle now recommends `madvise`: the kernel does it only where a program asks for it. For older kernels, the recommendation is still to disable it.

```bash
cat /sys/kernel/mm/transparent_hugepage/enabled
always [madvise] never
```

`always` is wrong for a database in both cases. For Red Hat's own kernel, check the installation guide of your database version. Many interviewers still expect "disable it". Give both parts of the answer.

::: remember Huge by order, not by surprise
**HugePages** that you order are good. Pages that the kernel makes huge **by surprise** cause pauses. `madvise` means: only on request.
:::

## 3. The other settings, briefly

| Setting | Meaning |
|---|---|
| `kernel.shmmax`, `shmall` | How much shared memory is allowed. Must be larger than the SGA |
| `fs.aio-max-nr` | Simultaneous disk requests. Too small with many databases on one server |
| `vm.swappiness` | Low: prefer giving up cache to moving programs to disk |
| `nofile`, `nproc` | Open files and processes for the user `oracle` |
| `tuned-adm profile` | A set of settings for a purpose, such as `throughput-performance` |
| I/O scheduler | `none` or `mq-deadline`. The storage system sorts requests by itself |

**NUMA.** A server with two processors has two halves of memory. Reaching the other half takes longer. `numactl --hardware` shows them. A virtual machine with more processors than one half has should know about it ([[vsphere-internals]]).

## 4. Disks for ASM

Oracle ASM needs disks with a fixed name and the correct owner after each restart. `/dev/sdc` can be `/dev/sdf` tomorrow.

| Method | State |
|---|---|
| **udev rules** by WWID | Works everywhere, only text files |
| **ASMLib v3** | Recommended by Oracle for kernels from 5.14, can also reject writes that do not come from Oracle |
| **ASM Filter Driver** | Does not filter from kernel 5.14 on, and is desupported with 26ai. Plan to leave it |

```text
# /etc/udev/rules.d/99-oracle-asm.rules
KERNEL=="dm-*", ENV{DM_UUID}=="mpath-3600a0980...", SYMLINK+="oracleasm/data01", OWNER="grid", GROUP="asmadmin", MODE="0660"
```

The dangerous moment is not the installation. It is two years later, when somebody sees an "empty" disk without a file system and formats it. An ASM disk looks empty to Linux. Clear names, a list and the filter protect you.

## 5. Before going live

- [ ] Preinstall package, deviations written down
- [ ] HugePages: `HugePages_Free` is small while the database runs, `use_large_pages=ONLY`
- [ ] Transparent HugePages as recommended for *this* kernel
- [ ] Paths tested by switching one off ([[linux-boot-storage]])
- [ ] Clocks synchronised with `chrony` on all nodes ([[rac-operations]])
- [ ] Versions of system and database certified together
- [ ] A baseline: AWR and `sar` from a normal day and a month-end
- [ ] Restarted once, and everything came up by itself

## 6. Questions, with answers

**"Why HugePages?"**
*Short:* fewer table entries for a large shared memory, and no swapping. *Full:* give the numbers: 192 MB of table per process with 96 GB, against 384 KB. *Next question:* how do you check it? `HugePages_Free` close to `HugePages_Total` on a running database means that it does not use them.

**"The database is slow since the upgrade of Linux."**
*Short:* compare with the baseline before changing anything. *Full:* are HugePages still in use? Did Transparent HugePages return to `always`? Is the same `tuned` profile active? Are all paths there? Did execution plans change? *Trap:* the last one. If the database was restarted, its cache is empty and plans are new. It may not be Linux at all.

**"How much memory for the SGA on a server with 256 GB?"**
There is no fixed rule. An example: 128 GB for SGA in HugePages, 48 GB for the working memory of processes, 16 GB for the system, and 64 GB in reserve. Then measure with the advice views, and look at the *peak* of working memory at month-end.

```flashcards
Size of a page table entry? | 8 bytes.
HugePages needed for an SGA of 96 GB? | 49,152, plus a small margin.
What does use_large_pages=ONLY do? | The database refuses to start without enough HugePages.
Oracle's current advice for Transparent HugePages on UEK7 and later? | madvise. For older kernels: disable.
Which memory feature does not work with HugePages? | Automatic Memory Management (MEMORY_TARGET).
How do you see that a running database does not use HugePages? | HugePages_Free is close to HugePages_Total.
Why is an ASM disk in danger from administrators? | It looks empty to Linux, so somebody may format it.
```

## References

- Oracle, *Setting Transparent HugePages on UEK kernels* (19c): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/cwlin/setting-thp-uek.html)
- Oracle, *Setting Transparent HugePages to madvise*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/23/cwlin/disabling-transparent-hugepages.html)
- Oracle, *USE_LARGE_PAGES*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/refrn/USE_LARGE_PAGES.html)
- Oracle, *Configuring storage for Oracle ASM* (26ai): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/ladbi/configuring-storage-for-oracle-automatic-storage-management.html)
- Linux kernel, *HugeTLB pages*: [docs.kernel.org](https://docs.kernel.org/admin-guide/mm/hugetlbpage.html)
