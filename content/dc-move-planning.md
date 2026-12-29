---
title: Data-center move 1: the plan behind the plan
group: practice
summary: What decides a move months before the weekend. The month that costs half a million, 300 servers that become 234, waves that people can survive, a power calculation that has ruined many first days, and what a bank paid for testing too little.
order: 6.1
tags: data center migration, relocation, wave planning, double running cost, inventory, dependencies, power feeds, redundancy, floor load, acceptance test, tsb, big bang, freeze, network stretch, dns, business case
links: data-center-migration-playbook, dc-move-execution, project-erp-migration, pm-schedule, risk-management, capacity-planning, san-fibre-channel, cisco-networking-aci, blade-design-operations, sap-cutover-runbook, stakeholder-management
---

*Part 1 of the [[data-center-migration-playbook|migration chapter]]. Next: [[dc-move-execution|the weekend, and closing the old room]].*

I led the migration of ERP and non-ERP systems to a new data centre ([[project-erp-migration]]). The [[data-center-migration-playbook|overview]] has the method. Here are the calculations around it, with an invented company: 300 servers, 24 racks, 120 TB, and a lease that ends on 31 December.

## 1. The most expensive line is time

While you move, you pay for both:

```text
Old room: rent, power, contracts, people     €85,000 a month
Delay of six months                          €510,000
```

Hardly any decision in the project is as expensive as this one. Three things follow from it.

- An additional engineer for €12,000 a month is cheap if they save two weeks.
- **The end date is a contract and not a wish.** What does the landlord charge in January? Is there an option for three more months? Buy it *now*, while nobody needs it.
- The saving in the business case begins only when the *last* server is out. Three forgotten machines keep a whole room alive.

## 2. 300 servers become 234

Before you plan how to move, ask for each one *whether*:

| Decision | Number | How |
|---|---|---|
| **Switch off** | 66 | Nobody claims them, or they were replaced long ago |
| **Move as a virtual machine** | 150 | Copy, then switch over |
| **Build new** | 50 | Too old to be worth copying |
| **Physically carry** | 24 | Special hardware, or still under warranty |
| **To the cloud or a vendor** | 10 | Mail, small standard applications |

22% simply disappear. It's the cheapest migration in the world, and it takes courage, because somebody has to say: "We're switching it off on the 3rd. Whoever misses it, call." Do it in two steps: first disconnect the network for 30 days, and only then delete. It's surprising who calls on day 27.

