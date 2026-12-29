---
title: SPARC deep dive 1: Oracle VM Server for SPARC (LDoms)
group: erp
summary: How one large SPARC server becomes several servers: a hypervisor in firmware, the five roles of a domain, a build with ldm commands, two service domains, and the exact rules under which Oracle accepts it as a licence limit.
order: 2.1
tags: ldoms, oracle vm server for sparc, ldm, hypervisor, control domain, service domain, io domain, root domain, guest domain, vds, vsw, vcc, sr-iov, live migration, whole core, hard partitioning
links: oracle-sparc-solaris, sparc-m12-xscf, solaris-zfs-zones, sparc-to-x86-migration, oracle-licensing, oracle-supercluster, sap-infrastructure, vmware-vsphere
---

*Part 1 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Next: [[solaris-zfs-zones|Solaris administration]].*

A large SPARC machine is normally divided into **logical domains** (LDoms). The product is called Oracle VM Server for SPARC. If you know VMware, the purpose is familiar and the mechanics are very different. The page shows typical practice with invented values.

::: gap Interview the copy of me
- How many domains per M12-2S system, and which tiers lived where (DB, ASCS, app servers)?
- Did we run two service domains with mpgroup and IPMP? Ever lose I/O during service-domain patching?
- Did we ever use live migration, or always planned downtime?
:::

## 1. A hypervisor that does little

VMware ESXi is software which is installed on a server. On SPARC, the **hypervisor is part of the firmware** and always there. It divides processor threads and memory, and passes messages between domains. Everything else, such as virtual disks and switches, is done by **Solaris itself** in a privileged domain.

This has two consequences:

1. **Processors are divided and not shared.** A domain owns its cores. Nobody can take them, and nobody can borrow them while they are idle. The waiting time that VMware calls "CPU ready" does not exist here ([[vsphere-internals]]).
2. **Disk and network come from another domain.** If that domain restarts, its guests lose their disks, unless you planned for it.

## 2. Five roles

```mermaid
flowchart TB
  subgraph A[Control and service domain]
    A1[Virtual disks]
    A2[Virtual switch]
  end
  subgraph B[Second service domain]
    B1[Virtual disks]
    B2[Virtual switch]
  end
  G[Guest domain:<br/>database]
  A1 -->|path 1| G
  B1 -->|path 2| G
  A2 -->|network 1| G
  B2 -->|network 2| G
```

| Role | Task |
|---|---|
| **Control domain** | Runs the `ldm` command. There is exactly one, named `primary` |
| **Service domain** | Gives virtual disks, networks and consoles to others |
| **I/O domain** | Owns a physical device directly |
| **Root domain** | Owns a complete PCIe bus with everything on it |
| **Guest domain** | Uses virtual devices only. Most work happens here |

::: remember One commands, others serve, guests work
A domain can have several roles. On a small system, `primary` commands, serves and owns the devices. Never run a business application in it, because its restart concerns everybody.
:::

## 3. A build

```bash
# 1. Services in the control domain
ldm add-vds primary-vds0 primary
ldm add-vcc port-range=5000-5100 primary-vcc0 primary
ldm add-vsw net-dev=net0 primary-vsw0 primary

# 2. Make the control domain small, because at first it owns everything
ldm start-reconf primary
ldm set-core 2 primary
ldm set-memory 32G primary
ldm add-spconfig initial
init 6

# 3. A guest for a database
ldm add-domain sapdb1
ldm set-core 8 sapdb1
ldm set-domain max-cores=8 sapdb1        # the licence limit, see section 6
ldm set-memory 256G sapdb1
ldm add-vnet vnet0 primary-vsw0 sapdb1
ldm add-vdsdev /dev/dsk/<lun>s2 sapdb1-boot@primary-vds0
ldm add-vdisk boot sapdb1-boot@primary-vds0 sapdb1
ldm bind-domain sapdb1
ldm start-domain sapdb1

# 4. Save, twice
ldm add-spconfig after-sapdb1
ldm list-constraints -x > /backup/layout.xml
```

**Why save twice?** `add-spconfig` writes the layout to the machine's controller, so it survives a power failure. The XML file survives the *loss of the machine*. A layout that was changed and not saved disappears with the next power cycle. The machine then starts with last year's domains, often at the moment when people have other problems. Make both commands part of every change.

## 4. Two service domains

