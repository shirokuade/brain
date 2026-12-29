---
title: Project management deep dive 1: schedules that survive contact with reality
group: practice
summary: One small server-room project, worked through completely: the critical path by hand, why the plan of 19 weeks has a 4% chance, how to give a date with a probability, what to pay for speed, and a measure of lateness that does not lie at the end.
order: 1.1
tags: schedule, critical path, cpm, float, slack, pert, monte carlo, planning fallacy, reference class forecasting, crashing, fast tracking, milestones, earned schedule, gantt, dependencies
links: project-management-pmp, pm-money-change, pm-difficult-situations, risk-management, data-center-migration-playbook, sap-cutover-runbook, project-erp-migration, capacity-planning
---

*Part 1 of the [[project-management-pmp|project management chapter]]. Next: [[pm-money-change|money, contracts and change]].*

A schedule is not a promise and not a picture for the steering committee. It is a **calculation**, and it answers one question every morning: *if this slips, does the end slip too?* This page builds one from nothing. The project and all its numbers are invented.

## The project

We equip a server room and move one application into it.

| | Task | Weeks | Waits for |
|---|---|---|---|
| A | Design | 3 | – |
| B | Order servers, wait for delivery | 10 | A |
| C | Prepare the room: power, cooling, racks | 4 | A |
| D | Install the network | 3 | C |
| E | Install the servers | 2 | B and D |
| F | Test migration | 3 | E |
| G | Train the operators | 2 | E |
| H | Go live | 1 | F and G |

```mermaid
flowchart LR
  A[A Design<br/>3] ==> B[B Servers<br/>10]
  A --> C[C Room<br/>4] --> D[D Network<br/>3]
  B ==> E[E Install<br/>2]
  D --> E
  E ==> F[F Test<br/>3]
  E --> G[G Train<br/>2]
  F ==> H[H Live<br/>1]
  G --> H
```

## 1. The critical path, by hand

**Go forwards** and ask when each task can start at the earliest. A task with two predecessors waits for the **later** one. E waits for B (week 13), not for D (week 10).

**Then go backwards** from the end and ask how late each task may finish without moving the end. The difference is the **float**.

| Task | Earliest start | Earliest finish | Float |
|---|---|---|---|
| **A** | 0 | 3 | **0** |
| **B** | 3 | 13 | **0** |
| C | 3 | 7 | 3 |
| D | 7 | 10 | 3 |
| **E** | 13 | 15 | **0** |
| **F** | 15 | 18 | **0** |
| G | 15 | 17 | 1 |
| **H** | 18 | **19** | **0** |

The project takes **19 weeks**, and the critical path is **A, B, E, F, H**. Now the calculation tells you things that a list doesn't:

- The noisiest work is in the room: builders, electricians, a cooling supplier. None of it is critical. It may slip three weeks in total.
- The quietest work is **waiting for a delivery**, and every day of it is a day of the project. The most valuable telephone call this week goes to the supplier.
- C and D **share** the same three weeks. If the room uses them, the network has none. Float belongs to the path, not to the task.

::: tip Three mistakes that make a schedule useless
**Dates typed in by hand** instead of links between tasks: nothing moves when something slips. **A task without a successor**: it can be late for ever, and the plan stays green. **A task of "10 weeks, 90% done"**: cut it into pieces that are either finished or not.
:::

