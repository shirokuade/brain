---
title: RAC deep dive 2: building and running a RAC cluster
group: erp
summary: The practical side of RAC. Pre-install checks with cluvfy, the install sequence, the daily crsctl and srvctl commands, services for workload placement, rolling patching with opatchauto, and a method for investigating node evictions.
order: 4.2
tags: rac, cluvfy, grid install, crsctl, srvctl, olsnodes, ocrcheck, services, preferred, available, relocate, opatchauto, release update, rolling patch, node eviction, troubleshooting, tfa, ahf
links: oracle-database-rac, rac-internals, rac-design-performance, rac-interview, oracle-data-guard, linux-rhel, oracle-sparc-solaris, itil-incident-problem-change
---

*Part 2 of the [[oracle-database-rac|RAC chapter]]. Previous: [[rac-internals|internals]]. Next: [[rac-design-performance|design and performance]].*

::: evidence What is mine and what is typical
My CV lists **Oracle RAC, Enterprise Manager / Ops Center and database optimisation** at the infrastructure level, for the SAP ERP and ITSM platforms. The commands below are **standard Oracle procedure** written as a teaching example, not a copy of our runbooks.
:::

## 1. Before installing: what the infrastructure team provides

RAC installs fail most often on prerequisites, not on Oracle software. The infrastructure lead's checklist:

| Area | Requirement (typical) |
|---|---|
| **Servers** | Same OS release, patches, kernel parameters and time sync (NTP/chrony) on every node |
| **Public network** | One IP per node, one **VIP** per node, **three SCAN IPs** in DNS (round-robin) |
| **Private interconnect** | At least two dedicated NICs per node on non-routed subnets, redundant switches; jumbo frames only if the whole path supports them |
| **Shared storage** | LUNs visible on all nodes with persistent names (udev rules or ASMLib v3 on Linux; ASM Filter Driver is desupported from 26ai), multipathing configured ([[san-fibre-channel]]) |
| **Users and groups** | `grid` and `oracle` users with identical UID/GID on every node; SSH equivalence for the installer |

Oracle's **Cluster Verification Utility** checks all of this before you start:

```bash
./runcluvfy.sh stage -pre crsinst -n node1,node2 -verbose
```

Fix every failure it reports. "Ignore all" at this stage is how clusters end up with evictions six months later.

## 2. Install sequence

1. Install **Grid Infrastructure** on all nodes (one installer run, executed from node 1); run `root.sh` node by node.
2. Create the **ASM disk groups**: typically `+DATA`, `+RECO` (fast recovery area), and a small group for OCR and voting files.
3. Install the **database software** (RAC option).
4. Create the database with DBCA as a RAC database; register **services**.
5. Apply the latest **Release Update** to GI and database homes before go-live.

## 3. The commands you use every week

```bash
# Cluster health
crsctl check cluster -all          # are CSS, CRS and EVM online on every node?
crsctl stat res -t                 # every resource, its state and node, as a table
olsnodes -n -s -t                  # node numbers and status
crsctl query css votedisk          # where the voting files are
ocrcheck                           # OCR integrity (run as root for full check)

# Database and services
srvctl status database -db PRD -verbose
srvctl config database -db PRD
srvctl stop instance  -db PRD -instance PRD2 -stopoption immediate
srvctl start instance -db PRD -instance PRD2

# Services: put workloads where you want them
srvctl add service -db PRD -service PRD_DIALOG -preferred PRD1 -available PRD2
srvctl add service -db PRD -service PRD_BATCH  -preferred PRD2 -available PRD1
srvctl start service -db PRD -service PRD_DIALOG
srvctl relocate service -db PRD -service PRD_BATCH -oldinst PRD2 -newinst PRD1   # before maintenance on node 2
srvctl status service -db PRD
```

::: remember srvctl for Oracle things, crsctl for the cluster
Use **srvctl** to manage databases, instances, services and listeners. Use **crsctl** for the cluster stack itself. Starting a RAC database with plain `sqlplus startup` bypasses Clusterware's view of the world.
:::

