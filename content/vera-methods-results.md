---
title: VERA deep dive 3: experimental method, results and threats to validity
group: research
summary: The experiment in detail: four kinds of memory use, how both recommenders were compared without touching a job, all results by job type, what the average hides, two failures, and what must come next.
order: 2.3
tags: vera, evaluation, methodology, headroom, baseline, vpa, gke, lammps, spark, 3d-unet, graph analytics, threats to validity, reproducibility, statistics, future work, gpu memory
links: vera-paper, kubernetes-memory-internals, vera-mdp-reward, vera-interview, reinforcement-learning-ppo, capacity-planning, vllm-internals-tuning, edge-ai-operations
---

*Part 3 of the [[vera-paper|VERA chapter]]. Previous: [[vera-mdp-reward|states, actions, rewards]]. Next: [[vera-interview|presenting the work]].*

A result is as good as its experiment. This page shows how the numbers were made and then does what a good reviewer does: it looks for weak points.

## 1. Four shapes of memory

The jobs were chosen for the *shape* of their memory use, not because they are famous:

| Job | Field | Shape | Runs in the test |
|---|---|---|---|
| **LAMMPS** | Movement of atoms | Rises steadily | 18 |
| **Graph analytics** | Networks | Quick start, then slow growth | 50 |
| **In-memory analytics** (Spark) | Data analysis | Irregular waves | 15 |
| **MLPerf 3D-UNet** | Deep learning | Sawtooth | 17 |

## 2. The comparison

```mermaid
flowchart LR
  J[Job runs on GKE<br/>with its original limit] --> P[Prometheus<br/>values every 5 s]
  P --> V[VERA<br/>writes down a limit]
  P --> K[VPA<br/>writes down a limit]
  V --> C[Would this limit<br/>have been enough?]
  K --> C
```

Neither recommender changed the job. This is **shadow mode**. Its advantage: both see *exactly* the same run, so differences come from the recommender and not from chance. Its price: we do not know how the job would have reacted to a tighter limit.

**The main measure** is the share of the unused memory that is reclaimed:

```text
reclaimed = (original limit − recommended limit) ÷ (original limit − real use)

Invented example: (50 − 30) ÷ (50 − 10) = 20 ÷ 40 = 50%
```

100% would be a limit without any margin. A **negative** value means that the recommendation is higher than the original limit.

## 3. Results

For the best version (the mildest penalty *Y* = −0.15):

| Job | VERA reclaimed | VPA reclaimed | VERA too low | VPA too low |
|---|---|---|---|---|
| Graph (50) | 30.0% | 2.2% | 0 | 7 |
| In-memory (15) | 62.7% | not usable | 0 | 13 |
| LAMMPS (18) | 25.5% | −51.5% | 1 | 4 |
| 3D-UNet (17) | 15.4% | 1.5% | 0 | 6 |
| **All (100)** | **31.6%** | **−7.9%** | **1** | **30** |

The shape explains the numbers. Irregular waves are the worst case for a recommender that looks back, and the best for one that looks at now. The sawtooth is difficult for everybody: the limit must stay above *every* tooth, so there is little to reclaim.

### A button between safe and thrifty

The four versions differ in one value, the penalty for shrinking during the start:

| Penalty *Y* | Reclaimed | Too low, of 100 |
|---|---|---|
| −0.15 | 31.6% | 1 |
| −0.25 | 30.4% | 1 |
| −0.50 | 19.3% | 0 |
| −0.75 | 9.6% | 0 |

This table shows a trade that can be controlled. An operator can *choose* a position. A hospital and a test laboratory would choose differently.

### The two failures

Both had the same cause: the limit was reduced during the start, before the job showed its real need. In one, a small LAMMPS simulation grew unusually fast. In the other, a 3D-UNet job lived for only 35 seconds, and its memory jumped from almost nothing to about 6 GB between two measurements. No recommender that looks every 5 seconds can follow that.

## 4. A critical reading

**The average hides something.** Graph jobs are half of all runs, so they determine half of the average. And the −7.9% of the VPA comes mainly from *one* job type: 18 runs with −51.5% contribute −9.3 points, and all others together about +1.4. A fair sentence is: "VPA wasted memory on steadily growing jobs and reclaimed almost nothing on the others."

**How certain is "1 of 100"?** As my own rough calculation, if the runs were independent, the 95% interval would be from near 0 to about 5%. For 30 of 100 it is about 21 to 40%. The intervals are far apart, so the difference is not chance. But "one percent risk" would claim too much. The runs are also not fully independent, since several use the same input with another limit.

| Weak point | What I would do |
|---|---|
| Limits were not applied | Repeat with in-place resize, and count real crashes and running time |
| VPA ran with standard settings, VERA was chosen from 96 | Compare with a tuned VPA and a simple rule such as "current use + 30%" |
| Four kinds of job, one cloud, one node at a time | More jobs, other machines, a full cluster |
| VPA is made for repeated work and these are single runs | Say so. This is the point of the paper, and also a reason why VPA looks bad |
| Use of the limit is still low, 25% on average | Better for slow growth: add a forecast |

The simple rule in the second row is the comparison that I would like to see most. If it reached 25%, the question "do we need an agent?" would be fair.

::: remember Shadow, average, baseline
Three questions for any result, also from others. Was it **applied** or only calculated? What does the **average** hide? How good was the **opponent**?
:::

## 5. The way to production

1. **Longer shadow mode** on the jobs of a real user.
2. **Only growing.** Apply recommendations that *raise* the limit. This can save jobs and hardly harms.
3. **Shrinking** for jobs that can be repeated cheaply, with an automatic return to the original limit.
4. **Watch for unknown shapes,** and use the original limit for them.
5. **Count what matters:** jobs per server, waiting time and lost hours. Nobody pays for "reclaimed headroom".

::: gap Interview the copy of me
- Are the traces and code public? If so, link the repository here.
- Did we report confidence intervals or statistical tests for the comparison?
:::

```flashcards
Why were these four jobs chosen? | They have different shapes of memory use.
What does shadow mode mean here? | Both recommenders wrote down limits, and the jobs kept their original ones.
Which job type gave the largest advantage? | In-memory analytics with irregular waves: 62.7%.
What does the penalty Y control? | The balance between safe and thrifty.
Common cause of both failures? | Reducing the limit in the start phase.
Where does VPA's −7.9% mainly come from? | From LAMMPS, with −51.5% in 18 runs.
Which comparison is still missing? | A tuned VPA and a simple rule such as current use plus a margin.
```

Shadow mode isn't special to memory. A camera system at a new site begins in the same way ([[edge-ai-operations]]).

## References

- Pramono, A., Ren, J., Peng, I. (2026), *VERA*: [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Thompson, A. et al. (2022), *LAMMPS*, Computer Physics Communications: [doi.org](https://doi.org/10.1016/j.cpc.2021.108171)
- Mattson, P. et al. (2020), *MLPerf Training Benchmark*: [arXiv:1910.01500](https://arxiv.org/abs/1910.01500)
- Wohlin, C. et al. (2012), *Experimentation in Software Engineering*: [doi.org](https://doi.org/10.1007/978-3-642-29044-2)
- ACM, *Artifact review and badging*: [acm.org](https://www.acm.org/publications/policies/artifact-review-and-badging-current)
