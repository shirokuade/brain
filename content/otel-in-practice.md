---
title: Observability deep dive: introducing OpenTelemetry without drowning in data
group: infra
summary: Where to begin when there are forty applications, how to find the place where a trace breaks, a sampling set-up with its memory calculated, what the traces cost per day, names that everybody uses, traces for AI applications, and seven interview questions.
order: 13.15
tags: opentelemetry, otel, collector, tail sampling, load balancing exporter, trace context, semantic conventions, instrumentation, observability cost, genai conventions, rollout, interview questions
links: observability-opentelemetry, splunk-observability, splunk-in-practice, alerting-on-call, sre-failing-safely, app-service-release, ai-platform-operations, llm-gateway-observability, capacity-forecast-practice, kubernetes-operations
---

*A deep dive that continues [[observability-opentelemetry|Observability and OpenTelemetry]].*

The [[observability-opentelemetry|overview]] explains traces, the Collector and sampling. This page is about the introduction in a company that already has monitoring and forty applications of very different ages. The case and the volumes are invented. The technical behaviour comes from the documentation. This page isn't about a project of mine.

## 1. Begin with a question, not with a tool

"We're introducing OpenTelemetry" isn't a goal that anybody misses if it fails. Better: *"When the order page is slow, it takes us two hours to find out which part is to blame. We want ten minutes."*

This sentence chooses the first applications for you: those that the order page calls. In our case there are four. Not forty.

```mermaid
flowchart TB
  A[Weeks 1 and 2<br/>one path, four applications<br/>automatic instrumentation] --> B[Weeks 3 and 4<br/>repair broken traces<br/>agree on names]
  B --> C[Weeks 5 and 6<br/>sampling and privacy<br/>calculate the cost]
  C --> D[Weeks 7 and 8<br/>use it in real incidents]
  D --> E{Was the search<br/>shorter?}
  E -->|yes| F[Next path]
  E -->|no| G[Find out why<br/>before the next one]
```

### Automatic first, by hand later

For Java, .NET, Python and others there's *automatic instrumentation*. It adds itself to the usual libraries and records incoming calls, outgoing calls and database queries, without a change in the code. This gives perhaps 80% of the benefit in a day.

By hand you then add only what nobody else can know: the **business** information.

```python
from opentelemetry import trace
tracer = trace.get_tracer("orders")

with tracer.start_as_current_span("check credit limit") as span:
    span.set_attribute("order.lines", 42)          # helpful
    span.set_attribute("customer.segment", "B2B")  # helpful
    # span.set_attribute("customer.name", ...)     # no: personal data
```

With `order.lines` you'll discover that only orders with more than 30 lines are slow. No automatic tool finds this.

## 2. Where does the trace break?

After the first day you'll see many traces with a single span. It isn't a fault in the tool. The identifier got lost on the way. The search is always the same: find the last application that still has the trace and the first one that began a new one. The fault lies between.

| Between the two is… | What happens | Remedy |
|---|---|---|
| An old proxy or load balancer | Removes unknown headers | Allow `traceparent` and `tracestate` |
| A message queue | The header isn't copied into the message | Send it as a property of the message |
| A nightly batch job | One job, 50,000 orders | A new trace per order, with a *link* to the old one |
| A supplier's product | Doesn't know the header | Trace ends there. Measure the call from outside |
| Two different formats | One speaks an older format | Accept both during the transition |

You can test it with one command. Send a header that you've invented, and look for it in the last application's log:

```bash
curl -H "traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01" \
     https://orders.example/health
```

## 3. How much is it?

Calculate before the first invoice comes. 300 requests per second, 30 spans each, about 1 KB per span:

```text
300 × 30 × 1 KB          =   9 MB per second
× 86,400 seconds         = 778 GB per day
```

Nobody reads 778 GB. Most of it says "all is well". So keep:

