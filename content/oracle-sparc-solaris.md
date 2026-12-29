---
title: Oracle SPARC servers and Solaris (incl. SPARC M12-2S)
group: erp
summary: Chapter hub and quick recall. The UNIX platform under the SAP ERP: SPARC M12-2S building blocks, physical partitions, LDoms, Solaris zones, ZFS, and how to explain them to an x86 world.
order: 2
tags: sparc, solaris, m12-2s, fujitsu, sparc64 xii, ppar, ldoms, oracle vm server for sparc, zones, zfs, unix
links: sparc-ldoms, solaris-zfs-zones, sparc-m12-xscf, sparc-to-x86-migration, project-erp-migration, oracle-supercluster, oracle-licensing, oracle-database-rac, sap-infrastructure, hpe-blade-fujitsu, linux-rhel
---

The SAP ERP platform I designed ran on **Oracle SPARC servers with Solaris**, including the **SPARC M12-2S**, and the estate counted about **80 Oracle Solaris servers**, several of them mission-critical ([[project-erp-migration]]).

## This chapter

This page is the quick-recall summary. The deep dives:

| Part | What you'll learn |
|---|---|
| 1. [[sparc-ldoms|Oracle VM Server for SPARC (LDoms)]] | Firmware hypervisor, domain roles, a worked `ldm` build, redundant service domains, live migration, licensing |
| 2. [[solaris-zfs-zones|Solaris administration]] | ZFS tuned for Oracle, zones and kernel zones, boot environments and SRUs, SMF, DTrace |
| 3. [[sparc-m12-xscf|M12-2S hardware, PPARs and XSCF]] | Building blocks, physical partitions, XSCF commands, CPU activation, RAS, SAP sizing |
| 4. [[sparc-to-x86-migration|Leaving SPARC]] | Endianness, Data Pump vs XTTS vs GoldenGate vs SAP heterogeneous system copy, choosing a target |

Related: [[oracle-supercluster]] (SPARC engineered system), [[oracle-data-guard]] (the DR layer on top).

## SPARC M12-2S: the building-block server

The **SPARC M12** family (2017) was developed and built by **Fujitsu** and sold by both Fujitsu and Oracle. It uses the **SPARC64 XII** processor (12 cores, 8 threads per core). The **M12-2S** is a 2-socket "building block": several chassis can be connected through crossbar boxes into one larger system, up to **16 building blocks (32 CPUs)**.

```mermaid
flowchart TB
  subgraph SYS[SPARC M12-2S system: up to 16 building blocks]
    BB1[BB#00<br/>2× SPARC64 XII] --- XB[Crossbar boxes]
    BB2[BB#01] --- XB
    BB3[BB#02] --- XB
    BB4[BB#03] --- XB
  end
  SYS --> PP1[PPAR 0: physical partition<br/>electrically isolated]
  SYS --> PP2[PPAR 1]
  PP1 --> LD1[LDom: control domain]
  PP1 --> LD2[LDom: SAP DB]
  PP1 --> LD3[LDom: SAP app]
  LD3 --> Z1[Solaris zone] & Z2[Solaris zone]
```

## Three layers of partitioning

| Layer | Technology | Isolation | Typical use |
|---|---|---|---|
| **Physical partition (PPAR)** | Hardware partitioning across building blocks | Electrical/fault isolation | Separate PRD from non-PRD on one frame |
| **Logical domain (LDom)** | **Oracle VM Server for SPARC**, firmware hypervisor | Own Solaris kernel per domain, dedicated CPUs/memory | DB and app tiers as separate "servers" |
| **Zone** | **Solaris Zones** (OS-level virtualisation, like containers) | Shared kernel, isolated processes | Many app instances inside one domain |

Zones were containers before Docker: Solaris 10 introduced them in 2005. That makes a good bridge sentence for cloud-native interviews.

::: remember Partitioning: "P-L-Z = Power, Logic, Zone"
**PPAR** splits the hardware, **LDom** splits the firmware, **Zone** splits the OS.
:::

## Solaris features worth knowing

- **ZFS**: pooled storage, copy-on-write, checksums, snapshots and clones.
- **SMF** (Service Management Facility): Solaris's service manager (like systemd).
- **DTrace**: dynamic tracing of kernel and applications (eBPF's ancestor in spirit).
- **IPS** packages and **boot environments**: patch a clone of the OS, reboot into it, roll back if needed.

## Why SPARC for SAP and Oracle?

High single-system scale and RAS (reliability, availability, serviceability) features, long-standing SAP certification, and Oracle licensing that recognises hard partitioning on LDoms and PPARs ([[oracle-licensing]]). The industry trend is the other way now: S/4HANA needs HANA on x86/Power ([[sap-infrastructure]]), and Oracle's own SPARC roadmap has slowed (Oracle committed to supporting Solaris 11 into the 2030s). Knowing both worlds is a strength in migration projects.

::: gap Interview the copy of me
- Which models where: M12-2S for which tier? T-series for apps? SuperCluster for which DBs?
- How many PPARs/LDoms per system, and why that layout?
- One Solaris problem I debugged (ZFS, LDom memory, a patch that went wrong?).
:::

```flashcards
Who built the SPARC M12? | Fujitsu (sold by both Fujitsu and Oracle).
CPU in the M12? | SPARC64 XII: 12 cores, 8 threads per core.
Max M12-2S building blocks in one system? | 16 (32 CPUs).
LDoms' official name? | Oracle VM Server for SPARC.
Solaris zones vs LDoms? | Zones share one kernel (OS-level); LDoms each run their own kernel on the firmware hypervisor.
```

## References

- Fujitsu SPARC M12 product documentation: [fujitsu.com SPARC](https://www.fujitsu.com/global/products/computing/servers/unix/sparc/)
- Oracle VM Server for SPARC documentation: [docs.oracle.com](https://docs.oracle.com/en/virtualization/oracle-vm-server-sparc/)
- Oracle Solaris 11.4 documentation: [docs.oracle.com](https://docs.oracle.com/en/operating-systems/solaris/oracle-solaris/11.4/)
- Price, D. & Tucker, A. (2004). *Solaris Zones: Operating System Support for Consolidating Commercial Workloads.* USENIX LISA '04. [usenix.org](https://www.usenix.org/conference/lisa-04/solaris-zones-operating-system-support-consolidating-commercial-workloads)
