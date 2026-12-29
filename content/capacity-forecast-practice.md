---
title: Capacity deep dive: a forecast that admits what it doesn't know
group: practice
summary: One virtualisation cluster from the first measurement to the order. Finding the resource that runs out first, a range in place of a line, checking last year's forecast, buying when prices rise every quarter, a page for the management, and seven interview questions.
order: 7.1
tags: capacity planning, forecast, uncertainty, range, backtest, vmware cluster, memory, n+1, vcpu ratio, cpu ready, lead time, dram prices, procurement timing, management report, interview questions
links: capacity-planning, infrastructure-business-case, chargeback-finops, vsphere-design-operations, project-nonerp-platform, service-owner-year, tender-rfp-evaluation, splunk-observability, risk-management, sap-daily-operation
---

*A deep dive that continues [[capacity-planning|capacity planning and performance]]. It goes together with [[infrastructure-business-case|the calculation for the investment]].*

Capacity planning and forecasting for two data centres were part of my work from 2017 to 2023. The [[capacity-planning|overview]] explains the date that matters and why 100% is never the target. Here a single case is played through. The company and all its numbers are invented.

## 1. What runs out first?

A cluster: 12 hosts, each with 2 × 32 cores and 1 TB of memory, 900 virtual machines.

| Resource | Installed | Used at the peak | With one host failed |
|---|---|---|---|
| Memory | 12 TB | 8.4 TB (70%) | 8.4 ÷ 11 = **76%** |
| Processor | 768 cores | 38% | 41% |
| Storage | 500 TB | 290 TB (58%) | the same |
| Network | 25 Gbit/s per port | 22% | 24% |

**Only memory counts here.** The others may be left out of the report, with one sentence saying so. In clusters with ordinary business systems it's often like this. Processors can be shared: 900 machines with 4 virtual processors each are 3,600, that's 4.7 for each real core, and it runs well because they're seldom busy at the same time. Memory is hardly ever shared.

Two checks before you believe the table:

- *Used* or *assigned*? Let's say the machines have been assigned 13 TB. That works for as long as they don't all want it.
- Is a processor at 38% really relaxed? Look at the waiting time (CPU ready). Few large machines with 32 virtual processors can wait in a cluster that looks idle ([[vsphere-design-operations]]).

In an SAP system the first thing to run out may be neither memory nor disk but the work processes ([[sap-daily-operation]]).

## 2. A range and not a line

Memory grew by 0.12 TB a month on average. But the average hides that there were months with 0.02 and one with 0.4. So calculate three times. The line that we don't cross is 90% of what's left with one host failed: 11 × 0.9 = 9.9 TB. There's 1.5 TB of room.

```text
Slow       0.08 TB a month   →  18.8 months
Average    0.12 TB a month   →  12.5 months
Fast       0.18 TB a month   →   8.3 months
Fast, and the new HR system (0.6 TB) comes in spring   →  5 months
```

If ordering and installing takes six months, the decision isn't due today on average, but in the last line it was due a month ago. So what do you tell the management? Not "12.5 months". Say:

> *"Most probably it's enough until the end of next year. If the HR system comes in spring, it's enough until May. We need to know by 31 January whether it's coming."*

The third sentence is the most valuable. It turns a forecast into a **question with a date**, for somebody who can answer it.

## 3. Growth has a reason

A trend line knows the past. It doesn't know that a subsidiary is being bought. Talk to the people who cause growth, twice a year, with three questions only:

1. What's coming that's *new*? With what probability?
2. What's being **switched off**? (Nobody ever says it without being asked.)
3. What would have to happen for you to need twice as much?

Then enter each project with its probability: 0.6 TB × 70% = 0.42 TB in the average line, and the full 0.6 in the fast one. And ask for the peak and not only the size: a payroll that takes everything for three days is a different matter from a mailbox that grows quietly.

## 4. Mark your own homework

Once a year, take out last year's forecast and put it beside the truth.

| | Forecast a year ago | Reality | Difference |
|---|---|---|---|
| Memory | 8.1 TB | 8.4 TB | 4% too low |
| Storage | 340 TB | 290 TB | **17% too high** |

The 4% are fine. For storage, somebody should look: a project that never came, or a clean-up that nobody had expected? If you're *always* too high, you're adding reserve on reserve: the application owner 20%, the project 20%, you 20%, that makes 73% together. Ask for the honest number, and add the reserve **once**, visibly.

Hardly anybody does this. It costs an afternoon, and it's the best argument in the next budget round: *"Our forecasts were within 5% on three of four."*

## 5. Buy now or later?

Normally "as late as possible" is right: hardware gets cheaper, and what isn't bought doesn't get old. Currently one part of this isn't true. The market researchers of TrendForce expected contract prices for server memory to rise by [13 to 18% in the third quarter of 2026](https://iconnect007.com/article/150723/server-dram-contract-prices-to-rise-1318-qoq-in-3q26-amid-longterm-price-caps/150720/design), and for conventional memory as a whole by a [further 10 to 15% in the fourth](https://www.trendforce.com/presscenter/news/20260930-13258.html), because AI servers buy up the supply.

