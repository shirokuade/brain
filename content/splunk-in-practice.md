---
title: Monitoring deep dive 1: Splunk from the first log to a search you can trust
group: infra
summary: How a line of text becomes an answer. Collecting logs without losing them, eight settings that prevent wrong times and broken events, the retention trap where 90 days become six, fast and slow searches, and who may see what.
order: 13.05
tags: splunk, logs, syslog, sc4s, forwarder, hec, props.conf, timestamp, line breaking, index, retention, frozen bucket, maxtotaldatasizemb, spl, tstats, search performance, licence volume, siem, personal data
links: splunk-observability, alerting-on-call, observability-opentelemetry, project-nonerp-platform, era-dimension-data, ad-operations-security, cisco-networking-aci, linux-performance, capacity-planning
---

*Part 1 of the [[splunk-observability|monitoring chapter]]. Next: [[alerting-on-call|alerts and on-call work]].*

I delivered Splunk projects as a consultant at [[era-dimension-data|Dimension Data]], and later brought the infrastructure logs of two data centres into a real-time dashboard ([[project-nonerp-platform]]). This page describes how such a platform is **typically** built and kept healthy. The examples and numbers are invented.

A dashboard is the last ten percent. The first ninety are dull: did the line arrive, does it have the right time, and is it still there when somebody asks?

```mermaid
flowchart LR
  A[Collect] --> B[Cut into<br/>events] --> C[Read<br/>the time] --> D[Store] --> E[Search]
  A -.-> A1[Lost?]
  C -.-> C1[Wrong hour?]
  D -.-> D1[Deleted<br/>too early?]
```

## 1. Collecting without losing

**Servers** run a small program, the *universal forwarder*. It remembers how far it has read in each file. If the network fails, it waits and continues later, so nothing is lost.

**Network devices** can't do that. They send **syslog**, often over UDP, which means "send and forget". If the receiver restarts for two minutes, those two minutes are gone. And a switch tends to say its most important sentences just when the network has trouble.

Splunk's own [advice](https://help.splunk.com/en/splunk-enterprise/splunk-validated-architectures/getting-data-in-forwarding-and-preprocessing/syslog-data-collection) is clear:

- **Not directly to the indexers.** They are restarted more often than you think.
- **A receiver near the senders**, in each site. The longer the way, the more is lost with UDP.
- Use a real syslog service. Splunk offers **SC4S**, a ready container, for this purpose.

```mermaid
flowchart LR
  S1[Switches<br/>site 1] -->|syslog| R1[Receiver<br/>site 1]
  S2[Switches<br/>site 2] -->|syslog| R2[Receiver<br/>site 2]
  W[Servers] -->|forwarder| IX[(Indexers)]
  R1 -->|HTTPS| IX
  R2 -->|HTTPS| IX
```

**How would you notice a loss?** Let every site send one line per minute, for example from a scheduled job with a running number. Missing numbers show the loss, and how long it lasted. This costs nothing and answers the auditor's hardest question.

## 2. Eight settings, or: the event from next year

Splunk can guess where an event ends, and which time belongs to it. It guesses well, but not always, and it is slower than being told. Two typical accidents:

- A date `03/04/2026` is read as the 4th of March, although the server meant the 3rd of April. The event is stored in the wrong month, and **nobody finds it**, because everybody searches for today.
- An error message of 40 lines becomes 40 events. The search for "Exception" finds the first line, and the cause was in line 23.

So say it explicitly for every kind of source. Splunk's experts call these settings the *Great 8* ([Lantern](https://lantern.splunk.com/Splunk_Success_Framework/Reduce_Costs_-_A_Prescriptive_Splunk_Outcome/Reducing_your_infrastructure_footprint/Improving_data_onboarding_with_props.conf_configurations)):

