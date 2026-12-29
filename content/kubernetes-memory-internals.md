---
title: VERA deep dive 1: how Kubernetes manages memory, and why VPA struggles with HPC
group: research
summary: How Kubernetes and Linux count memory, two different killers, how the standard recommender calculates, why this fits web services and not scientific jobs, and what resizing a running pod changes.
order: 2.1
tags: kubernetes, memory, requests, limits, qos, guaranteed, burstable, besteffort, cgroup v2, memory.max, working set, rss, page cache, oom killer, oom_score_adj, eviction, vpa, recommender, histogram, in-place resize, hpc
links: vera-paper, vera-mdp-reward, vera-methods-results, vera-interview, kubernetes, linux-performance, capacity-planning, reinforcement-learning-ppo
---

*Part 1 of the [[vera-paper|VERA chapter]]. Next: [[vera-mdp-reward|states, actions and rewards]].*

My research asks a small question with large costs: **how much memory should a container have, from moment to moment?** To judge any answer, you must know what happens below: who counts, who kills, and who recommends.

## 1. Two numbers

| | Who uses it | What it means |
|---|---|---|
| **Request** | The scheduler | A promise. This much is set aside on the node |
| **Limit** | The Linux kernel | A wall. Whoever runs into it is stopped |

Together, they decide the protection class of a pod:

| Class | Condition | When the node has no memory |
|---|---|---|
| **Guaranteed** | Request equal to limit, for memory and CPU in every container | Goes last |
| **Burstable** | Something in between | In the middle |
| **BestEffort** | Nothing set | Goes first |

The economic problem is in the first row. A job that requests 57 GB and uses 20 blocks 37 GB for everybody, though nobody needs them.

## 2. What is counted

Ask three tools how much memory a container uses, and you get three answers:

| Value | Contains | Good for |
|---|---|---|
| **RSS** | Memory that the program itself uses | What cannot be given back |
| **Usage** | This, and files that the kernel keeps in memory | Always looks high |
| **Working set** | Usage without old file cache | The practical value for "will it be killed?" |

An example: a job uses 6 GB for calculation and has read a file of 9 GB. Usage may show 15 GB, and working set perhaps 8. With a limit of 12 GB, the job still lives, because the kernel throws away old file pages first.

```bash
cat memory.max                 # the wall
cat memory.current             # everything, with file cache
grep -E 'anon|inactive_file' memory.stat
cat memory.events              # how often did it hit the wall?
```

The last line is valuable. A rising counter says that the kernel is already fighting for memory, *before* anything dies. My agent uses a related signal, the rate of memory failures, as an early warning.

## 3. Two killers

| | Kernel | Kubelet |
|---|---|---|
| Reason | **This container** reached its limit | **The node** has too little memory |
| Speed | At once | After a check |
| Victim | A process in the container | A whole pod, unprotected ones first |
| What you see | `OOMKilled`, exit code 137 | `Evicted` |
| What helps | A higher limit or less use | Honest requests, more nodes |

People mix them up and raise limits because of an eviction. This makes the node problem worse.

For a web service, one killed copy of ten is a small event. A scientific job usually consists of processes that calculate *together*. If one dies, all stop, and hours of work are lost unless the program saved its state. So the same event has a very different price.

## 4. How the standard recommender calculates

The **Vertical Pod Autoscaler (VPA)** has three parts: one recommends, one evicts pods that differ too much, and one writes the new values into the new pod.

The recommender keeps a *histogram* of the highest memory use over about eight days, where old values slowly lose weight. Then:

```text
recommendation = 90th percentile of the peaks × 1.15
after an out-of-memory kill: at least 20% or 100 MiB more
```

**For a web service this is sensible.** Thursday resembles Wednesday.

**For scientific jobs, three assumptions fail:**

1. **There is a past.** Many jobs run once with this input. There is no history.
2. **The past resembles the future.** Memory often depends on the *input*. Twice as many atoms need about twice the memory.
3. **Restarting is harmless.** A classical update means: stop the pod and start a new one. This is the damage that we wanted to avoid.

An invented example of the second: the peaks of the last ten runs were 4, 4, 5, 5, 5, 6, 6, 6, 7 and 7 GB. The recommendation is about 7 × 1.15 = 8 GB. Today's input needs 12. The statistics were correct, and the job is dead.

::: remember Promise, wall, memory of yesterday
**Request** is a promise to the scheduler, **limit** is a wall for the kernel, and **VPA** has a good memory of yesterday. None of them knows what the job will do in ten seconds.
:::

## 5. Resizing a running pod

Until recently, the size of a container was fixed for its life. **In-place resize** changes that: first as a test in Kubernetes 1.27, on by default from 1.33, and **stable since 1.35** in December 2025.

```bash
kubectl patch pod lammps-0 --subresource resize --patch \
  '{"spec":{"containers":[{"name":"lammps","resources":{"requests":{"memory":"6Gi"},"limits":{"memory":"6Gi"}}}]}}'
```

Two details matter for any automatic controller:

- **Enlarging** can be refused or delayed if the node has no space. The status then says `Deferred` or `Infeasible`. So a controller must *check* if its wish came true.
- **Making smaller** is the delicate direction. If the new limit is below the current use, the container would be in danger. The kubelet therefore tries to avoid it, without a guarantee. Applications such as Java also keep memory that they once received.

VPA can use this function with the mode `InPlaceOrRecreate`. It removes the restart. It does not remove the other two assumptions, and those are the subject of [[vera-mdp-reward]].

```flashcards
Who uses the request and who uses the limit? | The scheduler uses the request, the kernel enforces the limit.
Which value best predicts an out-of-memory kill? | The working set: usage without old file cache.
OOMKilled or Evicted: what is the difference? | The container reached its own limit, or the node had too little memory.
How does VPA calculate memory? | 90th percentile of recent peaks plus 15%.
Three assumptions of VPA that fail for scientific jobs? | A past exists, it resembles the future, and restarting is harmless.
Since when is in-place resize stable? | Kubernetes 1.35, December 2025.
Which direction of resizing is delicate? | Making smaller, because current use may be above the new limit.
```

## References

- Kubernetes, *Resource management for pods and containers*: [kubernetes.io](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)
- Kubernetes, *Node-pressure eviction*: [kubernetes.io](https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/)
- Kubernetes, *Resize CPU and memory resources*: [kubernetes.io](https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/)
- Kubernetes blog (2025), *In-place pod resize graduates to stable*: [kubernetes.io](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/)
- Kubernetes autoscaler, *Vertical Pod Autoscaler*: [github.com](https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler)
- Linux kernel, *Control Group v2*: [docs.kernel.org](https://docs.kernel.org/admin-guide/cgroup-v2.html)
- Rzadca, K. et al. (2020), *Autopilot*, EuroSys: [doi.org](https://doi.org/10.1145/3342195.3387524)
