---
title: RAC deep dive 2: building and running a RAC cluster
group: erp
summary: What the infrastructure team must deliver before RAC, the commands of a normal week, services as a steering wheel, patching without closing the shop, and how to find out why a node was expelled.
order: 4.2
tags: rac, cluvfy, grid install, crsctl, srvctl, olsnodes, ocrcheck, services, preferred, available, relocate, opatchauto, release update, rolling patch, node eviction, troubleshooting, tfa, ahf
links: oracle-database-rac, rac-internals, rac-design-performance, rac-interview, oracle-data-guard, linux-rhel, oracle-sparc-solaris, itil-incident-problem-change
---

*Part 2 of the [[oracle-database-rac|RAC chapter]]. Previous: [[rac-internals|inside the cluster]]. Next: [[rac-design-performance|design and performance]].*

::: evidence What is mine and what is typical
My CV lists **Oracle RAC, Enterprise Manager, Ops Center and database optimisation** among my skills, from infrastructure for the ERP and ITSM platforms. The commands below are standard Oracle procedure, written as a teaching example. They are not a copy of our documents.
:::

::: gap Interview the copy of me
- How many RAC nodes did the SAP and ITSM databases run, and on which platform (SPARC LDoms, SuperCluster, x86)?
- Did we ever have a node eviction? What was the root cause?
- Patching cadence for GI and database: quarterly RUs, or less often for SAP?
:::

## 1. Before the installer

Most failed installations fail on the floor under them:

| Area | Needed | Forgotten |
|---|---|---|
| **Servers** | Same system version, patches and settings | Time synchronisation |
| **Public network** | For each node one address and one VIP, for the cluster three SCAN addresses | The SCAN name must be in DNS, not in a local file |
| **Private network** | Two links on separate switches | Equal frame size on the whole path |
| **Storage** | The same disks on all nodes, with fixed names and several paths | Names that change after a restart |
| **Accounts** | `grid` and `oracle` with equal numbers on each node | Sign-in without password between nodes |

Oracle's checker tests this:

```bash
./runcluvfy.sh stage -pre crsinst -n node1,node2 -verbose
```

"Failed" lines that somebody explains away usually return as an expelled node half a year later. If you accept one, write down who did and why.

**On the naming of disks:** on Linux, use `udev` rules or ASMLib version 3. The older ASM Filter Driver is no longer supported in 26ai, so do not start with it.

## 2. The order of installation

Grid Infrastructure → disk groups → database software → database → services → current patches → **pull cables**.

The last step belongs to the installation. Before users arrive, disconnect one private link, then both. Take away one storage path. Switch a node off. Restart a network switch. Write down what happened and how long it took. This afternoon teaches more than a year of operation, and it is the only time when it is allowed.

## 3. The commands of a normal week

```bash
crsctl check cluster -all              # is every node healthy?
crsctl stat res -t                     # what runs where?
crsctl query css votedisk              # voting files
olsnodes -n -s                         # nodes and state

srvctl status database -d ERP -v       # instances and services
srvctl stop instance  -d ERP -i ERP2 -stopoption immediate
srvctl start instance -d ERP -i ERP2
asmcmd lsdg                            # space in the disk groups
```

::: remember srvctl for what users need, crsctl for what the cluster needs
Databases, services and listeners: **srvctl**. The cluster itself: **crsctl**. If you stop an instance in another way, the cluster believes that it has failed and may start it again behind you.
:::

## 4. Services: the steering wheel

Without services, every session goes anywhere. With them, you decide:

```bash
srvctl add service -d ERP -s ERP_ONLINE -preferred ERP1 -available ERP2
srvctl add service -d ERP -s ERP_BATCH  -preferred ERP2 -available ERP1
srvctl start service -d ERP -s ERP_ONLINE
srvctl relocate service -d ERP -s ERP_BATCH -oldinst ERP2 -newinst ERP1
```

