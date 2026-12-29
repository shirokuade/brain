---
title: Linux performance troubleshooting (the USE method)
group: infra
summary: A repeatable way to find bottlenecks on any server. Brendan Gregg's USE method, the 60-second checklist, and the tools that answer each question.
order: 16
tags: linux, performance, use method, troubleshooting, cpu, memory, disk, network, vmstat, iostat, sar, perf, ebpf, cgroups
links: linux-rhel, storage-fundamentals, capacity-planning, splunk-observability, sre-bridge, kubernetes, oracle-sparc-solaris
---

Incidents on Oracle, SAP and VMware platforms usually start with "the system is slow". The worst response is random guessing. The **USE method** is a checklist that turns "slow" into a specific resource and a specific cause.

## USE in one line

> For every resource, check **U**tilization, **S**aturation and **E**rrors. (Gregg, 2013)

```mermaid
flowchart TD
  S[Something is slow] --> R{For each resource:<br/>CPU, memory, disk, network}
  R --> U[Utilization<br/>how busy?]
  R --> SA[Saturation<br/>is work queuing?]
  R --> E[Errors<br/>any failures?]
  U --> F[Found the bottleneck]
  SA --> F
  E --> F
```

| Resource | Utilization | Saturation | Errors |
|---|---|---|---|
| **CPU** | `mpstat -P ALL 1`, `top` (%us+%sy) | `vmstat 1` r column > CPU count; load average | `perf`, machine-check logs |
| **Memory** | `free -m` (available) | `vmstat` si/so swapping; `dmesg` OOM killer; PSI `/proc/pressure/memory` | ECC errors (`edac-util`) |
| **Disk** | `iostat -xz 1` %util | `iostat` aqu-sz (queue), await | `dmesg`, smartctl, multipath path failures |
| **Network** | `sar -n DEV 1` vs link speed | `ss -s`, retransmits (`sar -n ETCP 1`, `nstat`) | `ip -s link` errors and drops |

::: remember U-S-E, then T
After USE comes **T**ime: when did it start, and what changed then (a patch, a deploy, a backup job, a batch run)? Most incidents correlate with a change. See [[itil-incident-problem-change]].
:::

## The 60-second checklist (Netflix, Gregg)

Ten commands that give a first picture on any Linux host:

1. `uptime` (load averages trend)
2. `dmesg | tail` (kernel errors, OOM kills)
3. `vmstat 1` (run queue, swapping, CPU split)
4. `mpstat -P ALL 1` (one hot CPU means a single-threaded bottleneck)
5. `pidstat 1` (which process)
6. `iostat -xz 1` (disk latency and queue)
7. `free -m` (memory available)
8. `sar -n DEV 1` (network throughput)
9. `sar -n TCP,ETCP 1` (connections, retransmits)
10. `top` (sanity check)

## Gotchas practitioners learn the hard way

- **%util of 100% on a disk does not mean saturated** for arrays and SSDs that serve many I/Os in parallel. Look at await and queue size.
- **Load average on Linux includes tasks in uninterruptible sleep** (usually disk I/O), not only CPU.
- **"Free" memory near zero is normal**; Linux uses it for page cache. Look at *available*.
- **Inside containers**, limits come from cgroups: a container can be throttled (`cpu.stat` nr_throttled) while the host looks idle. This is exactly the gap my [[vera-paper|VERA research]] worked on for memory.

```flashcards
What does USE stand for? | Utilization, saturation, errors.
Saturation sign for CPU in vmstat? | The r (run queue) column exceeds the CPU count.
Why can a disk show 100% util but not be saturated? | Arrays/SSDs serve many I/Os in parallel; check await and queue depth.
Linux load average counts what besides runnable tasks? | Tasks in uninterruptible (D) sleep, usually I/O.
Where do container CPU limits show throttling? | cgroup cpu.stat (nr_throttled, throttled_usec).
```

## References

- Gregg, B. (2012). *Thinking Methodically about Performance.* ACM Queue 10(12); reprinted in Communications of the ACM 56(2), 2013. [queue.acm.org](https://queue.acm.org/detail.cfm?id=2413037)
- Gregg, B. *The USE Method*: [brendangregg.com](https://www.brendangregg.com/usemethod.html)
- Netflix Technology Blog, *Linux Performance Analysis in 60,000 Milliseconds*: [netflixtechblog.com](https://netflixtechblog.com/linux-performance-analysis-in-60-000-milliseconds-accc10403c55)
- Linux kernel documentation, *Control Group v2*: [docs.kernel.org](https://docs.kernel.org/admin-guide/cgroup-v2.html)
