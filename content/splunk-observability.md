---
title: Monitoring: Splunk, SolarWinds, PRTG, SCOM and Prometheus
group: infra
summary: The monitoring tools of my career, what each one is good at, how Splunk stores and searches data, a worked storage sizing, searches that earn their place, and the discipline that keeps alerts believable.
order: 13
tags: splunk, spl, indexer, search head, forwarder, replication factor, search factor, solarwinds, snmp, prtg, scom, prometheus, grafana, langfuse, logging, alerting
links: splunk-in-practice, alerting-on-call, observability-opentelemetry, era-dimension-data, project-nonerp-platform, era-ai-platform, sre-bridge, vera-paper, itil-incident-problem-change, sla-slo-kpi, capacity-planning
---

*This page is the overview. Two deep dives follow: [[splunk-in-practice|Splunk in practice]] and [[alerting-on-call|alerts and on-call work]].*

Monitoring runs through everything I have done. I delivered **Splunk and SolarWinds** projects at [[era-dimension-data|Dimension Data]], sent the logs of two data centres into **Splunk** for the [[project-nonerp-platform|non-ERP platform]], used **PRTG and SCOM** in operations, collected my research data with **Prometheus** ([[vera-paper]]), and use **Langfuse and Grafana** on the [[era-ai-platform|AI platform]].

The tools changed completely. The question never did: *will we know before the users tell us?*

## What each tool is for

| Tool | How it learns | Strong at | Blind to |
|---|---|---|---|
| **SolarWinds, PRTG** | Polls devices over SNMP and reads flow records | Is the link up, how full is it | What happened inside an application |
| **SCOM** | An agent with knowledge packs for Microsoft products | Windows, AD, SQL Server health | Anything without a pack |
| **Splunk** | Receives events and indexes the text | Asking a question you didn't plan for | Cheap long-term numbers; volume costs money |
| **Prometheus** | Scrapes `/metrics` endpoints at an interval | Numbers over time, alert rules, Kubernetes | Individual events |
| **Langfuse** | Receives traces from LLM applications | What was asked, answered, and what it cost | The hardware underneath |

Polling tools tell you **that** something is wrong. Logs tell you **why**. A team that has only one of them spends its incidents guessing.

## How Splunk works

```mermaid
flowchart LR
  F[Forwarders<br/>on servers] --> IX
  SY[Network gear<br/>syslog] --> HF[Collector] --> IX
  subgraph IX[Indexer cluster]
    I1[Indexer 1] <-->|copies| I2[Indexer 2]
    I2 <-->|copies| I3[Indexer 3]
  end
  SH[Search head<br/>dashboards, alerts] -->|splits the search| IX
  IX -->|partial results| SH
```

An indexer writes two things: the compressed **raw data** and the **index files** that make it searchable. Data moves through **buckets**: hot (being written), warm, cold (cheaper disk), then frozen (deleted or archived). A search head sends each search to all indexers, so more indexers make searches faster as well as storage larger.

Fields are mostly extracted **when you search**, not when data arrives. That is why Splunk accepts any text, and why a badly written search can read a month of data to find ten lines.

## Sizing storage: a worked example

Splunk's own planning figure for syslog-like data is that it shrinks to about **half**: 15% raw data plus 35% index files ([documentation](https://help.splunk.com/en/data-management/manage-splunk-enterprise-indexers/10.0/deploy-the-indexer-cluster/system-requirements-and-other-deployment-considerations-for-indexer-clusters)). In a cluster, raw data is stored **replication factor** times and index files **search factor** times.

```text
200 GB a day, kept 90 days, replication factor 3, search factor 2

Raw data      200 × 0.15 × 3 =  90 GB a day
Index files   200 × 0.35 × 2 = 140 GB a day
Together                       230 GB a day
× 90 days                    = 20.7 TB across the cluster
```

Notice that the answer is **larger than what was ingested** (18 TB). People who remember only "Splunk compresses by half" underestimate a cluster by more than two times.

## Searches worth keeping

```text
Servers that have gone silent (the most useful alert there is)
| tstats latest(_time) as last where index=* by host
| where last < relative_time(now(), "-30m")

Failed logons by account, unusual volume
index=wineventlog EventCode=4625
| bin _time span=10m
| stats count dc(host) as hosts by _time, Account_Name
| where count > 20 OR hosts > 5

What changed around the time of the incident
index=* earliest="03/10/2026:08:50:00" latest="03/10/2026:09:05:00"
| rare limit=20 punct by sourcetype
```

The first one deserves the emphasis. **A dead sender looks exactly like a healthy quiet server.** Every logging platform needs an alert on absence.

Two habits keep a shared platform fast: always name the **index and time range** first, and filter **before** you calculate.

## Alerts people believe

1. **Page on what users feel:** errors, slowness, unavailability. High CPU is a clue, not an emergency.
2. **Every page needs an action.** If the response is "wait and see", it belongs on a dashboard.
3. **One failure, one alert.** A core switch going down shouldn't send four hundred messages. Use dependencies and grouping.
4. **Review monthly.** Delete the alerts nobody acted on. An ignored alert is worse than a missing one, because it teaches people to ignore the next one too.

::: remember LTES
**Latency, Traffic, Errors, Saturation:** Google's four golden signals. For an LLM service add time to first token and cost per request.
:::



```flashcards
What do polling tools miss that logs show? | Why something happened inside a system.
Splunk's two kinds of stored data? | Compressed raw data and index files.
Rule of thumb for syslog storage without clustering? | About 50% of the original: 15% raw plus 35% index.
What is multiplied by the replication factor, and what by the search factor? | Raw data by replication, index files by search.
Why alert on silence? | A dead sender looks the same as a quiet healthy one.
Prometheus collection model? | Pull: it scrapes endpoints at an interval.
Four golden signals? | Latency, traffic, errors, saturation.
```

## References

- Splunk, *System requirements and other deployment considerations for indexer clusters*: [help.splunk.com](https://help.splunk.com/en/data-management/manage-splunk-enterprise-indexers/10.0/deploy-the-indexer-cluster/system-requirements-and-other-deployment-considerations-for-indexer-clusters)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, ch. 6, *Monitoring Distributed Systems*: [sre.google](https://sre.google/sre-book/monitoring-distributed-systems/)
- Prometheus, *Overview*: [prometheus.io](https://prometheus.io/docs/introduction/overview/)
- Langfuse documentation: [langfuse.com](https://langfuse.com/docs)