A colleague's list isn't enough here. An author at Red Hat who closed a data centre describes how he measured a weekly ["trust index" for the inventory](https://www.redhat.com/en/blog/how-shutdown-datacenter), and how switching off one application brought several small, unknown ones to light. *Plan with an inventory that's 90% right*, and leave room for the rest.

## 3. Waves

```mermaid
flowchart LR
  W0[Wave 0<br/>network,<br/>sign-in,<br/>backup] --> W1[Wave 1<br/>10 easy<br/>ones] --> W2[Waves 2–8<br/>25 each] --> W3[Wave 9<br/>ERP,<br/>alone] --> W4[Wave 10<br/>the rest] --> X[Close]
```

**Wave 0 is the most important and is forgotten.** Without sign-in, name service, time, monitoring and backup *in the new room*, each moved server lives on a rope across the city.

**Every second week and not every week.** After a move night the team needs days for the faults and for sleep. Teams that move every week begin to skip checks after the third one.

**Not in the last week of the month.** And not over the holidays when the business partners are away: you need somebody who tests.

**ERP alone.** Not together with mail "because we're there anyway". If something fails that night, you want to have *one* suspect.

Leave two empty weekends in the plan, without a name on them. You'll use them. Ten waves, one every second week, already take 20 weeks, so the plan is 24 weeks long. That isn't pessimism but experience, and [[pm-schedule]] shows the arithmetic for it.

### The bank that did it in one weekend

In April 2018 the British bank TSB moved all its customers to a new platform in a single weekend. The data arrived correctly. The *platform* didn't hold. All branches and many of its 5.2 million customers were affected, and normal business returned only in December. The bank paid £32.7 million to customers, and later a [fine of £48.65 million](https://www.fca.org.uk/news/press-releases/tsb-fined-48m-operational-resilience-failings).

An independent investigation found that the trial with real use had been [too small to show the problems](https://www.computerweekly.com/news/252474170/TSB-programme-pulled-apart-in-report-on-IT-meltdown), and that the decision for one single step hadn't been weighed properly against other ways.

Two sentences for your own steering group: *"Which other ways did we look at, and why not those?"* And: *"With how many **real** users at the same time have we tried it?"*

## 4. Two rooms, one network?

Should a server keep its address when it moves?

| | Keep the address | New address |
|---|---|---|
| For the application | Nothing changes | Everything that knows the old one must be changed |
| For the network | The same network in two buildings, "stretched" | Clean and separate |
| The risk | A fault in one room reaches the other. Traffic takes detours through the old room | A forgotten address somewhere in a file |
| Good for | A few months, a few networks | Everything that lives long |

A stretched network is a bridge for the time of the move. Take it **down** afterwards, with a date in the plan. If it stays, you've bought two data centres that fall over together ([[cisco-networking-aci]]).

And the way for the data? 120 TB over a line that's 70% usable:

```text
1 Gbit/s     15.9 days
10 Gbit/s     1.6 days
```

Rent the faster line for the months of the move. Compared to one week of double rent, it's small change.

## 5. The new room: trust it, after you've tested it

**Power, and a trap.** Each rack has two feeds, A and B, for safety. The meter shows 60% on each. It looks comfortable. Then feed A fails:

```text
60% + 60% = 120% on B   →  B switches off as well. The rack is dark.
```

With two feeds, **neither may carry more than about 40%** in normal operation, so that one can carry everything with some reserve. In an old room, this grows for years without being noticed, until the day it matters. Check it before you copy the old arrangement.

**Weight.** A full rack weighs 900 kg on 0.72 m². That's 1,250 kg for each square metre. What does the floor carry? And the lift? And the floor *in front of* the lift?

**Dull things that stop the first weekend:** the length of the cables, the type of plug, who has a key on Sunday, whether the loading ramp is free, whether mobile phones work in the cellar.

**Test the room before anything important is in it:**

1. Switch off feed A. For real.
2. Switch off one cooling unit, with heaters in the room, and watch the temperature for two hours.
3. Pull out a network line, a switch, a fibre between the sites.
4. Restore a server from the *new* backup system.
5. Call the emergency number of the building at 23:00.

Each of these tests is embarrassing for somebody. That's precisely why it's done now ([[proof-of-concept]]).

## 6. Freeze, and the people around it

From two weeks before each wave, nothing changes on the systems concerned, apart from emergencies. Announce it early, because the business has plans too: the campaign in October, the audit in November. Ask for these dates in the **first** month and draw them into the plan as walls.

And tell the users less and more clearly. Not three pages about the project. One sentence: *"On Saturday from 18:00 to Sunday 12:00, travel expenses aren't available. On Monday everything looks the same. If not: extension 4711."*

::: gap Interview the copy of me
- ✏️ How many servers did we have at the beginning, and how many did we really move?
- ✏️ What was our wave 0, and what was missing in it?
- ✏️ Did we test the power feeds of the new room by switching one off?
- ✏️ How long did we pay for both rooms, and was that planned?
:::

::: remember Fewer, earlier, one by one
Move **fewer** things. Build the foundation **earlier**. Go **one wave at a time**, with ERP alone.
:::

```flashcards
Old room costs €85,000 a month. Six months of delay? | €510,000.
What belongs in wave 0? | Network, name service, sign-in, time, monitoring and backup in the new room.
How do you switch off a server that nobody claims? | First disconnect it for 30 days, then delete it.
Both power feeds show 60%. What happens if one fails? | The other gets 120% and switches off too.
Highest sensible load for each of two feeds? | About 40%.
What did the investigation of TSB criticise? | Trials with real use were too small, and a single-step move wasn't weighed against alternatives.
Why move ERP alone? | If something fails, there's only one suspect.
What must happen to a stretched network after the move? | It must be taken down, with a date in the plan.
```

## References

- Financial Conduct Authority (December 2022), *TSB fined £48.65m for operational resilience failings*: [fca.org.uk](https://www.fca.org.uk/news/press-releases/tsb-fined-48m-operational-resilience-failings)
- Computer Weekly (2019), on the independent report about TSB: [computerweekly.com](https://www.computerweekly.com/news/252474170/TSB-programme-pulled-apart-in-report-on-IT-meltdown)
- Red Hat, *How to shut down a data center*: [redhat.com](https://www.redhat.com/en/blog/how-shutdown-datacenter)
- Data Center Frontier, *Seven overlooked considerations for a successful data center move*: [datacenterfrontier.com](https://datacenterfrontier.com/7-overlooked-considerations-successful-data-center-move/)