```text
[invoice:app]
SHOULD_LINEMERGE = false
LINE_BREAKER = ([\r\n]+)\d{4}-\d{2}-\d{2}T        # a new event begins with a date
TIME_PREFIX = ^
TIME_FORMAT = %Y-%m-%dT%H:%M:%S.%3N%z              # with the time zone
MAX_TIMESTAMP_LOOKAHEAD = 30
TRUNCATE = 999999
EVENT_BREAKER_ENABLE = true                         # for the forwarder
EVENT_BREAKER = ([\r\n]+)\d{4}-\d{2}-\d{2}T
```

`%z` is the time zone. With offices in several zones, a missing one moves events by hours. The best repair is at the source: write UTC with an offset.

This search shows sources whose clock or setting is wrong. It compares the time *in* the event with the time of its *arrival*:

```text
index=* earliest=-1h
| eval delay = _indextime - _time
| stats median(delay) as median max(delay) as worst count by sourcetype, host
| where abs(median) > 300
```

One caution. Events that were placed in the future don't appear with `earliest=-1h` up to now. Look for those once a day with `earliest=+5m latest=+1y`.

## 3. The retention trap

The security policy says: *logs are kept for 90 days.* Somebody writes that into the configuration, and everybody is content.

```text
[network]
frozenTimePeriodInSecs = 7776000        # 90 days
```