The [GAO's schedule guide](https://www.gao.gov/products/gao-16-89g), written for American government programmes, is free and good on this. Its ten practices begin with capturing all the work and linking it in sequence, and they include testing the critical path and analysing the risk.

## 2. Why 19 weeks will probably not happen

19 weeks is what you get when every task takes its most likely time. Two effects work against you.

**Tasks have long tails to one side.** A delivery planned for 10 weeks may take 8 at best, and 18 at worst. It can't take 2. So the average is later than the most likely value. The old PERT formula shows it:

```text
(best + 4 × likely + worst) ÷ 6  =  (8 + 40 + 18) ÷ 6  =  11 weeks
```

**Paths meet.** E needs B *and* D. If each has an 80% chance to be on time, both are on time in 0.8 × 0.8 = **64%** of cases. With five suppliers it is 0.8⁵ = **33%**. This is called merge bias, and it explains why the integration week is where projects discover that they are late.

Let the computer play the project 200,000 times, drawing each task between a best and a worst case:

```python
from random import triangular as t      # triangular(best, worst, likely)
def project():
    a = t(2, 5, 3)
    e_start = a + max(t(8, 18, 10),                 # servers
                      t(3, 7, 4) + t(2, 6, 3))      # room, then network
    return e_start + t(1, 4, 2) + max(t(2, 6, 3), t(1, 4, 2)) + t(1, 2, 1)
runs = sorted(project() for _ in range(200_000))
print(runs[100_000], runs[160_000], sum(r <= 19 for r in runs) / 200_000)
```

```numbers
4% | chance of 19 weeks or less
22.5 weeks | half of the runs are faster
25 weeks | 80% of the runs are faster
```

Nobody lied. Every single estimate was the honest, most likely one. The *sum* is still a plan that fails 24 times out of 25.

So give a date **with a probability**. "We have an even chance of week 23, and I would promise week 25 to the business" is a sentence that a director can use. It also changes the conversation. The question is no longer "why so long?" but "how sure do you want to be?".

## 3. The outside view

There is a second correction, and it concerns us. Buehler, Griffin and Ross asked psychology students when they would hand in their thesis. The average forecast was **34 days**. The average result was **56**. Even the forecast "if everything goes as badly as it possibly could" was, at 49 days, too short ([1994](https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf)).

People plan from the inside: they imagine the steps, and nobody imagines the electrician's illness. In the same paper, simply *remembering* earlier projects changed nothing. The forecasts became less optimistic only when people had to connect those memories to the task in front of them. The remedy is the **outside view**, or reference class forecasting ([Flyvbjerg](https://arxiv.org/abs/1302.3642)):

1. Find similar finished projects, your own or others'.
2. Compare their first plan with the result.
3. Move your estimate by that difference.

If your last six infrastructure projects took on average 1.3 times their plan, the seventh is not the exception. Keep a small table of plan against result. After five projects it is worth more than any software.

## 4. What may speed cost?

The old data centre costs 25,000 for each week we stay. Three offers are on the table:

| Offer | Saves | Costs | Per week | Decision |
|---|---|---|---|---|
| Air freight for the servers | 2 weeks on B | 30,000 | 15,000 | **Yes** |
| Second designer | 1 week on A | 20,000 | 20,000 | **Yes** |
| Weekend work on the network | 1 week on D | 8,000 | 8,000 | **No** |

The cheapest offer is worthless, because D has float. It buys a week that already exists. The other two bring the project from 19 to 16 weeks: 50,000 spent, 75,000 saved.

After each step, calculate again. With air freight, B takes 8 weeks and the room path 7. One week more, and there are **two** critical paths, and speeding up only one of them does nothing.

The alternative to paying is **overlapping**: train the operators during the installation, or order servers before the design is approved. That costs no money and buys risk. If the design changes, the wrong servers arrive. Say it aloud when you choose it.

## 5. Being honest about lateness

The overview explained the weakness of SPI: at the end it returns to 1.0, however late the project is. **Earned schedule** repairs it with a simple idea. Don't ask how much *money* of work is done. Ask **which week of the plan we are in**.

A project of 1,000,000 over 10 months, planned evenly, is late:

| At the end of month | Earned value | SPI (money) | Plan says this belongs to month | SPI (time) |
|---|---|---|---|---|
| 5 | 400,000 | 400 ÷ 500 = 0.80 | 4.0 | 4.0 ÷ 5 = 0.80 |
| 10 | 800,000 | 800 ÷ 1,000 = 0.80 | 8.0 | 8.0 ÷ 10 = 0.80 |
| 12 | 950,000 | 950 ÷ 1,000 = **0.95** | 9.5 | 9.5 ÷ 12 = **0.79** |

In month 12 the old number says "nearly fine". The new one says that the project is exactly as slow as before. The forecast follows: 10 ÷ 0.80 = **12.5 months**, and it could have been given in month 5. The method is Walt Lipke's, and [PMI has published on it](https://www.pmi.org/learning/library/temporal-schedule-earned-value-parameters-6345).

## 6. The weekly half hour

*Typical practice.*

1. What finished? Only things somebody has accepted.
2. What starts in the next three weeks, and is everything it needs there?
3. Has the critical path changed? Who has lost float since last week?
4. One look at the longest delivery.
5. Write down the new forecast. If it moved, tell the sponsor **today**.

A path that loses a day of float every week is the earliest warning you will ever get. It is red long before its status is.

::: remember Longest, latest, likely
The **longest** path decides the end. Where paths meet, the **latest** one counts. And the sum of **likely** values is not a likely date.
:::

```flashcards
What is float? | How long a task may slip without moving the end of the project.
Task E waits for B (week 13) and D (week 10). When does it start? | Week 13: the later one decides.
Five suppliers, each 80% on time. Chance that all are? | About 33%.
Why is the most likely duration not the average? | Delays have a long tail; early finishes do not.
What is the outside view? | Correcting your estimate by how similar projects really ended.
Is it worth paying to shorten a task with float? | No. The end does not move.
What does earned schedule compare? | The month of the plan you have reached with the month you are in.
```

## References

- GAO (2015), *Schedule Assessment Guide*, GAO-16-89G: [gao.gov](https://www.gao.gov/products/gao-16-89g)
- Buehler, R., Griffin, D., Ross, M. (1994), *Exploring the "Planning Fallacy"*, Journal of Personality and Social Psychology 67(3): [warrington.ufl.edu](https://bear.warrington.ufl.edu/brenner/mar7588/Papers/buehler-et-al-1994.pdf)
- Flyvbjerg, B. (2006), *From Nobel Prize to Project Management: Getting Risks Right*, Project Management Journal: [arXiv:1302.3642](https://arxiv.org/abs/1302.3642)
- PMI, *Refining earned schedule*: [pmi.org](https://www.pmi.org/learning/library/temporal-schedule-earned-value-parameters-6345)
