---
title: VERA: reinforcement learning for memory scaling on Kubernetes
group: research
summary: Chapter hub for my KTH research. An agent that learned from recorded jobs recommends memory for scientific work on Kubernetes. What was built, what was measured, and exactly what the numbers mean.
order: 2
tags: vera, research, paper, arxiv, reinforcement learning, ppo, kubernetes, vpa, oom, hpc, gke, prometheus, sim-to-real
links: kubernetes-memory-internals, vera-mdp-reward, vera-methods-results, vera-interview, era-kth, reinforcement-learning-ppo, kubernetes, linux-rhel, splunk-observability, capacity-planning
---

> Pramono, A., Ren, J., Peng, I. (2026). *VERA: Reinforcement Learning for Dynamic Memory Scaling of HPC Workloads in Kubernetes.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936). It grew out of my degree project in ICT Innovation at KTH. Supervisor: Ivy Bo Peng. Examiner: Stefano Markidis.

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[kubernetes-memory-internals|Memory in Kubernetes]] | Who counts, who kills, who recommends |
| 2 | [[vera-mdp-reward|States, actions, rewards]] | How the problem became a game, and a loophole in it |
| 3 | [[vera-methods-results|Method and results]] | The experiment, all four jobs, and a critical reading |
| 4 | [[vera-interview|Presenting the work]] | Three lengths, and difficult questions |

## The problem

Someone starts a scientific job and must say in advance how much memory it may use. Too little, and the job is killed and hours are lost. Too much, and the memory is blocked for others. Most people choose too much.

Kubernetes has a helper, the Vertical Pod Autoscaler (VPA). It looks at the past days. A job that runs for the first time with this input has no past.

## The idea

```mermaid
flowchart LR
  A[Record<br/>real jobs on GKE] --> B[Replay<br/>as a simulator]
  B --> C[Train<br/>96 agents with PPO]
  C --> D[Select<br/>4 versions]
  D --> E[Test<br/>beside new jobs on GKE]
```

An agent watches the *running* job. Every few seconds it sees 14 values, such as current use, trend and early warnings. Then it recommends a limit that is a little higher or lower. It learned this by replaying recorded jobs, where a mistake costs nothing.

::: remember VERA in one sentence
**Watch the running job, change the limit in small steps, punish a crash hard, and reward a tight but safe margin.**
:::

```numbers
4,790 | recorded runs
3,353 | of them for training
14 | values that the agent sees
96 | trained agents
100 | test runs per version
31.6% | headroom reclaimed, best version
−7.9% | standard VPA
1 vs 30 | runs with a limit that was too low
```

## The result, said exactly

Over 100 runs of four kinds of job, the best version recommended limits that reclaimed **31.6%** of the unused memory. In **one** run its limit was too low. The recommendation of the VPA used **7.9% more** memory than the original limits, and would have been too low in **30** runs.

**How this was tested.** The jobs ran on a real cluster, and both recommenders watched them live. Both ran in *shadow mode*: their limits were **written down and not applied**. Every job kept its original limit. So "too low" means: *with this limit, the job would have been killed*. No job was really stopped or resized by VERA.

This is a fair comparison, since both saw the same runs. It is not yet a proof for production, because applying the limits is left for future work. I say this first when I present the work, because it is the first thing that a good reviewer looks for.

## Why it matters

Reserved and unused memory costs money and electricity. For companies with shared clusters, a few percent are many servers.

And the pattern is general: *observe, decide in small steps, protect against the catastrophe, measure honestly.* The memory for conversations in a language-model server is a similar problem ([[llm-serving-vllm]]).

::: gap Interview the copy of me
- How did I personally split work with my supervisors and co-author?
- What would the next paper be (GPU memory? multi-tenant fairness?)?
:::

```flashcards
Why does the standard VPA fail for a first run? | It recommends from history, and there is none.
How often does the agent see the job? | Every 2 seconds in training, every 5 in the test on GKE.
How many runs were recorded, and how many used for training? | 4,790 and 3,353.
Best result against VPA? | 31.6% of headroom reclaimed against −7.9%.
How many runs had a limit that was too low? | 1 for the best version and 30 for VPA, of 100.
Were the limits applied to the jobs? | No. Both ran in shadow mode, and limits were only recorded.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026), *VERA*: [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Schulman, J. et al. (2017), *Proximal Policy Optimization*: [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
- Medeiros, D., Peng, I. et al. (2025), *ARC-V: Vertical resource adaptivity for HPC*: [arXiv:2505.02964](https://arxiv.org/abs/2505.02964)
- Rzadca, K. et al. (2020), *Autopilot*, EuroSys: [doi.org](https://doi.org/10.1145/3342195.3387524)
- Kubernetes, *Vertical Pod Autoscaler*: [github.com](https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler)
