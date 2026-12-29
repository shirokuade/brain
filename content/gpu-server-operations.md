---
title: GPU servers deep dive: from the purchase order to the first failure
group: cloud
summary: What to clarify before a GPU server is ordered, what it does to a normal rack, how to test it before you sign, which driver to choose, how to read an Xid error at three in the morning, how often GPUs fail, sharing them fairly, and seven interview questions.
order: 11.1
tags: gpu, nvidia, xid, dcgm, acceptance test, driver lifecycle, cuda, power, cooling, ecc, nvlink, dynamic resource allocation, kubernetes, operations, interview questions
links: gpu-infrastructure, ai-platform-architecture, ai-platform-kubernetes, llm-serving-vllm, vllm-internals-tuning, capacity-forecast-practice, blade-design-operations, tender-in-practice, infrastructure-business-case, sre-failing-safely, gpu-cuda-raytracer, cuda-optimisation-practice
---

*A deep dive that continues [[gpu-infrastructure|GPU infrastructure]].*

The [[gpu-infrastructure|overview]] explains how many GPUs a model needs. This page begins with the order: a GPU server is also a server, but it breaks several habits of a normal data centre. I've built an on-premises proof of concept for language models with vLLM, and wrote CUDA code during my studies ([[gpu-cuda-raytracer]]). The case below is invented, with an example server of eight GPUs.

## 1. Before the order: electricity, heat, weight

NVIDIA's H200 NVL, a card for ordinary air-cooled servers, takes [up to 600 watts](https://developer.nvidia.com/blog/deploying-nvidia-h200-nvl-at-scale-with-new-enterprise-reference-architecture). For eight of them:

```text
8 GPUs × 600 W                               =  4.8 kW
processors, memory, fans, network (assumed)  =  2.2 kW
one server at full load                      =  7.0 kW
```

A rack planned for 10 kW takes **one** such server, and the rest stays empty. In a normal purchase, you ask "how many height units?". Here you ask "how many kilowatts?".

Go through this list with the people from the building **before** the order:

| Question | Why |
|---|---|
| How many kW may this rack take, on *one* feed alone? | If feed A fails, feed B carries everything |
| Which plugs and which phases? | Power supplies for this class often need other sockets than the rest of the rack |
| How many kW of heat can the cooling remove *at this spot*? | The room average doesn't help the hot corner |
| How loud and how heavy is it? | Lifting equipment, floor load, hearing protection |
| Which way does the air flow? | One device blowing the wrong way heats its neighbour |

Every watt becomes heat. 7 kW is like four electric heaters in a cupboard, day and night.

**Electricity costs**, if the server runs at 60% of its maximum on average, the building adds 40% for cooling and losses, and a kWh costs €0.12:

```text
7 kW × 60% × 8,760 h         = 36,792 kWh
× 1.4 for cooling and losses  = 51,509 kWh
× €0.12                       = about €6,200 a year
```

Compared with the purchase price, that's little. The rack and the cooling are the real limits, not the electricity bill.

## 2. What belongs in the order

- **The whole server from one manufacturer**, as a tested combination. Cards bought separately save money until the first fault. Then each side points to the other.
- **How fast is a GPU replaced?** "Next business day" for the server doesn't automatically include the card. Ask for it in writing.
- **Who keeps defective memory?** GPU memory loses its content without power, but the disks don't.
- **Licences.** Some functions, such as sharing a GPU between virtual machines, need separate software licences.
- **Delivery date with consequences**, and what happens if a newer model appears before delivery.
- **An acceptance test**, described in the contract. That's the next section.

## 3. Test before you sign

A server that starts isn't a server that works. GPU faults often appear only when it's hot. Four steps, two days:

```mermaid
flowchart TB
  A[1 Count<br/>is everything there?] --> B[2 Diagnose<br/>manufacturer's test]
  B --> C[3 Heat up<br/>24 hours at full load]
  C --> D[4 Your own model<br/>measure and write down]
  D --> E[Sign, keep the numbers]
```

**1. Count.** Eight GPUs, the right memory, full link speed to the board, and the links between the GPUs:

```bash
nvidia-smi                      # number, memory, driver, temperature
nvidia-smi topo -m              # who is connected to whom, and how
nvidia-smi -q | grep -A4 "Link Width"   # full width, not half
```

A card that isn't seated properly often works at half the width. Nobody notices, except that loading a model takes twice as long.

**2. Diagnose.** NVIDIA's DCGM has a test with four levels. The [documented times](https://docs.nvidia.com/datacenter/dcgm/latest/user-guide/dcgm-diagnostics.html) are for the Hopper generation with eight GPUs:

| Command | Time | Use |
|---|---|---|
| `dcgmi diag -r 1` | Seconds | Before each job |
| `dcgmi diag -r 2` | Up to 10.5 minutes | After an error |
| `dcgmi diag -r 3` | Up to 35 minutes | After a repair |
| `dcgmi diag -r 4` | Up to 2¼ hours | **At acceptance** |

