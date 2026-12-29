---
title: Reinforcement learning and PPO, explained simply
group: research
summary: Agents, states, actions, rewards and policies; Q-learning vs policy gradients; why PPO's clipped objective made it the default for control problems like autoscaling.
order: 3
tags: reinforcement learning, rl, ppo, q-learning, policy gradient, actor critic, mdp, reward shaping, frame stacking
links: vera-mdp-reward, vera-paper, era-kth, multi-agent-systems, kubernetes
---

I used **Q-learning** in multi-agent simulations at KTH ([[multi-agent-systems]]) and **PPO** for my research ([[vera-paper]]). This page is the explanation I give to non-ML interviewers.

## The loop

```mermaid
flowchart LR
  A((Agent)) -- action aₜ --> E[Environment]
  E -- next state sₜ₊₁ --> A
  E -- reward rₜ --> A
```

An **agent** observes a **state**, takes an **action**, receives a **reward**, and learns a **policy** (state → action) that maximises the **expected sum of future rewards** (discounted by γ). Formally this is a **Markov decision process (MDP)**.

## Two families

| | Value-based (e.g. Q-learning, DQN) | Policy-based (e.g. REINFORCE, PPO) |
|---|---|---|
| Learns | Q(s, a): value of each action | The policy directly |
| Actions | Best with discrete actions | Handles **continuous** actions naturally |
| Example | Grid worlds, Atari (DQN) | Robotics, autoscaling, RLHF for LLMs |

**Actor–critic** methods combine both: the **actor** picks actions, the **critic** estimates value to reduce the variance of learning.

## PPO in plain words

Policy-gradient methods can take a step that is too large and collapse the policy. **PPO** (Schulman et al., 2017) limits how far each update can move the policy by **clipping** the ratio between new and old action probabilities to [1 − ε, 1 + ε] (ε = 0.2 is the common default). It's simple, stable and sample-efficient enough, which is why it became a default in control problems, and it was also used in RLHF for training language models (Ouyang et al., 2022).

::: remember PPO = "small safe steps"
**Clip the update, keep learning stable.** Crucial when the bad event (an OOM kill) is rare but catastrophic.
:::

## Practical lessons from my research

- **Reward design is the product.** Agents exploit any loophole; test the reward like you test security.
- **Partial observability**: one snapshot doesn't show trends. **Frame stacking** (concatenate the last N observations) or trend features fix it.
- **Sim-to-real**: train offline on simulators built from real traces, then validate live.
- **Model selection**: train a grid of agents and choose with a metric that balances safety and efficiency.

```flashcards
What does an RL agent maximise? | Expected cumulative (discounted) reward.
Q-learning learns what? | The value of each action in each state, Q(s, a).
Why PPO for continuous actions? | Policy-gradient methods output continuous actions directly; PPO adds stable clipped updates.
PPO clip range default? | ε = 0.2.
What does frame stacking solve? | Partial observability: it shows trends over the last N steps.
```

## References

- Sutton, R. S. & Barto, A. G. (2018). *Reinforcement Learning: An Introduction* (2nd ed.). MIT Press. [incompleteideas.net/book](http://incompleteideas.net/book/the-book-2nd.html)
- Schulman, J. et al. (2017). *Proximal Policy Optimization Algorithms.* [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
- Mnih, V. et al. (2015). *Human-level control through deep reinforcement learning.* Nature 518. [doi:10.1038/nature14236](https://doi.org/10.1038/nature14236)
- Ouyang, L. et al. (2022). *Training language models to follow instructions with human feedback.* [arXiv:2203.02155](https://arxiv.org/abs/2203.02155)
