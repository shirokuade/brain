---
title: Linux performance troubleshooting (the USE method)
group: infra
summary: A calm, repeatable way to explain why a server is slow. The USE method, the first-minute commands, how to read the numbers that mislead, and a worked case.
order: 16
tags: linux, performance, use method, troubleshooting, cpu, memory, disk, network, vmstat, iostat, sar, perf, ebpf, cgroups
links: linux-rhel, storage-fundamentals, capacity-planning, splunk-observability, sre-bridge, kubernetes, oracle-sparc-solaris
---

"The system is slow" is a feeling. Before anyone changes a setting, it must become a sentence such as "since 09:10, invoice posting takes 14 seconds instead of 2, on both application servers". Then you can look for a cause.

My work included patching, performance tuning, backup and restore on production Windows, Red Hat and SQL Server systems ([[era-infra-engineer]]). My later research on memory autoscaling in Kubernetes began from the same question: which resource is really short? ([[vera-paper]]).

## Three questions before any command

1. **What exactly is slow**, for whom, and compared with when?
2. **When did it start?** A sharp start points to an event. A slow drift points to growth.
3. **What changed?** A patch, a release, a new batch job or a backup window explains a large share of incidents.

## The USE method

Brendan Gregg's method is one sentence: *for every resource, check **utilisation**, **saturation** and **errors***.

- **Utilisation** is how busy the resource is.
- **Saturation** is how much work is waiting for it. Waiting is what users feel.
- **Errors** are failures that may be retried quietly and cost time.

```mermaid
flowchart LR
  S[Slow] --> C[CPU] --> M[Memory] --> D[Disk] --> N[Network]
  N --> Q{A resource is<br/>saturated or failing?}
  Q -- yes --> W[Find which process<br/>causes it]
  Q -- no --> A[Look inside the application:<br/>locks, slow queries,<br/>remote calls]
```

The "no" branch is valuable. If all four resources are calm, the server is waiting for something else, and adding CPUs will not help.

| Resource | Utilisation | Saturation | Errors |
|---|---|---|---|
| CPU | `mpstat -P ALL 1` | `r` column in `vmstat 1` above the CPU count; `/proc/pressure/cpu` | Hardware errors in `dmesg` |
| Memory | *available* in `free -m` | `si` and `so` in `vmstat 1`; `/proc/pressure/memory` | Out-of-memory kills in `dmesg` |
| Disk | `iostat -xz 1`, `%util` | `aqu-sz` and `r_await`, `w_await` | I/O errors in `dmesg`, lost paths |
| Network | `sar -n DEV 1` against the link speed | Retransmits in `sar -n ETCP 1` | `ip -s link` |

::: remember Busy is fine, waiting is not
A CPU at 95% with an empty queue is good value. A CPU at 60% on average with a queue every few seconds is a problem that the average hides.
:::

## The first minute on a server

The Netflix performance team published a well-known list of ten commands. This is the idea in five steps:

```bash
uptime                      # is the load rising or falling?
dmesg -T | tail             # memory kills, disk and network errors
vmstat 1 5                  # run queue, swapping, CPU split
iostat -xz 1 3              # disk latency and queue
pidstat 1 3                 # which process is responsible
```

Then look at one process, one disk or one connection in detail. Resist the temptation to start there.

## Four numbers that mislead

**Load average** on Linux counts tasks that are running, waiting for a CPU, *or in uninterruptible sleep*, usually waiting for a disk. A load of 40 on 8 CPUs with an idle processor is a storage problem.

**Free memory** near zero is normal, because Linux uses spare memory as file cache and gives it back on demand. Read *available* instead.

**Disk `%util`** says that at least one request was in progress. A single spinning disk at 100% is full. An SSD or a storage array serves many requests at once and may have plenty left. Trust latency and queue length.

**CPU steal** (`st`) appears inside virtual machines. It means that the hypervisor gave the time to somebody else, so the answer is on the host ([[vsphere-internals]]).

### Little's law checks your numbers

*Requests in progress = arrival rate × time per request.* A disk that serves 2,000 requests per second at 2 ms each has 2,000 × 0.002 = **4 in progress**. If `iostat` shows 60, either latency is far above 2 ms or requests are queuing. The same law sizes connection pools and worker threads.

## Pressure: the newer signal

Since version 4.20 the Linux kernel can report **pressure stall information**: the share of time in which work was stalled because a resource was short.

```text
$ cat /proc/pressure/memory
some avg10=12.40 avg60=8.10 avg300=2.05 total=81234567
full avg10=4.10 avg60=2.20 avg300=0.60 total=20345678
```

*Some* means that at least one task was waiting. *Full* means that all non-idle tasks were waiting at the same time. Here memory cost some task 12% of the last ten seconds. Unlike utilisation, this number measures lost time directly, so it works well for alerts.

## Containers have their own ceiling

A container can be starved on an idle host. Suppose it has a limit of 2 CPUs, enforced as 200 ms of CPU time in every 100 ms period. Eight busy threads use that up in 25 ms, and then all of them stand still for 75 ms. Average use looks moderate while responses are slow. Check `nr_throttled` in the cgroup's `cpu.stat` ([[kubernetes-memory-internals]] covers the memory side).

## A worked case (invented)

Users report a slow ERP report from 09:10. `uptime` shows a load of 38 on 16 CPUs. `vmstat` shows 70% idle, 25% waiting for I/O and no swapping. `iostat` shows one device at 45 ms where 2 ms is normal, with a queue of 60. The CPU and memory are innocent.

`pidstat -d 1` names the process: a backup agent reading the same volume. The backup had been moved from 01:00 to 09:00 the day before. The fix is to move it back. The lasting fix is a change record that names the affected service ([[itil-incident-problem-change]]).

```flashcards
What does USE stand for? | Utilisation, saturation and errors, checked for every resource.
Load of 40, 8 CPUs, processor mostly idle: where do you look? | Storage. Linux load includes tasks in uninterruptible sleep.
Why does 100% disk utilisation not prove that an SSD is full? | It only shows that a request was always in progress. SSDs serve many at once; read latency and queue.
Which field in free -m matters? | Available.
Requests in progress at 2,000 per second and 2 ms each? | 4, by Little's law.
What does "some" memory pressure mean? | The share of time in which at least one task was stalled for memory.
How can a container be slow on an idle host? | Its CPU limit throttles it; check nr_throttled in cpu.stat.
What if no resource is saturated? | Look inside the application: locks, queries, remote calls.
```

## References

- Gregg, B. (2012). *Thinking Methodically about Performance.* ACM Queue 10(12): [queue.acm.org](https://queue.acm.org/detail.cfm?id=2413037)
- Gregg, B. *The USE Method*: [brendangregg.com](https://www.brendangregg.com/usemethod.html)
- Gregg, B. (2017). *Linux Load Averages: Solving the Mystery*: [brendangregg.com](https://www.brendangregg.com/blog/2017-08-08/linux-load-averages.html)
- Netflix Technology Blog, *Linux Performance Analysis in 60,000 Milliseconds*: [netflixtechblog.com](https://netflixtechblog.com/linux-performance-analysis-in-60-000-milliseconds-accc10403c55)
- Linux kernel documentation, *Pressure Stall Information*: [docs.kernel.org](https://docs.kernel.org/accounting/psi.html)