**3. Heat up.** Full load for 24 hours. Watch temperature, clock speed and errors. If the clock speed falls while the temperature is at its limit, the cooling is too weak *at this spot*. It's better to learn this now than in July.

**4. Your own model.** Run the model you'll really use, with a fixed set of requests. Write down requests per second, time to the first word, power and temperature. This sheet of paper is the most valuable result of the two days. When somebody says in a year that "it used to be faster", you can repeat the test.

Once the card is healthy, the program is the next place to look for speed ([[cuda-optimisation-practice]]).

## 4. Drivers: not the newest, the longest

On an ordinary server, the driver is a detail. Here it's a contract between three parties: the **card** needs at least a certain version, the **CUDA software** in your containers does too, and the **operating system kernel** must fit.

NVIDIA maintains several lines at the same time. [As of September 2026](https://docs.nvidia.com/datacenter/tesla/drivers/supported-drivers-and-cuda-toolkit-versions.html):

| Line | Kind | Support ends |
|---|---|---|
| R535 | Long-term | June 2026, **already past** |
| **R580** | **Long-term** | **June 2028** |
| R595 | Production | March 2027 |
| R610 | New features | August 2026, already past |

For a platform that others depend on, the long-term line is usually the right choice. The one with new features is for trying things out.

Two habits prevent most unpleasant mornings:

- **Hold the version of kernel and driver together.** The classic: an automatic update installs a new Linux kernel, the server restarts at night, the driver doesn't fit any more, and `nvidia-smi` finds nothing.
- **Update one server first**, run your acceptance test from step 4, and compare. Then the others.

The container brings its own CUDA libraries, but it uses the **driver of the host**. So a newer container can fail on an old driver, even though nothing on the server has changed.

## 5. An error at three in the morning

The kernel log contains a line with **Xid**. This is NVIDIA's number for a GPU error:

```bash
dmesg -T | grep "NVRM: Xid"
# NVRM: Xid (0000:03:00): 79, ...
#            which card     which error
```

The most common ones, simplified from [NVIDIA's guide](https://docs.nvidia.com/deploy/gpu-debug-guidelines/latest/gpu-node-triage.html):

| Xid | Meaning | What you do |
|---|---|---|
| **13** | Error during calculation | Run diagnostics. If they're clean, it's probably the **program** |
| **48** | Memory error that couldn't be corrected | Take the server out, let work finish, reset the GPU |
| **74** | Error on a link between GPUs | Check and reseat the connections. If repeated: manufacturer |
| **79** | The GPU has disappeared from the board | Take the server out, collect data, report it |
| **94** | Memory error, contained | Restart the affected program. Reset the GPU soon |
| **95** | Memory error, not contained | Without partitioning: restart the server **now** |

The meaning can differ between generations, so look up the number for your card.

The basic question is always the same: **was it the program or the hardware?**

- The same error with the same program on *different* cards → the program.
- Different programs, always the *same* card → the hardware.

### The first ten minutes

1. **Take the server out of the distribution**, so that no new requests arrive. In Kubernetes: `kubectl cordon`.
2. **Collect data before you restart.** `nvidia-bug-report.sh` writes everything into one file. It can take a long time. After a restart, the trace is gone and the manufacturer asks for exactly this.
3. Then reset or restart, and run `dcgmi diag -r 2`.
4. Clean? Put it back and note the card's serial number. The **second** time for the same card means exchange.

Without step 4, the same card fails every three weeks, each time another colleague is on duty, and everyone thinks it's the first time.

## 6. How often does this happen?

There is a public number from an extreme case. When Meta trained its largest Llama 3 model, [419 unexpected interruptions](https://datacenterdynamics.com/en/news/meta-report-details-hundreds-of-gpu-and-hbm3-related-interruptions-to-llama-3-training-run) occurred in 54 days on 16,384 GPUs. 148 came from GPUs and 72 from their memory. Only two came from processors.

Calculated per card:

```text
(148 + 72) ÷ (16,384 GPUs × 54/365 years)  =  0.09 per GPU and year
```

So roughly one interruption for every eleven cards a year. For a server with eight: **0.7 a year**. Use this carefully. It was one generation of cards under constant full load, and an interruption isn't always a defective card. But the order of magnitude helps with planning: not every week, and not never.

What follows from it:

- **Two servers with four GPUs are safer than one with eight**, if your model fits on four. With one server, each fault and each driver update is an outage.
- **Plan for the time with one server less.** If both are needed for the normal load, you have no reserve.
- **A plan B for users:** a smaller model on one card, or a cloud service, if the data allow it ([[llm-gateway-observability]]).

::: remember Weigh, heat, write, hold
**Weigh** the kilowatts before the order. **Heat** the server before you sign. **Write** down your own measurement. **Hold** driver and kernel together.
:::

## 7. Sharing without a quarrel

As soon as the server works, three teams want it. The technical ways of dividing a card (MIG, time slices) are in the [[gpu-infrastructure|overview]]. In Kubernetes, a newer way of *asking* for devices has grown up beside them: **dynamic resource allocation**. A program doesn't say "one GPU" any more, but describes what it needs. In Kubernetes 1.38, from December 2026, [partitions of a device and shares of its capacity](https://virtualizationreview.com/articles/2026/12/17/kubernetes-1-38-stabilizes-gpu-sharing-and-pod-resource-resizing.aspx) became stable parts of it. What's possible still depends on the card and its driver.

The rules matter more than the technology:

| Kind of work | Right | If it's full |
|---|---|---|
| Service for users | Guaranteed share, day and night | Never interrupted |
| Experiments | What's free during the day | Waits |
| Long calculations | Nights and weekends | Interrupted, must save its state |

And one number for everyone to see: **how much of the reserved time was really used?** A notebook that somebody opened on Friday can block a whole card until Monday at 0% load. A rule such as "after two hours without load, the card is released" should be announced before the first quarrel, not after it.

## 8. Interview questions

**"What do you clarify before you buy a GPU server?"**
"Kilowatts per rack on one feed, cooling at that spot, sockets and weight. Then the time to replace a card, and an acceptance test in the contract. The model that should run on it determines the memory, and that determines the card."

**"How do you test a new server?"**
"I check that all cards and links are there at full speed, run the longest diagnostic, then 24 hours of load. At the end I measure our own model and keep the result as a reference."

**"A GPU reports an Xid error. What now?"**
"Take the server out of traffic, collect the data, then look up the number. If the error follows the program, it goes to the developers. If it follows the card, I report it with the serial number."

**"Which driver version do you use?"**
"Usually the long-term line, the same on all servers, held together with the kernel. I update one server first and compare it with our reference measurement."

**"One server with eight GPUs or two with four?"**
"Two, if the model fits on four. Then I can update one while the other works. One with eight makes sense if a model needs all of them with fast links."

**"The GPUs show 95% load. Do we need more?"**
"Not necessarily. The figure only says that something was running, not how well. I look at requests per second, the waiting line and time to the first word. Sometimes larger batches double the output."

**"How do you explain the cost to management?"**
"Per answered request and compared with a cloud service at the same volume, including staff, electricity and reserve. Below a certain load, renting is cheaper, and I say so."

::: gap Interview the copy of me
- ✏️ Which hardware did the proof of concept run on, and who installed it?
- ✏️ What was the first problem with drivers or containers?
- ✏️ Did heat or electricity limit us?
- ✏️ Who else wanted to use the GPUs, and how did we decide?
:::

```flashcards
Eight GPUs at 600 W plus 2.2 kW for the rest: load of the server? | 7 kW. A 10 kW rack takes only one.
Which DCGM level suits an acceptance test? | dcgmi diag -r 4, up to about 2¼ hours with eight GPUs.
What is the most valuable result of an acceptance test? | A measurement with your own model that you can repeat later.
Until when is NVIDIA's long-term driver R580 supported? | June 2028.
Xid 79: what does it mean? | The GPU has disappeared from the board. Take the server out and report it.
How do you tell a program error from a hardware fault? | The error follows the program on different cards, or it follows the card with different programs.
What do you do before you restart a server with a GPU error? | Collect the data with nvidia-bug-report.sh.
Llama 3 training: roughly how many GPU interruptions per card and year? | About 0.09, or one for every eleven cards.
```

## References

- NVIDIA, *GPU Debug Guidelines: node triage*: [docs.nvidia.com](https://docs.nvidia.com/deploy/gpu-debug-guidelines/latest/gpu-node-triage.html)
- NVIDIA, *Working with Xid errors*: [docs.nvidia.com](https://docs.nvidia.com/deploy/xid-errors/latest/working-with-xid-errors.html)
- NVIDIA, *DCGM Diagnostics*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/dcgm/latest/user-guide/dcgm-diagnostics.html)
- NVIDIA, *Supported drivers and CUDA toolkit versions*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/tesla/drivers/supported-drivers-and-cuda-toolkit-versions.html)
- NVIDIA, *Deploying H200 NVL with the enterprise reference architecture*: [developer.nvidia.com](https://developer.nvidia.com/blog/deploying-nvidia-h200-nvl-at-scale-with-new-enterprise-reference-architecture)
- Data Center Dynamics, *Interruptions to the Llama 3 training run*: [datacenterdynamics.com](https://datacenterdynamics.com/en/news/meta-report-details-hundreds-of-gpu-and-hbm3-related-interruptions-to-llama-3-training-run)
- Virtualization Review (December 2026), *Kubernetes 1.38 stabilizes GPU sharing*: [virtualizationreview.com](https://virtualizationreview.com/articles/2026/12/17/kubernetes-1-38-stabilizes-gpu-sharing-and-pod-resource-resizing.aspx)
