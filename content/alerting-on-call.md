---
title: Monitoring deep dive 2: alerts people believe, and on-call work people survive
group: infra
summary: Why a 99.99% accurate check still cries wolf all day, how to cut 400 alerts to 20 in four weeks, what a good alert says at three in the morning, how many people an on-call rota needs, and interview questions with full answers.
order: 13.2
tags: alerting, on-call, alert fatigue, false positive, base rate, threshold, hysteresis, dependency, deduplication, runbook, escalation, rota, scom, solarwinds, prtg, prometheus, alertmanager, sre, incident response, interview questions
links: splunk-observability, splunk-in-practice, observability-opentelemetry, itil-incident-problem-change, sla-slo-kpi, sre-bridge, service-ownership-lifecycle, era-infra-engineer, edge-ai-vss, stakeholder-management, otel-in-practice
---

*Part 2 of the [[splunk-observability|monitoring chapter]]. Previous: [[splunk-in-practice|Splunk in practice]].*

A monitoring system is easy to judge. Go to the team at nine in the morning and ask: *what do you do when an alert comes in?* If somebody laughs, you know enough. This page shows how it gets that far and how to come back. It describes typical practice, and the cases are invented.

## 1. The arithmetic of crying wolf

You watch 1,000 servers, each checked every five minutes. The check is excellent: it is wrong only once in 10,000 times.

```text
1,000 servers × 288 checks a day = 288,000 checks
288,000 × 0.01% wrong            = 29 false alarms a day
Real faults                      =  1 a day
```

Of 30 alerts, **one** is real. After two weeks the team has learnt, quite correctly, that alerts mean nothing. This isn't carelessness. It is statistics, the same effect that spoils medical tests for rare diseases, and camera alarms ([[edge-ai-vss]]).

The cheapest cure: alert only when **two checks in a row** fail.

```text
0.01% × 0.01% × 288,000 = 0.003 false alarms a day, about one a year
```

The price is five minutes. For almost every disk, fan or certificate that is a splendid trade. For the payment service it isn't, and there you measure more often instead. (The calculation assumes that errors are independent. A busy network makes several checks fail together, so reality is a little worse.)

## 2. Four questions for every alert

```mermaid
flowchart TB
  A[Alert] --> B{Does a user<br/>notice it, or<br/>soon will?}
  B -->|no| D[Dashboard<br/>or weekly report]
  B -->|yes| C{Can somebody<br/>do something<br/>now?}
  C -->|no| D
  C -->|yes| E{Can it wait<br/>until morning?}
  E -->|yes| T[Ticket]
  E -->|no| F{Could a script<br/>do it?}
  F -->|yes| S[Automate,<br/>and count it]
  F -->|no| P[Wake somebody]
```

Only the last box may ring at night. In a normal company that is perhaps a dozen kinds of alert, and not three hundred.

"And count it" isn't a detail. A script that restarts a service every night hides a fault. If it runs more than three times a week, it becomes a problem ticket ([[itil-incident-problem-change]]).

## 3. Better than "above 90%"

| Weak alert | Better | Why |
|---|---|---|
| Disk above 90% | **Full in less than 4 days** at the present rate | 10% of 20 TB is a lot; 10% of 50 GB isn't |
| Processor above 95% | Response time above the target | A busy processor is what you paid for |
| Service stopped | The *function* fails: a test login, a test order | Services can run and do nothing |
| Any error in the log | More errors than usual at this hour | One error is noise |
| Backup failed | **No good backup for 26 hours** | Also catches the backup that never started |

The last line is the most valuable of all. "Failed" needs a program that is still able to report. *Absence of success* needs nothing from the broken side. The same idea protects certificates, replication and log collection ([[splunk-in-practice]]).

**Against flickering:** let the alert begin at 90% and end only at 80%. Otherwise a value that moves between 89 and 91 produces forty messages in an hour.

In Prometheus, the disk that will be full looks like this:

```yaml
- alert: DiskFullSoon
  expr: |
    predict_linear(node_filesystem_avail_bytes{fstype!="tmpfs"}[6h], 4 * 86400) < 0
      and node_filesystem_avail_bytes / node_filesystem_size_bytes < 0.25
  for: 1h
  labels: { severity: ticket }
  annotations:
    summary: "{{ $labels.instance }}: {{ $labels.mountpoint }} is full in less than 4 days"
    runbook: "https://wiki.example/runbooks/disk-full"
```

The second condition keeps it calm when a large disk, almost empty, happens to grow for six hours.

## 4. One failure, one message

A core switch fails. 400 servers behind it can't be reached. The system sends 401 messages, and the important one is number 212.

- **Dependencies.** Tell the tool what stands behind what. If the switch is down, the servers behind it are *unknown*, and not *down*. SolarWinds, PRTG and SCOM can all do this. It must be maintained, and nobody likes doing it.
- **Grouping.** Combine messages from the same place within, for example, 30 seconds.
- **Maintenance.** Planned work silences its own alerts, with an **end time**. An alert that was silenced "until later" is one of the usual findings after a large incident.

And add the most useful line of all: *what was changed in the last two hours?* If your change calendar can be read by a program, attach it to every severe alert. Very often the cause is standing right there.

Traces go one step further and show which service in a chain is the cause ([[otel-in-practice]]).

## 5. What it should say at three in the morning

> ~~CRITICAL: SRV-APP-0417 HTTP check failed (code 2)~~

> **Invoices can't be created (all users, since 02:51)**
> Test order fails with a database timeout. The database itself answers.
> Last change: firewall rule set, 02:45, by Rahmat.
> First step: runbook "Invoice, database timeout". If it isn't clear by 03:20, call the database on-call.