But an index also has a maximum **size**, and its default is 500,000 MB. Data is thrown out when **either** limit is reached ([documentation](https://help.splunk.com/en/splunk-enterprise/administer/manage-indexers-and-indexer-clusters/10.2/back-up-and-archive-your-indexes/set-a-retirement-and-archiving-policy)). Take the cluster from the [[splunk-observability|overview]], which stores 230 GB a day on three indexers:

```text
230 GB ÷ 3 indexers  = 77 GB per indexer and day
500 GB ÷ 77 GB       = 6.5 days
```

If everything goes to one index, the "90 days" are in truth **six and a half**. No error appears. You find out when somebody asks about the attack of three weeks ago. For 90 days the limit must be about 7,000,000 MB on each indexer, and the disk must exist as well.

Two more details from the same page:

- "Thrown out" really means **deleted**, unless you configure an archive.
- A whole **bucket** goes at once, when its *newest* event is old enough. That's why some data lives longer than promised. For personal data with a legal end date, this matters too.

Don't believe the configuration. Ask the data:

```text
| tstats min(_time) as oldest where index=* by index
| eval days = round((now() - oldest) / 86400, 1)
| sort days
```

Put this on a dashboard for the auditors. It's the most honest line you can show them.

### How many indexes?

Not one, and not two hundred. Make a new one only when one of these answers differs: **How long is it kept? Who may see it? Is it very much, or very little?** The last point is about speed. A small source inside a very large index is like a letter in a warehouse.

## 4. Fast and slow searches

Splunk finds events by **time** and by **words**. Everything else happens afterwards, on what was found. This explains nearly all advice:

| Slow | Fast | Why |
|---|---|---|
| `error` | `index=network sourcetype=cisco:ios error` | Only the right warehouse |
| Last 30 days, "to be safe" | The hour of the incident | Whole buckets are skipped |
| `*timeout` | `timeout` | A star at the front makes the word list useless |
| `NOT status=200` | `status=500 OR status=503` | "Not" must look at everything |
| `… \| table * \| search host=a` | `host=a` at the very front | Filter before you calculate |
| `transaction` | `stats … by session_id` | `transaction` collects everything in one place |

The last line has a general reason. Commands that work on each event run on all indexers **at the same time**. Commands that need everything together (`sort`, `dedup`, `transaction`) run in one place. Splunk advises putting those [as late as possible](https://help.splunk.com/en/splunk-enterprise/search/search-manual/10.9/optimize-searches/write-better-searches).

`tstats` is the shortcut. It reads only the word lists and never opens the events. Counting events by server for a whole month takes seconds instead of many minutes:

```text
| tstats count where index=network by host, _time span=1h
```

Why does this matter to a manager? One dashboard with ten slow panels, open on five screens, refreshing every minute, starts **3,000 searches an hour** (10 × 5 × 60). Let the panels share one basic search, and refresh every five minutes. Then it's 60. The platform suddenly seems to have twice the hardware.

## 5. What does it cost?

Many contracts count the gigabytes that arrive per day. So the question "why do we collect this?" is a question about money. A usual distribution in a first review:

| Source | Share | Question |
|---|---|---|
| Firewall, permitted connections | 45% | Do we need every one, or a summary? |
| Windows security events | 25% | Which numbers does anybody search? |
| Application with debug switched on | 15% | **Who forgot it?** |
| All the rest | 15% | Fine |

```text
index=_internal source=*license_usage.log type=Usage earliest=-7d
| stats sum(b) as bytes by st
| eval gb_per_day = round(bytes / 7 / 1024 / 1024 / 1024, 1)
| sort - gb_per_day
```

The debug line is the classic. It was switched on for a problem in spring, and has cost as much as an engineer since then. But don't throw away logs only because nobody searched them last month. Ask first whether you'd miss them in an attack.

## 6. Who may see it?

Logs contain more about people than most databases: who came at what time, who opened which page, who mistyped their password. (Sometimes the password itself, typed into the field for the name.) In Europe these are personal data. So:

- Separate indexes and roles, for example for the web proxy and for badges.
- Remove at the source what nobody needs, such as card numbers or tokens.
- Write down the purpose. "Security" doesn't cover "how long does Anna work?".
- The administrators of the platform are logged too, in a place that they can't change.

Works councils and unions in several European countries want to be asked before such a system starts. It's wise to talk to them before the purchase.

::: story A first hour with unknown logs (typical)
**1.** Which sources exist, and how much? `| tstats count where index=* by index, sourcetype`. **2.** Which are silent? The silence alert of the overview. **3.** Whose clock is wrong? The delay search. **4.** How far back does it go? The age search. After these four you know more about the platform than most of its owners do.
:::

::: gap Interview the copy of me
- ✏️ My first Splunk customer: what did they want to see, and what did we find in the data that nobody expected?
- ✏️ In the two data centres: which log source was hardest to connect, and why?
- ✏️ Which incident did the real-time dashboard show before a user called?
:::

::: remember Arrived, right time, still there
Three questions before every beautiful dashboard: has it **arrived**, does it have the **right time**, and is it **still there** after 90 days?
:::

```flashcards
Why should syslog not go directly to the indexers? | They restart, and UDP messages sent meanwhile are lost.
How do you prove that no logs were lost? | A regular message with a running number from every site.
Two limits that end the life of data in an index? | Age and size, whichever comes first.
Default maximum size of an index? | 500,000 MB per indexer.
What happens to frozen data by default? | It is deleted.
Why is a star at the front of a word slow? | The word list can't be used, so everything is read.
What does tstats read? | Only the index files, never the raw events.
When does a new index make sense? | Different retention, different access, or a very different volume.
```

## References

- Splunk, *Set a retirement and archiving policy*: [help.splunk.com](https://help.splunk.com/en/splunk-enterprise/administer/manage-indexers-and-indexer-clusters/10.2/back-up-and-archive-your-indexes/set-a-retirement-and-archiving-policy)
- Splunk Validated Architectures, *Syslog data collection*: [help.splunk.com](https://help.splunk.com/en/splunk-enterprise/splunk-validated-architectures/getting-data-in-forwarding-and-preprocessing/syslog-data-collection)
- Splunk Lantern, *Improving data onboarding with props.conf*: [lantern.splunk.com](https://lantern.splunk.com/Splunk_Success_Framework/Reduce_Costs_-_A_Prescriptive_Splunk_Outcome/Reducing_your_infrastructure_footprint/Improving_data_onboarding_with_props.conf_configurations)
- Splunk, *Write better searches*: [help.splunk.com](https://help.splunk.com/en/splunk-enterprise/search/search-manual/10.9/optimize-searches/write-better-searches)
