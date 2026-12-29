---
title: Service owner deep dive 1: one service, one year
group: practice
summary: Follow an invented meeting-room service with 60 rooms from January to December. What it really costs, how to find the office that suffers behind a green average, what to do when the budget shrinks, and how one retirement is done properly.
order: 4.1
tags: service owner, service review, roadmap, budget, total cost, replacement plan, end of support, certification, capacity, availability, retirement, meeting rooms, handover, customer satisfaction, annual cycle
links: service-ownership-lifecycle, service-owner-decisions, era-service-delivery, sla-slo-kpi, chargeback-finops, procurement-vendor-management, stakeholder-management, risk-management, itil-incident-problem-change, pm-money-change, enterprise-architecture-first-year
---

*Part 1 of the [[service-ownership-lifecycle|service ownership chapter]]. Next: [[service-owner-decisions|difficult decisions and interview questions]].*

The [[service-ownership-lifecycle|overview]] explains the parts: promise, cost, partners, plan. This page puts them in motion. The British government's description of the role is a good starting line: a service owner is [accountable for the quality, performance, benefits and outcomes of a service](https://understand-digital-data-roles-skills.service.gov.uk/role/service-owner/). Not for the equipment. For what comes out of it.

The example is an invented company with **60 meeting rooms in 11 offices**. I was responsible for a multimedia service myself ([[era-service-delivery]]), but the figures, events and people below are made up, and the methods are typical practice.

```mermaid
flowchart LR
  A[January<br/>Know] --> B[March<br/>Find] --> C[June<br/>Look] --> D[September<br/>Pay] --> E[November<br/>End] --> F[December<br/>Decide]
  F --> A
```

## January: what do we actually have?

A new owner's first month isn't for improvements. It's for four lists.

| List | The question that finds the truth |
|---|---|
| **What we have** | Walk into five rooms. Does the list agree with the wall? |
| **Who pays, and how much** | Which costs are in somebody else's budget? |
| **Who we depend on** | Which contracts end this year, and who gets the reminder? |
| **Who is unhappy** | Ask the reception desk. They have always known |

The second list is a surprise in most companies. Here is ours for one year:

| Cost | Calculation | Per year |
|---|---|---|
| Support contract | 60 rooms × €1,600 | €96,000 |
| **Replacement** | 60 rooms × €9,000, every 6 years | **€90,000** |
| People | 1.5 positions × €50,000 | €75,000 |
| Licences | 60 × €480 | €28,800 |
| Spare parts | | €9,000 |
| **Total** | | **€298,800** |

That's **€415 a room each month**. The line in bold is the one that is usually missing. Nobody pays it this year, so nobody mentions it. After six years all the rooms are old at once, and the service "suddenly" needs half a million. A service without a replacement line isn't cheap. It is borrowing.

The same four lists for *all* applications of a company are the first year's work of an enterprise architect ([[enterprise-architecture-first-year]]).

## March: the office behind the average

The promise is *rooms usable 99% of office hours*. The February report:

```text
60 rooms × 9 hours × 21 days     = 11,340 room-hours
Rooms not usable                 =     38 hours
Available                        =   99.66 %   ✔ green
```

Now the same 38 hours, sorted by office. Twenty-six of them belong to **one** office with five rooms:

```text
5 rooms × 9 hours × 21 days      =    945 room-hours
1 − 26 ÷ 945                     =   97.2 %    ✘ red
```

The report was right, and for the people in that office it was wrong. So sort before you average: by place, by time of day, by type of room. In the story, all the faults there have one cause. The room controllers lose their network address after the weekly restart of a switch. That's a **problem** and not 14 incidents ([[itil-incident-problem-change]]), and it's repaired in an hour by somebody who was never asked.

Count something else as well: the faults that **nobody reports**. People who meet a broken screen twice stop calling. They sit around a laptop. A room with no bookings and no tickets isn't a perfect room.

::: tip Three numbers for one page
The **worst** office, next to the average. The number of **repeated** faults. And the answer to one question, asked in ten meetings each month: *"Did it work when you came in?"*
:::

## June: what will bite us next year?

Good owners are bored by surprises. Twice a year they put every date on one line:

| Date | What ends | What must be ready before it |
|---|---|---|
| 31 March | Support contract | Decision by **September**, because a tender takes about six months |
| Next August | Certification of the older room devices | Replacement plan |
| Next October | Office in the harbour closes | What happens to its 6 rooms |

The second line is a real trap. A meeting-room device has a certification with an end date, and it depends on the **Android version** inside, not on the day of purchase. For Teams, Microsoft says that it's committed to supporting its app [for two years after the certification ends](https://learn.microsoft.com/en-us/microsoftteams/devices/certified-hardware-android), and keeps the right to change that. So a device bought at a discount, late in its life, can be a bad bargain. Ask for the certification date *before* the price.

