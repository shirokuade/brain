---
title: SPARC deep dive 3: M12-2S hardware, physical partitions and XSCF
group: erp
summary: The hardware layer under the LDoms. SPARC64 XII and building blocks, physical partitions (PPARs), the XSCF service processor and its commands, CPU core activation, dynamic reconfiguration, and the RAS features that justified big UNIX for ERP.
order: 2.3
tags: sparc m12, m12-2s, sparc64 xii, fujitsu, building block, crossbar, ppar, physical partition, xscf, service processor, cpu activation, dynamic reconfiguration, ras
links: oracle-sparc-solaris, sparc-ldoms, solaris-zfs-zones, sparc-to-x86-migration, hpe-blade-fujitsu, oracle-licensing, capacity-planning, procurement-vendor-management
---

*Part 3 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Previous: [[solaris-zfs-zones|Solaris administration]]. Next: [[sparc-to-x86-migration|leaving SPARC]].*

The **SPARC M12-2S** was one of the platforms I specified for the SAP ERP data centres. This page covers what an architect and a platform team need to know about the box itself: how it scales, how it is partitioned at the hardware level, and how it is operated through its service processor.

## 1. The machine

The SPARC M12 family was announced by Fujitsu in 2017 and sold by both Fujitsu and Oracle. The **SPARC64 XII** processor has **12 cores with 8 hardware threads per core**. Fujitsu marketed features such as "Software on Chip" (instructions that accelerate database operations like decimal arithmetic and compression).

The **M12-2S** is a **building block** (BB) with up to two processors. Building blocks connect through a high-speed **crossbar** into a single system: small configurations can be cabled directly, and larger ones use **crossbar boxes**, up to **16 building blocks (32 processors, 384 cores)** in one system. The smaller **M12-2** is a fixed 2-socket server without the building-block interconnect.

```mermaid
flowchart LR
  subgraph SYS["One M12-2S system"]
    BB0[BB#00<br/>2 CPUs + memory + PCIe] --- XB[Crossbar]
    BB1[BB#01] --- XB
    BB2[BB#02] --- XB
    BB3[BB#03] --- XB
  end
  XB --> P0[PPAR#0 = BB#00 + BB#01<br/>production]
  XB --> P1[PPAR#1 = BB#02<br/>quality / test]
  XB --> P2[PPAR#2 = BB#03<br/>spare capacity]
```

## 2. Physical partitions (PPARs)

A **PPAR** is a group of one or more building blocks that runs as an independent server: its own firmware instance, hypervisor, and set of LDoms. PPARs are **electrically isolated**: a hardware fault in one doesn't affect another. Architects use them to:

- separate **production from non-production** on the same frame,
- give a very large database a single scale-up system (many BBs in one PPAR),
- keep a **spare building block** that can be added to a PPAR for growth or moved when one fails.

The hierarchy is: **system → PPAR (hardware) → LDoms (firmware) → zones (OS)**, the "P-L-Z" stack on the [[oracle-sparc-solaris|chapter hub]].

## 3. XSCF: the service processor

Every M12 has an **XSCF** (eXtended System Control Facility), Fujitsu's always-on management controller, comparable to HPE iLO but with more responsibility: it owns PPAR configuration, power, firmware updates, fault management and the consoles. In a multi-BB system one XSCF is master and others are standby.

Typical commands an operator uses at the XSCF shell (illustrative):

```text
XSCF> showhardconf                 # inventory of building blocks, CPUs, memory, PCIe
XSCF> showboards -a                # which BBs belong to which PPAR, and their state
XSCF> showpparstatus -a            # running / powered off for each PPAR
XSCF> setpcl -p 0 -a 0=00-0 1=01-0 # map building blocks into PPAR 0's configuration list
XSCF> addboard -c assign -p 0 01-0 # assign BB#01 to PPAR 0
XSCF> poweron -p 0                 # power on PPAR 0
XSCF> console -p 0                 # attach to the control domain console of PPAR 0
XSCF> showlogs error               # hardware error log
XSCF> fmdump                       # fault management history
XSCF> showcodactivation            # installed CPU core activation keys
```