## 4. Services: the most underused RAC feature

Services are how RAC turns "many servers" into "controlled placement":

- **Separate workloads** (dialog vs batch, OLTP vs reporting) so they don't fight over the same blocks across instances, which reduces Cache Fusion traffic.
- **Planned maintenance:** relocate services off a node, wait for sessions to drain, then patch it.
- **Role-based services** with Data Guard: a service that only starts where the database is primary ([[oracle-data-guard]]).
- **Resource Manager** plans can be tied to services to cap a noisy workload.

## 5. Rolling patching

Oracle ships quarterly **Release Updates** (RUs) for 19c (January, April, July, October). In RAC, GI and database homes are usually patched **one node at a time** while the other nodes serve users:

```bash
# On node 1, as root, after relocating services away from it
opatchauto apply /stage/<RU_patch_dir> -analyze     # dry run: conflicts, space, prerequisites
opatchauto apply /stage/<RU_patch_dir>              # stops node 1 stack, patches GI + DB homes, restarts
# check crsctl stat res -t, then repeat on node 2
# finally, once all nodes are patched, run datapatch (SQL changes) on one instance
$ORACLE_HOME/OPatch/datapatch -verbose
```

Out-of-place patching (installing a fresh, already-patched home and switching to it) shortens the per-node downtime further and makes rollback simpler. Combine with **Data Guard standby-first patching** for the DR side.

## 6. Investigating a node eviction (method)

```mermaid
flowchart TD
  E[Node rebooted or stack restarted] --> T[Note exact timestamp]
  T --> C[Clusterware alert log + ocssd trace<br/>on ALL nodes around that time]
  C --> Q{Reason in CSS log?}
  Q -- network heartbeat missed --> N[Interconnect: switch logs, NIC errors,<br/>packet drops, MTU mismatch]
  Q -- disk heartbeat / voting file I/O --> D[Storage: multipath failures,<br/>array or SAN events]
  Q -- node didn't respond in time --> R[OS: memory pressure, swapping,<br/>CPU starvation, OSWatcher data]
  N --> RCA[Root cause + fix + problem record]
  D --> RCA
  R --> RCA
```

Tools that save hours: **Autonomous Health Framework** (AHF, which includes TFA for collecting logs from all nodes at once and ORAchk for best-practice checks) and **OSWatcher** for OS metrics before the event. Treat each eviction as a **problem** in ITIL terms, not just an incident ([[itil-incident-problem-change]]).

::: gap Interview the copy of me
- How many RAC nodes did the SAP and ITSM databases run, and on which platform (SPARC LDoms, SuperCluster, x86)?
- Did we ever have a node eviction? What was the root cause?
- Patching cadence for GI and database: quarterly RUs, or less often for SAP?
:::

```flashcards
Tool to check RAC prerequisites before install? | Cluster Verification Utility (cluvfy / runcluvfy.sh).
Command for a table of all cluster resources? | crsctl stat res -t.
Command to move a service to another instance? | srvctl relocate service.
How many SCAN IPs are typical? | Three, in DNS round-robin.
Tool for rolling patching of GI and DB homes? | opatchauto.
What finishes the SQL part of a patch? | datapatch, run once after all nodes are patched.
First logs to read after an eviction? | Clusterware alert log and ocssd trace on all nodes at that time.
```

## References

- Oracle, *Grid Infrastructure Installation and Upgrade Guide 19c for Linux* ([library](https://docs.oracle.com/en/database/oracle/oracle-database/19/index.html)).
- Oracle, *Clusterware Administration and Deployment Guide 19c* (crsctl, cluvfy, troubleshooting): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/cwadd/index.html)
- Oracle, *Real Application Clusters Administration and Deployment Guide 19c* (srvctl, services): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Autonomous Health Framework User's Guide* (TFA, ORAchk) in the 19c library: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/index.html)
