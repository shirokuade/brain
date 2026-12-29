---
title: SAN and Fibre Channel fabrics
group: infra
summary: How servers reach block storage. Fibre Channel fabrics, zoning and LUN masking, multipathing, iSCSI and NVMe over Fabrics, and the design rules for dual fabrics.
order: 15
tags: san, fibre channel, fc, brocade, cisco mds, zoning, lun masking, multipath, wwn, iscsi, nvme-of, hba
links: storage-fundamentals, netapp-ontap, hpe-blade-fujitsu, oracle-database-rac, vmware-vsphere, cisco-networking-aci, oracle-supercluster
---

Every database and hypervisor cluster I built depended on a **storage area network**: the blade enclosures ([[hpe-blade-fujitsu]]) and SPARC servers reached [[netapp-ontap|NetApp]] LUNs over it. This page explains how a SAN is put together and the rules practitioners follow.

## The picture: two fabrics, never one

```mermaid
flowchart LR
  subgraph Host["Server"]
    H1[HBA port 1]
    H2[HBA port 2]
  end
  H1 --> SA[Fabric A switch]
  H2 --> SB[Fabric B switch]
  SA --> C1[Array controller 1]
  SA --> C2[Array controller 2]
  SB --> C1
  SB --> C2
```

Two physically separate fabrics (A and B) mean a switch failure, a bad firmware upgrade or a zoning mistake takes out only half the paths. Multipathing software on the host (dm-multipath on Linux, MPxIO on Solaris, the native multipathing plug-in in ESXi, MPIO on Windows) keeps I/O flowing.

## Key vocabulary

| Term | Meaning |
|---|---|
| **HBA** | Host bus adapter, the server's FC card |
| **WWPN** | World Wide Port Name, the 64-bit address of each port (like a MAC address) |
| **Zoning** | Switch-level access list: which initiator WWPNs may talk to which target WWPNs |
| **LUN masking** | Array-level access list: which hosts (initiator groups) see which LUNs |
| **ALUA** | Asymmetric Logical Unit Access: paths are marked optimized or non-optimized so hosts prefer the controller that owns the LUN |
| **NPIV** | N_Port ID Virtualization: one physical port presents many virtual WWPNs (used by VMs and blade interconnects) |

::: remember Two locks on one door
**Zoning** (the switch) decides *who can talk*; **LUN masking** (the array) decides *what they can see*. Both must allow access. Misconfigure either and a host sees nothing, or worse, a cluster sees another cluster's disks.
:::

## Design rules practitioners follow (typical practice)

1. **Single-initiator zoning** (or peer zoning): each zone has one host port and its targets. Limits the blast radius of fabric events.
2. **Name everything consistently** (host_hba_fabric) and keep aliases in a source of truth.
3. **Match speeds end to end** and watch for congestion caused by slow-drain devices.
4. **Upgrade one fabric at a time**, verify paths on every host, then do the other.
5. **Verify multipathing after every change**: count paths per LUN on each host.

## Fibre Channel, iSCSI or NVMe-oF?

| | Fibre Channel | iSCSI | NVMe over Fabrics |
|---|---|---|---|
| Network | Dedicated FC switches | Ordinary Ethernet | FC (FC-NVMe), RDMA Ethernet or TCP |
| Strength | Lossless, predictable, mature tooling | Cheap, familiar | Lowest latency, high parallelism |
| Typical use | Mission-critical databases | Mid-tier, branch offices | New all-flash deployments |

```flashcards
What does zoning control? | Which initiator and target ports can communicate on the FC switch.
What does LUN masking control? | Which hosts can see which LUNs on the array.
Why two fabrics? | A fault or mistake in one fabric leaves the other carrying I/O.
What is ALUA? | Path states that tell hosts which controller path is optimized.
What is NPIV? | Many virtual WWPNs on one physical FC port.
```

## References

- SNIA, *SNIA Dictionary* (storage networking terms): [snia.org](https://www.snia.org/education/online-dictionary)
- NetApp, *SAN administration* (ONTAP documentation): [docs.netapp.com](https://docs.netapp.com/us-en/ontap/)
- Red Hat, *Configuring device mapper multipath* (RHEL documentation): [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/)
- NVM Express, *NVMe over Fabrics specification*: [nvmexpress.org](https://nvmexpress.org/specifications/)
