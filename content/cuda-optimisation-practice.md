---
title: CUDA deep dive: how a ray tracer becomes fast, one measurement at a time
group: research
summary: A method for making a GPU program fast. Three questions before any change, fewer tests with a tree, why neighbouring rays waste two thirds of the GPU (with a small experiment), data laid out for 32 threads, copies that eat the gain, a log of changes with Amdahl's law, and seven interview questions.
order: 4.1
tags: cuda, gpu, nsight, optimisation, bvh, ray tracing, warp divergence, simt, coalescing, structure of arrays, occupancy, amdahl, speed-up, benchmarking, dd2360, interview questions
links: gpu-cuda-raytracer, era-kth, gpu-infrastructure, gpu-server-operations, llm-serving-vllm, vllm-internals-tuning, linux-performance, sre-bridge, storage-in-practice, reinforcement-learning-by-hand
---

*A deep dive that continues [[gpu-cuda-raytracer|GPU programming with CUDA]].*

At KTH I optimised a **ray tracer in CUDA** in the course *Applied GPU Programming*, profiled it with **NVIDIA Nsight** and reached about **528 times** the speed of the CPU version. The overview explains what this number means. This page explains the **method**: how one finds out what to change. It doesn't describe the changes in my project. The experiments in sections 2 and 3 were counted on a CPU for this page in December 2026, and the log in section 6 is invented.

## 1. Three questions before the first change

**Is the picture still right?** Save a reference image. After each change, compare. A fast program with a wrong result is easy to write. With random numbers, two images are never exactly equal, so compare the average difference per pixel and set a limit.

**Is the clock right?** A kernel call returns before the work is done. NVIDIA's guide asks for a [synchronisation before starting *and* before stopping](https://docs.nvidia.com/cuda/pdf/CUDA_C_Best_Practices_Guide.pdf) a CPU timer:

```cpp
cudaDeviceSynchronize();                 // old work is finished
auto t0 = std::chrono::steady_clock::now();
launch_render_kernel();
cudaDeviceSynchronize();                 // OUR work is finished
auto t1 = std::chrono::steady_clock::now();
```

Measure ten times and leave out the first run, since it includes start-up work.

**What is it waiting for?** A kernel is held up by one of three things, and each has another cure:

```mermaid
flowchart TB
  Q{Where is<br/>the limit?} --> A[GPU isn't<br/>full]
  Q --> B[It calculates<br/>all the time]
  Q --> C[It waits for<br/>memory]
  A --> A1[More threads,<br/>fewer copies]
  B --> B1[Do less<br/>work]
  C --> C1[Better layout,<br/>less data]
```

