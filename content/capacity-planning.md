---
title: Capacity planning and performance
group: practice
summary: How to forecast compute, storage and GPU needs, keep headroom, and plan around procurement lead times. From blade farms to Kubernetes and LLM serving.
order: 7
tags: capacity planning, forecasting, headroom, utilisation, lead time, performance, littles law, queueing, gpu capacity
links: project-nonerp-platform, project-itsm-private-cloud, project-bcp-chargeback, vmware-vsphere, kubernetes, llm-serving-vllm, chargeback-finops, vera-paper
---

My full-version CV says I **managed production resource capacity, did capacity planning and forecast future needs** for two data centers and a private cloud. Today capacity planning includes GPUs ([[llm-serving-vllm]]) and, in research, automated right-sizing ([[vera-paper]]).

## The capacity loop

```mermaid
flowchart LR
  M[Measure<br/>utilisation, trends] --> F[Forecast<br/>growth + known projects]
  F --> C[Compare with<br/>capacity & headroom target]
  C --> A{Gap within<br/>lead time?}
  A -->|yes| P[Procure / reclaim / rebalance]
  A -->|no| M
  P --> M
```

## Rules that hold everywhere

- **Plan to a headroom target**, not to 100%: e.g. alert at 70–80% for compute, keep N+1 for failures.
- **Lead time is the real constraint**: enterprise hardware procurement takes months, so the forecast horizon must exceed procurement plus delivery plus build time.
- **Reclaim before you buy**: idle VMs, oversized VMs, orphaned storage (my vRealize leases did this, [[project-itsm-private-cloud]]).
- **Utilisation hides latency**: queues grow non-linearly as utilisation approaches 100%.

::: remember Little's Law
**L = λ × W**: items in the system = arrival rate × time in system. If requests arrive faster or take longer, concurrency (and memory, connections, KV cache) grows. Works for SAP work processes and LLM servers alike.
:::

## Why latency explodes near full utilisation

For a simple single-server queue (M/M/1), average time in system is proportional to **1 / (1 − ρ)** where ρ is utilisation. At 50% it is 2× the service time, at 90% it is 10×, at 95% it is 20×. That's the theoretical reason for headroom targets.

## Capacity by resource

| Resource | Watch | Typical headroom practice |
|---|---|---|
| CPU (VMs) | Host CPU, CPU ready | Keep cluster under ~70–80% with N+1 |
| Memory | Active vs granted, ballooning/swap | Avoid overcommit for production |
| Storage | Capacity *and* latency/IOPS | Capacity alert at ~80%; latency SLOs |
| Network | Peak utilisation, drops | Upgrade before sustained >50–60% on critical links |
| GPU (LLM) | GPU memory (KV cache), tokens/s, TTFT | Size for peak concurrency at target latency |
| Kubernetes | Requests vs usage, OOM events | Right-size requests; autoscalers ([[kubernetes]]) |

```flashcards
Little's Law? | L = λ × W (concurrency = arrival rate × time in system).
M/M/1 time in system at 90% utilisation? | About 10× the service time.
Why forecast beyond procurement lead time? | Otherwise you find the gap after it's too late to buy.
First move before buying capacity? | Reclaim idle and oversized resources.
```

## References

- Little, J. D. C. (1961). *A Proof for the Queuing Formula: L = λW.* Operations Research 9(3). [doi:10.1287/opre.9.3.383](https://doi.org/10.1287/opre.9.3.383)
- Gunther, N. J. (2007). *Guerrilla Capacity Planning.* Springer. [doi:10.1007/978-3-540-31010-5](https://doi.org/10.1007/978-3-540-31010-5)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 18 (capacity and demand forecasting).
