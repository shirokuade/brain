---
title: Kubernetes for infrastructure people
group: cloud
summary: Pods, nodes, controllers, requests and limits, autoscalers (HPA, VPA, cluster autoscaler) and how it maps to everything I ran on VMware.
order: 4
tags: kubernetes, k8s, gke, aks, pods, requests, limits, oom, hpa, vpa, cluster autoscaler, gpu, operators
links: kubernetes-memory-internals, ai-platform-kubernetes, era-kth, vera-paper, linux-rhel, vmware-vsphere, ai-platform-architecture, llm-serving-vllm, sre-bridge, azure-architecture, vrealize-automation
---

My Kubernetes depth comes from research: at KTH I ran experiments on **Google Kubernetes Engine (GKE)** and built an RL memory recommender that outperforms the default **Vertical Pod Autoscaler** ([[vera-paper]]). Kubernetes is also the natural home for the AI platform's services ([[ai-platform-architecture]]).

## The architecture

```mermaid
flowchart TB
  subgraph CP[Control plane]
    API[kube-apiserver] --- ETCD[(etcd)]
    API --- SCH[scheduler]
    API --- CM[controller-manager]
  end
  subgraph N1[Worker node]
    KL1[kubelet] --- P1[Pod] & P2[Pod]
  end
  subgraph N2[Worker node · GPU]
    KL2[kubelet] --- P3[Pod: vLLM<br/>nvidia.com/gpu: 1]
  end
  API --- KL1
  API --- KL2
```

## VMware → Kubernetes translation

| VMware | Kubernetes |
|---|---|
| VM | Pod (one or more containers) |
| ESXi host | Node |
| vCenter | Control plane (API server) |
| DRS placement | Scheduler |
| HA restart | Controllers (Deployment, StatefulSet) recreate pods |
| Template | Container image + manifest |
| Resource pool / reservation | Namespace + ResourceQuota, **requests** |
| vRealize blueprint | Helm chart / operator |

## Requests, limits and the OOM problem

- **Request** = what the scheduler reserves. **Limit** = the hard cap enforced by cgroups ([[linux-rhel]]).
- Exceed the **memory limit** → container is **OOMKilled**. Exceed the CPU limit → throttled.
- Set requests too high → wasted capacity and cost. Too low → OOM kills and noisy neighbours.

## The three autoscalers

```mermaid
flowchart LR
  HPA[HPA<br/>more pods] --- VPA[VPA<br/>bigger pods] --- CA[Cluster Autoscaler / Karpenter<br/>more nodes]
```

| Autoscaler | Changes | Based on |
|---|---|---|
| **HPA** | Number of replicas | CPU/memory/custom metrics |
| **VPA** | Requests/limits of pods | Historical usage (P90 + margin for memory) |
| **Cluster autoscaler** | Number of nodes | Pending pods that don't fit |

VPA's recommender uses a decaying histogram of usage and a safety margin; it cannot anticipate sudden memory phases in HPC jobs. That limitation is the research gap VERA targets. **In-place pod resize** (alpha in v1.27, beta in v1.33, stable in v1.35) lets resources change without restarting pods, which makes vertical scaling far more practical.

::: remember Autoscalers: "out, up, more"
**HPA scales out, VPA scales up, cluster autoscaler adds more nodes.**
:::

```flashcards
What happens when a container exceeds its memory limit? | It is OOMKilled.
What does the scheduler use: requests or limits? | Requests.
HPA vs VPA? | HPA changes replica count; VPA changes pod resource requests/limits.
How do pods request GPUs? | Via an extended resource like nvidia.com/gpu, exposed by the NVIDIA device plugin.
In-place pod resize status? | Alpha in 1.27, beta in 1.33, stable (GA) in 1.35 (Dec 2025).
```

## References

- Kubernetes documentation, *Resource Management for Pods and Containers*: [kubernetes.io](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)
- Kubernetes autoscaler, VPA: [github.com/kubernetes/autoscaler](https://github.com/kubernetes/autoscaler/tree/master/vertical-pod-autoscaler)
- Kubernetes blog, *In-place Pod resize graduated to beta* (v1.33): [kubernetes.io/blog](https://kubernetes.io/blog/2025/05/16/kubernetes-v1-33-in-place-pod-resize-beta/)
- Kubernetes blog, *Kubernetes 1.35: In-Place Pod Resize Graduates to Stable*: [kubernetes.io/blog](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/)
- Burns, B. et al. (2016). *Borg, Omega, and Kubernetes.* ACM Queue 14(1). [doi:10.1145/2898442.2898444](https://doi.org/10.1145/2898442.2898444)
