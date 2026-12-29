---
title: Monitoring and observability: Splunk, SolarWinds, Grafana
group: infra
summary: From centralising logs in Splunk in 2014 to Langfuse and Grafana on an AI platform today: metrics, logs, traces and how to alert well.
order: 13
tags: splunk, solarwinds, prtg, scom, grafana, prometheus, langfuse, observability, logging, alerting, slo
links: era-dimension-data, project-nonerp-platform, era-ai-platform, sre-bridge, vera-paper, itil4-service-management
---

Monitoring is the thread that runs through my whole career: **Splunk and SolarWinds projects** for banks at [[era-dimension-data|Dimension Data]], **centralised infrastructure logs in Splunk** with a real-time dashboard at Pertamina ([[project-nonerp-platform]]), PRTG and SCOM in operations, **Prometheus** in my [[vera-paper|KTH research]], and **Langfuse and Grafana** on the [[era-ai-platform|AI platform]] today.

## The three pillars (plus one)

```mermaid
flowchart LR
  M[Metrics<br/>numbers over time<br/>Prometheus, SolarWinds] --> Q{What is wrong?}
  L[Logs<br/>events with context<br/>Splunk] --> Q
  T[Traces<br/>one request across services<br/>OpenTelemetry, Langfuse] --> Q
  Q --> A[Alert → incident → fix]
  P[Profiles / LLM evals<br/>cost, latency, quality] -.-> Q
```

| Tool | Model | Where I used it |
|---|---|---|
| **Splunk** | Log/event indexing, SPL search, dashboards | Dimension Data clients; Pertamina DC logs |
| **SolarWinds NPM** | SNMP/flow network monitoring | Dimension Data clients |
| **PRTG, SCOM** | Infrastructure and Windows monitoring | Pertamina operations |
| **Prometheus + kube-state-metrics** | Pull-based metrics, PromQL | KTH research (3,353 traces) |
| **Grafana** | Dashboards over many sources | AI platform |
| **Langfuse** | LLM traces: prompts, tokens, latency, cost, evaluations | AI platform |

## Alerting that people don't ignore (typical practice)

- **Alert on symptoms users feel** (error rate, latency, availability), investigate causes with dashboards.
- Google SRE's **four golden signals**: latency, traffic, errors, saturation.
- **SLO burn-rate alerts** instead of static thresholds: page when the error budget is burning fast.
- Every page must be **actionable**; otherwise it becomes a ticket or a dashboard.

::: remember Golden signals: "LTES"
**Latency, Traffic, Errors, Saturation.** For an LLM platform add **tokens and cost per request**.
:::

::: gap Interview the copy of me
- What did my Splunk dashboard show, and one incident it caught early?
- Which signals do I watch on the AI platform (time to first token, tokens/sec, GPU memory)?
:::

```flashcards
Three pillars of observability? | Metrics, logs, traces.
Four golden signals? | Latency, traffic, errors, saturation.
Splunk's query language? | SPL (Search Processing Language).
Prometheus collection model? | Pull: it scrapes HTTP /metrics endpoints.
What does Langfuse trace? | LLM calls: prompts, outputs, tokens, latency, cost, evaluation scores.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 6 "Monitoring Distributed Systems". [sre.google](https://sre.google/sre-book/monitoring-distributed-systems/)
- Prometheus documentation: [prometheus.io/docs](https://prometheus.io/docs/introduction/overview/)
- OpenTelemetry documentation: [opentelemetry.io/docs](https://opentelemetry.io/docs/)
- Langfuse documentation: [langfuse.com/docs](https://langfuse.com/docs)
