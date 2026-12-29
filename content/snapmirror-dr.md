---
title: NetApp deep dive 2: SnapMirror, SnapVault, MetroCluster and DR
group: infra
summary: How NetApp copies data to another site, and how to turn that copy into a recovery you can trust. The real recovery point, policies, synchronous options and their limits, failover and return commands, and tests on clones.
order: 6.2
tags: netapp, snapmirror, snapvault, xdp, mirrorallsnapshots, mirrorandvault, snapmirror synchronous, svm dr, metrocluster, snapmirror active sync, snapcenter, failover, break, resync, flexclone, dr test, srm, sra
links: netapp-ontap, ontap-internals, netapp-operations, srm-deep-dive, oracle-data-guard, sap-ha-dr, bcp-dr-fundamentals, netbackup-backup, project-nonerp-platform
---

*Part 2 of the [[netapp-ontap|NetApp chapter]]. Previous: [[ontap-internals|how ONTAP works]]. Next: [[netapp-operations|operations]].*

SnapMirror needs little explanation once you know snapshots. It takes one, compares it with the previous one, and sends the blocks that differ. The interesting part is everything around it: how old the copy really is, what is *not* copied, and how to come back.

My CV confirms recovery sites with NetApp storage for non-ERP and ERP systems. It does not say how the data was replicated, so that is a question for me. The text describes general practice.

::: gap Interview the copy of me
- SnapMirror schedule and RPO for the non-ERP platform; did we use SnapVault for backup retention?
- Was MetroCluster ever considered for the ERP?
- How did DR tests use SnapMirror: FlexClone tests or real breaks?
:::

## 1. The mechanism

1. **Baseline:** everything is sent once.
2. **Updates:** by schedule, only changed blocks.
3. The destination is **read-only** until you *break* the relationship.

Both sides need one **common snapshot**. If it is deleted, the whole baseline has to be sent again. At 1 Gbit/s with 70% usable, 87.5 MB per second, a baseline of 50 TB takes **6.6 days**. Treat the common snapshot like a house key.

### The real recovery point

"We replicate every 15 minutes" does not mean "we lose at most 15 minutes".

Suppose 40 GB change in each interval. At 87.5 MB per second, the transfer takes **7.6 minutes**. If the disaster comes one moment before a transfer finishes, the last *complete* copy is from the beginning of the previous interval:

> worst case = interval + transfer = 15 + 7.6 ≈ **23 minutes**

If the change doubles during month-end, the transfer takes 15.2 minutes, longer than the interval. From then on, the copy falls further behind with each round. Watch the **lag**, and never the schedule.

The shortest schedule that NetApp supports for asynchronous replication is 5 minutes for normal volumes, 15 for a whole SVM and 30 for FlexGroups. A shorter one may simply be skipped.

## 2. Mirror, vault or both

One engine, several policies:

| Policy | The destination keeps | For |
|---|---|---|
| `MirrorAllSnapshots` | The same snapshots as the source | Recovery |
| `XDPDefault` (vault) | Daily and weekly copies, longer than the source | Long retention |
| `MirrorAndVault`, `Asynchronous` | Latest state plus daily and weekly copies | Both |
| `Sync` | Each write, but continues if the link fails | Almost no loss |
| `StrictSync` | Each write, and stops the source if the link fails | No loss, less availability |

The difference between a mirror and a vault is important on the day when someone deletes a folder. A mirror repeats the deletion of old snapshots. A vault still has last month.

## 3. Copies without loss

| | Protects | Distance limit | Application notices |
|---|---|---|---|
| **SnapMirror Synchronous** | Chosen volumes | Low latency between sites | A failover by hand |
| **SnapMirror active sync** | Groups of LUNs, and files from ONTAP 9.19.1 | Less than **10 ms** round trip | Little: servers have paths to both sites |
| **MetroCluster** | The whole system | Metro distance, dedicated links | Little: the other site takes over |

Active sync needs a **mediator** at a third place. When the sites cannot see each other, both might continue. The mediator gives one of them the casting vote. If you put it in one of the two sites, it dies together with that site and helps nobody.

