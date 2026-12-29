---
title: Azure deep dive 4: cost, and design questions with full answers
group: cloud
summary: Why the bill surprises, a calculation that shows when a commitment saves and when it costs, the rules for giving one back, a monthly routine, and seven design questions of the kind an architect gets, answered with what was given up.
order: 1.4
tags: azure, cost, finops, reservations, savings plan, hybrid benefit, spot, right-sizing, budget, tags, design questions, az-305, architecture interview, trade-off, well-architected
links: azure-architecture, azure-network-deep-dive, azure-identity-governance, azure-recovery, chargeback-finops, capacity-planning, azure-app-service, enterprise-architecture, certifications
---

*Part 4 of the [[azure-architecture|Azure chapter]]. Previous: [[azure-recovery|recovery and backup]].*

In a data centre you pay before, and then the hardware waits for you. In Azure you pay afterwards, for everything you forgot. Both can be calculated. Prices and discounts on this page are **invented round numbers**, because the real ones change by region and month. The method doesn't change.

## 1. What makes the bill

| Surprise | Why | Cure |
|---|---|---|
| Servers "switched off" still cost money | Shut down inside Windows, but not *deallocated*. And the disks cost in any case | Stop them from Azure; delete what nobody needs |
| Logs cost more than the server | Everything is collected, in detail, for ever | Choose what, and how long |
| Traffic | Leaving a region, or passing a peering, is charged | Keep parts that talk a lot together |
| Test costs as much as production | It was copied | Smaller sizes, switched off at night |
| Orphans | The server was deleted; disk, address and snapshots stayed | A monthly list |

The simplest saving has nothing to do with contracts. A test server that runs from 8 to 18 on working days needs 50 of the 168 hours in a week. Switching it off for the rest saves **70%** of its computing cost. No discount in the price list comes near.

## 2. When does a commitment pay?

You promise Azure to use something for one or three years, and get a discount.

| | Reservation | Savings plan |
|---|---|---|
| You promise | This type of machine, in this region | An amount of money per hour, for computing |
| Discount | Higher | Lower |
| Flexible | Little | Between types and regions |
| Good for | The database that runs for three years | A landscape that is changing |

Unused hours are **gone**. They don't move into the next hour. So the question isn't "how high is the discount?" but "how many hours of the week do I really use it?".

```text
Break-even = 1 − discount
40% discount  →  worth it if used more than 60% of the time
30% discount  →  worth it if used more than 70% of the time
```

### Calculated

An application needs 40 units day and night, and 100 units during 50 office hours a week. One unit costs 1 per hour, and the reservation gives 40% off.

```text
Without a commitment
  40 × 168 + 60 × 50              =  9,720 a week

Reserve everything (100)
  100 × 168 × 0.6                 = 10,080      more expensive than nothing!

Reserve only the base (40)
  40 × 168 × 0.6 + 60 × 50        =  7,032      28% saved
```

The upper 60 units run for 50 of 168 hours, which is 30%. That is far below 60%, so they must stay without a commitment. **Commit to the floor, not to the ceiling.** And first remove what is too large. Whoever reserves an oversized server has frozen the mistake for three years.

### What if you were wrong?

- A **savings plan** can't be cancelled or returned ([documentation](https://learn.microsoft.com/en-us/azure/cost-management-billing/savings-plan/savings-plan-overview)).
- A **reservation** can be returned, up to 50,000 US dollars in any twelve months. No fee is charged at present, and Microsoft reserves the right to one.
- **Exchanging** computing reservations is still allowed. For those bought after **1 February 2027** it ends wherever a savings plan exists. Older ones keep one last exchange ([documentation](https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/exchange-and-refund-azure-reservations)).

So from February 2027, a wrong reservation can no longer be exchanged quietly. Buy in several small portions, some each quarter, and not everything on one day. Then something is always about to expire, and you can adjust.

Two more discounts are easily forgotten. With **Azure Hybrid Benefit** you bring Windows and SQL Server licences that you already own, if they have active Software Assurance or a subscription. **Spot** machines are very cheap and can be taken away at short notice, which suits calculations that can continue later.

## 3. The monthly half hour

