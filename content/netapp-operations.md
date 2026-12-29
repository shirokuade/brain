---
title: NetApp deep dive 3: operations, performance, ransomware protection and interview questions
group: infra
summary: Running ONTAP well: the seven things to look at each day, a method for slow storage, limits and guarantees, updates without surprises, protection against attackers, and eight interview questions.
order: 6.3
tags: netapp, ontap, operations, monitoring, latency, qos, aggregate full, active iq, non-disruptive upgrade, autonomous ransomware protection, snaplock, tamperproof snapshot, interview
links: netapp-ontap, ontap-internals, snapmirror-dr, storage-fundamentals, zero-trust-security, capacity-planning, vsphere-design-operations, itil-incident-problem-change
---

*Part 3 of the [[netapp-ontap|NetApp chapter]]. Previous: [[snapmirror-dr|SnapMirror and recovery]].*

Storage is quiet for months and then wrong for everybody at once. Good operation consists of small, regular looks at a few numbers, so that surprises become rare. This page is general practice based on NetApp's documentation.

::: gap Interview the copy of me
- Which storage problem do I remember best, and how did we find the cause?
- What did our daily check contain?
- Were snapshots locked or copied under separate administrators?
:::

## 1. The daily look

| Question | Command | Act when |
|---|---|---|
| Can each controller take over? | `storage failover show` | Anything but "true" |
| How full are the pools? | `storage aggregate show -fields percent-used` | 80% plan, 85% act |
| How full are volumes, and with snapshots? | `volume show -fields percent-used,snapshot-space-used` | 90% |
| How old is the copy? | `snapmirror show -fields lag-time,healthy` | Lag near the agreed value |
| Which volume is slow? | `qos statistics volume latency show` | Much higher than usual |
| What happened tonight? | `event log show -severity ERROR` | Anything new |
| What does the vendor see? | Digital Advisor | A risk marked high |

The first line is the most important. A pair that cannot take over looks perfectly healthy, until the day you need it.

## 2. "Storage is slow"

```mermaid
flowchart TD
  A[Which volumes?<br/>Since when?] --> B[Latency per volume]
  B --> C{Where is the time?}
  C -- Network --> N[Ports, errors, MTU]
  C -- Processing --> P[Controller load,<br/>background jobs]
  C -- Disk --> D[Pool full, rebuild,<br/>busy disks]
  C -- Limit --> Q[A limit set by us]
  C -- Nowhere --> H[Look at the server]
```

`qos statistics volume latency show` divides the delay by layer, so you need not guess. "Nowhere" is a common and valuable result. If ONTAP answers in 0.4 ms while the server measures 15, the time is lost between them: a queue in the server, a bad cable or a missing path ([[vsphere-design-operations]], [[san-fibre-channel]]).

**An invented example.** Each night at 01:00, the ERP becomes slow. ONTAP shows 12 ms, nearly all under *disk*. At 01:00, backup, a database reorganisation and three replication baselines start. No component is defective. The remedy is a timetable, and a limit for the backup.

**The forgotten limit.** Two years ago, somebody gave a test volume a limit of 500 operations per second. It has since become production. Look for limits before you order hardware.

## 3. Limits and guarantees

| Tool | Purpose |
|---|---|
| **Maximum** | Stops one workload from taking everything |
| **Minimum** | Reserves speed for a critical one. It is no miracle, because an overloaded system cannot keep every promise |
| **Adaptive** | The limit grows with the size of the volume |

ONTAP brings three adaptive classes, which are a ready-made service catalogue:

| Class | Expected | Peak |
|---|---|---|
| `extreme` | 6,144 per TB | 12,288 |
| `performance` | 2,048 per TB | 4,096 |
| `value` | 128 per TB | 512 |

(Operations per second.) A volume of 5 TB in the class `performance` may expect 10,240 and reach 20,480. Now the discussion with the application owner is about a class and its price, and not about disks ([[chargeback-finops]]).

## 4. Updates

ONTAP updates one controller while its partner carries both. The word "non-disruptive" is true for servers that are prepared.

1. Check compatibility of servers, adapters, VMware and backup tools.
2. Run the upgrade advisor.
3. **Count the paths** of each server. One path means one outage.
4. Check that each controller carries less than half of its capacity in the chosen hours.
5. Update the recovery site first, and wait a week. Check that replication between the two versions is supported.
6. Then the production site.