With only one service domain, you cannot patch it without stopping all guests. A production system therefore has two, each with its own cards, and each guest has two paths:

- **Disks:** the same disk is offered by both service domains in one *multipath group* (`mpgroup`). If one disappears, the guest uses the other.
- **Network:** one virtual card from each switch, joined in the guest with **IPMP**.

It is the same thinking as with two separate storage networks ([[san-fibre-channel]]). And as there, it only counts when tested: restart one service domain during working hours *in the test environment*, and watch the guest. A forgotten second path is invisible until then.

## 5. Changing and moving

**Changing size.** Cores and memory can be added to a running domain. The database must also use them, and the licence must allow them.

**Moving while running.** `ldm migrate-domain sapdb1 root@other-machine` copies the memory to another machine and continues there. The other machine needs a compatible processor, the same disks and networks. For a domain of 256 GB on a 10 Gbit/s network with 1 GB/s in practice, one pass takes **over 4 minutes**. Memory that changed meanwhile must be copied again.

Before you use this for Oracle databases, read the next section.

## 6. The licence rules, exactly

Oracle accepts these domains as **hard partitioning**: you license the cores of the domain and not of the machine. But only if the conditions of its document are fulfilled:

| Condition | How to check |
|---|---|
| The domain uses **whole cores** | `ldm list -o resmgmt sapdb1` shows the whole-core constraint |
| `max-cores` equals the number of licensed cores | The same output |
| No live migration of such a domain | See below |

Many descriptions name only the first condition. Without the second, a domain can grow while it is running, and it is no longer a limit.

**Live migration does not conform.** Oracle's document says that domains with hard-partitioned licences may not be moved live. If they are, or if they belong to a pool of servers that allows it, then the cores of the *physical servers* count.

An invented machine shows what is at stake. It has 48 cores with a factor of 0.5. The database domain has 8.

| Case | Cores | Licences |
|---|---|---|
| Both conditions fulfilled | 8 | **4** |
| The whole machine counts | 48 | **24** |

One convenient command can multiply the licences by six. Save the output of `ldm list -o resmgmt` every quarter as evidence ([[oracle-licensing]]).

## 7. LDoms and VMware

| | Logical domains | VMware |
|---|---|---|
| Processors | Owned | Shared by time |
| More virtual than physical processors | No | Yes, usual |
| Best use | A few large, steady databases | Many small, irregular servers |
| Automatic restart on another machine | Needs cluster software | Built in |
| Oracle's view | Hard partitioning, with conditions | Not accepted as a limit |

In an interview: *"Domains give a database cores that nobody can take, and Oracle accepts them as a licence limit if the cores are whole and capped. VMware uses hardware better for many small servers. I would decide by workload, and calculate the licences for both."*

## When something is wrong

| Symptom | Likely cause |
|---|---|
| After a power failure, domains are missing | Layout not saved with `add-spconfig` |
| All guests stand still for a moment | The only service domain is overloaded or restarting |
| A guest is slow although it has free processor time | Look at the *service* domain: does it have enough cores for all disk traffic? |
| A domain cannot be started: not enough cores | Another domain owns them. Nothing is shared here |

```flashcards
Where is the SPARC hypervisor? | In the firmware, always present.
Which domain runs ldm? | The control domain, called primary.
Why two service domains? | So that one can be patched while guests continue through the other.
Which two saves belong to every change? | ldm add-spconfig on the controller, and the XML constraints outside the machine.
Two settings for Oracle hard partitioning? | Whole cores, and max-cores equal to the licensed cores.
May such a domain be migrated live? | No. Then the physical servers have to be licensed.
Can a domain borrow idle cores from another? | No, cores are owned.
```

## References

- Oracle, *VM Server for SPARC: configuring the system with hard partitions*: [docs.oracle.com](https://docs.oracle.com/en/virtualization/oracle-vm-server-sparc/ldoms-admin/configuring-system-hard-partitions.html)
- Oracle, *How to apply the max-cores constraint*: [docs.oracle.com](https://docs.oracle.com/en/virtualization/oracle-vm-server-sparc/ldoms-admin/how-apply-max-cores-constraint.html)
- Oracle, *Hard partitioning with Oracle VM Server for SPARC* (PDF): [oracle.com](https://oracle.com/docs/tech/ovm-sparc-hard-partitioning.pdf)
- Oracle, *Partitioning policy*: [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
