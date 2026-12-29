---
title: vRealize Automation deep dive: keeping a self-service cloud alive, and moving on
group: infra
summary: Three years after the launch. The half-built servers behind a green portal, comparing five lists that should agree, machines built past the portal, a clean-up that returns a whole host, treating workflows as software, what to do before October 2027, and seven interview questions.
order: 4.05
tags: vrealize, aria automation, vcf automation, orchestrator, day 2, reconciliation, orphaned machines, lease, reclamation, workflow testing, self-service, end of support, migration, interview questions
links: vrealize-automation, project-itsm-private-cloud, automation-self-service, vcf-architecture, vcf-migration-path, terraform-in-practice, chargeback-finops, capacity-forecast-practice, service-owner-year, problem-change-practice, infrastructure-business-case
---

*A deep dive that continues [[vrealize-automation|vRealize Automation: a self-service private cloud]].*

I introduced a vRealize self-service portal that cut provisioning time by 87% and had an automated disposal process ([[project-itsm-private-cloud]]). The launch of such a portal is the part that everybody remembers. This page is about the years afterwards, as they typically go, with invented figures.

## 1. Green portal, half-built server

The portal shows: "Deployment successful". The user signs in, and there's no backup, because that step failed silently in the night. Nobody finds out until the day on which a file has to be restored.

An order calls perhaps eight other systems. If each answers correctly 995 times out of 1,000:

```text
0.995⁸  =  96%    →   of 100 orders, 4 have a fault somewhere
```

With 80 orders a month, that's **three half-built servers a month**. So the question isn't whether it happens, but whether anybody sees it. Three rules:

1. **"Successful" means checked.** The last step asks the other systems: is there a backup job? Does the name resolve? Does monitoring know the machine? Only then does the light turn green.
2. **Every step has a counterpart.** If step 6 fails, steps 5 to 1 are undone, or the order stops *visibly* and waits for a person.
3. **The failure goes to the platform team**, not to the user. The user reads: "A colleague is working on it, by 14:00." An error code from Orchestrator helps nobody.

## 2. Five lists that should agree

Every machine is written down in several places. After a year they no longer match. A comparison once a week finds it, and it needs no special tool:

| Comparison | Example | Meaning |
|---|---|---|
| In the portal **and** in vCenter | 618 | In order |
| In the portal, not in vCenter | 22 | **Ghosts.** Deleted by hand. The user pays for nothing |
| In vCenter, not in the portal | 194 | Built past the portal, or older than it |
| In vCenter, not in the backup | 17 | **Dangerous.** Today |
| Name in the DNS without a machine | 88 | Sooner or later the name leads to somebody else's server |

```python
portal  = set(open("portal.txt").read().split())
vcenter = set(open("vcenter.txt").read().split())
backup  = set(open("backup.txt").read().split())

print("ghosts        ", sorted(portal - vcenter))
print("past the portal", sorted(vcenter - portal))
print("no backup     ", sorted(vcenter - backup))
```

A few lines, and they find more than many a product. The number **194** is the most interesting one. If it shrinks, the portal is winning. If it grows, there's a reason why people avoid it. Ask them. It's usually a missing size, a missing network or an approval that takes three days.

::: remember The truth lies in the difference
No single list is right. Compare them every week, and work on the **differences**. The most important one: what exists **without a backup**?
:::

## 3. Giving back

A portal makes ordering easy. If returning isn't just as easy, the cluster fills up faster than before. The machine that was "only for two weeks" is three years old.

**Expiry dates only work if they're real.** This sequence is polite and still has an end:

```mermaid
flowchart TB
  A[14 days before<br/>extend or return?] --> B{Answer?}
  B -->|extend| C[New date<br/>cost is shown]
  B -->|return| E[Switch off]
  B -->|none| D[On the date:<br/>switch off]
  D --> F[30 days of waiting<br/>one click brings it back]
  E --> F
  F --> G[Delete, and remove<br/>name, address, backup job]
```

Switching off isn't deleting. It's the most honest question you can ask. If nobody calls within 30 days, that was the answer.

In the invented example, 62 machines are removed in the first round:

```text
62 × 16 GB of memory   =  992 GB   ≈  one entire host
62 × 4 processors      =  248 virtual processors
62 × 100 GB            =  6.2 TB
```

Put this figure into the report: "**One host not bought.**" That's more vivid than "62 VMs deleted" ([[capacity-forecast-practice]]).

Not everything may be switched off like this. Production has a yearly question with a person who answers, and never an automatic shutdown.

## 4. Workflows are software

After three years there are perhaps 70 workflows. The colleague who wrote them works elsewhere now. In one there's a password from 2023. In another, the comment "do not touch!!".

What helps is what helps with every other software:

- **In version control.** Exported, with the reason for each change. If this isn't possible, then at least a dated export each week.
- **A second environment**, small, with its own vCenter folder. Never test changes in production, "just quickly".
- **An order that runs every night** and builds a machine, checks it and deletes it again. If it fails, something has changed: a certificate, a password, an interface. You learn it at 03:00 and not from the first user.
- **No passwords in the workflow.** They come from a vault, and each one has a date of expiry in the calendar.
- **Two people** who can explain each workflow.

The nightly order is the best of these. It takes an afternoon to set up, and it finds the most common cause of failures: not an error in your own work, but a change by a neighbour.

### The calendar of silent dates

| What expires | What happens | Remind |
|---|---|---|
| Certificates of portal and vCenter | Portal can't be reached, or orders hang | 60 days before |
| Service account for the directory | Machines are built but don't join the domain | 30 days before |
| Password of the appliance | You only notice it during the next update | Each quarter |
| Licence | Ordering is blocked | 90 days before |
| Template with an old operating system | New servers are insecure from the first day | Monthly |

