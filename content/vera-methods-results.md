---
title: VERA deep dive 3: experimental method, results and threats to validity
group: research
summary: How the VERA evaluation was set up and how to read its results critically. Workloads and why they were chosen, the metric "headroom reclaimed", the live comparison with VPA, what the numbers do and don't show, threats to validity, reproducibility, and what a production version and the next paper would look like.
order: 2.3
tags: vera, evaluation, methodology, headroom, baseline, vpa, gke, lammps, spark, 3d-unet, graph analytics, threats to validity, reproducibility, statistics, future work, gpu memory
links: vera-paper, kubernetes-memory-internals, vera-mdp-reward, vera-interview, reinforcement-learning-ppo, capacity-planning, vllm-internals-tuning
---

*Part 3 of the [[vera-paper|VERA chapter]]. Previous: [[vera-mdp-reward|the MDP and reward]]. Next: [[vera-interview|defending the research]].*

A result is only as good as the experiment behind it. This page explains VERA's evaluation ([[vera-paper]]) and, just as important for interviews and a possible PhD, how to **criticise it honestly**.

## 1. Workloads: chosen for memory shape, not popularity

| Workload | Domain | Memory behaviour it represents |
|---|---|---|
| **LAMMPS** | Molecular dynamics | Large, fairly steady footprint after set-up |
| **Graph-analytics kernels** | Graph processing | Start-up spike while building the graph, then lower |
| **Spark in-memory analytics** | Data analytics | Stage-driven growth and release (sawtooth-like) |
| **MLPerf 3D-UNet** | Deep learning training | Batch-driven, repetitive pattern |

Covering several **memory archetypes** tests the core claim: one static percentile policy can't fit them all, but an observation-driven policy can adapt.

## 2. The metric: headroom reclaimed

**Headroom** is the memory between what a job actually needs and what the operator allocated. **Headroom reclaimed** is the share of that gap a recommender removes:

```text
headroom reclaimed = (operator limit − recommender's limit) / (operator limit − actual need)
```

- **100%** would mean squeezing to exactly the need (dangerous).
- **0%** means no change from the operator's allocation.
- **Negative** means the recommender allocated **more** than the operator.

Read together with **OOM events**, it captures both sides of the trade-off: efficiency and safety. (The exact formula and aggregation are defined in the paper; this is the intuition.)

## 3. The headline comparison

| | VERA | Default VPA |
|---|---|---|
| Headroom reclaimed | **31.6%** | **−7.9%** (raised allocation) |
| OOM | **at most one** OOM event across 100 live runs per agent version | Its recommendation **would have been insufficient in 30 runs** |

How to say it precisely: VERA was **both more efficient and safer** than the default VPA on these workloads, in live runs on GKE. VPA was simultaneously wasteful on average and unsafe on the spiky runs, exactly the failure the problem statement predicted ([[kubernetes-memory-internals]]).

## 4. Threats to validity (say these before someone else does)

| Type | Threat | How it's addressed or what remains |
|---|---|---|
| **Internal** | Simulator differs from reality | Final evaluation on live GKE runs, not only simulation |
| **Internal** | Tuning bias: VERA explored 96 variants, VPA used defaults | Fair point; a tuned-VPA baseline (different percentile or margin) would strengthen the claim |
| **External** | Four workloads, one cloud | Generalisation to other HPC codes, on-prem clusters and multi-tenant nodes is untested |
| **Construct** | "Headroom reclaimed" depends on the operator's original limit | Report absolute GB saved and cost as well |
| **Conclusion** | Variation between runs | 100 runs per version gives a solid sample; confidence intervals make the comparison stronger |

## 5. Reproducibility

Good practice for systems-ML papers, and the checklist to apply to any follow-up: publish **traces**, **simulator code**, **reward and hyperparameters**, **random seeds**, Kubernetes and VPA **versions**, and the **evaluation scripts**. Reproducibility is increasingly checked by artifact-evaluation committees at systems conferences.

::: gap Interview the copy of me
- Are the traces and code public? If so, link the repository here.
- Did we report confidence intervals or statistical tests for the comparison?
:::

## 6. From paper to production (typical path)

1. **Shadow mode**: VERA recommends, VPA or the operator limit applies; compare.
2. **Guardrails**: per-step bounds and absolute floor/ceiling (already in the action design), automatic fallback after any OOM.
3. **In-place resize** (stable in Kubernetes 1.35) so changes don't restart jobs.
4. **Per-archetype policies** with a classifier, plus monitoring for out-of-distribution behaviour.
5. **Business metric**: more jobs per node, queue wait time, and cost per job.

## 7. Where the idea goes next

- **GPU memory**: the same observe-decide-act loop applies to GPU memory and to **KV-cache allocation** in LLM serving, where over-reserving limits concurrency and under-reserving causes preemption ([[vllm-internals-tuning]]).
- **Multi-tenant fairness**: reclaiming memory from one job to admit another, with a scheduler in the loop.
- **Energy and sustainability**: fewer over-provisioned nodes means less power, relevant for European employers with climate targets.

```flashcards
Four VERA workloads? | LAMMPS, graph analytics, Spark in-memory analytics, MLPerf 3D-UNet.
Why these workloads? | They represent different memory archetypes.
What does negative headroom reclaimed mean? | The recommender allocated more than the operator did.
Headline numbers? | VERA 31.6% reclaimed with ≤1 OOM; VPA −7.9% and insufficient in 30 runs.
Main fairness critique of the baseline? | VERA was tuned across 96 variants; VPA ran on defaults.
First step to production? | Shadow mode alongside VPA.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026). *VERA.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Wohlin, C. et al. (2012). *Experimentation in Software Engineering* (threats to validity). Springer. [doi:10.1007/978-3-642-29044-2](https://doi.org/10.1007/978-3-642-29044-2)
- Thompson, A. P. et al. (2022). *LAMMPS: a flexible simulation tool for particle-based materials modeling.* Computer Physics Communications 271. [doi:10.1016/j.cpc.2021.108171](https://doi.org/10.1016/j.cpc.2021.108171)
- Mattson, P. et al. (2020). *MLPerf Training Benchmark.* MLSys 2020. [arXiv:1910.01500](https://arxiv.org/abs/1910.01500)
- Zaharia, M. et al. (2012). *Resilient Distributed Datasets.* NSDI '12. [usenix.org](https://www.usenix.org/conference/nsdi12/technical-sessions/presentation/zaharia)
- ACM, *Artifact Review and Badging*: [acm.org](https://www.acm.org/publications/policies/artifact-review-and-badging-current)
