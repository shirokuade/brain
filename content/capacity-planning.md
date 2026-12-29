---
title: Capacity planning and performance
group: practice
summary: How much is enough, and when must we decide? A full worked forecast with lead times, the queueing curve behind every headroom rule, what averages hide, reclaiming before buying, and the same method for GPUs.
order: 7
tags: capacity planning, forecasting, headroom, utilisation, lead time, performance, littles law, queueing, gpu capacity
links: capacity-forecast-practice, project-nonerp-platform, project-itsm-private-cloud, project-bcp-chargeback, vmware-vsphere, kubernetes, llm-serving-vllm, chargeback-finops, vera-paper
---

*This page is the overview. A deep dive plays one case through: [[capacity-forecast-practice|a forecast that admits what it doesn't know]].*

Between 2017 and 2023 my work included **managing production capacity, capacity planning and forecasting** for two data centres. Capacity planning is less about predicting the future than about **knowing the last day on which you can still change it**.

## A forecast you can defend

*Invented numbers, real method.*

```text
Usable storage                      800 TB
Used today                          560 TB   (70%)
Growth, average of 12 months          9 TB a month
Known project in month 4             40 TB

Line we don't cross: 85%            680 TB
Room left                           120 TB
Minus the project                    80 TB
Months until the line      80 ÷ 9 = 8.9 months
```

Then count backwards from that date:

| Step | Months |
|---|---|
| Budget approval | 2 |
| Tender and contract | 3 |
| Delivery | 2 |
| Installation and test | 1 |
| **Lead time** | **8** |

We have 8.9 months, and we need 8. **The decision is due this month**, although the array is only 70% full and the graph looks comfortable. This is the sentence for management: not "storage is at 70%", but "if we don't start by the 30th, we run out in September".

```mermaid
flowchart LR
  M[Measure] --> F[Forecast<br/>trend + projects]
  F --> D[Date we cross<br/>the line]
  D --> L[Minus<br/>lead time]
  L --> Q{Date passed?}
  Q -->|no| M
  Q -->|soon| A[Reclaim,<br/>then buy]
  A --> M
```

## Why 100% is never the target

A busy resource makes work wait, and the wait doesn't grow in a straight line. For a simple queue:

| Utilisation | Response time, compared with an idle system |
|---|---|
| 50% | 2 × |
| 70% | 3.3 × |
| 80% | 5 × |
| 90% | 10 × |
| 95% | 20 × |

From 80% to 90% looks like ten percent more work. Users experience twice the waiting. Real systems with many processors behave better than this simple model: a 32-core host can run at 80% comfortably where a single disk can't. The *shape* is always the same, flat and then suddenly steep. Headroom rules are just agreements to stay on the flat part.

There is a second reason for spare room: **failure**. In a cluster of 8 hosts at 85%, losing one puts 85 × 8 ÷ 7 = 97% on the rest. The cluster was full already, and nobody had noticed.

## What averages hide

A server that is 100% busy from 09:00 to 11:00 and idle otherwise has a daily average of 8%. A report will call it a candidate for shrinking.

- Use the **95th percentile** of short intervals, during the hours that matter.
- Include a **month-end and a year-end**. Finance systems live for those days.
- Look at **waiting** as well as use: CPU ready in VMware, disk latency, queue length.

And from the other side, **Little's law** connects load and concurrency: *in the system = arrivals per second × seconds each stays*. If 200 requests arrive each second and take 0.5 seconds, 100 are inside. If the database slows them to 2 seconds, 400 are inside, and a pool of 200 connections is empty. Nothing about the *load* changed.

## Reclaim before you buy

*Typical order, cheapest first:* machines nobody logged in to for 90 days, old snapshots, storage attached to nothing, machines given four times what they use, and test systems running all weekend. The automated disposal in our private cloud worked on this side of the equation ([[project-itsm-private-cloud]]).

Be careful with right-sizing. Taking memory from a database because "it uses all of it anyway" misreads a cache. Ask the owner, change one thing, and measure.

## The same method for GPUs

For language models only the nouns change. Suppose tests show that one GPU server delivers 2,500 output tokens a second while answers still feel quick.

```text
300 developers, 20% active in the peak minute = 60
Each asks once a minute, 400 output tokens → 60 × 400 ÷ 60 = 400 tokens/s
Peaks within the minute, factor 3          → 1,200 tokens/s
Servers for load   1,200 ÷ 2,500           → 1
One more, so that one may fail             → 2
```

Here *failure* sets the number, not load. Measure the 2,500 yourself with your model and your prompt lengths, because it varies enormously ([[vllm-internals-tuning]]). Lead times for GPUs, power and cooling can be longer than for storage, which makes the backward calculation matter even more ([[gpu-infrastructure]]).

At the smallest scale, choosing one container's memory is the same question again, asked every few minutes. It is what I studied at KTH ([[vera-paper]]).

::: remember The date, not the percentage
Find the day you cross the line. Subtract the lead time. **That** is your deadline.
:::

```flashcards
What turns a forecast into a deadline? | Subtracting the full lead time, from budget to installation.
Response time at 90% utilisation in a simple queue? | Ten times the idle value.
8 hosts at 85%, one fails: load on the rest? | About 97%.
200 requests a second, 0.5 s each: how many at once? | 100, by Little's law.
Why is a daily average dangerous? | It hides short peaks such as month-end mornings.
What to do before buying? | Reclaim idle machines, snapshots and oversized allocations.
```

## References

- Little, J. D. C. (1961). *A Proof for the Queuing Formula: L = λW.* Operations Research 9(3): [doi.org/10.1287/opre.9.3.383](https://doi.org/10.1287/opre.9.3.383)
- Gunther, N. J. (2007). *Guerrilla Capacity Planning.* Springer: [doi.org/10.1007/978-3-540-31010-5](https://doi.org/10.1007/978-3-540-31010-5)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 18, *Software Engineering in SRE* (capacity planning): [sre.google](https://sre.google/sre-book/software-engineering-in-sre/)
- Gregg, B. (2020). *Systems Performance*, 2nd ed. Addison-Wesley. ISBN 9780136820154.
