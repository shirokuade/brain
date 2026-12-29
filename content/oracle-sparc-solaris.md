---
title: Oracle SPARC servers and Solaris (incl. SPARC M12-2S)
group: erp
summary: The UNIX platform under the ERP. The M12-2S in plain words, three ways to divide one machine and when to use each, the Solaris ideas that later appeared in Linux, and how long the platform will live.
order: 2
tags: sparc, solaris, m12-2s, fujitsu, sparc64 xii, ppar, ldoms, oracle vm server for sparc, zones, zfs, unix
links: sparc-ldoms, solaris-zfs-zones, sparc-m12-xscf, sparc-to-x86-migration, project-erp-migration, oracle-supercluster, oracle-licensing, oracle-database-rac, sap-infrastructure, hpe-blade-fujitsu, linux-rhel
---

SPARC with Solaris looks like a foreign country to people who grew up with Linux on Intel. Most of it is familiar under other names: containers, snapshots, a service manager, a hypervisor. Several of those ideas were in production on Solaris first.

I designed SAP ERP sites on **Oracle SPARC servers with Solaris** ([[project-erp-migration]]), and the estate that I oversaw included about **80 Solaris servers**. The hardware I worked with includes the **SPARC M12-2S** and Oracle SuperCluster ([[oracle-supercluster]]).

::: gap Interview the copy of me
- Which models where: M12-2S for which tier? T-series for apps? SuperCluster for which DBs?
- How many PPARs/LDoms per system, and why that layout?
- One Solaris problem I debugged (ZFS, LDom memory, a patch that went wrong?).
:::

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[sparc-ldoms|Logical domains]] | Domain roles, a worked build, redundancy, licensing |
| 2 | [[solaris-zfs-zones|Solaris administration]] | ZFS for databases, zones, boot environments, tracing |
| 3 | [[sparc-m12-xscf|The M12-2S machine]] | Building blocks, partitions, service processor, paying per core |
| 4 | [[sparc-to-x86-migration|Leaving SPARC]] | Byte order, migration methods, choosing a target |

## The machine

Fujitsu developed the **SPARC M12** and introduced it in 2017 together with Oracle. Its processor, the **SPARC64 XII**, has 12 cores with 8 threads each, at up to 4.25 GHz.

The **M12-2S** is a *building block* with one or two processors. Several blocks connect into one large server. The design scales to 16 blocks and 32 processors with crossbar units, while the current Oracle data sheet lists configurations of up to 4 blocks, 8 processors and 96 cores.

Growing by blocks has a practical advantage: you add capacity to a running platform instead of replacing it. Cores can also be activated one at a time, so you pay for them when you need them.

## Three ways to divide one machine

```mermaid
flowchart TB
  M[SPARC M12-2S system] --> P1[PPAR 0<br/>production]
  M --> P2[PPAR 1<br/>test and development]
  P1 --> L1[Logical domain<br/>database]
  P1 --> L2[Logical domain<br/>applications]
  L2 --> Z1[Zone<br/>app server 1]
  L2 --> Z2[Zone<br/>app server 2]
```

| | Physical partition (PPAR) | Logical domain (LDom) | Zone |
|---|---|---|---|
| Divides | The hardware | The firmware | The operating system |
| Own Solaris kernel | Yes | Yes | No, shared (kernel zones have their own) |
| Hardware fault affects | Only this partition | Usually the whole partition | All zones in the domain |
| Cost in performance | None | Very small | Very small |
| Similar on x86 | A separate server | A virtual machine | A container |
| Use it to separate | Production from test | Database from application | Many similar services |

::: remember Power, Logic, Zone
**P**PAR splits the **power** and boards. **L**Dom splits the **logic** in firmware. **Z**one splits the operating system. The further down the list, the more sharing and the less separation.
:::

A sensible design (typical practice) puts the database in a domain with **whole cores** assigned to it. That gives steady performance, and it is one of the forms that Oracle accepts for counting licences ([[oracle-licensing]]).

### Threads are not cores

