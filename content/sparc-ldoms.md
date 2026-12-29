---
title: SPARC deep dive 1: Oracle VM Server for SPARC (LDoms)
group: erp
summary: How SPARC logical domains really work. The firmware hypervisor, control, service, I/O and guest domains, virtual disk and network services, a worked build with ldm commands, redundant service domains, live migration, and whole-core allocation for Oracle licensing.
order: 2.1
tags: ldoms, oracle vm server for sparc, ldm, hypervisor, control domain, service domain, io domain, root domain, guest domain, vds, vsw, vcc, sr-iov, live migration, whole core, hard partitioning
links: oracle-sparc-solaris, sparc-m12-xscf, solaris-zfs-zones, sparc-to-x86-migration, oracle-licensing, oracle-supercluster, sap-infrastructure, vmware-vsphere
---

*Part 1 of the [[oracle-sparc-solaris|SPARC and Solaris chapter]]. Next: [[solaris-zfs-zones|Solaris administration: ZFS, zones, boot environments]].*

On the SAP ERP platform, the database and application "servers" were mostly **logical domains** carved out of large SPARC machines such as the M12-2S. If you know VMware, LDoms feel familiar in purpose and very different in mechanics. This page explains the mechanics.

## 1. The big idea: a hypervisor in firmware

On x86, ESXi is software that boots on the server. On SPARC, a thin **hypervisor is part of the system firmware** and is always running. It does very little: it partitions CPU threads, memory and I/O between domains and passes messages between them. Everything that looks like "virtualisation management" (creating domains, virtual disks, virtual switches) is done by **Solaris itself**, running in a privileged domain.

Two consequences shape every design decision:

1. **CPUs and memory are partitioned, not time-shared.** A domain owns its CPU threads (or whole cores) outright. There is no CPU overcommit and no "CPU ready" problem as on VMware. Performance is predictable, but idle capacity in one domain can't be borrowed by another.
2. **I/O goes through service domains.** A guest domain's virtual disk or network card is served by another Solaris domain that owns the physical device. If that service domain reboots, the guest loses its I/O, unless you design redundancy.

## 2. The domain roles

```mermaid
flowchart TB
  HV[SPARC firmware hypervisor]
  subgraph CTL["Control domain (primary)"]
    LDM[ldmd + ldm CLI]
    VDS[vds: virtual disk server]
    VSW[vsw: virtual switch]
    VCC[vcc: console concentrator]
  end
  subgraph SEC["Second service / root domain"]
    VDS2[vds]
    VSW2[vsw]
  end
  G1[Guest domain<br/>SAP DB]
  G2[Guest domain<br/>SAP app]
  HV --- CTL
  HV --- SEC
  HV --- G1
  HV --- G2
  VDS -- vdisk --> G1
  VDS2 -- vdisk, mpgroup --> G1
  VSW -- vnet --> G1
  VSW2 -- vnet, IPMP --> G1
  VDS -- vdisk --> G2
  VSW -- vnet --> G2
```

| Role | What it does | Notes |
|---|---|---|
| **Control domain** | Runs the Logical Domains Manager (`ldmd`) and the `ldm` command; there is exactly one, named `primary` | Usually also a service and I/O domain |
| **Service domain** | Provides virtual devices to others: **vds** (disks), **vsw** (network), **vcc** (consoles) | Design two for redundancy |
| **I/O domain** | Owns physical I/O devices directly (a PCIe slot or an SR-IOV virtual function) | Native I/O performance for a demanding database |
| **Root domain** | Owns a whole **PCIe root complex** | The strongest I/O isolation short of a separate server |
| **Guest domain** | Uses only virtual devices | Where most workloads run |

::: remember C-S-I-R-G
**C**ontrol commands, **S**ervice serves, **I**/O owns a device, **R**oot owns a bus, **G**uest just runs. In small setups the control domain plays C, S, I and R at once.
:::

## 3. A worked build (typical practice)

The sequence a Solaris team follows on a fresh system, using the `ldm` command in the control domain. Values are illustrative.

```bash
# 1. Create the virtual services in the control domain
ldm add-vds  primary-vds0 primary                       # virtual disk server
ldm add-vcc  port-range=5000-5100 primary-vcc0 primary  # consoles for guests
ldm add-vsw  net-dev=net0 primary-vsw0 primary          # virtual switch on physical NIC net0

# 2. Shrink the control domain to what it needs (whole cores and fixed memory)
ldm start-reconf primary
ldm set-core   2   primary
ldm set-memory 32G primary
ldm add-spconfig initial      # save the layout to the service processor
shutdown -y -g0 -i6           # reboot the control domain to apply

# 3. Create a guest domain for an SAP database
ldm add-domain sapdb1
ldm set-core   8    sapdb1                    # whole cores: predictable and licence-friendly
ldm set-memory 256G sapdb1
ldm add-vnet   vnet0 primary-vsw0 sapdb1
ldm add-vdsdev /dev/dsk/c0t600A098038303053d0s2 sapdb1-boot@primary-vds0
ldm add-vdisk  bootdisk sapdb1-boot@primary-vds0 sapdb1
ldm set-variable auto-boot\?=true sapdb1
ldm bind-domain  sapdb1
ldm start-domain sapdb1
telnet localhost 5000          # console; then install Solaris (or boot an install image)

# 4. Save the configuration again so it survives a power cycle
ldm add-spconfig after-sapdb1
ldm list ; ldm list-bindings sapdb1
```

