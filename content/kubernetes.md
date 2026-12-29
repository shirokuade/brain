---
title: Kubernetes for infrastructure people
group: cloud
summary: Kubernetes for someone who ran VMware: the one idea behind it, where the comparison helps and where it misleads, requests and limits with arithmetic, what is killed first, three autoscalers, and a method for a pod that will not start.
order: 4
tags: kubernetes, k8s, gke, aks, pods, requests, limits, oom, hpa, vpa, cluster autoscaler, gpu, operators
links: kubernetes-networking, kubernetes-operations, kubernetes-security-questions, kubernetes-memory-internals, ai-platform-kubernetes, era-kth, vera-paper, linux-rhel, vmware-vsphere, ai-platform-architecture, llm-serving-vllm, sre-bridge, azure-architecture, vrealize-automation
---

*This page is the overview. Three deep dives follow: [[kubernetes-networking|the network]], [[kubernetes-operations|running a cluster]], and [[kubernetes-security-questions|security and interview questions]]. Memory has [[kubernetes-memory-internals|its own page]].*

My practical depth in Kubernetes comes from research. At KTH I ran experiments on **Google Kubernetes Engine** and designed a memory recommender that did better than the standard one in our tests ([[vera-paper]]). Coming from VMware, I found one idea that explains the rest.

## You describe, it repairs

In vCenter you *do* things: create, start, move. In Kubernetes you write what should exist, and loops compare that with reality, for ever.

```mermaid
flowchart LR
  Y[You: three copies<br/>should run] --> API[API server<br/>stores the wish]
  API --> C{Controller:<br/>wish = reality?}
  C -->|two are running| N[Create one] --> S[Scheduler picks<br/>a node] --> K[Kubelet<br/>starts it]
  K --> C
  C -->|yes| C
```

So if you delete a pod to get rid of it, another appears. The system isn't disobeying. You changed reality, not the wish.

## From VMware: helpful, and misleading

| VMware | Kubernetes | Where the comparison fails |
|---|---|---|
| Virtual machine | Pod | A pod is never repaired or moved, only replaced, with a new address |
| ESXi host | Node | You don't care which one |
| DRS | Scheduler | It places **once**, and doesn't rebalance afterwards |
| HA restart | Controller | No restart on shared storage: a new pod is made |
| Reservation | Request | The same idea, and just as often set wrongly |
| Template | Image and manifest | Changes go through Git, not through a console |

The first line changes design. Anything written inside a pod is gone with it, so data belongs in a volume, a database or object storage.

## Requests and limits

A **request** is what the scheduler sets aside. A **limit** is the ceiling the kernel enforces. A node with 16 GB available:

```text
Pods request 2 GB each, really use 0.8 GB
Scheduler:  16 ÷ 2 = 8 pods, node full
Reality:    8 × 0.8 = 6.4 GB used, 60% idle and paid for
```

The scheduler counts **promises, not usage**. This is why clusters are expensive while the graphs show idle machines.

Exceeding the limit has different results:

| | Above the limit |
|---|---|
| **CPU** | Slowed down. The application becomes slow, and no error appears |
| **Memory** | Killed at once, `OOMKilled`, exit code 137 |

If the *node* itself runs out of memory, pods using more than they requested are the first to go. A pod with requests equal to limits is the best protected. Use that for databases and other things that must stay.

A frequent recommendation: always set memory requests and limits, set CPU requests, and think twice before setting CPU limits. More in [[kubernetes-memory-internals]].

## Three autoscalers

| | Changes | Reacts to | Weakness |
|---|---|---|---|
| **HPA** | Number of pods | Load now | New pods need time to start |
| **VPA** | Size of pods | Usage in the past | Can't foresee a peak it has never seen |
| **Cluster autoscaler, Karpenter** | Number of nodes | Pods that don't fit | Minutes, not seconds |

Don't let HPA and VPA both act on the same measure, or they will fight. The weakness of VPA is exactly what I studied: scientific jobs with a sudden peak on their first run.

Resizing used to mean restarting. Since version **1.35** a running pod can be resized [in place](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/) as a stable feature, which makes vertical scaling practical for long jobs. In 1.37, scaling to zero with HPA reached beta.

## A pod that won't start

Read the status, because it already says which part to look at:

| Status | Meaning | Look at |
|---|---|---|
| `Pending` | No node fits | Requests, GPU, node taints, volume in another zone |
| `ImagePullBackOff` | Can't fetch the image | Name, tag, registry access |
| `CrashLoopBackOff` | Starts and dies | The log of the **previous** attempt |
| `Running`, no traffic | Not ready, or labels don't match | Readiness probe, service endpoints |

```bash
kubectl describe pod api-7d9f            # events at the bottom tell the story
kubectl logs api-7d9f --previous         # why the last attempt died
kubectl get endpointslices -l kubernetes.io/service-name=api
kubectl get events --sort-by=.lastTimestamp | tail -20
```

And a classic: a **liveness probe** that asks the database. The database is slow for a minute, every pod fails its probe, all restart together, and the database receives a storm of new connections. Liveness should ask "am I stuck?". Readiness may ask "can I serve?".

## Do you need it?

Kubernetes brings standard operations to many services, and brings a platform that itself needs care, with a new version about every four months. For three web applications, [[azure-app-service]] is less work and just as good. For dozens of services, for GPUs shared between teams, or for running the same way on site and in a cloud, it earns its keep ([[ai-platform-kubernetes]]).

::: remember Out, up, more
**HPA** scales *out*, **VPA** scales *up*, the **cluster autoscaler** adds *more* nodes. And the scheduler counts promises.
:::

```flashcards
Why does a deleted pod come back? | The controller restores the described state.
What does the scheduler count? | Requests, not actual usage.
CPU limit exceeded versus memory limit exceeded? | Slowed down versus killed.
Which pods are best protected when a node runs out of memory? | Those with requests equal to limits.
Where do you look in a CrashLoopBackOff? | The log of the previous container.
In which version did in-place pod resize become stable? | 1.35.
```

## References

- Kubernetes, *Resource Management for Pods and Containers*: [kubernetes.io](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)
- Kubernetes, *Pod Quality of Service Classes*: [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/)
- Kubernetes (2025), *1.35: In-Place Pod Resize Graduates to Stable*: [kubernetes.io](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/)
- Kubernetes (2026), *Kubernetes v1.37*: [kubernetes.io](https://kubernetes.io/blog/2026/08/26/kubernetes-v1-37-release/)
- Burns, B. et al. (2016). *Borg, Omega, and Kubernetes.* ACM Queue 14(1): [doi.org/10.1145/2898442.2898444](https://doi.org/10.1145/2898442.2898444)
