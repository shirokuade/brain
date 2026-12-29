---
title: Multi-agent systems and BDI agents
group: research
summary: Agents before language models: beliefs, desires and intentions, Q-learning by hand, how agents share work, and what forty years of the field tell us about the LLM agents of today.
order: 5
tags: multi-agent systems, bdi, gama platform, agent-based modelling, q-learning, distributed ai, llm agents
links: llm-agent-teams, agent-operations-security, era-kth, reinforcement-learning-ppo, rag-and-agents, ai-platform-architecture, reinforcement-learning-by-hand
---

*This page is the overview. Two deep dives follow: [[llm-agent-teams|when a team of agents is better than one]] and [[agent-operations-security|running agents that are allowed to do things]].*

At KTH I built **simulations on the GAMA platform** where agents decided for themselves, with **belief-desire-intention (BDI)** models and **Q-learning**, and social behaviour appeared from many small decisions ([[era-kth]]). Since then, "agent" has become one of the most used words in software.

## What makes something an agent?

A program does what it is told. An **agent** has a goal, sees part of its world, and chooses. *Part of* is the important phrase. No agent knows everything, others act at the same time, and the picture may be out of date by the time it moves.

## Beliefs, desires, intentions

```mermaid
flowchart LR
  P[Perceive] --> B[Beliefs<br/>what I think is true]
  B --> D[Desires<br/>what I would like]
  D --> I[Intentions<br/>what I commit to]
  I --> A[Act] --> E[World]
  E --> P
  I -.->|reconsider?| B
```

Imagine a visitor at a festival. She *believes* that the main stage is crowded and the food stand is near. She *desires* music, food and a quiet place. She *commits* to food. The interesting step is **commitment**. An agent that reconsiders at each moment never arrives. One that never reconsiders walks to a stand that closed an hour ago. The designer decides **when to think again**, and that decision shapes behaviour more than any other.

The philosophy comes from Bratman, and [Rao and Georgeff](https://cdn.aaai.org/ICMAS/1995/ICMAS95-042.pdf) turned it into a software architecture in 1995.

## Q-learning in one calculation

BDI agents follow plans that people write. A Q-learning agent discovers what works. It keeps a table of how good each action is in each situation, and corrects it after every experience:

```text
new Q = old Q + α × (reward + γ × best next Q − old Q)

old Q = 2.0, reward = 5, best next Q = 4.0, α = 0.1, γ = 0.9
target  = 5 + 0.9 × 4.0   = 8.6
error   = 8.6 − 2.0       = 6.6
new Q   = 2.0 + 0.1 × 6.6 = 2.66
```

It moves only a tenth of the way, because one experience may be luck. When situations are too many for a table, a neural network takes its place, and that road leads to the method in my thesis work ([[reinforcement-learning-ppo]]).

With **many** learners there is a new difficulty: each agent's world contains the others, and they are learning too. What was right yesterday is wrong today, since everyone adapted to it.

A complete agent that learns this way, with code that was run for the page, is in [[reinforcement-learning-by-hand]].

## How agents share work

| Pattern | How it works | Weak point |
|---|---|---|
| **Contract Net** | One announces a task, others bid, the best bid wins | The manager is a bottleneck |
| **Auction** | Agents bid what a resource is worth to them | Bids must be honest, or designed to be |
| **Blackboard** | All read and write one shared space | Crowded, and it's unclear who owns what |
| **Local rules** | No coordination, only neighbours | Hard to predict the whole |

An infrastructure person has met all four. A tender is a contract net, and a Kubernetes scheduler scores nodes much like bids.

## What carries over to LLM agents

| Then | Now |
|---|---|
| Beliefs | Context and memory |
| Desires | The user's request |
| Intentions | The plan the model wrote |
| Agent communication languages | Structured tool calls and protocols such as MCP |
| Plans that can be checked in advance | Behaviour that must be tested by sampling |

The last line is the real change. A BDI agent is limited, but you can read what it might do. A language-model agent is flexible, and you can't. Researchers who examined failures of LLM multi-agent systems describe [14 kinds](https://arxiv.org/abs/2503.13657), grouped around poor specification, misalignment between agents, and weak verification. Few of these are about intelligence. They are the coordination problems the older field already knew.

Practical consequences for a platform ([[rag-and-agents]]):

1. **Start with one agent.** Add a second only when the first has a measured weakness.
2. **Give each agent a narrow role and few tools.**
3. **Set limits** on steps, time and money. A loop between two polite agents can cost more than the project.
4. **Let something other than the agent check the result**: a test, a rule or a person.

::: remember Think, want, commit
**Beliefs, desires, intentions.** The hard question isn't what to want, but when to change your mind.
:::

```flashcards
What separates a desire from an intention? | Commitment: an intention is a desire the agent has decided to pursue.
Q = 2.0, reward 5, best next 4.0, α 0.1, γ 0.9: new Q? | 2.66.
Why is learning harder with many learners? | Each agent's environment keeps changing because the others learn too.
How does Contract Net work? | Announce a task, collect bids, award it to the best.
What is lost when moving from BDI to LLM agents? | The ability to read in advance what the agent may do.
```

## References

- Rao, A. S., Georgeff, M. P. (1995). *BDI Agents: From Theory to Practice.* ICMAS-95: [aaai.org](https://cdn.aaai.org/ICMAS/1995/ICMAS95-042.pdf)
- Taillandier, P. et al. (2019). *Building, composing and experimenting complex spatial models with the GAMA platform.* GeoInformatica 23: [doi.org/10.1007/s10707-018-00339-6](https://doi.org/10.1007/s10707-018-00339-6)
- Cemri, M. et al. (2025). *Why Do Multi-Agent LLM Systems Fail?* [arXiv:2503.13657](https://arxiv.org/abs/2503.13657)
- Sutton, R. S., Barto, A. G. (2018). *Reinforcement Learning: An Introduction*, 2nd ed., ch. 6: [incompleteideas.net](http://incompleteideas.net/book/the-book-2nd.html)
- Wooldridge, M. (2009). *An Introduction to MultiAgent Systems*, 2nd ed. Wiley. ISBN 9780470519462.
