---
title: Observability and OpenTelemetry
group: infra
summary: What changes when a request crosses thirty services. How traces are stitched together, a working Collector pipeline, sampling and cardinality, burn-rate alerts explained with numbers, and how the same ideas apply to LLM applications.
order: 13.1
tags: observability, opentelemetry, otel, collector, traces, spans, context propagation, sampling, cardinality, prometheus, grafana, loki, tempo, burn rate, slo, llm
links: otel-in-practice, splunk-observability, sla-slo-kpi, sre-bridge, kubernetes, linux-performance, llmops-evaluation, llm-gateway-observability, azure-app-service
---

*This page is the overview. A deep dive follows: [[otel-in-practice|introducing it without drowning in data]].*

Classic monitoring asks questions you wrote down in advance: is the disk full, is the port open? **Observability** is the ability to ask a *new* question about a running system without changing it. The difference became important when one click started to touch dozens of services, and "which server is broken?" stopped having an answer.

I come from the first world ([[splunk-observability]]). This page is the bridge to the second.

## One request, one trace

```mermaid
sequenceDiagram
  participant W as Web front end
  participant O as Order service
  participant D as Database
  participant P as Payment API
  Note over W,P: trace-id 4bf9… travels in a header with every call
  W->>O: POST /order (span 1)
  O->>D: SELECT stock (span 2, 12 ms)
  O->>P: charge card (span 3, 1,840 ms)
  P-->>O: ok
  O-->>W: 201 (span 1, 1,910 ms)
```

A **trace** is the whole journey. A **span** is one step with a start, an end and attributes. Services pass the trace identifier along in the W3C `traceparent` header, which is called **context propagation**. If one service in the chain drops the header, the trace breaks into two halves there. That is the most common fault in a new installation, and old proxies and message queues are the usual places.

| Signal | Answers | Cost driver |
|---|---|---|
| **Metrics** | Is something wrong, how much, since when? | Number of label combinations |
| **Logs** | What exactly happened? | Volume |
| **Traces** | Where did the time go? | Number of requests kept |
| **Profiles** | Which code burns the processor? | Sampling rate |

## OpenTelemetry: one standard, any back end

**OpenTelemetry** is the CNCF standard for producing and shipping these signals. The point for an architect is contractual: applications are instrumented **once**, and the storage behind them can be replaced. The **Collector** sits between.

```yaml
receivers:
  otlp:
    protocols:
      grpc: { endpoint: 0.0.0.0:4317 }
      http: { endpoint: 0.0.0.0:4318 }

processors:
  memory_limiter: { check_interval: 1s, limit_percentage: 80, spike_limit_percentage: 20 }
  attributes/privacy:
    actions:
      - { key: user.email, action: delete }     # personal data never leaves the platform
  batch: {}

exporters:
  otlp/traces: { endpoint: tempo:4317, tls: { insecure: true } }   # inside a trusted network only
  prometheusremotewrite: { endpoint: http://prometheus:9090/api/v1/write }

service:
  pipelines:
    traces:  { receivers: [otlp], processors: [memory_limiter, attributes/privacy, batch], exporters: [otlp/traces] }
    metrics: { receivers: [otlp], processors: [memory_limiter, batch], exporters: [prometheusremotewrite] }
```

Order matters: the memory limiter comes first, so that a flood is refused before it is processed. The privacy step is the reason many organisations run a Collector even when they have only one back end.

## The two ways it becomes expensive

**Cardinality.** Every distinct combination of label values is its own time series. Take 50 endpoints, 5 status classes and 20 instances: 5,000 series, which is fine. Add `user_id` with 10,000 users and it is 50 million, and the metrics database falls over. *Unbounded values go in traces and logs, never in metric labels.*

**Trace volume.** Keeping everything is rarely affordable.

| Method | Decides | Trade-off |
|---|---|---|
| **Head sampling** | At the first service, before anything is known | Cheap; may discard the one failure you needed |
| **Tail sampling** | After the trace is complete | Keeps all errors and slow requests; needs memory, and all spans of a trace must reach the same Collector |

A sensible start: tail sampling that keeps every error, everything slower than the target, and 5% of the rest.

## Burn-rate alerts, with the numbers

A 99.9% target over 30 days allows 0.1% failures: the **error budget** ([[sla-slo-kpi]]). The *burn rate* says how fast you are spending it. A rate of 1 uses it up in exactly 30 days.

| Alert | Burn rate | Window | Budget spent when it fires | Response |
|---|---|---|---|---|
| Fast | 14.4 | 1 hour | 2% (14.4 × 1 h ÷ 720 h) | Page someone |
| Medium | 6 | 6 hours | 5% (6 × 6 ÷ 720) | Page someone |
| Slow | 1 | 3 days | 10% (1 × 72 ÷ 720) | Open a ticket |

These values come from Google's [SRE Workbook](https://sre.google/workbook/alerting-on-slos/). For the 99.9% service, a burn rate of 14.4 means 1.44% of requests are failing right now. The workbook adds a short second window (five minutes for the fast alert), so the alert clears soon after the problem ends.

## The same ideas for LLM applications

One question to an assistant may trigger a search, a re-ranking, two model calls and a tool. That is a trace. The attributes change: tokens in and out, time to first token, model version, retrieved documents, evaluation score. OpenTelemetry is standardising names for these in its GenAI conventions, and Langfuse can receive OpenTelemetry data ([[llm-gateway-observability]]). One rule is stricter here: prompts often contain personal or confidential text, so decide what may be recorded before you switch tracing on.

::: remember Metrics tell, traces point, logs explain
Metrics tell you **that** users are hurting. Traces point to **where**. Logs explain **why**.
:::

```flashcards
What breaks a trace in two? | A service, proxy or queue that doesn't pass on the traceparent header.
Default OTLP ports? | 4317 for gRPC, 4318 for HTTP.
Why never use user_id as a metric label? | Cardinality: each value creates new time series.
Head versus tail sampling? | Head decides before the outcome is known; tail decides after and can keep all errors.
Budget spent by a 14.4 burn rate in one hour? | 2% of a 30-day budget.
Why run a Collector with only one back end? | To remove personal data, batch, and stay free to change the back end.
```



## References

- OpenTelemetry, *Documentation* and *Collector configuration*: [opentelemetry.io](https://opentelemetry.io/docs/collector/configuration/)
- W3C, *Trace Context*: [w3.org](https://www.w3.org/TR/trace-context/)
- Beyer, B. et al. (2018). *The Site Reliability Workbook*, ch. 5, *Alerting on SLOs*: [sre.google](https://sre.google/workbook/alerting-on-slos/)
- Sigelman, B. H. et al. (2010). *Dapper, a Large-Scale Distributed Systems Tracing Infrastructure.* Google: [research.google](https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/)
