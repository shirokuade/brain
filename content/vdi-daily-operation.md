---
title: VDI deep dive 2: a day in the life of 300 virtual desktops
group: infra
summary: What the team does after the launch. The hour before eight o'clock, a logon of 96 seconds taken apart and brought to 40, a CPU figure that is easy to misread, changing the image under 300 people, desktops that nobody uses, losing a host at eleven, release dates to watch, and seven interview questions.
order: 3.2
tags: vdi, horizon, omnissa, operations, logon time, logon monitor, cpu ready, golden image, dedicated desktops, reclaim, patching, support dates, nutanix ahv, interview questions
links: vdi-horizon, vdi-design-operations, project-itsm-private-cloud, vsphere-design-operations, ad-operations-security, windows-server-year, capacity-forecast-practice, service-level-negotiation, major-incident-practice, vmware-broadcom-changes, chargeback-finops
---

*Part 2 of the deep dive on [[vdi-horizon|virtual desktops]]. Previous: [[vdi-design-operations|sizing, protocols, images and security]].*

I launched a VDI service on VMware Horizon and expanded it from 30 to 300 dedicated desktops for developers whose code had to stay in isolated environments ([[project-itsm-private-cloud]]). This page describes what running such a service typically involves. The measurements and events are invented.

## 1. The hour before eight

VDI has a property that few other services have: **if it's down, people can't do anything at all.** No mail, no phone list, sometimes not even the ticket system in which they'd report it. So the day begins before the users do.

| At 07:15 | Good | Otherwise |
|---|---|---|
| A robot logs on, from outside and from inside | Under 45 s | Look *now*, not at 08:10 |
| Desktops ready and waiting | All assigned ones reachable | List of "agent unreachable" |
| Free space on the storage | Over 20% | Stop the image change of today |
| Hosts in the cluster | All, no alarms | Reserve is gone. Postpone maintenance |
| Certificates | Over 30 days | A ticket today |

The robot is the most valuable part. It tests the entire chain at once: gateway, sign-in, broker, desktop, profile. Five green lamps on five servers don't prove that a person can work.

## 2. A logon of 96 seconds

"It takes forever in the morning." Before anybody changes anything, the time is taken apart. Horizon's [Logon Monitor](https://docs.omnissa.com/Horizon-Administration-V2606/UsingtheLogonMonitor) writes it down for each session, by default under `C:\ProgramData\Omnissa\Logs`: scripts, group policy, profile, network, domain controller.

| Phase | Before | What was found | After |
|---|---|---|---|
| Broker and desktop | 4 s | | 4 s |
| Sign-in | 3 s | | 3 s |
| **Group policy and scripts** | **38 s** | A drive to a server that no longer exists. Windows waits for it | 11 s |
| **Profile** | **34 s** | 3.1 GB, of which 2.4 GB was a browser cache | 12 s |
| Desktop appears | 17 s | Seven programs that start by themselves | 10 s |
| **Total** | **96 s** | | **40 s** |

Not a single new server. This is usual: **the largest part of a slow logon is waiting, not calculating.** Whoever reaches for faster hardware first makes the waiting more expensive.

Two habits belong to it:

- Measure **ten logons** and take the middle one. The first of the day is always slower.
- Write the number into the monthly report. Logon time creeps upwards by a second a week, because each department adds "only one small policy".

## 3. The figure that's easy to misread

"The host shows 55% CPU, so it can't be the host." It can. What users feel is how long a virtual machine **waits for a core**: *CPU Ready*. vCenter shows this value in milliseconds per interval, and in the live view an interval is 20 seconds:

```text
Ready = 4,000 ms in 20,000 ms                =  20% for the whole machine
÷ 4 virtual processors                       =   5% per processor   → people begin to notice
```

Whoever forgets the division reports 20% and causes a panic. Whoever only looks at the host's load sees nothing at all.

**The usual cause** isn't the number of desktops but their width. A desktop with 8 virtual processors needs a gap for several of them at nearly the same time. If a developer asks for more processors because it's slow, the result can be that *everybody* becomes slower. First measure how many are really busy. Often four fast ones beat eight waiting ones.

## 4. Changing the image under 300 people

With **floating** desktops, you exchange the image, and at the next logon everybody has the new one. With **dedicated** desktops, as in a developer environment, each machine has its own life. After a year, 300 machines from the same template are 300 different machines.

So two different ways are needed:

| | Floating | Dedicated |
|---|---|---|
| Updates | New image, all at once or in waves | Like laptops: with a distribution tool |
| Way back | The previous snapshot, minutes | A snapshot for each machine, or repair |
| Own programs | Not possible, or in a separate layer | Yes, and that's the reason for them |
| Backup | Only the profile | The machine, or the rule "code belongs in the repository" |

**In waves, always.** Ten colleagues from IT, then 30 volunteers, then 100, then the rest, with at least a day between them:

```mermaid
flowchart LR
  A[10<br/>IT] --> B[30<br/>volunteers] --> C[100] --> D[160<br/>the rest]
  B -.->|fault found| S[Stop.<br/>Only 40 affected]
```

The volunteers are worth their weight in gold. Choose them so that **each kind of work** is represented: one with the old accounting program, one with two monitors, one who works from home. The fault in the image is nearly always in the program that IT doesn't use.

**The night before a change of image isn't the time for savings.** A new image for hundreds of machines means many gigabytes and a peak on the storage. If the backup is running at the same time, both take until the morning ([[san-troubleshooting]]).

## 5. Desktops that nobody uses

