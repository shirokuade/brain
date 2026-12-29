---
title: SPARC deep dive 3: M12-2S hardware, physical partitions and XSCF
group: erp
summary: The machine under the ERP: building blocks that join into one server, electrically separate partitions, the controller that rules them, paying by the core, and an honest look at why such machines were bought and why they are disappearing.
order: 2.3
tags: sparc m12, m12-2s, sparc64 xii, fujitsu, building block, crossbar, ppar, physical partition, xscf, service processor, cpu activation, dynamic reconfiguration, ras
links: oracle-sparc-solaris, sparc-ldoms, solaris-zfs-zones, sparc-to-x86-migration, hpe-blade-fujitsu, oracle-licensing, capacity-planning, procurement-vendor-management
---

*Part 3 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Previous: [[solaris-zfs-zones|Solaris administration]]. Next: [[sparc-to-x86-migration|leaving SPARC]].*

The **SPARC M12-2S** is one of the platforms I worked with. This page describes the machine itself. An architect needs this level for three reasons: what can fail together, what can grow, and what must be paid for.

::: gap Interview the copy of me
- How many M12-2S building blocks did we buy for the primary and DR sites, and how were PPARs split?
- Did we use CPU activation to stage capacity?
- Any hardware fault where RAS kept SAP running (a degraded DIMM or CPU)?
:::

## 1. Building blocks

Fujitsu and Oracle introduced the SPARC M12 in 2017. Its processor, **SPARC64 XII**, has 12 cores with 8 threads each.

| Model | Idea |
|---|---|
| **M12-1** | Small, one processor |
| **M12-2** | Two processors, does not join with others |
| **M12-2S** | A **block** with one or two processors that joins with others into one large server |

The architecture reaches 16 blocks with 32 processors and 384 cores. The current Oracle data sheet offers up to **4 blocks, 8 processors and 96 cores**. Use the data sheet for a purchase and the architecture for an exam.

Blocks are joined by fast cables. Memory in another block is reachable, but further away. The operating system therefore tries to keep a program and its memory together. A database that spreads over four blocks does not run four times as fast as on one. This is the same effect as NUMA on x86 servers ([[vsphere-internals]]).

## 2. Partitions: separate by electricity

A **physical partition (PPAR)** consists of one or more blocks and behaves like a server of its own.

```mermaid
flowchart LR
  subgraph S[One system with 4 blocks]
    B0[Block 0] --- B1[Block 1]
    B2[Block 2]
    B3[Block 3]
  end
  B1 --> P0[PPAR 0<br/>production]
  B2 --> P1[PPAR 1<br/>test]
  B3 --> P2[Reserve]
```

| Question | Answer |
|---|---|
| Does a hardware fault cross the border? | No, partitions are electrically separate |
| Can a block move to another partition? | Yes, with planning |
| What do they still share? | The room, the power supply of the rack, and *the people who administer the system* |

The last row is a real risk. One wrong command at the controller concerns all partitions. Production and recovery therefore belong in **different machines at different sites**, and never in two partitions of one.

The complete order is: system → physical partition → logical domain → zone. Each step shares more and separates less ([[sparc-ldoms]]).

## 3. XSCF: the controller

Each block has a small computer that is always on, the **XSCF**. It controls power, partitions, firmware, error reports and consoles. In a joined system, one of them leads and the others stand ready. It resembles iLO on HPE servers, with more power ([[hpe-blade-fujitsu]]).

Commands for looking, which change nothing:

```text
XSCF> showhardconf            what is installed?
XSCF> showstatus              which parts report a problem?
XSCF> showboards -a           which block belongs to which partition?
XSCF> showpparstatus -a       which partitions are running?
XSCF> showpcl -a              how are partitions configured?
XSCF> showlogs error          what has failed?
XSCF> showcod                 how many cores are activated?
XSCF> version -c xcp          firmware
```

Partitions are changed with `setpcl` and `addboard`, started with `poweron -p <number>`, and a console is opened with `console -p <number>`. Look up the exact form in Fujitsu's manual for your firmware before you change anything. I do not reproduce those commands from memory, and nobody should.

::: remember Whoever controls the XSCF controls the ERP
Use a separate management network, personal accounts and a central log. Save its configuration (`dumpconfig`) after every change, outside the machine. Without it, a repair after a disaster begins with guessing.
:::

## 4. Buy the machine, activate the cores

You buy the processors, and **activation keys** decide how many cores may work. More can be activated later without installing anything.

An invented plan for one system with 48 physical cores:

| Year | Activated | Database cores | Licences at factor 0.5 |
|---|---|---|---|
| 1 | 24 | 16 | 8 |
| 3 | 32 | 20 | 10 |
| 5 | 40 | 28 | 14 |

(The factor must be checked in Oracle's current table for the processor in question.)

Without this plan, a company often licenses the final size on the first day. If one database licence costs $47,500 at list price, then 6 licences bought three years later instead of today defer **$285,000**, and save 22% support on it for each of those years. For the purchase contract, agree the *future price of activation* now. Afterwards, there is only one seller ([[procurement-vendor-management]], [[oracle-licensing]]).

## 5. Why such machines were bought

**Reliability inside one box.** Memory errors are corrected, failing parts are switched off, power supplies and fans can be replaced during operation. The aim is that the *machine* does not fail.

**The other school** accepts that machines fail, and lets several cheap ones replace each other: RAC, VMware HA, Kubernetes.

| | Strong machine | Many machines |
|---|---|---|
| Hardware fault | Often unnoticed | Restart elsewhere |
| Application | Need not know about it | Must tolerate it |
| Patching the system | Interrupts, unless there is a second node | One after another |
| Price and skills | High, rare | Lower, common |

The second school won most of the market, for economic reasons more than for technical ones. Applications such as a classic ERP, with one large database, stayed longest in the first. Both approaches need a second site: the best machine in the world does not survive a flood.

## 6. Sizing, in the right order

1. Business load in SAPS, from measurements ([[sap-infrastructure]]).
2. Cores, from *certified benchmark results* for exactly this processor.
3. Growth and month-end reserve.
4. Partitions and domains: which parts must not fail together?
5. The same shape at the recovery site, or a signed document about what will be slower there.
6. **Licences for each variant, before anything is ordered.** This step often changes step 2.

```flashcards
What does the "S" model do that the M12-2 cannot? | It joins with other blocks into one larger server.
Largest M12-2S in the current Oracle data sheet? | 4 blocks, 8 processors, 96 cores.
What separates two physical partitions? | Electricity: a hardware fault stays in one of them.
Why not put production and recovery in two partitions of one machine? | They share the room, the rack and the administrators.
What is the XSCF? | The always-on controller for power, partitions, firmware and consoles.
What should be negotiated when buying a machine with core activation? | The future price of activating more cores.
Which sizing step often changes the hardware choice? | The licence calculation.
```

## References

- Oracle, *Fujitsu SPARC M12-2S data sheet*: [oracle.com](https://oracle.com/a/ocom/docs/servers/fujitsu-sparc-servers/fujitsu-m12s-ds-3629110.pdf)
- Oracle, *Fujitsu SPARC M12 FAQ*: [oracle.com](https://oracle.com/a/ocom/docs/fujitsu-m12-faq-3662238.pdf)
- Fujitsu, *SPARC M12-2S System Operation and Administration Guide* and *Domain Configuration Guide* (manuals C120-E679 and C120-E680). In December 2026 the online address leads only to the Fujitsu home page, so ask your support contact for the PDF.
- SAP, *Benchmark results*: [sap.com](https://www.sap.com/about/benchmark.html)
