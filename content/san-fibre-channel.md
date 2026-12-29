---
title: SAN and Fibre Channel fabrics
group: infra
summary: How servers reach shared block storage and why one badly behaved device can slow down everyone. Fabrics, zoning, multipathing, fan-in, distance and troubleshooting.
order: 15
tags: san, fibre channel, fc, brocade, cisco mds, zoning, lun masking, multipath, wwn, iscsi, nvme-of, hba
links: san-troubleshooting, storage-fundamentals, netapp-ontap, hpe-blade-fujitsu, oracle-database-rac, vmware-vsphere, cisco-networking-aci, oracle-supercluster
---

*This page is the overview. A deep dive follows: [[san-troubleshooting|finding the fault in a storage network]].*

A database assumes that its disk is always there. A storage area network keeps that promise while the disk is in another cabinet, or another building, and is shared by a hundred servers. When a SAN works, nobody mentions it. When it fails, every system fails at once.

Shared storage sat under the platforms I built with HPE blade servers and NetApp ([[project-nonerp-platform]]), and under the Oracle and Solaris systems of the ERP migration ([[project-erp-migration]]). My CV does not record which protocol each platform used, so this page explains the technology in general.

## Two fabrics, and never a cable between them

```mermaid
flowchart LR
  H1[Server<br/>port 1] --> A[Fabric A]
  H2[Server<br/>port 2] --> B[Fabric B]
  A --> C1[Controller 1]
  A --> C2[Controller 2]
  B --> C1
  B --> C2
```

A fabric is one or more switches that share a configuration. Because they share it, a mistake can spread through all of them. Two fabrics with **no link between them** limit any mistake to half of the paths. In this picture each server has four paths to every disk, and it survives the loss of a port, a cable, a switch, a whole fabric or a controller.

The software on the server that joins the paths is **multipathing**: device-mapper multipath on Linux, MPxIO on Solaris, MPIO on Windows, and native multipathing in ESXi.

## How a server gets a disk

| Step | Where | Question it answers |
|---|---|---|
| 1. Login | Switch | Which port is this? Each has a worldwide name (WWPN) |
| 2. **Zoning** | Switch | Which ports may see each other? |
| 3. **LUN masking** | Storage array | Which disks may this server see? |
| 4. Multipathing | Server | Which paths lead to the same disk, and which are best? |

::: remember Two locks, two key holders
**Zoning** is the lock on the corridor. **Masking** is the lock on the room. A server that sees nothing usually failed at one of them. A server that sees *another cluster's* disk has passed both by mistake, and that can destroy data.
:::

Use **one server port per zone** together with its storage ports, or peer zoning, which achieves the same with fewer objects. Large zones that hold many servers spread disturbances from one to all.

**ALUA** tells the server which paths are *optimised*, meaning that they lead directly to the controller that owns the disk. The others work but take a detour inside the array. If all traffic uses the detour, everything functions and is mysteriously slow.

## Sharing ports: fan-in

Servers rarely need full speed at the same time, so several share a storage port. Broadcom's design guide recommends at most **10 to 1** for transaction systems.

Forty servers with one port in each fabric, against four storage ports in that fabric, give 40 ÷ 4 = **10:1**. Adding twenty servers makes it 15:1, so plan two more storage ports with them. Virtualisation hosts are already busy on behalf of many machines and deserve a lower ratio.

## One slow device can stop the traffic

Fibre Channel does not drop frames when it is busy. A sender may transmit only when it holds a **buffer credit** from the receiver. This makes the network lossless, and it has a side effect. A server that accepts data slowly returns credits slowly. Frames for it wait in the switch and block frames behind them that belong to *other* servers.

This is **slow drain**. The victims complain, while the guilty server may look healthy. Watch the counters for time spent at zero credits, and find the port where the delay begins. Modern switches can detect the device and move its traffic into a slow lane.

A common cause is a speed mismatch. A server with an 8 Gbit/s port requests more than it can swallow from a 32 Gbit/s array.

## Distance

Light in fibre needs about 5 microseconds per kilometre. Two sites 50 km apart add 0.5 ms for each round trip, and a synchronous write needs at least one. For a database that writes in 0.3 ms, that is a large change.

Distance also needs credits, because frames are on their way for longer. For full-size frames the estimate is **credits ≈ kilometres × Gbit/s ÷ 2**. At 16 Gbit/s over 50 km that is about 400. With too few, the link sits idle while waiting, however fast it is.

## Which protocol?

| | Fibre Channel | iSCSI | NVMe over Fabrics |
|---|---|---|---|
| Network | Its own switches | Ordinary Ethernet | Fibre Channel, or Ethernet with TCP or RDMA |
| Strength | Predictable and isolated | Cheap and familiar | Lowest latency, many parallel queues |
| Cost | Separate skills and equipment | Shares problems with other traffic | Newer host and tool support |
| Choose it for | Large, critical estates | Smaller sites | New all-flash systems |

NVMe over Fibre Channel can run on many existing 32 Gbit/s fabrics, so a company can move step by step. On Linux, NVMe has its own multipathing inside the kernel, separate from device-mapper.

## Working safely

1. Change **one fabric at a time**. Check every server's paths before you touch the second one.
2. Save the configuration before and after.
3. Use aliases that name the server, the port and the fabric.
4. Remove the zones of retired servers. Old entries come back to life when hardware is reused.
5. Count paths after every change:

```bash
multipath -ll              # Linux: each LUN should show all its paths
mpathadm list lu           # Solaris: total and operational path count
esxcli storage core path list | grep -c "State: active"   # ESXi
```

If a server shows two paths where four are expected, it is already half broken. The next "harmless" firmware update will prove it.

```flashcards
Why keep two fabrics fully separate? | A configuration mistake or fault then affects only half of the paths.
Zoning or masking: which is set on the array? | LUN masking. Zoning is set on the switch.
Forty hosts and four storage ports in a fabric: fan-in? | 10 to 1, the recommended maximum for transaction systems.
What is slow drain? | A device that returns buffer credits slowly, so frames for other devices wait behind its own.
Why does Fibre Channel need more credits over distance? | Frames travel for longer before the credit returns. Credits ≈ km × Gbit/s ÷ 2.
Extra round-trip delay over 50 km of fibre? | About 0.5 ms.
What does ALUA tell the host? | Which paths lead directly to the controller that owns the LUN.
Most useful check after any SAN change? | Count the paths per LUN on every host.
```

## References

- Broadcom, *SAN Design and Best Practices Guide*: [docs.broadcom.com](https://docs.broadcom.com/doc/53-1004781)
- SNIA, *The Evolution of Congestion Management in Fibre Channel*: [snia.org](https://snia.org/sites/default/files/ESF/The-Evolution-of-Congestion-Management-in-Fibre-Channel.pdf)
- NetApp, *Configure RHEL 10 for FC and iSCSI with ONTAP storage*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap-sanhost/hu-rhel-10x.html)
- Red Hat, *Configuring device mapper multipath*: [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/html/configuring_device_mapper_multipath/index)
- NVM Express, *Specifications*: [nvmexpress.org](https://nvmexpress.org/specifications/)
