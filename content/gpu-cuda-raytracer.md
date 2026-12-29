---
title: GPU programming with CUDA (ray tracer, ~528× faster)
group: research
summary: What I learned porting a ray tracer to CUDA at KTH: the GPU execution model, memory hierarchy, profiling with Nsight, and why it matters for AI infrastructure.
order: 4
tags: cuda, gpu, nvidia, nsight, parallel programming, ray tracing, dd2360, hpc, warps, memory coalescing
links: era-kth, llm-serving-vllm, ai-platform-architecture, kubernetes
---

In KTH's *Applied GPU Programming* course (DD2360) I optimised a **ray tracer in CUDA**, profiled with **NVIDIA Nsight**, reaching about a **528× speed-up over the CPU version**. My GitHub has the related `DD2360`, `raytracing` and `gpuprogramming` repositories.

## The GPU execution model

```mermaid
flowchart TB
  G[Grid] --> B1[Block 0] & B2[Block 1] & B3[Block …]
  B1 --> W1[Warp: 32 threads<br/>execute in lock-step] & W2[Warp]
  subgraph MEM[Memory hierarchy: fast & small → slow & large]
    R[Registers per thread] --> SH[Shared memory per block] --> L2[L2 cache] --> GM[Global memory HBM/GDDR]
  end
```

| Concept | Why it matters |
|---|---|
| **Threads → warps (32) → blocks → grid** | Ray tracing maps one ray/pixel to one thread: "embarrassingly parallel" |
| **Warp divergence** | Threads in a warp taking different branches serialise. Rays that hit different objects diverge |
| **Memory coalescing** | Neighbouring threads should read neighbouring addresses |
| **Shared memory** | Cache scene data per block to avoid slow global reads |
| **Occupancy** | Enough active warps to hide memory latency; limited by registers and shared memory |
| **Host ↔ device transfers** | PCIe copies can dominate; keep data on the GPU |

::: remember GPU speed in three words
**Parallel, coalesced, resident.** Lots of independent work, contiguous memory access, data that stays on the GPU.
:::

## Profiling workflow (Nsight)

1. **Nsight Systems**: timeline. Where does time go: kernels, memory copies, CPU gaps?
2. **Nsight Compute**: per-kernel metrics: occupancy, memory throughput, warp stall reasons.
3. Fix the top bottleneck, measure again. A 528× speed-up comes from many such steps, not one trick.

## Why this matters for AI infrastructure

LLM inference is **memory-bandwidth-bound** during token generation: every token reads the model weights and KV cache from GPU memory. Understanding the memory hierarchy explains why quantisation, batching and PagedAttention help ([[llm-serving-vllm]]), and why GPU choice is about memory size and bandwidth as much as FLOPS.

::: gap Interview the copy of me
- Which optimisations gave the biggest jumps (BVH? shared memory? fewer transfers)?
- Which GPU did we run on, and what was the CPU baseline?
:::

```flashcards
Threads per warp on NVIDIA GPUs? | 32.
What is warp divergence? | Threads in one warp taking different branches, which serialises execution.
Memory coalescing? | Adjacent threads accessing adjacent memory so loads combine into few transactions.
Nsight Systems vs Nsight Compute? | Systems = whole-app timeline; Compute = deep per-kernel metrics.
Why is LLM decoding memory-bound? | Each token re-reads weights and KV cache; little compute per byte.
```

## References

- NVIDIA, *CUDA C++ Programming Guide*: [docs.nvidia.com/cuda](https://docs.nvidia.com/cuda/cuda-c-programming-guide/)
- NVIDIA Nsight Systems and Nsight Compute: [developer.nvidia.com/nsight-systems](https://developer.nvidia.com/nsight-systems)
- Kirk, D. & Hwu, W. (2022). *Programming Massively Parallel Processors* (4th ed.). Morgan Kaufmann.
- Shirley, P. *Ray Tracing in One Weekend* series: [raytracing.github.io](https://raytracing.github.io/)