Every synchronous method adds the travel time to each write. With 5 ms round trip, a write that took 0.5 ms takes 5.5. A database that commits one thousand times in sequence needs 5.5 seconds and not half a second. Measure with the application before you promise "zero".

::: remember Schedule, transfer, lag
**Schedule** is a wish. **Transfer** needs time. **Lag** is the truth.
:::

## 4. What the storage does not know

**Databases.** A snapshot is like a power cut. Databases survive that, but for a clean restore, a tool such as SnapCenter prepares the database first. Data and logs must be captured at the same moment, by a consistency group, if they are on several volumes. For Oracle, many teams use Data Guard for the database and SnapMirror for the files around it ([[sap-ha-dr]]).

**Settings.** Volume replication copies data and not shares, permissions for export or addresses. **SVM DR** replicates the configuration as well. Without it, keep a script that rebuilds these settings, and test it.

**Errors.** Deletion and encryption are copied within minutes. Older snapshots at the destination are what helps, if nobody can delete them ([[netapp-operations]]).

## 5. The commands

**Create** (at the destination):

```text
::> snapmirror create -source-path svm_prd:ds01 -destination-path svm_dr:ds01_dr
      -policy MirrorAllSnapshots -schedule 15min
::> snapmirror initialize -destination-path svm_dr:ds01_dr
::> snapmirror show -fields state,status,lag-time,healthy
```

**Test** without touching the replication:

```text
::> volume clone create -vserver svm_dr -flexclone ds01_test
      -parent-volume ds01_dr -parent-snapshot <latest replicated snapshot>
```

**Fail over:**

```text
::> snapmirror update  -destination-path svm_dr:ds01_dr    # only if the source still lives
::> snapmirror quiesce -destination-path svm_dr:ds01_dr
::> snapmirror break   -destination-path svm_dr:ds01_dr
```

**Return:**

```text
# On the old primary: copy the new data back
::> snapmirror resync -source-path svm_dr:ds01_dr -destination-path svm_prd:ds01
```

**Stop before you press Enter on `resync`.** It makes the destination equal to the source and throws away everything written at the destination since the common snapshot. With source and destination exchanged, it deletes the business data of the last days. Read both paths aloud, with a colleague. If the old site holds data that was never copied before the disaster, clone it first, so that someone can search it later.

With VMware SRM, the storage adapter runs these steps ([[srm-deep-dive]]).

## 6. A plan that holds

1. Agree the recovery point for each group of systems.
2. Measure the change at the **busiest** time, and calculate the link from it.
3. Alarm when lag exceeds 80% of the agreed value.
4. Reserve space at the destination for what will be written there after a failover.
5. Write down which addresses, names, shares and export rules are needed.
6. Test on clones every month, and with a real failover and return once a year.
7. Lock some snapshots at the destination, with administrators other than those of the source.

```flashcards
Schedule 15 minutes, transfer 7.6 minutes: worst-case loss? | About 23 minutes.
What happens if the common snapshot is lost? | The whole baseline must be sent again.
Shortest supported schedule for normal volumes? | 5 minutes.
Sync or StrictSync: which one stops writes when the link fails? | StrictSync.
Where must the mediator be? | At a third location, separate from both sites.
Maximum round trip for active sync? | Less than 10 ms.
How do you test without stopping replication? | Clone the latest replicated snapshot at the destination.
Why is resync dangerous? | It discards everything written at the destination since the common snapshot.
```

## References

- NetApp, *How SnapMirror supports disaster recovery and data transfer*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/concepts/snapmirror-disaster-recovery-data-transfer-concept.html)
- NetApp, *Default protection policies*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/data-protection/default-protection-policies-concept.html)
- NetApp KB, *Minimum supported SnapMirror schedules*: [kb.netapp.com](https://kb.netapp.com/onprem/ontap/dp/SnapMirror/What_are_the_minimum_supported_SnapMirror_schedules)
- NetApp, *SnapMirror active sync prerequisites*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/snapmirror-active-sync/prerequisites-reference.html)
