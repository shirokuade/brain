---
title: Linux deep dive 3: tuning Linux for Oracle and other databases
group: infra
summary: Preparing and tuning Linux for a database tier. The Oracle preinstall package, HugePages with the sizing arithmetic and why Transparent HugePages are disabled, kernel parameters and limits, tuned profiles, I/O schedulers, device persistence for ASM, NUMA, and a pre-go-live checklist, with interview answers.
order: 10.3
tags: linux, oracle linux, rhel, oracle database, preinstall rpm, hugepages, transparent hugepages, sga, shmmax, sysctl, limits.conf, tuned, io scheduler, udev, asm, asmlib, afd, numa, swappiness, database tuning
links: linux-rhel, linux-boot-storage, linux-security-patching, linux-performance, oracle-database-rac, rac-operations, sparc-to-x86-migration, sql-server-internals
---

*Part 3 of the [[linux-rhel|Linux chapter]]. Previous: [[linux-security-patching|security and patching]].*

The ERP world I worked in ran Oracle Database on SPARC/Solaris and engineered systems ([[oracle-sparc-solaris]]); migrations often move it to x86 Linux ([[sparc-to-x86-migration]]). Either way, the database is only as fast and stable as the OS beneath it. This page is the Linux preparation practitioners follow, using Oracle's and Red Hat's documentation.

## 1. Start with the preinstall package

On Oracle Linux (and available for RHEL), the **`oracle-database-preinstall-<version>`** RPM creates the `oracle` user and groups, installs required packages, and sets kernel parameters and limits to Oracle's recommended values:

```bash
dnf install -y oracle-database-preinstall-19c
cat /etc/sysctl.d/99-oracle-database-preinstall-19c-sysctl.conf
cat /etc/security/limits.d/oracle-database-preinstall-19c.conf
```

Then adjust only what your sizing needs, documented, rather than copying settings from blog posts.

## 2. HugePages: the setting that matters most

