---
title: Modern observability (metrics, logs, traces, OpenTelemetry)
group: cloud
summary: From Splunk dashboards to the observability stack cloud-native teams run. The three signals, OpenTelemetry, Prometheus and Grafana, golden signals, alerting on symptoms, and observability for LLM apps.
order: 12
tags: observability, opentelemetry, prometheus, grafana, loki, tempo, metrics, logs, traces, golden signals, red, alerting, slo
links: splunk-observability, sre-bridge, sla-slo-kpi, kubernetes, linux-performance, llm-serving-vllm, rag-and-agents
---

I ran monitoring with Splunk and SolarWinds ([[splunk-observability]]). Cloud-native teams in Europe mostly talk about **observability**: being able to ask new questions of a running system without shipping new code. This page bridges the two.

## Three signals (plus one)

| Signal | Answers | Typical tool |
|---|---|---|
| **Metrics** | Is something wrong? How much? | Prometheus, Azure Monitor |
| **Logs** | What exactly happened? | Splunk, Loki, Elastic |
| **Traces** | Where in the chain of services is the time going? | Tempo, Jaeger, Application Insights |
| **Profiles** (emerging) | Which code burns the CPU? | Pyroscope, Parca |

```mermaid
flowchart LR
  APP[Apps + infra<br/>instrumented with OTel SDKs] --> COL[OpenTelemetry Collector<br/>receive, process, export]
  COL --> M[(Metrics<br/>Prometheus)]
  COL --> L[(Logs<br/>Loki / Splunk)]
  COL --> T[(Traces<br/>Tempo / Jaeger)]
  M --> G[Grafana dashboards<br/>+ alerting]
  L --> G
  T --> G
```

**OpenTelemetry** (a CNCF project) is the vendor-neutral standard for generating and shipping telemetry. Instrument once, send to any backend: it stops vendor lock-in at the agent level.

## What to measure

- **Four golden signals** (Google SRE): latency, traffic, errors, saturation.
- **RED** for services: rate, errors, duration.
- **USE** for resources: utilization, saturation, errors ([[linux-performance]]).

::: remember Alert on symptoms, investigate causes
Page a human when **users are hurting** (SLO burn rate high, errors up), not when a CPU hits 80%. Causes go on dashboards for investigation. Fewer, better alerts prevent alert fatigue.
:::

## SLO burn-rate alerting

Instead of static thresholds, alert when the error budget ([[sla-slo-kpi]]) is being consumed too fast: e.g. a fast window (1 hour at 14.4× burn would spend 2% of a 30-day budget) and a slow window (6 hours at 6×). The Google SRE Workbook gives the recipe.

## Observability for LLM applications

LLM apps need extra signals: tokens in/out, time to first token, cost per request, retrieval hit quality and evaluation scores. Tools like **Langfuse** trace prompts and responses; OpenTelemetry has emerging **GenAI semantic conventions** for the same. See [[llmops-evaluation]].

```flashcards
Three classic observability signals? | Metrics, logs, traces.
What is OpenTelemetry? | Vendor-neutral CNCF standard and SDKs/collector for telemetry.
Four golden signals? | Latency, traffic, errors, saturation.
RED method? | Rate, errors, duration (for services).
Why burn-rate alerts? | They page on real user impact relative to the SLO, cutting noise.
```

## References

- OpenTelemetry documentation: [opentelemetry.io](https://opentelemetry.io/docs/)
- Prometheus overview: [prometheus.io](https://prometheus.io/docs/introduction/overview/)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 6, *Monitoring Distributed Systems*: [sre.google](https://sre.google/sre-book/monitoring-distributed-systems/)
- Beyer, B. et al. (2018). *The Site Reliability Workbook*, chapter 5, *Alerting on SLOs*: [sre.google](https://sre.google/workbook/alerting-on-slos/)
