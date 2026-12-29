---
title: GPU programming with CUDA (ray tracer, ~528× faster)
group: research
summary: A ray tracer about 528 times faster on a GPU. What such a number means and what it hides, how the hardware thinks, one kernel to read, a profiling method, and the calculation that explains why language models are limited by memory.
order: 4
tags: cuda, gpu, nvidia, nsight, parallel programming, ray tracing, dd2360, hpc, warps, memory coalescing
links: cuda-optimisation-practice, era-kth, llm-serving-vllm, ai-platform-architecture, kubernetes
---

*This page is the overview. A deep dive follows: [[cuda-optimisation-practice|how a ray tracer becomes fast, one measurement at a time]].*

In KTH's course *Applied GPU Programming* (DD2360) I optimised a **ray tracer in CUDA**, profiled it with **NVIDIA Nsight**, and reached about **528 times** the speed of the CPU version ([[era-kth]]).

## What does 528 mean?

First, how demanding it is. **Amdahl's law** says that the part you can't parallelise limits everything:

```text
Speed-up = 1 ÷ (serial part + parallel part ÷ N)
Even with infinite N, 528× requires a serial part below 1 ÷ 528 = 0.19%
```

So 99.8% of the running time had to move to the GPU. Few programs allow this. A ray tracer does, because every pixel can be calculated without asking its neighbour.

Second, what it hides. **Compared with which CPU version?** One thread on one core is the usual baseline in courses. A CPU program using 16 cores and vector instructions might be 50 to 100 times faster than that by itself. The honest sentence always contains the baseline, and mine still has to be written in the box below.

## How a GPU thinks

A CPU is a few experts who finish each task quickly. A GPU is a stadium of people doing the same simple thing. Latency per person is poor, and the total is enormous.

```mermaid
flowchart TB
  G[Grid: the whole image] --> B1[Block: a tile<br/>shares fast memory]
  G --> B2[Block]
  B1 --> W1[Warp: 32 threads<br/>one instruction together]
  B1 --> W2[Warp]
  W1 --> T[Thread: one pixel]
```

The **warp** explains most behaviour. Thirty-two threads execute the same instruction at the same time. If half of them take the `if` and half the `else`, both paths run one after the other, and each half waits while the other works. In a ray tracer this happens constantly: one ray hits glass, and its neighbour flies into the sky.

## The kernel, simplified

```cpp
__global__ void render(vec3* fb, int w, int h, int samples,
                       camera** cam, hitable** world, curandState* rng) {
    int x = threadIdx.x + blockIdx.x * blockDim.x;
    int y = threadIdx.y + blockIdx.y * blockDim.y;
    if (x >= w || y >= h) return;

    int p = y * w + x;                 // one thread, one pixel
    curandState local = rng[p];
    vec3 colour(0, 0, 0);
    for (int s = 0; s < samples; s++) {
        float u = (x + curand_uniform(&local)) / float(w);   // float, not double
        float v = (y + curand_uniform(&local)) / float(h);
        colour += trace((*cam)->get_ray(u, v), world, &local);
    }
    rng[p] = local;
    fb[p] = colour / float(samples);
}
```

Three things in it are worth more than they look:

1. **`trace` is a loop, not a recursion.** Classic ray tracing calls itself for each reflection. On a GPU every thread needs its own stack, and thousands of deep stacks are a disaster. Use a loop with a fixed number of bounces.
2. **Single precision everywhere.** Writing `2.0` instead of `2.0f` silently calculates in double precision, which on consumer cards can be 32 or 64 times slower.
3. **The random state is local during the loop.** Reading and writing global memory for each sample would dominate the time.

## Where the time goes

| Memory | Size | Relative speed |
|---|---|---|
| Registers | Small, per thread | Immediate |
| Shared memory | Tens of kilobytes per block | Very fast |
| Global memory | Gigabytes | Hundreds of cycles |
| The CPU's memory, over PCIe | Large | Far away |

*Coalescing* is the rule for global memory. It is read in blocks, so 32 threads reading 32 neighbouring values need one or two trips, and 32 scattered values need up to 32.

## Profile, then change one thing

**Nsight Systems** shows the whole timeline: is the GPU even busy, or is it waiting for copies? **Nsight Compute** looks inside one kernel: why do threads wait? Work in this order, because a kernel made twice as fast is worth nothing if the program spends its time copying.

A classic mistake is timing the *launch* rather than the work. A kernel call returns at once, while the GPU has barely started. Synchronise before you stop the clock.

## Why this matters for language models

To produce one token, a model reads practically **all** of its weights from GPU memory. That gives an upper limit without knowing anything about the model's cleverness:

```text
70 billion parameters at 8 bits            = 70 GB per token
Memory bandwidth of one H100 (SXM)         ≈ 3,350 GB/s
Limit for a single conversation  3,350 ÷ 70 ≈ 48 tokens per second
```

No amount of extra arithmetic helps, because calculation isn't the limit. The formula also shows the cures: **smaller weights** (4 bits doubles the limit) and **sharing each read among many users**, which is what batching does. Two ideas from a course project, and half of [[llm-serving-vllm]] explained.

::: remember Same work, neighbouring data, stay on the card
Threads that do the **same**, on data that lies **together**, and that never **leaves** the GPU.
:::

::: gap Interview the copy of me
- Which optimisations gave the biggest jumps (BVH? shared memory? fewer transfers)?
- Which GPU did we run on, and what was the CPU baseline?
:::

```flashcards
Largest serial part that still allows 528×? | About 0.19%, by Amdahl's law.
Threads in a warp? | 32, executing the same instruction.
What is divergence? | Threads in one warp take different branches, so the branches run one after the other.
Why write 2.0f instead of 2.0? | 2.0 is double precision and can be far slower.
Common mistake when timing a kernel? | Stopping the clock before synchronising.
Upper limit in tokens per second for one user? | Memory bandwidth divided by model size in bytes.
```

## References

- NVIDIA, *CUDA C++ Programming Guide*: [docs.nvidia.com](https://docs.nvidia.com/cuda/cuda-c-programming-guide/)
- NVIDIA (2018), *Accelerated Ray Tracing in One Weekend in CUDA*: [developer.nvidia.com](https://developer.nvidia.com/blog/accelerated-ray-tracing-cuda/)
- Shirley, P., *Ray Tracing in One Weekend*: [raytracing.github.io](https://raytracing.github.io/)
- Amdahl, G. (1967). *Validity of the single processor approach to achieving large scale computing capabilities.* AFIPS '67: [doi.org/10.1145/1465482.1465560](https://doi.org/10.1145/1465482.1465560)
- Lee, V. W. et al. (2010). *Debunking the 100X GPU vs. CPU Myth.* ISCA '10: [doi.org/10.1145/1815961.1816021](https://doi.org/10.1145/1815961.1816021)
