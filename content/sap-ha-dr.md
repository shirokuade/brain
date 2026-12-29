---
title: SAP deep dive 1: high availability and DR design for SAP on Oracle
group: erp
summary: How an SAP system survives the loss of a server and the loss of a site. The lock table and its copy, virtual names, clusters, what each layer needs at the recovery site, and the small details that stop a recovery at three in the morning.
order: 1.1
tags: sap, high availability, disaster recovery, ascs, ers, enqueue replication, ensa2, virtual hostname, sapmnt, logon groups, solaris cluster, pacemaker, data guard, snapmirror, license key, hardware key, saps, sizing, earlywatch
links: sap-infrastructure, sap-cutover-runbook, s4hana-hana-infrastructure, sap-interview, project-erp-migration, oracle-data-guard, oracle-database-rac, netapp-ontap, sparc-ldoms, bcp-dr-fundamentals, cisco-networking-aci
---

*Part 1 of the [[sap-infrastructure|SAP chapter]]. Next: [[sap-cutover-runbook|the cutover runbook]].*

I designed the infrastructure for an SAP ERP **recovery site** and then for a new **primary site** ([[project-erp-migration]]). This page explains how such a design is reasoned out. The reasoning is general practice, and details of our own design that I still need to write down are in the box.

::: gap Interview the copy of me
- ASCS clustering: Solaris Cluster, Oracle Clusterware, or something else? ENSA1?
- Did the DR site run non-production SAP systems in normal times?
- Database DR: Data Guard mode and distance between sites? File systems via SnapMirror?
- Did we hit the licence-key or interface allow-list problem in a DR test?
:::

## 1. Begin with a list of single points

Ask one question for each part: *if this stops now, who notices?*

| Part | Active copies | If it stops | Protection |
|---|---|---|---|
| **ASCS** (message and lock service) | 1 | Everyone. No locks, so no changes | Cluster, with ERS |
| **Database** | 1 | Everyone | Cluster, standby |
| **Shared files** (`/sapmnt`) | 1 | Everyone, soon | Highly available file service |
| **Application server** | Many | Its own users sign in again | One more than needed |
| **Web Dispatcher** | 2 | Nobody, if there are two | Load balancer |

::: remember Protect the singles, multiply the rest
The most expensive mistake is to invert it: eight application servers and one unprotected lock service.
:::

## 2. The lock table

When a clerk opens order 4711 to change it, SAP writes a lock in the **memory** of the enqueue server. The database knows nothing about it. If that memory is lost, somebody else may open the same order, so SAP must cancel the work that depended on the lost locks.

**ERS**, the enqueue replication server, holds a second copy on another host. There are two generations:

```mermaid
flowchart LR
  subgraph O[First generation, ENSA1]
    A1[ASCS fails on host 1] --> B1[Must start on host 2<br/>where the copy is]
  end
  subgraph N[Second generation, ENSA2]
    A2[ASCS fails on host 1] --> B2[Starts on any host] --> C2[Fetches the copy<br/>over the network]
  end
```

ENSA2 has existed since NetWeaver 7.51 and has been the default since ABAP Platform 1809. It allows clusters with more than two hosts. With ENSA1, the cluster rule must be precise: *ASCS goes to ERS, and ERS then goes away*. If ERS and ASCS remain on the same host, the copy protects nothing.

**Test it properly.** Create a lock by opening a document, stop the host, and check in transaction `SM12` that the lock survived. A cluster test that only shows "ASCS is running" has not tested the reason for the cluster.

## 3. Names that can travel

Give every movable part its own virtual name and address, such as `sapascs` or `sapdb`. SAP profiles, connections and users refer to that name and never to the physical host. When the part moves, the name moves with it.

This must be decided at **installation**. SAP stores host names in profiles, connections, printers, logon groups and licences. Changing them later is a project of its own.

## 4. Cluster software

| Platform | Usual choice |
|---|---|
| Solaris on SPARC | Oracle Solaris Cluster, or Oracle Clusterware |
| Linux | Pacemaker with SAP agents from SUSE or Red Hat |
| Windows | Failover Cluster |

Three rules hold for all of them:

1. **Nodes on different hardware.** Two virtual servers in one physical machine are not a cluster ([[sparc-ldoms]]).
2. **Fencing.** The cluster must be able to switch off a silent node before starting its services elsewhere. Otherwise, two lock tables may exist ([[rac-internals]]).
3. **SAP must know about the cluster.** With the high-availability connector, an administrator who stops SAP with SAP's own tools does not start a fight with the cluster, which would try to start it again.

