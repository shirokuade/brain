---
title: VMware deep dive 4: interview questions with full answers
group: infra
summary: Ten senior questions about VMware platforms, each with a short answer, the reasoning behind it, and the follow-up to expect. Includes a mock calculation and an honest answer about Broadcom.
order: 1.4
tags: vmware, interview, questions, answers, vsphere, ha, drs, cpu ready, admission control, srm, dr, broadcom, licensing
links: vmware-vsphere, vsphere-internals, vsphere-design-operations, srm-deep-dive, vmware-broadcom-changes, project-nonerp-platform
---

*Part 4 of the [[vmware-vsphere|VMware chapter]]. Previous: [[srm-deep-dive|SRM in depth]].*

Say your answer aloud before you read. ✏️ marks a place for a personal detail.

### 1. "A virtual machine is slow. What do you do?"

**Short.** I ask what changed and who else is affected, and then follow the resources from the host inwards.

**Full.** One slow machine suggests its own size or its own application. Many slow machines on one host suggest the host. Many on one datastore suggest storage. Then I check in order: ready time, ballooning and swapping, disk latency divided into array and host, dropped packets. If all are normal, the cause is inside the guest, and I continue there with the same method ([[vsphere-design-operations]]).

**Trap:** "I would add CPUs." More virtual CPUs can make a waiting machine slower.

### 2. "Explain CPU ready to a manager."

"The machine had work to do, but it stood in a queue for a processor. The machine itself cannot see the queue. It only feels slow." For the technical part: 4,000 ms on the 20-second chart, for four virtual CPUs, is 5% each. That is about where I start to look closer.

### 3. "A host disappears. How does HA decide?"

**Short.** It looks for a second sign of life before it restarts anything.

**Full.** The primary agent misses the network heartbeat and looks at the heartbeat datastores. No sign there: the host is dead, and its machines restart elsewhere. A sign there: the host lives, but it is isolated or the network is divided. An isolated host follows its own instruction, either to keep the machines running or to stop them. File locks prevent the same machine from running twice.

**Next question: "How long is the interruption?"** Detection takes well under a minute, and then the guest and the application must start. In practice it is some minutes, and the application usually decides how many.

### 4. "Can we use the spare capacity?"

**Short.** Only if someone accepts in writing that machines may not come back after a failure.

**Full.** Then I offer alternatives, because the need is real: find oversized machines, switch off forgotten ones, or place test systems on the spare and agree that they are stopped in an emergency. I also mention something few people know: percentage-based admission control counts reservations and not real use. A cluster can pass the check and still be too full ([[vsphere-internals]]).

### 5. "Size a platform for 1,200 machines."

**Short.** Measured shared peak, divided by what one host may carry, plus growth, separation and spares.

**Full, with numbers.** 1,800 GHz measured. A host carries 87 GHz at 70% load, so 21 hosts. Growth of 20% for three years brings 36. Divided into production, test and management with their own spares, it becomes about 44. Memory is calculated the same way, and the larger result wins. I would order for 18 months and prepare the space for the rest.

This is a familiar size: I was project manager and technical lead for a platform of about 1,200 machines on 192 blades. ✏️ Add how the clusters were divided, and what the 192 included.

### 6. "What would you not virtualise?"

**Short.** Very little for technical reasons, some for licences.

**Full.** Oracle regards VMware as soft partitioning, so a database may require licences for many hosts. That is a contract question, so I would involve licence experts, and often choose a separate cluster or other hardware. Also systems that a vendor supports only on certain hardware, and systems that need devices such as special cards. "It is too important" is not a reason, because a virtual machine is easier to recover than a physical server.

### 7. "How do you design recovery for the virtual estate?"

**Short.** Targets from the business, machines placed so that they can move together, SRM for the order, and tests with real users.

**Full.** Data loss is decided by the replication, and time by the plan. Databases use their own replication. New machines are found by a weekly comparison. And I plan the way back, since copying 100 TB home at 100 MB per second takes almost twelve days ([[srm-deep-dive]]).

✏️ Add: what SRM controlled in your environment, and with which replication.

### 8. "Planned migration or disaster recovery?"

A planned migration shuts machines down, copies the last changes and stops at any error. Disaster recovery uses the last copy and continues past errors, because the old site may be gone. If the old site is still alive, even weakly, I try the planned migration first. It loses nothing.

### 9. "What does Broadcom's purchase of VMware mean for us?"

**Short.** Subscription, bundles, higher prices for many, and dates that force a decision.

**Full.** General support for vSphere 8 ends in October 2027. Version 9 comes only within bundles. So there are three honest options: stay and make the estate smaller, move part of it, or leave. Before negotiating, I would count cores and list the features actually used, find what can be switched off, and test one alternative *including backup and recovery*, because that is where alternatives differ most. Leaving 1,000 machines behind is a project of one to three years. Someone who says "six months" has not counted the backup jobs ([[vmware-broadcom-changes]]).

**Trap:** complaining about the vendor. Show a decision method.

### 10. "Tell me about the largest platform you built."

**Situation.** The company needed one platform for its non-ERP systems.
**Task.** I was project manager and technical lead in 2016 and 2017.
**Action.** Design, specifications, vendor evaluation and delivery. ✏️ Add one difficult decision and why you made it.
**Result.** About 1,200 machines, 192 HPE blade servers and 2 PB of storage. ✏️ Add one thing that you would do differently.

The two ✏️ lines are what the interviewer will remember. Scale is impressive for ten seconds. Judgement lasts for the whole interview ([[project-nonerp-platform]]).

::: remember Short, full, limit
Give the **short** answer first. Give the **full** reasoning if they want it. End with a **limit**: what it depends on, or what you would check.
:::

```flashcards
Many slow machines on one datastore: where do you look first? | At storage and its path.
Why can more virtual CPUs make a machine slower? | More of them have to be scheduled, so it waits longer on a busy host.
What must HA see before it calls a host dead? | No network heartbeat and no sign on the heartbeat datastores.
What decides data loss, and what decides recovery time? | Replication decides the loss, the plan and the people decide the time.
When does general support for vSphere 8 end? | 11 October 2027.
What must be tested when piloting another hypervisor? | Backup and recovery, not only running machines.
```

## References

- Broadcom, *vSphere documentation*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vsphere.html)
- Broadcom KB 459135, *End of general support for vSphere 8.0*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/459135/end-of-general-support-for-vsphere-80.html)
- Oracle, *Partitioning Policy*: [oracle.com](https://www.oracle.com/assets/partitioning-070609.pdf)
- VMware, *Live Site Recovery: operational limits*: [docs.vmware.com](https://docs.vmware.com/en/VMware-Live-Recovery/services/vmware-live-site-recovery/GUID-3AD7D565-8A27-450C-8493-7B53F995BB14.html)
