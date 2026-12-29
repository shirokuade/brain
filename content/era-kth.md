---
title: MSc ICT Innovation at KTH Stockholm
group: research
summary: Two years in Stockholm (2024–2026) on autonomous systems, machine learning and GPU computing, ending with the VERA paper on reinforcement-learning memory scaling for Kubernetes.
order: 1
years: 2024–2026
tags: kth, master, eit digital, autonomous systems, research, kubernetes, rl, cuda, stockholm
links: career-journey, era-service-delivery, era-ai-platform, vera-paper, reinforcement-learning-ppo, kubernetes, gpu-cuda-raytracer, multi-agent-systems, education-its
---

In 2024 I took **study leave** from Pertamina to do an **MSc in ICT Innovation, track Autonomous Systems, at KTH Royal Institute of Technology** in Stockholm. ICT Innovation is part of the **EIT Digital Master School**, which pairs a technical major with innovation and entrepreneurship courses.

## What I studied

| Area | Examples |
|---|---|
| Autonomous & distributed systems | Robotics (ROS), distributed artificial intelligence, multi-agent systems |
| Machine learning | Neural networks, reinforcement learning (Q-learning, PPO), optimisation |
| High-performance & GPU computing | CUDA programming and profiling (DD2360) |
| Innovation & business | Technology strategy (blue/red ocean), customer journey mapping, project management |

## Research and projects

```mermaid
mindmap
  root((KTH 2024–26))
    Research assistant 2026
      VERA paper
      RL memory scaling on GKE
      3,353 Prometheus traces
    GPU computing
      CUDA ray tracer
      ~528× faster than CPU
      Nsight profiling
    Multi-agent systems
      GAMA platform
      BDI agents + Q-learning
    Academic opponent
      RISC-V vector ML energy
      Microservice consistency
```

- **Research assistant (2026)**: designed **VERA**, an RL recommender for vertical memory scaling of HPC workloads on Kubernetes, with Assoc. Prof. **Ivy Peng** (KTH) and Jie Ren (William & Mary). Published as [arXiv:2609.19936](https://arxiv.org/abs/2609.19936). Deep dive: [[vera-paper]].
- **GPU optimisation** of a ray tracer in CUDA, profiled with NVIDIA Nsight: about **528× speed-up** over the CPU version. See [[gpu-cuda-raytracer]].
- **Multi-agent simulations** on the GAMA platform with BDI agents and Q-learning. See [[multi-agent-systems]].
- **Academic opponent** for master's theses on RISC-V vector processors for ML energy efficiency, and on microservice consistency (change data capture and durable execution).

::: remember Why KTH matters for my story
It turned **"an infrastructure person who uses cloud"** into **"an infrastructure person who can do research on cloud-native systems"**, and it put me in Stockholm.
:::

::: gap Interview the copy of me
- Which course changed how I think the most, and why?
- What was it like moving from a manager role back to being a student?
- What did I learn about Swedish working culture in group projects?
:::

## References

- KTH, Master's programme in ICT Innovation: [kth.se](https://www.kth.se/en/studies/master/ict-innovation)
- EIT Digital Master School: [masterschool.eitdigital.eu](https://masterschool.eitdigital.eu/)
- Pramono, Ren, Peng (2026). *VERA*. [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
