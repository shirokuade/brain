---
title: GPU infrastructure for AI
group: cloud
summary: What infrastructure people need to know about GPUs. Memory math for LLMs, NVLink and InfiniBand, MIG and time-slicing, Kubernetes GPU operator, power and cooling, and how to size a cluster.
order: 11
tags: gpu, nvidia, h100, a100, l40s, hbm, nvlink, infiniband, roce, mig, kubernetes, gpu operator, power, cooling, sizing
links: ai-platform-architecture, llm-serving-vllm, kubernetes, gpu-cuda-raytracer, capacity-planning, era-ai-platform, edge-ai-vss
---

Running an on-prem AI platform ([[era-ai-platform]]) turns a storage-and-VM person into a GPU person. The good news: the questions are familiar (capacity, contention, redundancy, cost). The numbers are different.

## Memory first: the LLM sizing rule

A model's **weights** need roughly *parameters × bytes per parameter*:

| Model size | FP16/BF16 (2 bytes) | FP8 / INT8 (1 byte) | INT4 (0.5 byte) |
|---|---|---|---|
| 8B | ~16 GB | ~8 GB | ~4 GB |
| 70B | ~140 GB | ~70 GB | ~35 GB |

On top of weights comes the **KV cache**, which grows with context length × concurrent users, plus runtime overhead. That is why [[llm-serving-vllm|vLLM]]'s PagedAttention matters: it packs KV cache efficiently so more users fit on one GPU.

::: remember Weights fit, then users fit
First ask "do the weights fit in GPU memory?" (split across GPUs with tensor parallelism if not). Then ask "how much memory is left for KV cache?" That number decides concurrency.
:::

## Inside and between servers

```mermaid
flowchart LR
  subgraph Node1["GPU server"]
    G1[GPU] <-- NVLink --> G2[GPU]
    G2 <-- NVLink --> G3[GPU]
  end
  subgraph Node2["GPU server"]
    G4[GPU] <-- NVLink --> G5[GPU]
  end
  Node1 <-- InfiniBand / RoCE --> Node2
  Node1 --> ST[(Fast storage<br/>models, datasets)]
```

- **NVLink / NVSwitch**: very high-bandwidth links between GPUs in one server; needed for tensor parallelism.
- **InfiniBand or RoCE** (RDMA over Ethernet): low-latency networking between servers for multi-node training.
- **Storage**: inference mostly needs fast model loading; training needs high-throughput parallel storage.

## Sharing GPUs

| Method | Isolation | Use |
|---|---|---|
| Whole GPU per pod | Full | Big models |
| **MIG** (Multi-Instance GPU, A100/H100 class) | Hardware partitions (up to 7) with dedicated memory | Many small models, guaranteed QoS |
| **Time-slicing** | None (shared memory) | Dev/test, bursty light loads |
| vGPU (virtualisation) | Driver-level | VDI, VMs |

On Kubernetes, the **NVIDIA GPU Operator** installs drivers, the device plugin and monitoring (DCGM exporter), so pods can request `nvidia.com/gpu: 1`.

## Power, cooling and facilities

A modern 8-GPU server can draw on the order of 10 kW. Traditional enterprise racks were often designed for far less, so GPU projects hit **power and cooling limits** before floor space. Liquid cooling is becoming common at the top end. This is exactly where data-center experience ([[data-center-migration-playbook]]) pays off.

::: tip Typical practice: sizing an inference cluster
1. List models and their weight size at the chosen precision.
2. Estimate peak concurrent users and context length per use case.
3. Benchmark tokens/s and time-to-first-token on one GPU (vLLM's benchmark scripts).
4. Divide peak demand by per-GPU capacity, add N+1 for failure and headroom for growth.
:::

```flashcards
Memory for a 70B model in FP16? | About 140 GB for weights alone.
What decides how many users fit after weights? | Remaining memory for KV cache.
What is MIG? | Hardware partitioning of one GPU into isolated instances (up to 7).
NVLink vs InfiniBand? | NVLink connects GPUs inside a server; InfiniBand/RoCE connects servers.
What does the NVIDIA GPU Operator do on Kubernetes? | Installs drivers, device plugin and monitoring so pods can request GPUs.
```

## References

- NVIDIA, *Multi-Instance GPU User Guide*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/tesla/mig-user-guide/)
- NVIDIA, *GPU Operator documentation*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html)
- Kwon, W. et al. (2023). *Efficient Memory Management for Large Language Model Serving with PagedAttention.* SOSP '23. [arXiv:2309.06180](https://arxiv.org/abs/2309.06180)
- Kubernetes, *Schedule GPUs*: [kubernetes.io](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/)