[NVIDIA's triage guide](https://docs.nvidia.com/nsight-compute/ComputeTriage/) follows this order. First it checks that the numbers are believable, then whether the GPU is full, then what the limit is. Its first rule deserves a frame: the **duration** is the truth. A percentage in the profiler can fall while the program gets faster.

## 2. The biggest gain is work you don't do

A simple ray tracer asks every ball in the scene: "Does this ray hit you?" With 488 balls, that's 488 tests for each ray and each reflection.

A **BVH** (*bounding volume hierarchy*) puts balls into boxes, and boxes into larger boxes. If a ray misses a large box, everything inside it is settled with one test.

For this page, the tests of 3,000 rays from the camera were counted in a scene with 488 balls:

| Method | Tests per ray |
|---|---|
| Ask every ball | 488 balls |
| Tree, on average | 24 boxes + 3 balls = **27** |
| Tree, highest values seen | 57 boxes, 11 balls |

This is **18 times less** work, on any processor. The gain grows with the scene: twice as many balls cost the simple method twice as much, and the tree about one more level.

But read the last row. The worst ray needs more than twice as many tests as the average. On a CPU nobody cares. On a GPU, this ray stops 31 others.

## 3. Thirty-two threads in one boat

A *warp* is 32 threads that execute the same instruction together. If one ray is reflected eight times and its 31 neighbours once, all 32 wait for the eighth reflection.

How bad is it? In the same scene, with simplified materials, the steps of each ray were counted: 320 × 192 pixels, on average 2.75 steps per ray, at most 50. Then the pixels were put into groups of 32 in different ways, and the useful share was calculated:

| Which 32 pixels share a warp? | Useful work |
|---|---|
| 32 in a row | 36% |
| A tile of 8 × 4 | 38% |
| Random pixels | 27% |
| Tile, with at most 10 steps | 46% |
| **Newly grouped after each step** | **99%** |

*(Useful work = steps really needed ÷ steps for which the warp was occupied. It's a model that counts only steps, and not real running time.)*

What can be learned from this?

- **Neighbours resemble each other.** Tiles and rows are much better than chance, because rays that lie side by side usually hit the same thing. This is why kernels are launched with blocks such as 8 × 8.
- **A few long rays are expensive.** Limiting them to 10 steps changes the image very little and gives eight percentage points.
- **Regrouping solves it almost entirely.** After each step, the rays still alive are collected and put into full warps. This is the idea behind [*wavefront path tracing*](https://research.nvidia.com/publication/2013-07_megakernels-considered-harmful-wavefront-path-tracing-gpus), which NVIDIA researchers described in 2013. It isn't free: collecting costs time and memory traffic. It pays off especially if the materials are complicated.

In Nsight Compute, this is one number: how many of the 32 threads are active on average for each instruction. The guide calls [below about 24](https://docs.nvidia.com/nsight-compute/ComputeTriage/) a sign of significant divergence.

## 4. Lay the data out for thirty-two readers

A programmer describes a ball as a structure: position, radius, colour, material. That's 12 numbers of 4 bytes, so 48 bytes per ball.

Now 32 threads read *only the radius* of 32 balls:

```text
Structure after structure:   32 values lie 48 bytes apart
                             1,536 bytes touched for 128 useful ones

All radii side by side:      32 × 4 bytes = 128 bytes
                             4 transfers of 32 bytes
```

The GPU fetches memory in pieces of [32 bytes](https://docs.nvidia.com/cuda/pdf/CUDA_C_Best_Practices_Guide.pdf). In the first case, each value needs its own piece, so 32 instead of 4: **eight times** the traffic for the same information.

The two layouts are called *array of structures* and *structure of arrays*. The rule: if a loop reads only some of the fields, put each field into its own array. If it always needs all of them, the structure is fine.

## 5. The copy that eats the gain

An image with 1920 × 1080 pixels and three numbers per pixel has 24.9 MB. At 25 GB/s, it takes **1 millisecond** to copy to the main memory.

If the kernel needs 20 ms, that's nothing. But if a program renders 100 samples per pixel and copies the image after each, there are 100 ms of copying for 20 ms of calculating. The GPU is 83% idle, and *Nsight Systems* shows it as a comb: short work, long gap, short work.

Three cures, in this order: copy **once** at the end, copy **while** the next kernel is running, and use *pinned* memory, which allows faster and parallel copies. For showing the image on the same computer, it doesn't have to leave the card at all.

## 6. A log of one week (invented)

Write down every change with the time before and after. Only this way can you say later what helped:

| Change | Total time | Faster than before | In total |
|---|---|---|---|
| CPU, one thread | 90,000 ms | | 1 |
| Simple version on the GPU | 1,200 ms | 75× | 75 |
| `double` constants removed | 700 ms | 1.7× | 129 |
| Tree instead of all balls | 190 ms | 3.7× | 474 |
| Copy once instead of 100 times | 95 ms | 2.0× | 947 |
| Blocks 8 × 8 instead of 64 × 1 | 88 ms | 1.1× | 1,023 |
| Tried: rays regrouped | 104 ms | **slower** | removed |

Two rows teach the most.

**The tree brought 3.7 and not 18.** The number of tests fell by a factor of 18, but part of the time was spent on something else, such as the 100 copies. This is Amdahl's law in daily life:

```text
700 ms = 100 ms copying + 600 ms calculating
Calculating 18× faster:   100 + 33 = 133 ms expected
Measured:                 190 ms, since the tree jumps around in memory
                          and its rays diverge more
```

**The regrouping made it slower**, although the theory promised so much. In this scene, the materials were too simple to pay for the collecting. A log that contains only successes isn't one.

::: remember Right, full, less, together, stay
Is it still **right**? Is the GPU **full**? Do **less** work. Keep threads **together**. Let the data **stay** on the card.
:::

## 7. An honest sentence about the result

In 2010, engineers at Intel examined the then popular claims that GPUs are 100 times faster. After optimising *both* sides, the gap in their 14 programs shrank to [2.5 on average](https://doi.org/10.1145/1815961.1816021). The authors work for a manufacturer of CPUs, so one may smile. The method is still right.

So a good sentence names five things: "**528 times** faster than *(this CPU version, with so many threads)*, on *(this GPU)*, for *(this image size and number of samples)*, *(with or without copies)*, median of *(n)* runs." If I only have the number, I say so.

And a second number is often more honest: **how close to the possible** is it? A kernel that uses 80% of the card's memory bandwidth is nearly finished, whatever the factor may be.

::: gap Interview the copy of me
- ✏️ Which CPU and which GPU were compared for the 528, and with how many CPU threads?
- ✏️ Which single change brought the most, and what did Nsight show before it?
- Was there a change that made it slower?
:::

## Seven interview questions

**1. Your GPU program is slow. How do you begin?**
With the timeline. I check if the GPU is busy at all or waiting for copies and for the CPU. Only when it's busy do I look inside a kernel. Then I ask: not enough threads, too much calculating, or waiting for memory?

**2. What is warp divergence, and what do you do about it?**
Thirty-two threads execute one instruction together. If they take different branches, the branches run one after the other. I group similar work together, limit extreme cases, and regroup if it's worth the cost.

**3. Structure of arrays or array of structures?**
On a GPU usually the first, because neighbouring threads then read neighbouring memory. The second is fine if every thread needs the whole structure.

**4. You reached 528 times. Is a GPU 528 times faster than a CPU?**
No. My version was, compared with one particular CPU version. A CPU program with all cores and vector instructions would be much closer. The number describes the project and not the hardware.

**5. How do you make sure that an optimisation doesn't change the result?**
A reference image, a limit for the difference and an automatic comparison after each change. For random methods, I compare averages over many samples.

**6. When is a GPU the wrong choice?**
When the work consists of small, very different tasks, when each step depends on the one before, or when copying the data takes longer than calculating.

**7. What does this have to do with language models?**
The same three limits. Reading a long prompt is limited by calculating. Writing the answer is limited by memory bandwidth. And a badly used GPU often waits for more requests that could share the work, which is what batching repairs ([[vllm-internals-tuning]]).

```flashcards
First thing to check before optimising a kernel? | Whether the GPU is busy at all, on the timeline.
Why synchronise before stopping the clock? | A kernel call returns before the work is finished.
What does a BVH save? | Tests: a missed box settles everything inside it.
Why do long rays hurt on a GPU? | The other 31 threads of the warp wait for the longest.
Why are tiles better than random pixels? | Neighbouring rays behave alike, so the warp stays together.
Size of a memory transfer that a warp causes? | 32 bytes.
Structure of arrays helps when? | A kernel reads only some of the fields.
What must a speed-up always name? | The baseline, the hardware, the input and whether copies are included.
```

## References

- NVIDIA, *CUDA C++ Best Practices Guide*: [docs.nvidia.com](https://docs.nvidia.com/cuda/pdf/CUDA_C_Best_Practices_Guide.pdf)
- NVIDIA, *Nsight Compute: Compute Triage Guide*: [docs.nvidia.com](https://docs.nvidia.com/nsight-compute/ComputeTriage/)
- Laine, S., Karras, T., Aila, T. (2013). *Megakernels Considered Harmful.* HPG: [research.nvidia.com](https://research.nvidia.com/publication/2013-07_megakernels-considered-harmful-wavefront-path-tracing-gpus)
- Aila, T., Laine, S. (2009). *Understanding the Efficiency of Ray Traversal on GPUs.* HPG: [research.nvidia.com](https://research.nvidia.com/publication/2009-08_understanding-efficiency-ray-traversal-gpus)
- Lee, V. W. et al. (2010). *Debunking the 100X GPU vs. CPU Myth.* ISCA: [doi.org](https://doi.org/10.1145/1815961.1816021)

*Checked in December 2026.*
