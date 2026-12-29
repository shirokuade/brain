---
title: Multi-agent systems and BDI agents
group: research
summary: KTH work on agent-based simulation with the GAMA platform, Belief-Desire-Intention agents and Q-learning, and how it connects to today's LLM multi-agent systems.
order: 5
tags: multi-agent systems, bdi, gama platform, agent-based modelling, q-learning, distributed ai, llm agents
links: era-kth, reinforcement-learning-ppo, rag-and-agents, ai-platform-architecture
---

In KTH's distributed artificial intelligence coursework I built **AI-driven multi-agent simulations on the GAMA platform**, modelling autonomous decisions and social dynamics with **reinforcement learning (Q-learning)** and **Belief–Desire–Intention (BDI)** agents.

## BDI in one picture

```mermaid
flowchart LR
  P[Perceive environment] --> B[Beliefs<br/>what I think is true]
  B --> D[Desires<br/>goals I could pursue]
  D --> I[Intentions<br/>goals I commit to]
  I --> PL[Plans → actions]
  PL --> ENV[Environment] --> P
```

The BDI model comes from Bratman's philosophy of practical reasoning and was turned into an agent architecture by Rao and Georgeff (1995). **GAMA** is an open-source platform for spatially explicit agent-based simulations with its own modelling language (GAML) and built-in BDI support.

## Agents then and now

| Classic multi-agent systems | LLM multi-agent systems |
|---|---|
| Hand-written rules, BDI plans, RL policies | LLM reasoning with tools |
| Communication via agent languages (FIPA ACL) | Natural language + structured tool calls (MCP) |
| Strengths: predictable, verifiable | Strengths: flexible, general |
| Coordination: negotiation, auctions, contract net | Supervisor/router graphs (LangGraph) |

The design questions are the same: **who decides, how agents coordinate, how to stop runaway behaviour**. That background helps when designing agent orchestration on the AI platform ([[rag-and-agents]]).

::: remember BDI = "think, want, commit"
**Beliefs** (think), **Desires** (want), **Intentions** (commit). An LLM agent's plan-and-execute loop is a loose modern cousin.
:::

```flashcards
What do B, D and I stand for? | Beliefs, desires, intentions.
Who formalised the BDI agent architecture? | Rao & Georgeff (1995), based on Bratman's theory.
GAMA's modelling language? | GAML.
Classic coordination protocol for task allocation? | Contract Net Protocol.
```

## References

- Rao, A. S. & Georgeff, M. P. (1995). *BDI Agents: From Theory to Practice.* ICMAS-95. [aaai.org](https://cdn.aaai.org/ICMAS/1995/ICMAS95-042.pdf)
- Taillandier, P. et al. (2019). *Building, composing and experimenting complex spatial models with the GAMA platform.* GeoInformatica 23. [doi:10.1007/s10707-018-00339-6](https://doi.org/10.1007/s10707-018-00339-6)
- Wooldridge, M. (2009). *An Introduction to MultiAgent Systems* (2nd ed.). Wiley.