1. **What changed?** Compare with last month by resource group. Look at the three largest differences and nothing else.
2. **Who owns it?** Costs without an owner tag. The number should fall every month.
3. **What is asleep?** Machines below 5% processor, disks without a machine.
4. **What is running out?** Commitments that end in the next 60 days.
5. **One figure for the business:** cost *per invoice*, not in total. If the total rises by 10% and invoices by 30%, that is good news.

A budget in Azure sends a message, and by itself it **stops nothing**. So send the warning at 80% of the *forecast*, and to somebody who can act. More on how to charge the departments in [[chargeback-finops]].

## 4. Seven design questions

They are my own exercises in the style of an architect's interview, and not questions from an exam. The good answer has always the same shape: **ask about the need, decide, say what you gave up.**

**1. A department wants its application "highly available". What do you do?**
Ask what one hour of downtime costs, and at which time. "Highly available" costs between nothing and double. For an internal tool that may be down for four hours, one region with zones and a tested backup is enough. *Given up:* survival of a regional failure, and the department has agreed to it in writing.

**2. 200 branches must reach an application in Azure. Hub and spoke or Virtual WAN?**
At this number I would take Virtual WAN, because the routing is done for me. *Given up:* some control, and a lower basic price. With eight branches I would answer the other way round ([[azure-network-deep-dive]]).

**3. An application stores passwords for its database in a configuration file. The supplier is gone. What now?**
Three steps, each useful alone. Today: change the password, and put it into Key Vault, with the platform inserting it at the start. This month: allow the database only through a private endpoint. Later, if somebody can change the code: managed identity. *Given up:* the perfect solution first. The risk falls today, and not at the end of a project.

**4. A 20 TB file server should move to Azure. The office has a line of 1 Gbit/s.**
Calculate first. At 70% use that is about 87 MB per second, and 20 TB need roughly **64 hours**, so one weekend and a bit. So copy in the background, repeat with the differences, and switch on a Saturday. A device sent by post isn't needed. More important: how many milliseconds away are the users? Office programs open files with many small questions, and at 30 ms each it feels broken. Perhaps the files should stay, or the cache should.

**5. The finance director asks why the cloud is more expensive than the old servers.**
"Because we rented the old servers' size, and pay for it day and night." First measure and shrink, then switch off at night, and commit to the base at the end. Then compare honestly: the old calculation often left out power, the room, and the people. And if a steady load is still cheaper at home, say so. That happens, and saying it earns more trust than any slide.

**6. Kubernetes, App Service or virtual machines?**
Who will operate it at three in the morning? With three web applications and a small team: App Service. With thirty services and a platform team: Kubernetes. If the supplier only supports an installed program: a virtual machine, and no shame in it. *Given up:* with App Service the control, with Kubernetes the quiet, and with machines the platform's help ([[kubernetes]]).

**7. Data must stay in the EU. Is a region in Sweden enough?**
It's necessary and not sufficient. I'd check five things: the replica's region, the backups' region, the logs, services without a region, and who gives support from where. Policy can enforce the first ones ([[azure-identity-governance]]). The last is a question of contracts, and I would bring in the data protection officer *before* the design and not after it.

::: gap Interview the copy of me
- ✏️ What did our Azure applications cost in the first month compared with the estimate, and what was the largest difference?
- ✏️ A design where I chose the simpler solution on purpose. What did I give up, and would I do it again?
- ✏️ Which question of the AZ-305 topics did I find hardest, and how did I learn it?
:::

::: remember Shrink, sleep, commit
In this order: first make it **smaller**, then let it **sleep** at night, and only then **commit** for years.
:::

```flashcards
Break-even use for a commitment with 40% discount? | 60% of the time.
What happens to unused hours of a savings plan? | They expire.
Can a savings plan be returned? | No.
What changes for reservations bought after 1 February 2027? | No more exchanges where a savings plan exists.
Office-hours machine, 50 of 168 hours: computing cost saved by switching off? | About 70%.
Does an Azure budget stop spending? | No, it only informs.
Three parts of a good design answer? | Ask about the need, decide, name what you gave up.
```

## References

- Microsoft, *What are savings plans?*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cost-management-billing/savings-plan/savings-plan-overview)
- Microsoft, *Exchanges and refunds for Azure Reservations*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cost-management-billing/reservations/exchange-and-refund-azure-reservations)
- Microsoft, *AZ-305 study guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305)
- Microsoft, *Azure Well-Architected Framework*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/)
