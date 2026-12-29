---
title: VERA deep dive 2: designing the MDP, the reward and the training pipeline
group: research
summary: How a memory problem becomes a game that a computer can learn: what the agent sees, what it may do, six rules for points, a loophole that makes a crash profitable, and learning from recordings with its limits.
order: 2.2
tags: vera, mdp, markov decision process, state, action, reward shaping, reward hacking, ppo, gymnasium, simulator, trace replay, frame stacking, sim-to-real, stable-baselines3, hyperparameters
links: vera-paper, kubernetes-memory-internals, vera-methods-results, vera-interview, reinforcement-learning-ppo, kubernetes, reinforcement-learning-by-hand
---

*Part 2 of the [[vera-paper|VERA chapter]]. Previous: [[kubernetes-memory-internals|memory in Kubernetes]]. Next: [[vera-methods-results|method and results]].*

People expect the algorithm to be the difficult part. It is a library call. The difficult part is to describe the problem so that **what you reward is what you want**. The facts on this page come from the paper and my thesis. The basics of the method are in [[reinforcement-learning-ppo]].

## 1. The game

| Element | In VERA |
|---|---|
| **One game** | One job, from start to end or crash |
| **One move** | Every 2 seconds in training |
| **What it sees** | 14 numbers |
| **What it may do** | One number from −1 (shrink) to +1 (grow) |
| **Points** | Between −9 and +1.5 per move |

**Why every 2 seconds?** Prometheus delivers values at this rate. Ten seconds would miss short peaks. Deciding faster than you can see is useless.

## 2. What it may do

The new limit is the old one, changed by a *small share of itself*. In the paper, the largest step is 10%. The limit must stay between 64 MB and twice the original.

- **A share and not a fixed amount.** At 20 GB, a step is large, and at 1 GB it is small. Near the floor, the agent becomes careful by itself.
- **Many small steps.** One mistake is limited, and there will be another chance in two seconds.
- **Hard borders.** These are rules outside the learning. Whatever the agent believes, it cannot go beyond them. In production, such borders matter more than the quality of the agent.

## 3. What it sees

A single picture is ambiguous. Memory use near zero can mean "the job has not started" or "the job is finished". The right actions are opposite. So the values belong to groups:

| Group | Examples | Question |
|---|---|---|
| Danger | Working set, share of the limit | How close is the wall? |
| Early warning | Rate of memory failures | Is the kernel already fighting? |
| Direction | Trend, highest value until now | Where is it going? |
| Limits | Original limit, own last decision | What did I do? |
| Context | CPU use, number of idle steps | Has the work begun at all? |

All memory values are **divided by the original limit**. Then a job with 4 GB and one with 56 GB look alike, and one agent can handle both.

**An experiment that did not help.** We also gave the agent the last 4, 6 or 10 pictures instead of one (*frame stacking*). It did not do better consistently. The trend and the highest value apparently contained the useful part of the past already. This also keeps the system simpler.

## 4. Six rules for points

They are checked in order of importance:

1. **Crash:** −2 to −4, more if the limit was far too low. The game ends.
2. **Start phase:** 0 points for keeping still, as long as the job has not begun to work.
3. **Efficiency:** up to +1 when the job uses about 87% of the limit, which means a margin of 15%. Above this, points fall **ten times faster** than below, because one side is only waste and the other is a crash.
4. **Direction:** up to +0.30 for growing when use rises, and only +0.05 for shrinking when it falls.
5. **Warning signs:** −0.20 for shrinking while the kernel reports failures.
6. **Shrinking in the start phase:** a penalty *Y*.

Notice how often the rules are **not symmetrical**. Being slow to shrink costs a little memory. Being slow to grow costs the job. The numbers 6 to 1 and 10 to 1 express this in a form that a machine understands.

The penalty *Y* became the most interesting button. The four versions in the test differ *only* in it ([[vera-methods-results]]).

### The loophole

Imagine that a crash costs 4 points and the game continues. Then a clever plan is: shrink brutally, crash, recover, and collect +1 for each of the next 500 moves. A total of +496. The crash is a good investment!

In reality, the job is dead and there is no next move. The remedy is not a higher penalty. It is to make the game **like reality**: after a crash, it *ends*, and all future points are zero.

::: remember Ask for the cheapest high score that you would hate
If you can name one, the agent will find it. This is true for bonuses and performance targets for people, too. A service desk that is measured by closed tickets closes tickets.
:::

What a badly chosen reward or learning step does can be tried out on a much smaller example ([[reinforcement-learning-by-hand]]).

## 5. Learning from recordings

Learning means making mistakes, thousands of them. On a real cluster, each would kill a job. So we recorded real jobs and replayed them. The simulator knows the real use at each moment, and checks if the agent's limit would have been enough.

- **4,790** recorded runs of four kinds of job, with many sizes and memory limits.
- About 70%, **3,353**, for training and the rest for selecting.
- **96** agents: four depths of memory, four values of *Y*, and different lengths of training.
- The network that decides is tiny, with two layers of 32. The one that judges during training is larger, with two layers of 256.

**What a recording cannot show:**

1. **The job does not react.** In reality, Java cleans up when memory is tight, and Spark writes to disk. In a recording, use is always the same.
2. **The kernel does not react.** With a tight limit, it would throw away file cache, and the use would *look* smaller.

These are known limits of the method, and they are named in the thesis. The recording is therefore good for learning the main behaviour, and never the last test.

```flashcards
What may the agent do in one move? | Change the limit by a small share of its current value, up or down.
Why are the values divided by the original limit? | So that one agent can handle small and large jobs.
Why is growing rewarded more than shrinking? | Being slow to grow kills the job, being slow to shrink only wastes memory.
Did frame stacking help? | Not consistently. Trend and peak already contained the useful past.
What makes a crash profitable? | If the game continues after it, later points exceed the penalty.
How is the loophole closed? | The game ends at a crash, so all future points are zero.
Two things that a recording cannot show? | The job and the kernel do not react to a tighter limit.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026), *VERA*: [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Sutton, R., Barto, A. (2018), *Reinforcement Learning: An Introduction*: [incompleteideas.net](http://incompleteideas.net/book/the-book-2nd.html)
- Amodei, D. et al. (2016), *Concrete Problems in AI Safety*: [arXiv:1606.06565](https://arxiv.org/abs/1606.06565)
- Krakovna, V. et al. (2020), *Specification gaming*: [deepmind.google](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/)
- Raffin, A. et al. (2021), *Stable-Baselines3*, JMLR: [jmlr.org](http://jmlr.org/papers/v22/20-1364.html)
- Farama Foundation, *Gymnasium*: [gymnasium.farama.org](https://gymnasium.farama.org/)