## 5. Application servers

Logon groups (`SMLG`) distribute users, and server groups (`RZ12`) distribute parallel jobs. If month-end needs four servers, run five.

Check also what "one server lost" means for **memory and database connections**. The remaining four must accept 25% more users each. If their limits are set too low, they refuse sign-ins although the processors are idle.

## 6. The recovery site, layer by layer

```mermaid
flowchart LR
  subgraph P[Primary site]
    A[Application servers] --> S[ASCS and ERS]
    A --> D[(Database)]
    A --> F[(Shared files)]
  end
  subgraph R[Recovery site]
    A2[Installed, stopped] --> S2[Installed, stopped]
    A2 --> D2[(Standby database)]
    A2 --> F2[(Mirror)]
  end
  D ==>|redo, continuous| D2
  F ==>|storage copy, on a schedule| F2
```

| Layer | Usual method | The question to ask |
|---|---|---|
| Database | Data Guard ([[oracle-data-guard]]) | How much loss is allowed? |
| Shared files, interface files | Storage replication ([[snapmirror-dr]]) | Do the files match the database in time? |
| ASCS, application servers | Installed in advance | Same kernel version as production *today*? |
| Network | Same addresses, or changed names | What do partners accept? |

**The two copies have different ages.** The database may be 5 seconds behind and the files 15 minutes. After failover, the database says that payment file 881 was sent, but the file is not there. Or the file is there, and the database does not know it. Decide who compares the two and how, before the interfaces are opened. This is a business check, and it belongs in the runbook.

**Using the idle site.** Many companies run test systems on the recovery servers. That is sensible, if the runbook begins with stopping them and the time for this is included.

## 7. Small details that stop a recovery

| Detail | What happens | Prevention |
|---|---|---|
| **Licence** | It is tied to the hardware key of the host with the message server. On another host, only a temporary licence is available | Request the key for the recovery host now |
| **Batch jobs** | They start by themselves and send files again | Start with jobs suspended (`BTCTRNS1`) |
| **Interfaces** | The bank rejects the new address | Register both addresses in advance |
| **Kernel** | Patched in production only | Compare versions every month |
| **Certificates** | Issued for another name | Use the virtual name |
| **Printers** | Labels are printed at the lost site, or nowhere | List the few that matter |

## 8. A test that deserves the name

1. Stop interfaces and jobs. Record the last document number.
2. Switch or fail over the database. Make the file copy writable.
3. Start ASCS, then the application servers. Change names if needed.
4. Technical checks: system log, short dumps, connections, licence.
5. Look for the last document number. That is your *measured* data loss.
6. Users post an invoice, run planning and print a delivery note.
7. Exchange one real file with a partner's test address.
8. Record the times, return, and write the report ([[dr-test-playbook]]).

## Common misunderstandings

| Belief | Better |
|---|---|
| "The cluster protects us from a site failure" | Only if its nodes are at different sites, and then distance becomes a problem |
| "The database is recovered, so SAP is recovered" | It is about half of the work |
| "ERS makes the system highly available" | ERS keeps a copy. The *cluster* makes the move |

```flashcards
Where are SAP's logical locks stored? | In the memory of the enqueue server, not in the database.
Main advantage of ENSA2? | ASCS can start on any cluster node and fetch the locks over the network.
Which transaction shows whether a lock survived a failover? | SM12.
What is the SAP licence tied to? | The hardware key of the host that runs the message server.
Why can database and files disagree after a failover? | They are replicated by different methods, so their copies have different ages.
Why suspend batch jobs before starting SAP at the recovery site? | They would start by themselves and repeat work or send files twice.
How do you measure real data loss in a test? | Note the last document number before, and search for it afterwards.
```

## References

- Red Hat, *HA solutions for ABAP Platform 1809 or newer* (ENSA2): [docs.redhat.com](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux_for_sap_solutions/8/html/red_hat_ha_solutions_for_sap_hana_s4hana_and_netweaver_based_sap_applications/asmb_sh_ha_sol_for_abap_ha-sol-hana-netweaver)
- SUSE, *Support for SAP S/4HANA and NetWeaver high availability*: [documentation.suse.com](https://documentation.suse.com/sles-sap/sap-ha-support/html/sap-ha-support-s4hana-nw/index.html)
- Microsoft, *High-availability architecture and scenarios for SAP NetWeaver*: [learn.microsoft.com](https://learn.microsoft.com/azure/sap/workloads/sap-high-availability-architecture-scenarios)
- Oracle, *Data Guard Concepts and Administration*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