Does it pay to buy six months early? For one host at €40,000, of which €22,000 is memory:

```text
Waiting      memory +12% in each of 2 quarters:  22,000 × 1.12² − 22,000  = +5,600
Buying now   capital for half a year at 6%                                 =  1,200
             power, support, space for 6 months                            =  1,800
                                                                    sum    =  3,000
```

*Under this assumption* buying early is better by €2,600 for each host. If prices rise by only 5%, waiting is better. So give the management the turning point (about 7% each quarter), and not a prophecy.

Two more ways that cost less than either: **ask for a price that holds for twelve months** in the framework contract. And **look for memory that nobody uses** first. A machine that was given 64 GB and has never used more than 20 is the cheapest supplier there is.

## 6. The page

```mermaid
flowchart LR
  M[Measure<br/>peaks, weekly] --> F[Three lines<br/>slow, average,<br/>fast] --> T[Talk<br/>what's coming,<br/>what goes] --> D[Date and<br/>question] --> C[Check<br/>after a year]
  C --> F
```

What the management gets, each quarter, on **one** page:

| Resource | Enough until (range) | Decision needed | By when |
|---|---|---|---|
| Memory, production | May – December next year | HR system: yes or no? | 31 January |
| Storage | More than 2 years | None | |
| Backup | August | Order 40 TB | 15 March |
| Internet line | Unclear, new video system | Measure for 4 weeks | February |

No curves. Whoever wants them gets the appendix. And don't be afraid of the word *unclear*, if there's a date behind it.

## Seven interview questions

**1. How do you make a capacity plan?**
"I look for the resource that runs out first, calculate it with one failure included, and make three lines: slow, average, fast. From each I subtract the ordering time. The result isn't a percentage. It's a date by which someone has to decide something."

**2. A cluster is at 70% memory. Is that good?**
"I can't say without two facts: how many hosts may fail, and how fast it's growing. With twelve hosts, 70% is relaxed. With three, losing one brings the others to 105%."

**3. Your forecast was wrong. What then?**
"It always is, the question is by how much and in which direction. I compare every year. One error that I can explain is fine. If I'm always too high, I'm hiding reserves, and that costs money every day."

**4. The business doesn't tell you its plans.**
"Then I go there with my assumption: 'I'm planning on nothing new in spring.' It's much easier for people to correct a wrong number than to answer an open question."

**5. How do you plan for something that has never existed, such as an AI service?**
"Start small, measure for four weeks, and find the number that everything depends on, such as answers per person and day. Then calculate with a range that's honestly wide, and rent rather than buy until it becomes narrower."

**6. How much reserve is right?**
"As much as is needed to survive the failure we've agreed on, plus the growth during the ordering time. Everything above is a feeling. I write it down once, so that nobody adds theirs on top."

**7. The finance director says: "IT always wants more."**
"I'd show what we've given back: machines switched off, memory reclaimed, purchases postponed. And then the date, the cost of being late, and the option of using less. If there's a choice in it, it's no longer a demand."

::: gap Interview the copy of me
- ✏️ Which resource ran out first in our data centres?
- ✏️ How long did an order really take, from the idea to the running server?
- ✏️ Was there a forecast of mine that was badly wrong, and why?
:::

::: remember First, three, ask, check
What runs out **first**? **Three** lines. **Ask** what's coming and what's going. **Check** yourself after a year.
:::

```flashcards
12 hosts of 1 TB, 8.4 TB used: load when one fails? | 76%.
Which resource usually limits a cluster with business systems? | Memory, because it can hardly be shared.
What do you present in place of a single date? | A range, and a question with a date for someone who can answer it.
Three people each add 20% reserve: how much in all? | 73%.
Which question about growth is always forgotten? | What will be switched off?
Why may early buying make sense in 2026? | Prices for server memory are rising quarter after quarter.
How do you get plans from a silent business? | Bring your own assumption and let them correct it.
What should you do once a year with your forecast? | Compare it with reality.
```

## References

- TrendForce (30 September 2026), memory contract prices in the fourth quarter of 2026: [trendforce.com](https://www.trendforce.com/presscenter/news/20260930-13258.html)
- I-Connect007 with TrendForce data (2026), *Server DRAM Contract Prices to Rise 13–18% QoQ in 3Q26*: [iconnect007.com](https://iconnect007.com/article/150723/server-dram-contract-prices-to-rise-1318-qoq-in-3q26-amid-longterm-price-caps/150720/design)
- Hyndman, R. J., Athanasopoulos, G. (2021). *Forecasting: Principles and Practice*, 3rd ed. OTexts. ISBN 9780987507136.
