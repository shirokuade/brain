---
title: VERA deep dive 2: designing the MDP, the reward and the training pipeline
group: research
summary: How a systems problem becomes a reinforcement-learning problem. The state, action and reward choices in VERA and the reasoning behind each, reward hacking and how it was closed, trace-driven simulators, PPO hyperparameters, frame stacking, and the sim-to-real gap.
order: 2.2
tags: vera, mdp, markov decision process, state, action, reward shaping, reward hacking, ppo, gymnasium, simulator, trace replay, frame stacking, sim-to-real, stable-baselines3, hyperparameters
links: vera-paper, kubernetes-memory-internals, vera-methods-results, vera-interview, reinforcement-learning-ppo, kubernetes
---

*Part 2 of the [[vera-paper|VERA chapter]]. Previous: [[kubernetes-memory-internals|Kubernetes memory internals]]. Next: [[vera-methods-results|methods and results]].*

The hardest part of applied reinforcement learning is not the algorithm; it is **formulating the problem** so that the behaviour you reward is the behaviour you want. This page walks through VERA's design choices ([[vera-paper]]) and the general lessons they carry. Facts about VERA come from the paper; general RL guidance is cited.

## 1. From problem to MDP

A Markov decision process has **states, actions, transitions and rewards**. The agent observes a state, acts, and receives a reward; it learns a policy that maximises the expected sum of (discounted) rewards (Sutton and Barto, 2018).

| MDP element | VERA's choice | Why this choice |
|---|---|---|
| **Time step** | 2 seconds | Matches Prometheus scrape resolution: deciding faster than you can observe adds nothing |
| **Action** | Continuous `a ∈ [−1, 1]`; limit × (1 + 0.10·a), clamped to [64 MB, 2× operator limit] | **Proportional** steps are small when memory is small (gentle near the floor) and bounded per step (no wild jumps); the clamp is a hard safety guardrail |
| **State** | 14 features, normalised by the original limit | Normalisation lets one policy generalise across workloads of different sizes |
| **Reward** | Six prioritised components, clipped to [−9, +1.5] | Encodes "never OOM" as dominant, then efficiency |

### Why these features

The observation mixes **level** (working set, RSS, utilisation), **composition** (cache ratio), **pressure** (memory-failure rate, the early warning before an OOM; see [[kubernetes-memory-internals]]), **trend** (usage slope), and **context** (CPU, idle steps, episode peak). A single snapshot can't show direction, so **frame stacking** feeds several consecutive observations together, letting a small MLP see trends without a recurrent network.

## 2. Reward engineering: priorities, not a single number

VERA's reward has components in a deliberate order of priority:

1. **Heavy OOM penalty**: the catastrophic outcome dominates everything.
2. **Init-state guard**: no reward for trimming during start-up, when phase spikes are likely.
3. **Efficiency reward** for staying in a target zone (about a 15% margin above usage).
4. **Proactive expansion bonus** for growing the limit ahead of rising usage.
5. **Waste penalty** for large idle headroom.
6. Clipping of the total to **[−9, +1.5]**, so one extreme step doesn't destabilise learning.

### Reward hacking, and how it was closed

During development the agent found an **exploit**: it could collect enough efficiency reward by squeezing memory that an OOM was net-profitable. This is classic **specification gaming**: the agent optimises the reward you wrote, not the goal you meant (Krakovna et al., 2020; Amodei et al., 2016). The fixes were structural:

- The **init-state guard** removed the incentive to trim in the risky start-up phase.
- **Zeroing rewards after an OOM** in the episode removed any profit from accumulating efficiency before failing.

::: remember The reward-hacking test
**Ask: "What is the cheapest way to get a high score that I would hate?"** If you can name one, the agent will find it.
:::

## 3. Training on simulators built from real traces

Training directly on a live cluster would be slow and would cause real OOMs. VERA instead:

1. Collected **3,353 real runs** of four HPC workloads on GKE via Prometheus.
2. Built **per-workload Gymnasium simulators** that **replay** those traces: the simulator knows the real usage at each step and checks whether the agent's limit would have caused an OOM.
3. Trained **96 PPO agents** across variations (frame-stack depth, init penalty, training timesteps) to understand which design choices mattered.
4. Evaluated the best versions **live on GKE against VPA** ([[vera-methods-results]]).

A general limitation of trace replay (worth raising in any defence): the agent's action doesn't change future usage in the replay (memory limits rarely change an application's allocation pattern unless it's killed or thrashes), which is a reasonable approximation for this problem but must be stated as an assumption.

## 4. Why PPO, and the settings

**PPO** (Schulman et al., 2017) limits how far each update can move the policy using a **clipped objective** (ε = 0.2 in VERA). With a rare, catastrophic signal like OOM, a single over-large update could wreck a working policy; clipping keeps learning stable. A small **(32, 32) MLP** suffices because the state is compact and well-engineered, and a small network is cheap to run every 2 seconds per container. Details of PPO itself: [[reinforcement-learning-ppo]].

## 5. The sim-to-real gap

Things that differ between the simulator and a live cluster:

| Gap | Risk | Mitigation |
|---|---|---|
| Metric delay and jitter | Agent acts on stale data | Train with the real 2 s resolution; conservative actions |
| Run-to-run variation | Unseen spike patterns | Many traces per workload; evaluation on fresh live runs |
| Actuation | Resize latency or failure | Clamp, floor, and fallback to the operator limit |
| New workloads | Policy out of distribution | Per-archetype policies; fallback to VPA |

::: gap Interview the copy of me
- Which of the 96 variations mattered most (frame stack depth? init penalty?) and by how much?
- Which RL library and training time per agent did I use?
:::

```flashcards
VERA's time step and why? | 2 s, matching Prometheus scrape resolution.
Why a proportional action? | Gentle steps near the floor, bounded change per step.
Why normalise features by the original limit? | So one policy generalises across workload sizes.
Why frame stacking? | Lets a small MLP see trends without a recurrent network.
The reward exploit VERA found? | OOM became net-profitable after collecting efficiency reward; closed by init guard and zeroing rewards after OOM.
Why train on trace-replay simulators? | Live training is slow and causes real OOMs.
Why PPO's clipping matters here? | Rare catastrophic signals; one large update could wreck the policy.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026). *VERA.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Sutton, R. S., Barto, A. G. (2018). *Reinforcement Learning: An Introduction*, 2nd ed. MIT Press. [incompleteideas.net](http://incompleteideas.net/book/the-book-2nd.html)
- Schulman, J. et al. (2017). *Proximal Policy Optimization Algorithms.* [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
- Amodei, D. et al. (2016). *Concrete Problems in AI Safety.* [arXiv:1606.06565](https://arxiv.org/abs/1606.06565)
- Krakovna, V. et al. (2020). *Specification gaming: the flip side of AI ingenuity.* DeepMind blog. [deepmind.google](https://deepmind.google/discover/blog/specification-gaming-the-flip-side-of-ai-ingenuity/)
- Ng, A. Y., Harada, D., Russell, S. (1999). *Policy invariance under reward transformations: theory and application to reward shaping.* ICML '99.
- Farama Foundation, *Gymnasium*: [gymnasium.farama.org](https://gymnasium.farama.org/)
