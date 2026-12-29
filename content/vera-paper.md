---
title: VERA: reinforcement learning for memory scaling on Kubernetes
group: research
summary: Chapter hub and quick recall. My KTH research, published on arXiv. A PPO agent trained on 3,353 real traces reclaims 31.6% of memory headroom for HPC workloads on GKE with at most one OOM, where the default VPA reclaims −7.9%.
order: 2
tags: vera, research, paper, arxiv, reinforcement learning, ppo, kubernetes, vpa, oom, hpc, gke, prometheus, sim-to-real
links: kubernetes-memory-internals, vera-mdp-reward, vera-methods-results, vera-interview, era-kth, reinforcement-learning-ppo, kubernetes, linux-rhel, splunk-observability, capacity-planning
---

> Pramono, A., Ren, J., Peng, I. (2026). *VERA: Reinforcement Learning for Dynamic Memory Scaling of HPC Workloads in Kubernetes.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936) [cs.DC]. Also my MSc degree project in ICT Innovation at KTH (examiner: Prof. Stefano Markidis).

## This chapter

| Part | Page | What you get |
|---|---|---|
| 1 | [[kubernetes-memory-internals|How Kubernetes manages memory]] | Requests/limits, QoS, cgroup v2, working set, OOM vs eviction, VPA algorithm, in-place resize |
| 2 | [[vera-mdp-reward|MDP, reward and training]] | State/action/reward reasoning, reward hacking, trace-replay simulators, PPO, sim-to-real |
| 3 | [[vera-methods-results|Method, results, validity]] | Workloads, headroom metric, results, threats to validity, path to production |
| 4 | [[vera-interview|Defending the research]] | 30 s / 2 min / 10 min pitches, slide outline, hard questions |

## The problem in one paragraph

HPC jobs increasingly run on **Kubernetes**, but its memory tooling was built for web microservices. The default **Vertical Pod Autoscaler (VPA)** recommends the **90th percentile of a multi-day usage histogram plus a 15% safety margin**. That fails for HPC in two ways: one static policy can't fit different **memory archetypes** (steadily growing, sawtooth, bursty), and it **can't anticipate short phase-driven spikes** such as a few seconds of graph building at start-up. The result is either **OOM kills** that throw away a whole job run, or **over-provisioned memory** that blocks other jobs.

```numbers
3,353 | real Prometheus traces
14 | observation features
96 | PPO agents trained
100 | live runs per agent version
31.6% | headroom reclaimed (VERA)
−7.9% | headroom "reclaimed" by VPA
≤1 | OOM event in 100 runs
30 | runs where VPA would have OOMed
```

## The approach

```mermaid
flowchart LR
  C[1 Collect<br/>4 HPC workloads on GKE<br/>3,353 runs via Prometheus] --> S[2 Simulate<br/>per-workload Gymnasium<br/>simulators replay traces]
  S --> T[3 Train<br/>96 PPO agents: frame stack,<br/>init penalty, timesteps]
  T --> E[4 Evaluate live<br/>GKE cluster vs VPA<br/>100 runs per version]
```

**Workloads:** LAMMPS (molecular dynamics), graph-analytics kernels, Spark-based in-memory analytics, and MLPerf **3D-UNet**.

### The MDP (Markov decision process)

| Element | Design |
|---|---|
| **Step** | Every **2 seconds**, matching the Prometheus scrape resolution |
| **Action** | Continuous `a ∈ [−1, +1]`: new limit = old limit × (1 + a × 0.10), clamped between 64 MB and 2× the operator's limit. Proportional steps decelerate near the floor |
| **Observation** | **14 features** normalised by the original limit: working set (what the OOM killer enforces), RSS, cache ratio, limits/requests, **memory-failure rate** (early OOM warning), usage trend, utilisation, CPU context, idle steps, episode peak… |
| **Reward** | **Six prioritised components**: heavy OOM penalty, an **init-state guard** (don't trim during start-up), efficiency reward in the target zone (≈15% margin), proactive expansion bonus, waste penalty; total clipped to [−9, +1.5] |
| **Algorithm** | **PPO** with a small (32, 32) MLP policy, clipped objective ε = 0.2, plus **frame stacking** to see trends |

Why PPO: stable updates matter when the catastrophic signal (OOM) is rare; one bad update could wreck the policy. See [[reinforcement-learning-ppo]].

::: remember VERA in one sentence
**"Watch memory every 2 seconds, nudge the limit by up to 10%, punish OOMs hard, reward a tight but safe margin."**
:::

## Results (live GKE)

- **VERA reclaimed 31.6% of the available memory headroom with at most one OOM event** across 100 runs per agent version.
- **VPA reclaimed −7.9%** over the same runs (it *raised* provisioning) and its recommendation **would have been insufficient to avoid OOM in 30 runs**.
- Conclusion: an **observation-driven** RL recommender can beat **retrospective** percentile heuristics for dynamic memory scaling.

## Why it matters beyond the paper

```mermaid
flowchart LR
  R[Research skill:<br/>MDP design, reward shaping,<br/>sim-to-real, statistics] --> J1[Platform / SRE roles:<br/>right-sizing, cost, OOM reliability]
  R --> J2[AI infrastructure roles:<br/>GPU and memory efficiency]
  R --> J3[PhD / research roles:<br/>sustainable, efficient computing]
```

The same pattern (observe telemetry → decide → act safely with guardrails) applies to GPU memory and KV-cache management in LLM serving ([[llm-serving-vllm]]).

## Questions interviewers ask (with my answers)

- **"Why RL and not a forecasting model?"** Memory scaling is sequential: a trim now can cause an OOM later. RL optimises that delayed trade-off directly through the reward, and acts within the episode, which VPA can't.
- **"Would you run it in production?"** With guardrails: hard floor and ceiling (already in the action design), fallback to VPA, gradual rollout, OOM-rate monitoring, and in-place pod resize (stable since Kubernetes 1.35) to avoid restarts.
- **"What was hardest?"** Reward engineering: the agent found an exploit (collecting efficiency reward in a way that was net-profitable even with an OOM), which the init-state guard and zeroing rewards after OOM closed.

::: gap Interview the copy of me
- How did I personally split work with my supervisors and co-author?
- What would the next paper be (GPU memory? multi-tenant fairness?)?
:::

```flashcards
VPA's default memory policy? | P90 of a multi-day usage histogram + 15% margin.
VERA's step interval? | 2 seconds (Prometheus scrape resolution).
VERA's action? | Continuous factor in [−1, 1]; limit changes by up to 10% per step.
Number of observation features? | 14.
Headline result? | 31.6% of headroom reclaimed, ≤1 OOM in 100 runs; VPA −7.9% and insufficient in 30 runs.
Workloads? | LAMMPS, graph analytics, Spark in-memory analytics, MLPerf 3D-UNet.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026). [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Schulman, J. et al. (2017). *Proximal Policy Optimization Algorithms.* [arXiv:1707.06347](https://arxiv.org/abs/1707.06347)
- Rzadca, K. et al. (2020). *Autopilot: Workload Autoscaling at Google.* EuroSys '20. [doi:10.1145/3342195.3387524](https://doi.org/10.1145/3342195.3387524)
- Kubernetes VPA: [github.com/kubernetes/autoscaler](https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler)
