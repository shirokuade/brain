---
title: Reinforcement learning and PPO, explained simply
group: research
summary: Learning by trying, explained for people who run systems: states, actions and rewards, how far ahead an agent looks, why large steps break it, PPO with numbers you can check, and when not to use it at all.
order: 3
tags: reinforcement learning, rl, ppo, q-learning, policy gradient, actor critic, mdp, reward shaping, frame stacking
links: reinforcement-learning-by-hand, vera-mdp-reward, vera-paper, era-kth, multi-agent-systems, kubernetes
---

*This page is the overview. A deep dive follows: [[reinforcement-learning-by-hand|a learning agent in sixty lines]].*

At KTH I used **Q-learning** in simulations ([[multi-agent-systems]]) and **PPO** in my research on memory for Kubernetes ([[vera-paper]]). This page explains the ideas without assuming a background in machine learning.

## Three ways to teach

Suppose a program should set the memory limit of a container.

- **Rules:** a person writes "add 15% to yesterday's peak". This is clear, and blind to anything unexpected.
- **Supervised learning:** show it thousands of examples with the right answer. But who knows the right answer for every second?
- **Reinforcement learning:** let it try, and tell it afterwards **how good the result was**. You don't need the answer. You need a way to score it.

```mermaid
flowchart LR
  A((Agent)) -->|action:<br/>raise the limit 5%| E[Container<br/>and its workload]
  E -->|state: usage,<br/>trend, pressure| A
  E -->|reward: little waste,<br/>no crash| A
```

## Looking ahead

An action now may pay off later. Raising memory costs a little at once and prevents a crash in a minute. So the agent maximises the **sum of future rewards**, with later ones counting less, by a factor γ per step.

```text
γ = 0.99, one step = 2 seconds
Reward 100 steps later counts 0.99^100 = 0.37
Rough horizon  1 ÷ (1 − 0.99) = 100 steps = 200 seconds
```

γ is an engineering decision in disguise. If the danger builds up over ten minutes and the horizon is three, the agent can't learn to care.

## Two families

| | Learn the **value** of actions | Learn the **policy** directly |
|---|---|---|
| Question | How good is each action here? | What should I do here? |
| Examples | Q-learning, DQN | REINFORCE, PPO |
| Good for | A few separate choices | Continuous choices, such as "plus 3.7%" |

**Actor-critic** methods, including PPO, use both. The *actor* chooses. The *critic* estimates how good the situation was anyway. The difference is the **advantage**: was this action better than usual here? Without a critic, an agent praises itself for a good result that would have happened regardless.

## Why PPO takes small steps

Learning from experience has a dangerous loop. A bad update makes a worse policy, which collects worse experience, which leads to a worse update. In supervised learning the data stays good while you make mistakes. Here you spoil your own data.

**PPO** limits how much one update can change behaviour. It compares how likely an action is now with how likely it was before, and clips the benefit beyond 20%:

```text
Probability of the action before 0.20, after the update 0.30
ratio     = 0.30 ÷ 0.20 = 1.5
advantage = +2

Without clipping   1.5 × 2 = 3.0
Clipped at 1.2     1.2 × 2 = 2.4
PPO uses the smaller: 2.4
```

Beyond 1.2 there is nothing more to gain, so the update has no reason to go further. *Taking the smaller value* makes the agent pessimistic about its own improvement, a healthy attitude when a crash is rare and expensive.

```python
ratio   = torch.exp(new_logp - old_logp)
gain    = ratio * adv
clipped = torch.clamp(ratio, 1 - 0.2, 1 + 0.2) * adv
loss    = -torch.min(gain, clipped).mean()
```

Four lines carry the idea. Popularity came from this simplicity: PPO isn't the most sample-efficient method, but it is hard to break. It also became known for tuning language models with human feedback ([InstructGPT](https://arxiv.org/abs/2203.02155)).

## The difficult part is the reward

An agent does what you *reward*, not what you *mean*. Reward low memory use, and it will discover that a dead container uses none. In our work, a crash would have been worth it if the agent could go on collecting points afterwards. The remedy and the general lesson are in [[vera-mdp-reward]]. A useful habit: before training, ask what the laziest or nastiest way to a high score would be.

Two other lessons:

- **One picture shows no movement.** Memory at 80% is fine if falling and alarming if rising. So the agent needs a sense of direction: a trend value, or several recent observations (*frame stacking*). In our work, the trend was enough, and stacking did not help consistently.
- **Train where mistakes are free.** We replayed recorded traces, so that crashes cost nothing. The price is a gap between simulator and reality, and only a live test can measure it.

## When not to use it

| Situation | Better |
|---|---|
| A simple rule gets 95% of the benefit | The rule |
| You have examples with correct answers | Supervised learning |
| Mistakes are dangerous and there is no simulator | A rule plus a person |
| You must explain each single decision | Something you can read |

Reinforcement learning earns its complexity when decisions **follow one another**, the effect is **delayed**, and you can **practise safely**. Always compare it with the best simple rule. That comparison is where many published gains disappear.

::: remember State, action, reward, and a short leash
PPO's leash is 20%. **Small safe steps** beat brilliant leaps when falling is expensive.
:::

```flashcards
What does reinforcement learning need instead of correct answers? | A score for each result.
Rough horizon for γ = 0.99? | 100 steps.
What is the advantage? | How much better an action was than usual in that state.
Ratio 1.5, advantage 2, clip 0.2: what does PPO use? | 2.4, the smaller of 3.0 and 2.4.
Why are bad updates worse here than in supervised learning? | A worse policy also collects worse data.
What does frame stacking add? | The direction of change.
```

## References

- Schulman, J. et al. (2017). *Proximal Policy Optimization Algorithms.* [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
- Sutton, R. S., Barto, A. G. (2018). *Reinforcement Learning: An Introduction*, 2nd ed. MIT Press: [incompleteideas.net](http://incompleteideas.net/book/the-book-2nd.html)
- Ouyang, L. et al. (2022). *Training language models to follow instructions with human feedback.* [arXiv:2203.02155](https://arxiv.org/abs/2203.02155)
- Henderson, P. et al. (2018). *Deep Reinforcement Learning that Matters.* AAAI-18: [arXiv:1709.06560](https://arxiv.org/abs/1709.06560)
