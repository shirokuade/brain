---
title: BSc Informatics Engineering, ITS Surabaya
group: growth
summary: The foundations: computer science, networks, databases and C, and a thesis that joined an Arduino to an Android phone years before anyone asked me for edge AI.
order: 20
years: 2008–2012
tags: education, bachelor, its, arduino, foundations
links: career-journey, era-dimension-data, era-kth, cisco-networking-aci
---

I studied **Informatics Engineering at Institut Teknologi Sepuluh Nopember (ITS)** in Surabaya, one of Indonesia's leading public technology universities, from 2008 to 2012. I graduated **cum laude, with 3.59 out of 4.00**.

## What stayed useful

University topics looked abstract at the time. These are the ones I still use, and where.

| Studied then | Used since |
|---|---|
| Computer networks | Cisco support, and later the ACI fabric for ERP ([[cisco-networking-aci]]) |
| Databases and SQL | SQL Server operations, Oracle for SAP ([[sql-server]], [[oracle-database-rac]]) |
| Operating systems, C and C++ | Reading what Linux and Solaris really do under load ([[linux-performance]]); CUDA at KTH ([[gpu-cuda-raytracer]]) |
| Algorithms and queues | Every sizing exercise ([[capacity-planning]]) |

If I had to keep only one, it would be **queueing**. Response time depends on how busy a resource is, and the relation isn't a straight line. For the simplest queue, average response time is service time ÷ (1 − utilisation). A disk that needs 5 ms answers in 10 ms at 50% busy, 25 ms at 80% and 50 ms at 90%. That one formula explains most "it was fine yesterday" incidents.

## The thesis

> *Traffic Monitoring Congestion Employing Arduino Microcontroller and Web Application for Android Users*

```mermaid
flowchart LR
  S[Road:<br/>sense] --> A[Arduino:<br/>collect] --> W[Web application:<br/>store and decide] --> M[Android:<br/>show the driver]
```

The hardware was modest, but the shape of the system is the one the industry later named **edge to cloud**: sense close to the event, send only what matters, decide centrally, and show the result to a person who can act.

The same shape returned twice. In 2023 it was a camera and a TensorFlow model looking for security breaches ([[edge-ai-vss]]). In 2026 it was Prometheus collecting memory use and a learned policy deciding what a container needs ([[vera-paper]]). **Sense, decide, act** is also a fair definition of *autonomous systems*, the track I chose at KTH.

::: remember Service time over free capacity
Response time = service time ÷ (1 − utilisation). At 90% busy, everything takes ten times as long.
:::

::: gap Interview the copy of me
- What sensors did the thesis use, and what did I learn from getting real data off a road?
- Any GitHub artefact? (There is an `RC4-Arduino` repository from 2011 on my GitHub. What was it?)
:::

```flashcards
Service time 5 ms, resource 80% busy: average response time in a simple queue? | 25 ms, since 5 ÷ (1 − 0.8) = 25.
The three-step pattern shared by the thesis, edge AI and VERA? | Sense, decide, act.
```

## References

- Institut Teknologi Sepuluh Nopember: [its.ac.id](https://www.its.ac.id/en/)
- Gregg, B. (2020). *Systems Performance*, 2nd ed., ch. 2 (queueing). Addison-Wesley. ISBN 9780136820154.