Who is affected, since when, what is known, what to do first, and when to ask for help. A half-asleep person reads the first line only. So the first line belongs to the *user's* problem and not to the server's name.

A **runbook** is useful if a colleague from another team can follow it. One page: how do I check whether it's true, three things to try, what I mustn't do, whom I call. Test it by letting the newest colleague use it during the day.

## 6. How many people does it take?

Google's published rules are a good measure, even for people who aren't Google ([Being On-Call](https://sre.google/sre-book/being-on-call/)):

- **At most two incidents in a 12-hour shift.** One incident takes about six hours in total, with cause, repair and report. Two of them fill the shift.
- **At most a quarter** of the working time on call.
- A single site needs **at least eight people**, with week-long shifts. Two sites need six each.

Many infrastructure teams have four. Then everyone has each fourth week, and holidays and illness make it every third. What helps, in this order:

1. **Fewer alerts at night** (section 2). This is free.
2. **A first line** that knows the runbooks and handles the simple half.
3. **Shared duty** with a neighbouring team, for a limited list of services.
4. **Honesty with the business.** 24 hours of duty for all 60 services, or for the five that matter? The answer belongs into the service level ([[sla-slo-kpi]]).

Pay for it, and give time off after a bad night. A tired administrator with full rights is a risk to production. In the EU, rules on working and rest times apply as well, so involve HR before you draw up the rota.

## 7. From 400 alerts to 20: four weeks

| Week | What | Result in the example |
|---|---|---|
| 1 | **Count.** Export the last 30 days, sort by kind | 400 a week; ten kinds make 80% |
| 2 | **The ten loudest.** Repair, change the limit, or delete | 400 → 110 |
| 3 | **Sort the rest** into night, ticket, dashboard | 110 → 35 that disturb somebody |
| 4 | Dependencies, maintenance windows, first runbooks | 35 → 20 |
| After | 15 minutes a week: every alert of the week, *was it useful?* | It stays there |

```text
index=alerts earliest=-30d
| stats count, dc(host) as hosts, sum(eval(if(action_taken="yes",1,0))) as useful by alert_name
| eval useful_pct = round(100 * useful / count)
| sort - count
```

Everybody is afraid of deleting. "What if we need this one?" A calm answer: "It rang 1,400 times last month, and nobody did anything. So today we have *no* alert there. We only have noise." Keep the data on the dashboard. You delete the bell and not the measurement.

What to report to management: **the share of alerts that led to an action**, and **how many incidents users reported before we knew**. The second is the real quality of a monitoring system. Everything else is decoration.

## Six interview questions

**1. You take over a team that ignores its alerts. What do you do first?**
I count, before I change anything. Then I repair the loudest ten with the people who are woken by them. In the first week they should sleep better. Trust comes back with quiet nights, and not with a new tool.

**2. Which metrics do you watch for a new service?**
First what the user feels: does it answer, how fast, how many errors. Then how much is used, and how full it is. And one test from outside that does what a user does. The rest I add when an incident has shown that it was missing.

**3. A manager wants to be alerted about everything. How do you answer?**
"You'd get 400 messages a week. I suggest one page every Monday, and a call within 15 minutes if customers are affected. If you miss something in the first month, we'll add it." Usually the wish behind it is not to be surprised, and that can be fulfilled.

**4. One tool for everything, or several?**
Several measuring tools are normal: network, Windows, applications. But there should be **one place where alerts arrive**, one rota, one history. Otherwise two teams search for the same fault in two systems.

**5. How do you monitor the monitoring?**
From outside. A second, tiny system expects a sign of life every five minutes, and rings if it's *missing*. It must not share power, network or sign-in with the first one. And once a quarter I cause an alert on purpose, and see whether a phone rings.

**6. What would you do with AI here?**
Group related alerts, summarise what happened, and find similar earlier incidents. There it saves time, and a mistake costs little. I wouldn't let it close alerts or restart systems alone until we have compared its proposals with the decisions of people for several months. And the base-rate problem of section 1 applies to it as well.

::: gap Interview the copy of me
- ✏️ How many alerts did my team get in a normal week, and how many were useful? What did I change?
- ✏️ The night I remember best: what rang, what was it really, and what did we improve afterwards?
- ✏️ PRTG, SCOM, SolarWinds, Splunk: which one did I trust most, and for what?
:::

::: remember Felt, fixable, now
Wake somebody only if a user **feels** it, a person can **fix** it, and it must be **now**.
:::

```flashcards
1,000 servers, checks every 5 minutes, 0.01% wrong: false alarms a day? | About 29.
Cheapest cure for false alarms? | Alert only after two failed checks in a row.
Better alert than "backup failed"? | "No good backup for 26 hours": it also notices a backup that never started.
Better alert than "disk above 90%"? | "Full in less than four days."
Google's limit of incidents per 12-hour shift? | Two.
Minimum size of a single-site on-call team according to Google? | Eight people.
First line of an alert? | What the user can't do, and since when.
Best quality measure of monitoring? | How many incidents users reported before we knew.
```

## References

- Beyer, B. et al. (2016), *Site Reliability Engineering*, ch. 11, *Being On-Call*: [sre.google](https://sre.google/sre-book/being-on-call/)
- Beyer, B. et al. (2016), *Site Reliability Engineering*, ch. 6, *Monitoring Distributed Systems*: [sre.google](https://sre.google/sre-book/monitoring-distributed-systems/)
- Beyer, B. et al. (2018), *The Site Reliability Workbook*, ch. 5, *Alerting on SLOs*: [sre.google](https://sre.google/workbook/alerting-on-slos/)
- Axelsson, S. (2000), *The Base-Rate Fallacy and the Difficulty of Intrusion Detection*, ACM TISSEC 3(3): [doi.org](https://doi.org/10.1145/357830.357849)