## 5. When someone wants to destroy the data

An attacker who has reached an administrator account removes the snapshots first. So protection against *deletion* is worth more than another copy.

| Protection | What it does | Limit |
|---|---|---|
| **Locked snapshots** | Nobody can delete them before their date, not even an administrator | A wrong date fills the system and cannot be corrected |
| **Two-person approval** (multi-admin verification) | Dangerous commands need a second administrator | Two accounts on the same laptop are one person |
| **Detection** (ARP) | Notices encryption and takes a snapshot | Reports late or falsely sometimes |
| **Copy with other administrators** | Survives the loss of the first system | Must have separate sign-in |

**Detection has improved quickly.** It started with file volumes, which needed a learning time of about 30 days. From ONTAP 9.16.1, a trained model works for normal file volumes at once. From **9.17.1**, it also covers **block storage**, with an evaluation time of two to four weeks. From 9.18.1, it is switched on by default for new volumes on all-flash systems. Older advice that it is "only for files" is out of date. Check the version that you run.

Test the lock. Try to delete a locked snapshot with the strongest account you have, and keep the error message as evidence for the auditor.

::: remember Takeover, trend, time, theft
Each day: can the partner **take over**? What is the **trend** in space? How old in **time** is the copy? Could a **thief** delete it?
:::

## 6. How it usually fails

| What people see | Cause | Prevention |
|---|---|---|
| Many machines stop together | A thinly provisioned pool is full | Alerts at 80%, and a plan for ordering |
| An outage during a "harmless" update | A server with one path | Count the paths |
| The recovery copy is 40 days old | Replication broke, and the alarm went to someone who had left | Alarm to a team, and a monthly test |
| Snapshot space explodes | A database was reorganised | Its own volume with a shorter schedule |

## 7. Eight questions

**1. "Why are snapshots cheap?"** Because ONTAP never overwrites a block. A snapshot keeps the old pointers, so it uses space only for what changes later.

**2. "Why are writes fast?"** They are confirmed when they are in protected memory on both controllers. The disks receive them later, in an ordered stream. The limit appears when the disks cannot keep up ([[ontap-internals]]).

**3. "Design recovery for a VMware estate."** Agree on targets, place machines that belong together on the same volumes, replicate to meet the target *with transfer time included*, let SRM order the start, test on clones and watch the lag.

**4. "Mirror or vault?"** A mirror is for returning quickly to now. A vault is for returning to last month. Most companies need both.

**5. "Users say storage is slow."** I ask which system and since when, look at the latency by layer, and compare with the server's view. If storage is innocent, I say so with a graph and help to continue the search.

**6. "How do you protect storage from ransomware?"** I start with who can delete. Locked snapshots, a second approver, a copy under other administrators, and then detection. Finally a restore test, since protection without restore is only a hope.

**7. "When is MetroCluster worth it?"** When the business has calculated that even minutes of lost data cost more than a second system and dedicated links. And when applications can also move, because storage alone does not keep a business running.

**8. "Tell me about a NetApp platform you built."** The non-ERP platform: 2 PB of hybrid storage for about 1,200 virtual machines in a primary data center and a recovery site. I was project manager and technical lead, wrote specifications and evaluated vendors. ✏️ Add how you sized it, and what you would do differently ([[project-nonerp-platform]]).

```flashcards
Which daily check is the most important, and why? | Whether each controller can take over, because a broken pair looks healthy.
ONTAP says 0.4 ms, the server says 15 ms: where is the problem? | Between them: queue, cable, path or the server itself.
Adaptive class "performance", 5 TB: expected operations per second? | 10,240.
Since which version does ransomware detection cover block storage? | ONTAP 9.17.1.
What does an attacker with administrator rights delete first? | Snapshots and backups.
Danger of locking snapshots with a wrong date? | They cannot be removed, and may fill the system.
Which site is updated first? | The recovery site, after checking that replication between versions is supported.
```

## References

- NetApp, *Autonomous Ransomware Protection: release history*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/anti-ransomware/release-history-arp.html)
- NetApp, *Snapshot locking*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/snaplock/snapshot-lock-concept.html)
- NetApp, *Monitor and manage cluster performance*: [docs.netapp.com](https://docs.netapp.com/us-en/ontap/pdfs/sidebar/Monitor_and_manage_cluster_performance_using_the_CLI.pdf)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