::: remember XSCF is the box's brain stem
If the XSCF network is down or its configuration is lost, you can't power on, reconfigure or console into the machine. Back up the XSCF configuration (`dumpconfig`) and treat XSCF network access like domain-controller access: separate management network, named admin accounts, logged.
:::

## 4. Paying for cores: CPU activation

M12 systems are sold with **CPU Activation**: you buy the hardware, then purchase activation keys for the number of **cores** you want to use, and add more later without changing hardware. For procurement ([[procurement-vendor-management]]) this changes the conversation:

- Buy the chassis and building blocks for **five-year peak**, but activate cores for **year-one demand**.
- Oracle Database licences follow the cores **enabled for the domains running Oracle** (hard partitioning, [[oracle-licensing]]), so activation and domain layout together determine licence cost.
- Keep spare activations planned in the budget for month-end or project peaks.

## 5. RAS: why big UNIX held on in ERP

**RAS** means reliability, availability and serviceability. The SPARC M-class sold on features x86 servers of the time often lacked or did differently:

| Feature | Benefit |
|---|---|
| Memory and cache error correction, with automatic degradation of failing components | A failing DIMM or core is isolated instead of crashing the system |
| Redundant, hot-swappable power, fans and XSCF | Maintenance without downtime |
| **Dynamic reconfiguration** of building blocks and PCIe cards | Add or replace capacity in a running PPAR (with planning) |
| Electrically isolated PPARs | A fault in test never touches production |
| Long, stable firmware and OS support | Fewer forced migrations for ERP |

The counter-argument, which won in most of the market: two-socket x86 servers became powerful enough, cheap enough and redundant enough **in clusters** (RAC, VMware HA, Kubernetes) that scale-up RAS mattered less. That debate is the heart of [[sparc-to-x86-migration]].

## 6. Sizing a SPARC platform for SAP (typical practice)

1. Start from **SAPS** (SAP Application Performance Standard) requirements from SAP sizing (Quick Sizer or measured workload), split into database and application tiers ([[sap-infrastructure]]).
2. Map SAPS to cores using **SAP-certified benchmark** results for the platform.
3. Add headroom for growth and month-end peaks; decide how much is **activated** on day one.
4. Lay out PPARs and LDoms so that **production and DR** have the same shape (so DR performance is predictable).
5. Check Oracle licence impact of every layout option before ordering.

::: gap Interview the copy of me
- How many M12-2S building blocks did we buy for the primary and DR sites, and how were PPARs split?
- Did we use CPU activation to stage capacity?
- Any hardware fault where RAS kept SAP running (a degraded DIMM or CPU)?
:::

```flashcards
Cores and threads in SPARC64 XII? | 12 cores, 8 threads per core.
Maximum M12-2S building blocks in one system? | 16 (32 CPUs).
What is a PPAR? | A physical partition: building blocks running as an independent, electrically isolated server.
What is XSCF? | The M12's service processor: power, PPAR config, consoles, firmware, faults.
Command to see which BBs belong to which PPAR? | showboards -a.
What is CPU Activation? | Buying the right to use cores via keys, added without changing hardware.
Hierarchy from hardware to OS? | System → PPAR → LDom → zone.
```

## References

- Fujitsu, *SPARC Servers* (M12 product information and manuals, including the XSCF Reference Manual and System Operation and Administration Guide): [fujitsu.com](https://www.fujitsu.com/global/products/computing/servers/unix/sparc/)
- Oracle, *Oracle VM Server for SPARC documentation*: [docs.oracle.com](https://docs.oracle.com/en/virtualization/oracle-vm-server-sparc/)
- SAP, *Benchmarks* (SAPS and certified results): [sap.com](https://www.sap.com/about/benchmark.html)
- Oracle, *Partitioning Policy*: [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
