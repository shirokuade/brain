---
title: GPU infrastructure for AI
group: cloud
summary: GPUs for people who know servers. Memory decides what fits, bandwidth decides how fast it writes, and power decides where it can stand. Sharing, networks, and a sizing method with numbers.
order: 11
tags: gpu, nvidia, h100, a100, l40s, hbm, nvlink, infiniband, roce, mig, kubernetes, gpu operator, power, cooling, sizing
links: gpu-server-operations, ai-platform-architecture, llm-serving-vllm, kubernetes, gpu-cuda-raytracer, capacity-planning, era-ai-platform, edge-ai-vss
---

*This page is the overview. A deep dive follows: [[gpu-server-operations|from the purchase order to the first failure]].*

Someone who has sized storage and virtual machines already knows most of what GPU planning requires: capacity, contention, redundancy and cost. What differs is that three limits arrive in a fixed order. First **memory**, then **memory bandwidth**, then **power and cooling**. Computing speed, the number on the box, is often the last to matter for serving language models.

I run a proof of concept for an on-premises AI platform ([[era-ai-platform]]), and at KTH I optimised a ray tracer in CUDA ([[gpu-cuda-raytracer]]). The figures below are public specifications and worked examples, not our configuration.

## 1. Memory decides what fits

**Weights = parameters × bytes per parameter.**

| Model size | 16-bit | 8-bit | 4-bit |
|---|---|---|---|
| 8 billion | 16 GB | 8 GB | 4 GB |
| 32 billion | 64 GB | 32 GB | 16 GB |
| 70 billion | 140 GB | 70 GB | 35 GB |

The rest of the memory holds the conversations in progress, the **KV cache**. A model that fills the card completely can serve nobody. [[llm-serving-vllm]] shows how to calculate the number of users.

## 2. Bandwidth decides how fast it writes

To produce one token, the GPU reads practically all the weights once. This gives an upper limit for a single conversation:

**tokens per second ≤ memory bandwidth ÷ size of the weights**

For a 32-billion-parameter model in 8 bits, about 33 GB:

| GPU | Memory | Bandwidth | Limit for one conversation |
|---|---|---|---|
| L40S | 48 GB | 0.86 TB/s | 26 tokens/s |
| RTX PRO 6000 Blackwell Server | 96 GB | 1.6 TB/s | 48 tokens/s |
| H100 SXM | 80 GB | 3.35 TB/s | 101 tokens/s |
| B200 | 180 GB | 7.7 TB/s | 233 tokens/s |

Real results are lower. People read at roughly 5 to 10 tokens per second, so every card here is fast enough for *one* reader. The faster ones matter because they serve many readers at once. Models that activate only part of their weights for each token (mixture of experts) move this limit considerably.

::: remember Memory fits, bandwidth flows, power permits
**Fits?** Weights and conversations in memory. **Flows?** Bandwidth divided by weights. **Permitted?** Kilowatts and cooling at the rack.
:::

## 3. Power decides where it can stand

An 8-GPU server draws from about 10 kW in the H100 generation to more than 14 kW in the B200 generation. Many existing server rooms were planned for 5 to 10 kW per *rack*. One such server can use the entire budget of a rack and leave the rest empty.

Full racks sold as one system go much further. Public documents put NVIDIA's liquid-cooled GB300 NVL72 near 140 kW and the newer Vera Rubin NVL72, which started shipping in 2026, above 200 kW. Those do not belong in a renovated office server room.

Nearly all of this power becomes heat. A server at 14 kW running all year uses 14 × 8,760 ≈ 123,000 kWh. With an overhead factor of 1.4 for cooling and losses, that is about **172,000 kWh**. Ask the facilities team before you ask the vendor.

## Connections

```mermaid
flowchart LR
  subgraph S1[Server 1]
    A[GPU] <-->|NVLink<br/>terabytes per second| B[GPU]
  end
  subgraph S2[Server 2]
    C[GPU] <-->|NVLink| D[GPU]
  end
  S1 <-->|InfiniBand or RoCE<br/>far slower than NVLink| S2
  ST[(Fast storage)] --> S1
  ST --> S2
```

Keep a model inside one server whenever possible. Splitting it over GPUs means that they exchange data for every token, and the network between servers is much slower than NVLink. Not every server card has NVLink: the L40S and the RTX PRO 6000 communicate over PCIe.

For **serving**, storage matters mainly at start-up. Loading 70 GB at 2 GB/s takes 35 seconds, and at 200 MB/s nearly 6 minutes. That delay is part of your recovery time. For **training**, storage and network become central designs of their own.

## Sharing a GPU

| Method | Separation | Suits |
|---|---|---|
| Whole GPU | Complete | Large models |
| **MIG** | Hardware slices with their own memory: up to 7 on H100, up to 4 on RTX PRO 6000 Blackwell | Several small models with predictable speed |
| **Time-slicing** | None. One user can exhaust the memory of all | Development |
| One model shared by many users | By the serving software | **Most language-model platforms** |

The last line is often overlooked. Ten teams with ten copies of a similar model waste nine sets of weights. One shared model behind a gateway with quotas serves them better ([[ai-platform-architecture]]).

On Kubernetes, the NVIDIA **GPU Operator** installs the driver, the device plug-in and monitoring. A pod then asks for `nvidia.com/gpu: 1`. Kubernetes counts whole devices and does not know how much memory a model needs, so that remains your job ([[ai-platform-kubernetes]]).

## Sizing step by step

1. List the models, their precision, and the longest realistic input.
2. Estimate **simultaneous requests**, not users. If 1,000 staff each send 10 requests in the busiest hour, and an answer takes 20 seconds, then 10,000 ÷ 3,600 × 20 ≈ **56 requests** are in progress.
3. Measure one GPU with your own prompts. Suppose that it handles 20 at an acceptable speed: 56 ÷ 20 = 2.8, so 3 GPUs.
4. Add one for failure and maintenance: **4 GPUs**.
5. Check power, cooling, delivery time and spare parts.
6. Compare with renting. At $4 per GPU-hour, four GPUs cost about $140,000 a year if they never stop. Buying pays off with steady use, renting with uncertain use.

## What to monitor

`nvidia-smi` shows "GPU utilisation", which only says that *something* was running. It can read 100% while the card does little useful work. Better signals are the queue of waiting requests, the share of KV cache in use, time to first token, temperature and power limits, and hardware error codes (Xid) in the system log.

```flashcards
First, second and third limit when serving language models? | Memory, memory bandwidth, then power and cooling.
Weights of a 32-billion model in 8 bits? | About 32 GB.
Upper limit for tokens per second in one conversation? | Memory bandwidth divided by the size of the weights.
1,000 users, 10 requests in the peak hour, 20 seconds each: requests in progress? | About 56, by Little's law.
Difference between MIG and time-slicing? | MIG gives hardware slices with their own memory. Time-slicing shares everything without protection.
Why keep a model inside one server? | NVLink between GPUs is much faster than the network between servers.
Why is "100% GPU utilisation" weak evidence? | It only shows that some work was running.
```

## References

- NVIDIA, *Multi-Instance GPU User Guide*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/tesla/mig-user-guide/)
- NVIDIA, *GPU Operator*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html)
- Kubernetes, *Schedule GPUs*: [kubernetes.io](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/)
- Flopper.io (December 2026), *Vera Rubin vs Blackwell*, with rack power figures: [flopper.io](https://flopper.io/docs/nvidia-vera-rubin-vs-blackwell)
- Pope, R. et al. (2022). *Efficiently Scaling Transformer Inference.* [arXiv:2211.05102](https://arxiv.org/abs/2211.05102)