| What | Share of requests | Kept | Result |
|---|---|---|---|
| Errors | 1% | All | 1.0% |
| Slower than 2 seconds | 2% | All | 2.0% |
| The rest | 97% | 5% | 4.85% |
| **Total** | | | **about 8%, or 61 GB a day** |

You keep each interesting trace and pay a twelfth.

**One consequence is easily forgotten:** the kept traces aren't an average of reality any more. In the table, one kept trace in eight is an error, although only one request in a hundred fails. Take rates and speeds from **metrics**, which are counted before the sampling. Traces are for examples.

## 4. Deciding at the end, with its price

To keep "all slow requests", the Collector must wait until a request is finished. In the meantime it holds everything in memory. The parameters are `decision_wait` (30 seconds by default) and `num_traces` (50,000 by default, in [Grafana's version](https://grafana.com/docs/alloy/latest/reference/components/otelcol.processor.tail_sampling/) of the component):

```text
300 traces/s × 30 s        =   9,000 traces waiting       (limit 50,000: fine)
9,000 × 30 spans × 1 KB    =     270 MB of raw data       (plan several times that)

At 2,000 requests per second:
2,000 × 30 s               =  60,000 traces               (limit exceeded)
```

In the second case the oldest traces are thrown out **before** the decision, without a complaint. Exactly at the busiest moment, the evidence disappears. So watch the Collector's own metrics, and raise the limit together with the memory.

### More than one Collector

All spans of a trace must reach the **same** Collector, or each one sees only half and decides differently. An ordinary load balancer distributes at random. That's why there are [two layers](https://opentelemetry.io/docs/collector/deploy/gateway/):

```mermaid
flowchart LR
  A[Applications] --> L[Layer 1<br/>sorts by trace-id]
  L --> S1[Layer 2, a<br/>decides]
  L --> S2[Layer 2, b<br/>decides]
  S1 --> T[(Trace<br/>storage)]
  S2 --> T
```

```yaml
# layer 1
exporters:
  load_balancing:
    routing_key: traceID
    protocol: { otlp: { tls: { insecure: true } } }   # only inside a trusted network
    resolver:
      static: { hostnames: [ "collector-1:4317", "collector-2:4317" ] }

# layer 2
processors:
  tail_sampling:
    decision_wait: 30s
    num_traces: 50000
    policies:
      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }
      - { name: slow, type: latency, latency: { threshold_ms: 2000 } }
      - { name: rest, type: probabilistic, probabilistic: { sampling_percentage: 5 } }
```

This is more machinery, with its own faults. With one Collector and moderate traffic, you don't need it. Begin simply.

**And if the Collector fails?** The application mustn't notice. Check this once deliberately: switch the Collector off and watch the application. It should lose telemetry and nothing else.

## 5. Agree on names

Three teams call the same thing `env`, `environment` and `stage`. Each is right, and together they're useless, because no search finds all three.

OpenTelemetry has *semantic conventions*, a dictionary of names. You don't need all of it. **Five attributes** on everything are enough for a start:

| Attribute | Example | Without it you can't ask |
|---|---|---|
| `service.name` | `invoice-api` | Which application? |
| `service.version` | `2.14.0` | Since the last release? |
| `deployment.environment.name` | `production` | Is this a test? |
| `service.namespace` | `finance` | Which area? |
| `team` *(your own)* | `team-billing` | Whom do I call? |

`service.version` is the quiet hero. "The errors began with 2.14.0" ends many discussions within seconds.

Let the Collector refuse or mark data without these names. A rule in a document is forgotten, a rule in the pipeline isn't.

## 6. Two worlds side by side

The existing monitoring stays. It knows disks, switches, backups and old servers, for which traces mean nothing. Three bridges make one picture out of two:

1. **Write the trace-id into each log line.** Then you jump from a trace to the exact lines in Splunk ([[splunk-in-practice]]). It's the cheapest improvement on this page.
2. **The same names** for services in both worlds.
3. **One place for alarms.** Two alarm systems mean that the same failure wakes two people ([[alerting-on-call]]).

Switch off something old only when nobody has opened it for three months.

## 7. Traces of an AI application

For language models, OpenTelemetry has its own names: operation, provider, model asked for, model that answered, tokens in and out. An [overview from September 2026](https://www.dash0.com/knowledge/opentelemetry-genai-semantic-conventions-explained) is worth reading for two points:

- All these names have the status **Development**. They can still change. So translate them in the Collector and not in 20 applications.
- **Prompts and answers aren't normal attributes.** They belong in a separate event that has to be switched on deliberately, because they often contain personal data.

How to run such a platform day by day is in [[ai-platform-operations]].

::: remember Question, path, names, share
Start from a **question**. Follow one **path**. Agree on five **names**. Keep a **share**: all errors, all slow ones, a few of the rest.
:::

## 8. Interview questions

**"How would you introduce observability in a company with old systems?"**
"I look for a question that costs time today and take the one path that belongs to it. Automatic instrumentation first, then repair the breaks. After eight weeks I compare whether faults are found faster. The old monitoring stays for hardware."

**"What is the difference between monitoring and observability?"**
"Monitoring answers questions that I wrote down beforehand. Observability lets me ask a new one, such as 'is it only slow for orders with many lines?', without a new release."

**"Traces are too expensive. What do you do?"**
"First calculate where the volume comes from. Often it's health checks or one talkative service. Then decide at the end of a trace: all errors, all slow ones, a small share of the rest."

**"Head or tail sampling?"**
"Head is simple and cheap, but decides before the result is known. Tail keeps the interesting ones and needs memory and, with several Collectors, routing by trace-id. I start with head for small systems."

**"Why is a trace incomplete?"**
"The identifier got lost at a border, mostly a proxy, a queue or a batch job. I look for the last application with the trace and the first without it."

**"How do you protect personal data?"**
"I don't record it in the first place, and the Collector removes known fields as a second barrier. Texts from AI chats are only recorded after a decision with those responsible for privacy."

**"How do you measure success?"**
"By the time from the alarm to the right team, before and after. The number of dashboards isn't a success."

::: gap Interview the copy of me
- ✏️ Which fault took us the longest to locate, and would a trace have shown it?
- ✏️ Which systems of mine still write logs without a shared identifier?
- ✏️ What do I trace in the AI proof of concept, and what have I learned from it?
:::

```flashcards
What should the introduction of observability begin with? | A question that costs time today and the one path that belongs to it.
Why do traces with a single span appear? | The trace identifier got lost between two applications.
300 requests/s, 30 spans, 1 KB: volume per day? | About 778 GB.
Why not calculate error rates from sampled traces? | They are not an average of reality. Use metrics counted before the sampling.
How many traces wait at 300 per second with decision_wait 30 s? | 9,000.
What happens above num_traces by default? | The oldest traces are thrown out before a decision.
Why two layers of Collectors? | All spans of a trace must reach the same Collector, so the first layer sorts by trace-id.
What is the status of the GenAI names in OpenTelemetry (September 2026)? | Development, so they can still change.
```

## References

- OpenTelemetry, *Gateway deployment pattern*: [opentelemetry.io](https://opentelemetry.io/docs/collector/deploy/gateway/)
- Grafana, *Tail sampling component*: [grafana.com](https://grafana.com/docs/alloy/latest/reference/components/otelcol.processor.tail_sampling/)
- W3C, *Trace Context*: [w3.org](https://www.w3.org/TR/trace-context/)
- Dash0 (September 2026), *GenAI semantic conventions explained*: [dash0.com](https://www.dash0.com/knowledge/opentelemetry-genai-semantic-conventions-explained)
- OpenTelemetry, *Semantic conventions for generative AI*: [opentelemetry.io](https://opentelemetry.io/docs/specs/semconv/gen-ai/index.md)
