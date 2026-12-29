---
title: VERA deep dive 1: how Kubernetes manages memory, and why VPA struggles with HPC
group: research
summary: The systems background behind my KTH research. Requests and limits, QoS classes, cgroup v2 memory controls, working set vs RSS vs page cache, the kernel OOM killer vs kubelet eviction, how the VPA recommender actually computes memory, its update modes, and in-place pod resize.
order: 2.1
tags: kubernetes, memory, requests, limits, qos, guaranteed, burstable, besteffort, cgroup v2, memory.max, working set, rss, page cache, oom killer, oom_score_adj, eviction, vpa, recommender, histogram, in-place resize, hpc
links: vera-paper, vera-mdp-reward, vera-methods-results, vera-interview, kubernetes, linux-performance, capacity-planning, reinforcement-learning-ppo
---

*Part 1 of the [[vera-paper|VERA chapter]]. Next: [[vera-mdp-reward|designing the MDP and reward]].*

My MSc research ([[vera-paper]]) asks a narrow question with big cost implications: **how much memory should a Kubernetes container get, from moment to moment?** To answer it you need to know exactly how Kubernetes and Linux account for memory and kill processes. This page is that background, from public Kubernetes and kernel documentation.

## 1. Requests, limits and QoS

| Setting | Used by | Effect |
|---|---|---|
| **Request** | Scheduler | Reserved capacity: a pod is placed only on a node with enough unrequested memory |
| **Limit** | Kernel (cgroup) | Hard ceiling: exceeding it gets the container **OOM-killed** |

The combination sets the pod's **QoS class**:

| QoS class | Rule | Under node pressure |
|---|---|---|
| **Guaranteed** | Requests = limits for every container | Last to be evicted/killed |
| **Burstable** | Some requests set, not equal to limits | In between |
| **BestEffort** | No requests or limits | First to go |

The cost problem: **requests are what you pay for** in scheduling terms. Over-requested memory sits idle and blocks other jobs; under-limited memory kills jobs.

## 2. What Linux actually counts

On cgroup v2 nodes, a container's limit becomes `memory.max` in its cgroup. The kernel counts **all** memory charged to the cgroup, including **page cache** from file I/O. Different tools report different numbers:

| Metric | Meaning | Matters because |
|---|---|---|
| **RSS** | Anonymous memory in use (heap, stack) | Can't be reclaimed without swapping |
| **Page cache** | File data cached in memory | Mostly reclaimable under pressure |
| **Working set** (`container_memory_working_set_bytes`) | Usage minus inactive file cache | What **kubelet eviction** and most dashboards use; the best proxy for "will this OOM?" |

```bash
# inside a node (cgroup v2), for a container's cgroup
cat memory.max            # the limit
cat memory.current        # current usage, including cache
grep -E "anon|inactive_file|active_file" memory.stat
cat memory.events         # 'oom' and 'oom_kill' counters
```

A memory-failure counter rising (allocations failing and forcing reclaim) is an **early warning** before an OOM kill, which is why VERA's observation includes a memory-failure rate.

## 3. Two different killers

| Mechanism | Trigger | Scope |
|---|---|---|
| **Kernel OOM killer** | A cgroup hits `memory.max` and can't reclaim | Kills a process in that container (exit code 137, `OOMKilled`) |
| **Kubelet eviction** | The **node** runs low on memory (eviction thresholds such as `memory.available<100Mi`) | Evicts whole pods, BestEffort and over-request Burstable first |

The kernel chooses victims partly by `oom_score_adj`, which kubelet sets from the QoS class. For HPC, one OOM kill usually means the **whole run is lost**, often hours of compute: the reason VERA punishes OOMs so heavily.

## 4. How the Vertical Pod Autoscaler recommends memory

The **VPA recommender** keeps a **decaying histogram** of each container's **peak memory** per aggregation interval (default half-life 24 hours, so old samples fade). Its memory target is roughly:

```text
target = P90 of the peak-usage histogram  ×  (1 + 15% safety margin)
after an OOM: bump the recommendation (default +20%, at least +100 MiB)
```

Update modes: **Off** (recommend only), **Initial** (set at pod creation), **Recreate** (evict and recreate pods to apply), and newer **in-place** updates.

Why this fits web services but not HPC:

- **Retrospective**: it learns from days of history; an HPC job may last minutes and differ each run.
- **One policy for all shapes**: steady growth, sawtooth (allocate/free cycles) and short bursts need different margins.
- **Can't anticipate phases**: a few seconds of graph construction at start-up can peak far above the steady state; a P90 misses it, and the OOM bump comes after the job already died.
- **Restarts**: applying a recommendation used to mean recreating the pod, which kills a running job.

## 5. In-place pod resize changes the game

**In-place pod resize** lets the kubelet change a running container's CPU and memory without restarting it. It was alpha in Kubernetes 1.27, beta (on by default) in 1.33, and **stable in 1.35** (December 2025). Memory decreases are applied carefully: the kubelet won't shrink a limit below current usage. This is what makes a **continuous, step-by-step controller** like VERA practical in production rather than only in a simulator.

```bash
# resize a running pod's container memory (stable API, Kubernetes 1.35+)
kubectl patch pod lammps-0 --subresource resize --patch \
  '{"spec":{"containers":[{"name":"lammps","resources":{"limits":{"memory":"6Gi"}}}]}}'
```

::: remember The memory triangle
**Scheduler reads requests. Kernel enforces limits. Kubelet watches the node.** Working set is the number that predicts trouble.
:::

```flashcards
What does the scheduler use, requests or limits? | Requests.
What happens when a container exceeds its memory limit? | The kernel OOM-kills it (exit 137).
QoS class when requests equal limits? | Guaranteed.
Which metric does kubelet eviction use? | Working set (usage minus inactive file cache).
VPA memory target formula? | P90 of decaying peak-usage histogram + 15% margin.
VPA reaction to an OOM? | Bump the recommendation (default +20%, min +100 MiB).
When did in-place pod resize become stable? | Kubernetes 1.35 (December 2025).
Why does VPA fail for short HPC phases? | It's retrospective and percentile-based, so it can't anticipate short start-up spikes.
```

## References

- Kubernetes, *Resource Management for Pods and Containers*: [kubernetes.io](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)
- Kubernetes, *Pod Quality of Service Classes*: [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/)
- Kubernetes, *Node-pressure Eviction*: [kubernetes.io](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/)
- Kubernetes blog (2025), *Kubernetes 1.35: In-Place Pod Resize Graduates to Stable*: [kubernetes.io](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/)
- Kubernetes, *Resize CPU and Memory Resources assigned to Containers*: [kubernetes.io](https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/)
- Linux kernel, *Control Group v2* (memory controller): [docs.kernel.org](https://docs.kernel.org/admin-guide/cgroup-v2.html)
- Kubernetes autoscaler, *Vertical Pod Autoscaler*: [github.com](https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler)
- Rzadca, K. et al. (2020). *Autopilot: Workload Autoscaling at Google.* EuroSys '20. [doi:10.1145/3342195.3387524](https://doi.org/10.1145/3342195.3387524)
