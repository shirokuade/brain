---
title: Private cloud today 2: from vSphere and vRealize to VCF 9, and whether to go
group: infra
summary: Two ways to bring an existing estate in, the list of small things that stop it, the order for the old vRealize products, a plan that ends before October 2027, a decision with numbers, and seven interview questions.
order: 4.2
tags: vcf 9, converge, import, migration, vsphere 8, aria automation, enhanced linked mode, lifecycle manager images, nsx, distributed switch, end of support, upgrade order, decision, interview questions, private cloud
links: vrealize-automation, vcf-architecture, vmware-broadcom-changes, vsphere-design-operations, data-center-migration-playbook, dc-move-planning, vmware-srm, tender-rfp-evaluation, architecture-worked-case, vmware-interview
---

*Part 2 of the deep dive on [[vrealize-automation|private cloud]]. Previous: [[vcf-architecture|how VCF 9 is built]].*

This too isn't a project of mine. It rests on Broadcom's documentation as of December 2026, and on planning as in any large migration ([[data-center-migration-playbook]]). Versions change quickly. Check every condition before a real project.

## 1. Two dates that belong on one page

- **11 October 2027:** general support for vSphere 8 ends ([[vmware-broadcom-changes]]).
- **11 October 2027:** the same for [Aria Operations 8.18](https://knowledge.broadcom.com/external/article/422643/end-of-general-support-for-vmware-aria-o.html).

It's December 2026. That leaves a little over nine months. Take away a freeze at year-end, a summer and the time for ordering, and about **six months of working time** remain. Not deciding is therefore a decision too, for running without support.

## 2. Nobody has to start from zero

An existing vSphere estate can be taken over *in place*. The machines stay where they are. There are [two ways](https://blogs.vmware.com/cloud-foundation/2026/04/16/converging-vmware-vsphere-to-vmware-cloud-foundation-9-0-the-top-10-questions-answered/):

```mermaid
flowchart TD
  A[Existing vCenter<br/>with its clusters] --> B{Is there already<br/>a VCF fleet?}
  B -->|no| C[Convert:<br/>it becomes the<br/>management domain]
  B -->|yes| D[Import:<br/>it becomes a<br/>workload domain]
  A --> E[Or: build new<br/>beside it and<br/>move machines]
```

**Converting** has the stricter conditions. **Importing** also accepts vCenter and ESX from 8.0 U1, so the hosts needn't all be on version 9 beforehand. Each takes over the *whole* vCenter with all clusters. You can't bring in half of one.

**New beside it** is the third way. It needs hardware, but it gives you a clean start and a real way back. If a third of the hosts is to be replaced anyway, it's often the calmest one.

## 3. What stops it: usually small things

From Broadcom's [list of supported configurations](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/deployment/converging-your-existing-vsphere-infrastructure-to-a-vcf-or-vvf-platform-/supported-and-not-supported-configurations.html) and the questions above:

| Check | Condition | Why it's often a surprise |
|---|---|---|
| Virtual switch | Distributed switch, 8.0 or later. Management interfaces on it | Old clusters still have standard switches |
| Addresses of the hosts | Fixed, not by DHCP | |
| Network cards | At least 10 Gbit/s. In 9.1, 1 Gbit/s is accepted for everything except vSAN | A remote office with 1 Gbit/s and vSAN |
| vCenters linked with each other | Enhanced Linked Mode **isn't supported** and must be removed | Many estates have used it for years |
| Updates of the hosts | By **image** and no longer by baselines | Someone has to build and test the images |
| Hosts | 2 with external storage, 3 with vSAN, 4 for high availability | |
| Storage | Any vSphere type, shared by all hosts, with some room | vVols still exist but are being phased out |
| Hardware | On the compatibility list for version 9 | **The most expensive line**: an old storage card can end the plan |
| Around it | Backup, disaster recovery, monitoring, drivers | Each manufacturer has its own date for version 9 |

Make this table for *your* clusters in the first week, with green and red. It takes two days and decides about a year. The last two lines aren't in the documentation for the conversion, but they stop more projects than all the others.

## 4. The order for the old vRealize products

For Operations and Automation, there's a [path with a fixed order](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/deployment/upgrading-cloud-foundation/preparing-your-vcf-9-management-components/upgrading-management-components.html):

1. Bring **Aria Suite Lifecycle** to the required patch level.
2. **Operations** first. With it comes the new fleet management.
3. From there **Automation** (from 8.18) and Operations for Networks.
4. **Not** upgradeable: *Operations for Logs* and *Workspace ONE Access*. These are installed new. For the logs there's a way to take data along.

The fourth point deserves attention. The sign-in for the portal often depended on Workspace ONE Access. So groups, roles and logins have to be planned anew. *Whoever only plans the software and not the sign-in has a portal on Monday that nobody can get into.*

And three things to look at in Automation itself:

- **Own workflows** in Orchestrator, with addresses and passwords written into them.
- **Pipelines**, which no longer exist in version 9 ([[vrealize-automation]]).
- **Templates nobody has ordered for a year.** Leave them behind.

## 5. Nine months in a plan

An invented estate: 40 hosts, 900 machines, one vCenter for production and one for the test environment.

| When | What | Finished when |
|---|---|---|
| January | Table with red and green, hardware list, prices | The decision can be made |
| February | Decision and order | Signed |
| March | Upgrade Operations. Test environment: convert. Break it. Repeat | Two complete runs, written down |
| April | Build images, remove linked mode, clear up switches | Production is "green" |
| May | Automation and sign-in | One team orders through the new portal |
| June | Production: import, cluster by cluster | Machines run, **restore tested** |
| July | Nothing. Holidays | |
| August | Leftovers, disaster recovery test | Business has signed |
| September | *Reserve* | |

Two things carry this plan. The test environment goes **first and becomes the management domain**, so that the hardest step is practised where it hurts least (check beforehand whether its hardware is up to the job). And September is empty. If you fill it, you've planned without a reserve.

## 6. Go or not? A calculation

An invented comparison over five years, for 40 hosts with 2 × 32 cores, that is 2,560 cores:

```text
                                A: VCF, as it is   B: VCF, 26 hosts   C: other platform
Cores                              2,560              1,664              1,664
Licences, 5 years                  4.5 m              2.9 m              1.1 m
Move and training                  0.4 m              0.6 m              1.4 m
Extra operations while learning    0.1 m              0.1 m              0.5 m
Sum                                5.0 m              3.6 m              3.0 m
```

*All prices are assumptions (€350 per core and year for VCF, €130 for the alternative). Ask for quotations.*

What does this show?

- The step from **A to B** saves 1.4 million and needs no new manufacturer. It's always the first one.
- From **B to C** it's another 0.6 million, and with it comes the risk of a large migration under time pressure. If C is delayed by half a year and needs both platforms in parallel, the advantage is gone.
- But C also has a value that isn't in the table: at the *next* renewal you'll be able to choose.

A sensible answer is often: **B now, with a contract that's as short as possible, and C tried out seriously with 50 machines.** Whether the features of VCF are worth it is decided by a simple question: which of them will we *use* in twelve months, and who will run them? NSX, self-service and Kubernetes that nobody uses are the most expensive items on the bill.

## Seven interview questions

**1. What is VCF, in two sentences?**
"The products of a VMware data centre as *one* system: computing, storage, network, operations and self-service, installed and updated together. The gain is less integration work, the price is less freedom in choosing single parts."

**2. You know vRealize. What would you have to learn?**
"The ideas remain: catalogue, limits, lifetimes, workflows. New to me are the levels of fleet and domain, NSX as a fixed part, and the Kubernetes-like way of ordering. I'd build a small lab first and then a test environment." *(Say openly how far your own hands-on experience with version 9 goes.)*

**3. How would you bring 900 machines from vSphere 8 to VCF 9?**
"In place, if the hardware allows it. First the table of conditions. Then convert the test environment, twice. Then import production, cluster by cluster, with a tested restore after each step. The machines keep running, but I'd announce a maintenance window anyway."

**4. Which prerequisite do people overlook?**
"Technically linked mode, baselines and old network cards. In practice the products around it: is the backup software certified for this version? And the sign-in, because the old access component can't be taken along."

**5. The boss asks: "Why don't we simply leave VMware?"**
"It may be right. I'd answer with three numbers: licences over five years for the *reduced* estate, the cost of the move, and the months until October 2027. If the time isn't enough, a short contract is the bridge, and we prepare the exit without pressure."

**6. How do you design the domains for a company with ERP, office systems and a plant?**
"By what has to be updated or fail separately. The ERP its own, because it has its own calendar. The plant its own, or even its own instance, because it must work when the line to the head office is down. Everything else together. More domains means more vCenters and more reserves, so I'd need a reason for each one."

**7. How do you know that the migration was a success?**
"Not by the version number. By four values that I noted before: the time from an order to a running machine, faults per month, cost per machine, and how long an update takes. If none of them has become better, we've had a renewal and not an improvement."

::: gap Interview the copy of me
- ✏️ Which conditions from the table would our estate have failed in those days?
- ✏️ Question 2: what have I tried myself since, for example in a lab?
- ✏️ Do I know the four values of question 7 for our private cloud, besides the 87%?
:::

::: remember Table, test, import, reserve
First the **table** of conditions. Convert the **test** environment. **Import** production. Leave one month as a **reserve**. And shrink before you sign.
:::

```flashcards
Difference between converting and importing? | Converting makes a vCenter the management domain. Importing adds it as a workload domain to an existing fleet.
What must be removed before going to VCF 9? | Enhanced Linked Mode.
How are hosts updated in VCF 9? | With images, no longer with baselines.
Which Aria component is upgraded first? | Aria Operations (after patching Suite Lifecycle).
Which two components have to be installed new? | Operations for Logs and Workspace ONE Access.
When does support for vSphere 8 and Aria Operations 8.18 end? | 11 October 2027.
Which saving needs no new manufacturer? | Shrinking the number of cores.
Which question decides whether VCF is worth it? | Which of its features will we use in twelve months, and who will run them?
```

## References

- Broadcom (April 2026), *Converging vSphere to VCF 9.0: the top 10 questions answered*: [blogs.vmware.com](https://blogs.vmware.com/cloud-foundation/2026/04/16/converging-vmware-vsphere-to-vmware-cloud-foundation-9-0-the-top-10-questions-answered/)
- Broadcom, *Supported and Not Supported Configurations to Converge to VCF* (9.1): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/deployment/converging-your-existing-vsphere-infrastructure-to-a-vcf-or-vvf-platform-/supported-and-not-supported-configurations.html)
- Broadcom, *Upgrading Management Components with Aria Suite Lifecycle to Version 9*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/deployment/upgrading-cloud-foundation/preparing-your-vcf-9-management-components/upgrading-management-components.html)
- Broadcom KB 422643, *End of General Support for VMware Aria Operations 8.18*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/422643/end-of-general-support-for-vmware-aria-o.html)