One processor shows 96 threads to Solaris, so a server with two shows 192 "CPUs". A tool that reports 12% use may describe a machine whose cores are nearly all busy: 24 cores with one active thread each are 24 of 192, or 12.5%. Watch the use of *cores* with `pgstat`, not only of threads with `vmstat`. A single-threaded batch job does not get faster because 191 other threads are free.

## Ideas that appeared here early

| Solaris | First shipped | Later in Linux |
|---|---|---|
| Zones | 2005, Solaris 10 | Containers, popular from 2013 |
| DTrace | 2005 | eBPF and bpftrace |
| SMF, the service manager | 2005 | systemd, 2010 |
| ZFS | 2006 update | OpenZFS, Btrfs |
| Boot environments | OpenSolaris, then Solaris 11 | Snapshot-based updates |

If you know one column, you can learn the other in days. A few commands to begin with:

```bash
ldm list                     # domains, their state, CPU and memory
zoneadm list -cv             # zones and their state
zpool status -x              # "all pools are healthy" is what you want
svcs -xv                     # services that failed, and why
beadm list                   # bootable copies of the system
prstat -Z                    # use per zone
pgstat 5                     # how busy the cores really are
```

**Boot environments** are worth copying in any environment. A patch is applied to a *clone* of the system. You restart into the clone, and if something is wrong, you restart into the old one. Going back takes one restart.

## How long will it live?

| Product | Public statement |
|---|---|
| Solaris 11.4 | Oracle extended support announced until **2037** |
| Fujitsu SPARC servers | Sales to end in fiscal year **2029**, support in fiscal year **2034** |

So there is no emergency, and no future growth either. A company with this platform should buy time and use it. New purchases should be modest, and migration should be planned together with the application's own deadline, for SAP the end of ECC maintenance ([[sap-infrastructure]]).

The largest technical obstacle is byte order. SPARC stores numbers with the most significant byte first, x86 with the least significant. Data files cannot simply be copied. They must be converted or exported ([[sparc-to-x86-migration]]).

```flashcards
Cores and threads in a SPARC64 XII processor? | 12 cores with 8 threads each, so 96 threads.
PPAR, LDom or zone: which shares one Solaris kernel? | Zones. PPARs and LDoms run their own.
Which separation do you use for production and test on one machine? | A physical partition, since hardware faults stay inside it.
24 cores with one busy thread each on 192 threads: what do simple tools show? | 12.5% use, although every core is occupied.
What is a boot environment? | A bootable clone of the system that you can patch and return from with one restart.
Until when is Solaris 11.4 supported? | Oracle announced extended support until 2037.
Why can't Oracle data files be copied from SPARC to x86 unchanged? | The byte order differs.
```

## References

- Oracle, *Fujitsu SPARC M12-2S data sheet*: [oracle.com](https://oracle.com/a/ocom/docs/servers/fujitsu-sparc-servers/fujitsu-m12s-ds-3629110.pdf)
- Oracle, *Fujitsu SPARC M12 frequently asked questions*: [oracle.com](https://oracle.com/a/ocom/docs/fujitsu-m12-faq-3662238.pdf)
- Oracle, *VM Server for SPARC documentation*: [docs.oracle.com](https://docs.oracle.com/en/virtualization/oracle-vm-server-sparc/)
- Oracle, *Solaris 11.4 documentation*: [docs.oracle.com](https://docs.oracle.com/en/operating-systems/solaris/oracle-solaris/11.4/)
- Moellenkamp, J. (2024), *Solaris support until 2037*: [c0t0d0s0.org](https://c0t0d0s0.org/solaris/2024/01/25/solaris2037.html)
- DatacenterDynamics (2022), *Fujitsu to end mainframe sales in 2030*, with the dates for UNIX servers: [datacenterdynamics.com](https://www.datacenterdynamics.com/en/news/fujitsu-to-end-mainframe-sales-in-2030-support-in-2035)
- Price, D., Tucker, A. (2004). *Solaris Zones.* USENIX LISA: [usenix.org](https://www.usenix.org/conference/lisa-04/solaris-zones-operating-system-support-consolidating-commercial-workloads)