The SGA (Oracle's shared memory) is mapped by every database process. With normal **4 KB pages**, a 100 GB SGA needs about 26 million page-table entries **per process**; hundreds of processes multiply that into gigabytes of page tables and heavy TLB misses. **HugePages (2 MB)** cut this by 512×, and HugePages memory is locked (never swapped).

**Sizing arithmetic:**

```text
SGA target = 96 GB → 96 × 1024 / 2 = 49,152 HugePages, plus a small margin
vm.nr_hugepages = 49,500
```

```bash
grep Huge /proc/meminfo          # HugePages_Total, HugePages_Free, Hugepagesize
# database parameter so the instance fails to start rather than silently using 4 KB pages
ALTER SYSTEM SET use_large_pages = ONLY SCOPE = SPFILE;
```

Oracle's script `hugepages_settings.sh` (MOS note) calculates the value from running instances. Leave enough normal memory for PGA, OS and other processes: HugePages reserved but unused are wasted.

**Disable Transparent HugePages (THP)** for database servers: Oracle (and many other databases) recommend it because THP's background compaction can cause latency spikes and memory issues. Set `transparent_hugepage=never` on the kernel command line.

## 3. Kernel parameters and limits (what they mean)

| Setting | Purpose |
|---|---|
| `kernel.shmmax`, `kernel.shmall` | Maximum shared memory segment and total shared memory |
| `kernel.sem` | Semaphores used by Oracle processes |
| `fs.file-max`, `fs.aio-max-nr` | Open files and asynchronous I/O requests |
| `net.ipv4.ip_local_port_range`, `net.core.rmem_*/wmem_*` | Client connections and network buffers (interconnect for RAC) |
| `vm.swappiness` (low, e.g. 1–10) | Prefer keeping process memory over cache |
| limits: `nofile`, `nproc`, `memlock`, `stack` | Per-user limits for the oracle user; `memlock` must cover HugePages |

## 4. tuned, I/O and NUMA

- **tuned** profiles apply coherent sets of settings: `throughput-performance` or a database profile (`tuned-adm profile throughput-performance`); disable CPU power-saving states where latency matters.
- **I/O scheduler**: for SSD/NVMe and SAN LUNs, `none` or `mq-deadline` is typical; the storage array does the reordering.
- **NUMA**: on multi-socket servers, check `numactl --hardware`; large SGAs span nodes. Keep the BIOS default (NUMA on) unless Oracle support advises otherwise, and watch for remote-memory latency in AWR reports.

## 5. Device persistence for ASM

Oracle ASM needs disk devices that keep their names and permissions across reboots. Two options remain current on Linux: **ASMLib v3**, which Oracle recommends for kernel 5.14 and later because it can also filter out non-Oracle writes, or **udev rules** matching the multipath WWID ([[linux-boot-storage]]). The older **ASM Filter Driver (ASMFD)** stopped filtering at kernel 5.14 and is desupported from Oracle AI Database 26ai, so plan a migration if `asmcmd lsdsk` shows paths starting with `AFD:`. A udev example:

```text
# /etc/udev/rules.d/99-oracle-asm.rules (illustrative)
KERNEL=="dm-*", ENV{DM_UUID}=="mpath-3600a0980...", SYMLINK+="oracleasm/data01", OWNER="grid", GROUP="asmadmin", MODE="0660"
```

## 6. Pre-go-live checklist (typical practice)

- [ ] Preinstall RPM applied; deviations documented
- [ ] HugePages sized to SGA, `use_large_pages=ONLY`, THP disabled
- [ ] Multipath tested by failing paths; ASM devices persistent
- [ ] Time synchronisation (chrony) consistent across RAC nodes ([[rac-operations]])
- [ ] Network: separate interconnect, MTU consistent end to end (jumbo frames if used)
- [ ] OS and database patch levels at the certified combination (Oracle certification matrix)
- [ ] Baseline performance captured (AWR, `sar`) before go-live for later comparison ([[linux-performance]])

## 7. Interview questions, with answers

**"Why HugePages for Oracle?"** Fewer page-table entries and TLB misses for a large SGA shared by many processes, and memory locked from swap. Size from the SGA, set `use_large_pages=ONLY`, and disable Transparent HugePages.

**"A database server became slow after an OS upgrade."** Check whether HugePages are still in use (`HugePages_Free` near total means the SGA isn't using them), whether THP was re-enabled, the tuned profile, the I/O scheduler, and multipath paths. Compare with the pre-upgrade baseline.

**"Linux or Solaris for Oracle?"** Both are certified. Solaris on SPARC offers deep integration (ZFS, LDoms, DTrace) and Oracle licensing advantages with hard partitioning; x86 Linux offers lower hardware cost, wider skills and cloud portability. The decision is a TCO and licensing analysis, which is why migrations need the licensing check first ([[oracle-licensing]]).

```flashcards
Package that prepares Linux for Oracle? | oracle-database-preinstall-<version> RPM.
HugePage size on x86? | 2 MB.
HugePages for a 96 GB SGA? | ≈49,152 (96×1024/2) plus a margin.
Parameter to force HugePages use? | use_large_pages=ONLY.
Transparent HugePages for databases? | Disable (transparent_hugepage=never).
Limit that must cover HugePages? | memlock.
Which ASM device method does Oracle recommend on kernel 5.14+? | ASMLib v3; ASM Filter Driver is desupported from 26ai.
I/O scheduler for SAN/NVMe? | none or mq-deadline.
```

## References

- Oracle, *Database Installation Guide 19c for Linux* (preinstall RPM, kernel parameters): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/ladbi/index.html)
- Oracle, *Database Administrator's Reference for Linux and UNIX: Configuring HugePages*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/unxar/administering-oracle-database-on-linux.html)
- Oracle, *Configuring Storage for Oracle ASM (26ai)*, including the ASMFD desupport notice: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/ladbi/configuring-storage-for-oracle-automatic-storage-management.html)
- Red Hat, *RHEL 9: Monitoring and managing system status and performance* (tuned, schedulers, NUMA): [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/9/html/monitoring_and_managing_system_status_and_performance/index)
- Linux kernel, *HugeTLB Pages* and *Transparent Hugepage Support*: [docs.kernel.org](https://docs.kernel.org/admin-guide/mm/hugetlbpage.html)