Dedicated desktops have a silent disease: they remain when the person has gone. Once a quarter:

```text
Assigned desktops                                 300
of which without a logon for 60 days               41     (14%)
at €55 a month each                                41 × 55 × 12  =  €27,060 a year
```

€27,000 is only the smaller part. Each of these machines is also **a computer without an owner**, with old rights, that nobody would notice being misused.

A procedure that causes no trouble: after 45 days a message to the user and their manager, after 60 days switch off, after 90 days keep the disk for another month and delete the machine. And the most important rule: whoever comes back receives a new desktop **within an hour**. Then nobody hoards. People don't hold on to old things because they need them, but because they're afraid of never getting them again.

## 6. Eleven o'clock: a host dies

Six hosts, 50 desktops on each. One fails. This is what happens, and what users see:

| Minute | Technology | User |
|---|---|---|
| 0 | Host gone | Picture freezes. Fifty people |
| 1 to 2 | The cluster notices and starts the machines on the others | "Connection interrupted" |
| 3 to 6 | Windows starts, 50 at the same time | Try again, wait |
| 6 to 10 | Logon | Desktop is back. **Unsaved work is gone** |

Say the last sentence before the first failure. High availability brings back the *machine*, not the open document. Programs with automatic saving and code in a repository are the real protection.

And who sits together? If all ten people of the payroll team are on the same host, one failure stops the payroll. Spread teams deliberately across hosts, just like the nodes of a cluster ([[vsphere-design-operations]]).

## 7. Dates on the wall

Horizon belongs to Omnissa today and no longer to VMware. For a service owner, that means two manufacturers with two calendars. From the [overview of support dates](https://endoflife.date/horizon), as of December 2026:

| Version | General support ends |
|---|---|
| 2212 (long-term) | 12 July 2026, **already past** |
| 2312 (long-term) | **23 April 2027** |
| 2503 (long-term) | 15 April 2028 |
| 2603 (long-term) | 14 April 2029 |

*Long-term* versions are the ones for a service that should be calm. Whoever is still on 2312 has less than four months. There's a second point in this change: from about version 2503 on, the product [needs licence keys from Omnissa](https://virtualizationreview.com/articles/2026/03/05/omnissa-horizon-update.aspx), and without them it runs in a limited mode. So clarify the keys *before* the update.

Since version 2512, Horizon can also run on Nutanix's hypervisor. That's interesting for negotiation, even if you stay: for the first time, the desktops no longer force the choice of what's underneath ([[vmware-broadcom-changes]]).

::: remember Ready, logon, image, owner, date
Every morning: is it **ready**? Every month: how long is the **logon**? Every change: the **image** in waves. Every quarter: which desktop has no **owner**? Every year: which support **date** is next?
:::

## 8. Interview questions

**"How do you operate a VDI service with 300 users?"**
"I check before the working day with a real logon. I measure logon time and CPU Ready over time, roll out changes in waves with volunteers from each kind of work, and clean up unused desktops each quarter."

**"Logon takes 90 seconds. What do you do?"**
"Split it into phases first. In most cases policy, scripts or the profile take the time, and much of it is waiting for something that no longer exists. Only when the phases are clean do I look at hardware."

**"The host is only half loaded, but users complain."**
"Then I look at CPU Ready per virtual processor and at the width of the machines. Many wide machines wait for each other even on a half-empty host."

**"How do you update dedicated desktops?"**
"Like physical ones, with a distribution tool and waves. After some time each is different, so I test with volunteers who represent the different kinds of work."

**"How do you justify the cost?"**
"With the reason for the service, for example that code doesn't leave the data centre. And with honesty: I show the unused desktops myself and give the capacity back."

**"What happens if a host fails?"**
"The machines restart on the others within minutes, but unsaved work is lost. I tell users this beforehand. The cluster has a reserve of one host, and teams are spread out."

**"What would you do differently today?"** *(Only your own answer fits here. A good structure: what you decided then, with which knowledge, what turned out differently, and what you'd check earlier.)*

::: gap Interview the copy of me
- ✏️ What was the longest logon time we ever had, and what was it?
- ✏️ How did we notice desktops that were no longer used?
- ✏️ Which application caused the most trouble in the image?
- ✏️ How did we get from 30 to 300: in waves, or at once?
:::

```flashcards
Why does a robot log on at 07:15? | It tests the whole chain from gateway to profile as a person would.
Where was most of the time in the 96-second logon? | In group policy and scripts (38 s) and in the profile (34 s).
4,000 ms of CPU Ready in 20 seconds, 4 virtual processors: per processor? | 5%.
Why can more virtual processors make desktops slower? | Wide machines have to wait longer for several free cores.
How do updates differ for dedicated desktops? | They are updated like laptops, because each one has become different.
41 of 300 desktops unused at €55 a month: cost a year? | About €27,000.
What does high availability not bring back? | Unsaved work.
When does general support for Horizon 2312 end? | 23 April 2027.
```

## References

- Omnissa, *Using the Logon Monitor*: [docs.omnissa.com](https://docs.omnissa.com/Horizon-Administration-V2606/UsingtheLogonMonitor)
- endoflife.date, *Omnissa Horizon*: [endoflife.date](https://endoflife.date/horizon)
- Virtualization Review (March 2026), *Omnissa Horizon update*: [virtualizationreview.com](https://virtualizationreview.com/articles/2026/03/05/omnissa-horizon-update.aspx)
- Omnissa Tech Zone, *Horizon 8 Architecture*: [techzone.omnissa.com](https://techzone.omnissa.com/resource/horizon-architecture)