Things that catch people out:

- **Save the configuration to the service processor** (`ldm add-spconfig`) after every change. A domain layout that only exists in memory is lost at the next power cycle.
- **Back up the constraints** with `ldm list-constraints -x > layout.xml` so domains can be recreated on another machine.
- **Allocate whole cores, not threads.** Splitting a core's 8 threads between domains makes performance noisy and breaks hard-partitioning licensing rules.

## 4. Redundancy: never one service domain

With a single service domain, patching or rebooting it takes every guest's disks and network away. Production designs use **two service (or root) domains**, each owning half the physical I/O (one HBA and one NIC each), and give each guest:

- **Disk multipathing:** export the same LUN from both service domains in one **mpgroup** (`ldm add-vdsdev mpgroup=sapdb1mp ...`) so the guest fails over to the other path automatically.
- **Network redundancy:** one vnet from each virtual switch, combined inside the guest with **IPMP** (IP multipathing).

Now either service domain can be rebooted for patching while guests keep running. This is the SPARC equivalent of dual fabrics in a SAN ([[san-fibre-channel]]).

## 5. Live migration and dynamic reconfiguration

- **Live migration:** `ldm migrate-domain sapdb1 root@m12-b` moves a running guest to another SPARC system with compatible CPUs and access to the same storage. It is used for hardware maintenance, much like vMotion, but less often, because large ERP domains with hundreds of gigabytes of memory take time to copy.
- **Dynamic reconfiguration:** cores and memory can usually be added to or removed from a running guest (`ldm set-core 12 sapdb1`), which helps month-end peaks, subject to licensing.

## 6. Why whole cores matter for licensing

Oracle's **Partitioning Policy** lists Oracle VM Server for SPARC as **hard partitioning**: you may license only the cores assigned to the domain, provided the configuration follows Oracle's rules (in practice, whole-core allocation with the documented constraints). The same policy treats VMware as **soft partitioning**, where you license the whole host or cluster. For an Oracle-heavy SAP estate this is a large cost difference and one reason SPARC stayed in ERP data centres for so long. Details and caveats: [[oracle-licensing]].

::: tip Interview angle: LDoms vs VMware in one answer
"LDoms partition the machine in firmware: CPUs and memory are dedicated, so performance is predictable and Oracle counts it as hard partitioning, which can cut licence cost. VMware time-shares the hardware, which gives better consolidation and mobility but needs the whole cluster licensed for Oracle. I'd choose by workload: LDoms or dedicated hosts for big Oracle databases, VMware for the long tail of application servers."
:::

::: gap Interview the copy of me
- How many domains per M12-2S system, and which tiers lived where (DB, ASCS, app servers)?
- Did we run two service domains with mpgroup and IPMP? Ever lose I/O during service-domain patching?
- Did we ever use live migration, or always planned downtime?
:::

```flashcards
Where does the SPARC hypervisor run? | In system firmware, always present.
Which domain runs the ldm command? | The control domain (named primary).
What do vds, vsw and vcc provide? | Virtual disks, virtual network switches, guest consoles.
Root domain vs I/O domain? | Root domain owns a whole PCIe root complex; I/O domain owns individual devices or SR-IOV functions.
How do guests survive a service-domain reboot? | Two service domains: disk mpgroups and IPMP over two vnets.
Command to save a domain layout to the service processor? | ldm add-spconfig <name>.
Why allocate whole cores? | Predictable performance and Oracle hard-partitioning licensing.
Is CPU overcommitted in LDoms? | No, CPU threads/cores are dedicated to a domain.
```

## References

- Oracle, *Oracle VM Server for SPARC documentation library* (Administration Guide, Reference Manual for `ldm`): [docs.oracle.com](https://docs.oracle.com/en/virtualization/oracle-vm-server-sparc/)
- Oracle, *Partitioning Policy* (hard vs soft partitioning): [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
- Oracle Solaris 11.4 documentation (IPMP, networking): [docs.oracle.com](https://docs.oracle.com/en/operating-systems/solaris/oracle-solaris/11.4/)