- **Less ping-pong:** each workload keeps its blocks at home.
- **Calm maintenance:** move the service, wait until sessions finish, and then stop the node.
- **Clear measurement:** performance reports show each service separately, so "the database is slow" becomes "the batch service is slow".
- **Right side after a switch:** with Data Guard, a service can start only where the database is primary ([[data-guard-operations]]).

Applications must connect to a *service* and never to an instance name. Check this early. A connection text with an instance name ends all the advantages above.

## 5. Patching one node at a time

Oracle publishes Release Updates every quarter. For each node:

```bash
# 1. move services away, wait for sessions to finish
srvctl stop instance -d ERP -i ERP1 -drain_timeout 600 -stopoption transactional
# 2. test, then apply (as root)
opatchauto apply /stage/patch -analyze
opatchauto apply /stage/patch
# 3. check
crsctl stat res -t
# After the last node, once per database:
$ORACLE_HOME/OPatch/datapatch -verbose
```

**Time:** 4 nodes × (10 minutes to drain + 50 to patch) = **4 hours**. During each hour, the other three carry the whole load. If four nodes run at 70%, three run at 93%. Choose the hour accordingly.

**Better still, prepare a new home.** Install the patched software beside the old one in the days before. In the window, you only switch, which is faster, and going back means switching again.

**Read whether the patch is "rolling".** Some fixes must be active on all nodes at once. Oracle 26ai can handle certain ones in *two stages*: install them node by node while they are switched off, and then activate them together.

And always: test on a cluster that is not production, then the standby, then production.

## 6. Why was the node expelled?

```mermaid
flowchart TD
  A[Exact time] --> B[Collect logs of all nodes<br/>for 15 minutes around it]
  B --> C{What was missed?}
  C -- network heartbeat --> N[Switch, cable, driver,<br/>frame size]
  C -- voting files --> S[Array, paths, zoning]
  C -- neither, node was silent --> O[Memory full, swapping,<br/>CPU blocked]
  N --> P[Cause, correction,<br/>problem record]
  S --> P
  O --> P
```

1. **Look at the survivors first.** They tell what they stopped hearing. The victim's last lines may never have reached its disk.
2. `tfactl diagcollect` gathers the logs from all nodes for a chosen time. It is part of the Autonomous Health Framework.
3. Compare clocks. Two minutes of difference between node and switch logs can cost an afternoon.
4. Ask the network and storage teams what they changed, with the time and without an accusing tone.

**An invented case.** Every Sunday at 02:10, node 2 is expelled. The network is clean, and storage too. Records of the operating system show that free memory falls to zero at 02:09. A backup process with too many channels started at 02:00. The server was swapping, and the cluster process could not run for 30 seconds. The correction is a smaller backup, not a new switch.

## 7. A small calendar

| Rhythm | Work |
|---|---|
| Daily | Cluster state, space in disk groups, errors in the alert logs |
| Weekly | Is each service on its preferred node? |
| Quarterly | Release Update, health check with ORAchk |
| Yearly | Take a node away on purpose, and measure |

```flashcards
What does cluvfy check? | Whether servers, networks, storage and accounts fulfil the requirements before installation.
Why connect applications to a service and not an instance? | Only a service can move to another instance.
Four nodes at 70% load: load on three during patching? | About 93%.
What must be run once after all nodes are patched? | datapatch, for the changes inside the database.
Whose logs do you read first after an expulsion? | Those of the surviving nodes.
How can a backup cause an expulsion? | It can use up memory, so the cluster process doesn't run in time.
Best time to pull cables? | Before go-live, as part of the installation.
```

## References

- Oracle, *RAC Administration and Deployment Guide*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Patching RAC with OPatchAuto*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/dbpor/opatchauto-rac.pdf)
- Oracle, *Switching the Grid Infrastructure home after patching*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/cwlin/switching-oracle-grid-infrastructure-home-after-patching.html)
- Oracle, *26ai high availability features* (two-stage updates): [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/26/nfcoa/ha_general.html)