Work backwards from each date. The day a contract ends isn't the deadline. The deadline is the last day on which you still have a choice.

## September: the budget is 10% smaller

€298,800 must lose €29,880. The easy answer is "10% less of everything". It's also the worst one, because it breaks the promise everywhere and says so nowhere. Put real choices on the table:

| Choice | Saves a year | What people will feel |
|---|---|---|
| Keep equipment 8 years and not 6 | €22,500 | More faults in years 7 and 8, some devices out of support |
| Close the 9 least-used rooms | €32,220 | Less choice on Tuesdays |
| On-site repair next day, not in 4 hours | *Ask the vendor* | A broken room is lost for the day |
| No spare parts | €9,000 | Every small fault waits for a delivery |

```text
8 years:   60 × 9,000 ÷ 8 = 67,500        90,000 − 67,500 = 22,500
9 rooms:   9 × (1,600 + 1,500 + 480)      = 32,220
```

Then recommend *one*. Here it's the nine rooms, if the booking data really shows that they are empty. A smaller service that works is better than a larger one that disappoints. And note who decides: you prepare the choice, and **the customer chooses** which promise becomes smaller. If you choose silently, it will be your fault in February.

## November: one thing must end

The old video system in the basement still has 14 users. Someone has wanted to switch it off for three years. The British service manual gives a calm order for a retirement: look at [what happens to the need](https://www.gov.uk/service-manual/phases/retirement.html), tell the users, keep the old address working for a time, and protect the information.

In our small case:

1. **The need.** The logs show 14 people. Eleven have simply never moved. Three use a function that the new service doesn't have: a line to a ship. *That* is the real project.
2. **The message** goes to 14 people by name, with a date and with help. Not to 3,000 people by newsletter.
3. **The address stays** and leads to a page that explains the new way.
4. **The data.** Which recordings must be kept, for how long, and who can still open the format?
5. **Off for a month**, before anything is deleted.
6. **The tail.** Contract, licence, certificate, firewall rule, account, backup job, monitoring, the line in the budget. Each one costs money or is a door.

It's finished when the *invoice* stops. Not when the light goes out.

## December: continue, change or stop?

One page, once a year, to the people who pay:

> **Meeting rooms, this year.** 60 rooms, €298,800. Nine little-used rooms close at New Year, which saves €32,220. Promise kept in 10 of 11 offices; in the eleventh since April. Two faults caused half of the lost hours, and both are gone.
> **Next year.** New support contract in March. The oldest rooms replaced.
> **The biggest risk.** Eight devices lose certification in August.
> **We need from you:** a decision about the harbour office by 31 January.

Four short paragraphs: *what you got, what comes, what may go wrong, what we need*. If nobody ever asks a question about the page, try leaving it out. You'll learn quickly whether the service has a customer.

## The week behind the year

A year is made of ordinary weeks. A common division looks like this:

| Share | For |
|---|---|
| 40% | Today: faults, questions, vendors |
| 30% | Improvement: the two problems that come back |
| 20% | People: customers, team, finance |
| 10% | Next year |

The last line is always the first to disappear. Put it in the calendar as a meeting with yourself.

::: gap Interview the copy of me
- ✏️ Which of my three services had no replacement line in its budget, and what happened?
- ✏️ Which office was "the eleventh office" for me, and how did I notice?
- ✏️ What did I switch off, and who came to complain?
:::

::: remember Know, find, look, pay, end, decide
**Know** it in January. **Find** who suffers. **Look** ahead in summer. **Pay** honestly in autumn. **End** something. Then **decide** again.
:::

```flashcards
What is a service owner accountable for? | Quality, performance, benefits and outcomes of the service, not the equipment.
Which cost is most often missing from a service budget? | Replacement of the equipment.
60 rooms at €9,000, replaced every six years: cost a year? | €90,000.
Why sort a figure before you average it? | One office can be far below the promise while the total is green.
What does it mean when a room has no tickets and no bookings? | Probably that people have given up on it.
When is the real deadline of a contract? | The last day on which you still have a choice.
Who chooses which promise becomes smaller after a budget cut? | The customer, from choices that you prepare.
When is a retirement finished? | When the last invoice stops.
```

## References

- UK Government, *Service owner*, role description: [understand-digital-data-roles-skills.service.gov.uk](https://understand-digital-data-roles-skills.service.gov.uk/role/service-owner/)
- UK Government Service Manual, *Retiring your service*: [gov.uk](https://www.gov.uk/service-manual/phases/retirement.html)
- Microsoft, *Teams Rooms on Android certified devices*: [learn.microsoft.com](https://learn.microsoft.com/en-us/microsoftteams/devices/certified-hardware-android)
- ISO/IEC 20000-1:2018, *Service management system requirements*: [iso.org](https://www.iso.org/standard/70636.html)
