---
title: MSc ICT Innovation at KTH Stockholm
group: research
summary: Two years in Stockholm on autonomous systems, machine learning and GPU computing, ending in a paper on teaching Kubernetes to size memory. What I studied, what I built, and how research changed the way I decide.
order: 1
years: 2024–2026
tags: kth, master, eit digital, autonomous systems, research, kubernetes, rl, cuda, stockholm
links: career-journey, era-service-delivery, era-ai-platform, vera-paper, reinforcement-learning-ppo, kubernetes, gpu-cuda-raytracer, multi-agent-systems, education-its
---

In 2024, after ten years at Pertamina, I took **study leave** for an **MSc in ICT Innovation, Autonomous Systems, at KTH Royal Institute of Technology** in Stockholm. The programme joins a technical track with courses in innovation and entrepreneurship, and is connected with the EIT Digital Master School.

It is the other side of the same systems. Operations asks *does it work?* Research asks *how do you know?*

## What I studied and built

```mermaid
mindmap
  root((KTH<br/>2024–26))
    Learning systems
      Reinforcement learning
      Neural networks
    Many agents
      GAMA simulations
      BDI agents
    Fast computing
      CUDA ray tracer
      Nsight profiling
    Innovation
      Technology strategy
      Customer journeys
    Research
      VERA paper
```

**Teaching Kubernetes to size memory.** As a research assistant in 2026 I designed **VERA** with Associate Professor **Ivy Peng** (KTH) and **Jie Ren** (William & Mary). A scientific job often needs little memory for an hour and a great deal for a minute. Kubernetes' standard recommender looks back at usage, so a first run surprises it. VERA learns from **3,353 real Prometheus traces** instead. Tested beside 100 real runs on Google Kubernetes Engine, its recommended limits would have reclaimed **31.6%** of the available memory headroom and were too low once. Those of the standard recommender came to −7.9%, which means *more* memory, and were too low in 30 runs. The limits were recorded and not applied. Start with [[vera-paper]].

**Making a ray tracer about 528 times faster.** A CUDA version of a program that ran on the processor, tuned with NVIDIA Nsight. The lesson of such tuning: *how data moves* matters as much as the arithmetic ([[gpu-cuda-raytracer]]).

**Agents that want things.** Simulations on the GAMA platform with belief-desire-intention agents and Q-learning. It was good preparation for a time when "agent" is on every product page ([[multi-agent-systems]]).

**Judging other people's research.** I was academic opponent for theses on machine-learning energy use on RISC-V vector processors, and on keeping data consistent between microservices. An opponent reads the work closely and questions it in public. The first thing to look at is the baseline: a result is only as good as what it is compared with.

## How research changed my engineering

| Before | After |
|---|---|
| "The new version is faster" | Faster than what, on which load, how many runs, what spread? |
| One good test | Repeated runs, and the worst one reported too |
| Best practice says so | Who measured it, and does my case look like theirs? |
| The system has a problem | Here is the question; here is what would prove me wrong |

It applies directly to [[era-ai-platform|AI work]], a field where demonstrations are easy and evidence is rare ([[llmops-evaluation]]).

::: remember Three questions for any claim
**Compared with what? Measured how? How often did it fail?**
:::

::: gap Interview the copy of me
- Which course changed how I think the most, and why?
- What was it like moving from a manager role back to being a student?
- What did I learn about Swedish working culture in group projects?
:::

```flashcards
VERA's result against the standard recommender? | 31.6% of headroom reclaimed, versus −7.9%.
Data VERA was trained on? | 3,353 real Prometheus traces.
Why does a backward-looking recommender fail on a first run? | It has no history for the memory peak still to come.
First thing to check in a performance claim? | The baseline.
```

## References

- KTH, *Master's programme in ICT Innovation*: [kth.se](https://www.kth.se/en/studies/master/ict-innovation)
- Pramono, A., Ren, J., Peng, I. (2026). *VERA: Reinforcement Learning for Dynamic Memory Scaling of HPC Workloads in Kubernetes.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