The last line is easily overlooked. If the template is from March, every server built in December begins with nine months of missing updates. Rebuild it monthly, automatically.

## 5. Which version, until when?

The product has changed its name twice, and its support calendar with it. According to an [overview by CloudBolt](https://www.cloudbolt.io/vmware-administration/vrealize-automation/), a company that offers an alternative:

| Version | State |
|---|---|
| 7.x | Out of support. **No direct way** to version 9 |
| 8.0 to 8.17 | Out of support |
| **8.18.0 and 8.18.1** | Supported until **11 October 2027**. The last independent version |
| 9.x, *VCF Automation* | Only as part of VMware Cloud Foundation |

So whoever runs 8.18 has a good nine months to decide. "Decide" means more than "update", because some things don't come along: the pipelines are gone, several integrations have been removed, and scripts that use the programming interface have to sign in differently.

The technical path from [8.18.1 to 9.1](https://blogs.vmware.com/cloud-foundation/2026/07/27/modernizing-infrastructure-vmware-aria-automation-8-18-1-to-vmware-cloud-foundation-automation-9-1-upgrade-technical-deep-dive/) isn't an update of the existing servers. New ones are created, and the database is carried over. During this time the portal is closed. Two small requirements often cost the most time, because other teams have to provide them: a free block of **eight consecutive addresses** and a new name in the DNS.

### Three ways

| Way | Fits if… | Watch out |
|---|---|---|
| **Along to VCF 9** | You're moving there anyway | The machines come along. Your *own* workflows need work |
| **Replace the portal**, for example with a service catalogue plus Terraform | Only five simple products are ordered | Expiry, cost display and returns have to be built again |
| **Only the cloud's own tools** | Most new things are created there | What remains on site needs an owner |

Before choosing, count: **which products were really ordered in the last twelve months?** In many portals, five of 40 account for 90% of orders. Whoever knows this doesn't migrate 40 products. They migrate five and say goodbye to the rest.

## 6. The first four weeks after taking over such a portal

A situation that also makes a good interview question. You inherit a portal that "somehow runs":

1. **Week 1: watch.** Order a machine yourself, as an ordinary user, and write down everything that's strange. Read the last 100 failed orders and sort them by cause.
2. **Week 2: compare the lists.** First everything without a backup.
3. **Week 3: secure it.** Export workflows, find the passwords inside them, fill the calendar of silent dates, set up the nightly order.
4. **Week 4: talk.** With three teams that use the portal, and with **three that don't**. The second group tells you what to build next.

Change nothing in the first two weeks, except for the missing backups. A system that you don't understand is easy to improve into an outage.

## 7. Interview questions

**"You introduced a self-service portal. What came afterwards?"**
"The real work: making failures visible, comparing the portal with reality, and returning capacity. A portal without returns only accelerates growth." *(Then what was true in your own case.)*

**"How do you measure the success of a private cloud?"**
"Time from wish to use including waiting, the share of orders without rework, the number of machines built past the portal, and the capacity that came back."

**"Users go around the portal. What do you do?"**
"I ask them why, and I take the answer seriously. Mostly something is missing or an approval takes too long. Only when the official way is the fastest do I close the other one."

**"How do you test infrastructure workflows?"**
"With a small second environment, and an order every night that builds, checks and deletes a machine. Most failures come from changes in neighbouring systems, and that's exactly what this finds."

**"How do you deal with 40 catalogue products?"**
"I look at what was ordered in the last year. Usually a handful covers nearly everything. The rest is announced, hidden for a month and then removed."

**"vRealize Automation or Terraform?"**
"They answer different questions. Terraform describes the target state for teams that write code. A portal gives people without code a safe choice, with approval, expiry and price. Often the portal calls Terraform behind the scenes."

**"What would you do with version 8.18 today?"**
"Clarify first whether the company is going to VCF 9. If yes, clean up, then migrate only what's used. If not, name a successor in the spring, because support ends in October 2027 and the integrations take longer than the portal."

::: gap Interview the copy of me
- ✏️ Which systems did our workflows call, and which one failed most often?
- ✏️ How did the disposal process really work: with a reminder, with a waiting time?
- ✏️ What happened to the portal after I moved on?
- ✏️ How was the 87% measured: from the order, or from the approval?
:::

```flashcards
Eight calls, each correct 99.5% of the time: how many orders have no fault? | About 96%.
When may a portal say "successful"? | When it has checked the backup, name and monitoring, and not only built the machine.
What is a ghost in the comparison of lists? | A machine in the portal that no longer exists in vCenter.
Which difference is the most dangerous one? | Machines without a backup.
Why switch off before deleting? | If nobody calls within 30 days, that is the answer, and one click brings it back.
What does the nightly test order find? | Changes in neighbouring systems, such as certificates and passwords.
Until when is Aria Automation 8.18 supported? | 11 October 2027.
What do you count before migrating a catalogue? | Which products were really ordered in the last twelve months.
```

## References

- CloudBolt, *vRealize Automation: versions, support dates, VCF 9*: [cloudbolt.io](https://www.cloudbolt.io/vmware-administration/vrealize-automation/)
- Broadcom (July 2026), *Aria Automation 8.18.1 to VCF Automation 9.1: technical deep dive*: [blogs.vmware.com](https://blogs.vmware.com/cloud-foundation/2026/07/27/modernizing-infrastructure-vmware-aria-automation-8-18-1-to-vmware-cloud-foundation-automation-9-1-upgrade-technical-deep-dive/)
- Broadcom, *Upgrade Aria Automation to VCF Automation 9.0*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/deployment/upgrading-cloud-foundation/preparing-your-vcf-9-management-components/phase-3-import-and-upgrade-aria-automation-8-to-vcf-automation-9/upgrade-to-vcf-automation.html)
