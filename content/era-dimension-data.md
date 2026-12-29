---
title: Dimension Data (NTT): networks and monitoring
group: career
summary: My first job: Cisco support and Splunk and SolarWinds projects for banks and telecom companies, at the table where a need becomes a design and a design becomes a price.
order: 2
years: 2012–2014
tags: dimension data, ntt, cisco, splunk, solarwinds, consulting, banking, telco
links: career-journey, education-its, cisco-networking-aci, splunk-observability, era-infra-engineer
---

My career began at **Dimension Data Indonesia**, from October 2012 to January 2014. The company was a systems integrator, founded in South Africa, owned by Japan's **NTT** since 2010 and now part of **NTT DATA**. Its clients in my work were **banks and telecom companies**. For both, a stopped network is a stopped business.

## Two roles in sixteen months

**Associate Engineer (2012–2013).** I supported Cisco networks: daily cases, troubleshooting, and gathering requirements together with other teams.

**Associate Consultant, Performance Optimization (2013–2014).** I worked on Splunk and SolarWinds monitoring and dashboards. I analysed what clients needed, turned it into solution designs with engineering, and helped sales estimate the hours and technology cost.

```mermaid
flowchart LR
  C[Client:<br/>we are blind<br/>during incidents] <--> ME((Me)) <--> E[Engineering:<br/>what is possible]
  ME <--> S[Sales:<br/>what it costs]
```

That triangle is still my job. A client describes a pain, engineering describes a product, and sales needs a number. Someone has to make sure that all three describe the same thing.

## What network support teaches

Networks reward method. A user says "the application is slow", and the cause could be anywhere between a cable and a database. The habit that lasts is to **divide the path and test the middle**.

| Layer | First question | On a Cisco device |
|---|---|---|
| Physical | Link up, errors rising? | `show interfaces counters errors` |
| Switching | Right VLAN, is the address learned? | `show vlan brief`, `show mac address-table` |
| Routing | Is there a route, and a route **back**? | `show ip route 10.20.30.40` |
| Filtering | Is a rule matching it? | `show access-lists` |
| Above | Does the port answer? | `telnet 10.20.30.40 1521` from the client side |

The word *back* matters. Many "routing faults" are return-path faults, because people check only the direction in which they are looking. More in [[cisco-networking-aci]].

## How a monitoring proposal is built

*Typical practice, with invented numbers.*

A client wants the logs of 300 devices and 100 servers searchable for 90 days.

```text
Devices   300 × 50 MB a day   = 15 GB
Servers   100 × 400 MB a day  = 40 GB
Total                           55 GB a day, licence for about 70 with growth

Disk, single copy  55 × 0.5 × 90 = 2.5 TB
```

Then come the parts that decide whether the project succeeds: which **five questions** the dashboards must answer, who will maintain them, and how many days are needed to clean up device names and clocks. Hours for *installation* are easy to estimate. Hours for *agreement* are what first proposals forget. The storage arithmetic with clustering is in [[splunk-observability]].

::: remember Need, design, price
If you can't state the **need** in the client's words, the **design** in one drawing and the **price** with its assumptions, the proposal isn't ready.
:::

::: gap Interview the copy of me
- One concrete incident I solved for a bank or telco (link flapping, routing loop, wrong VLAN?).
- The biggest Splunk or SolarWinds project and what the dashboard showed.
:::

```flashcards
Fastest way to locate a network fault? | Divide the path and test the middle, layer by layer.
Which direction do people forget to check? | The return path.
What sets a Splunk ingest licence? | Volume indexed per day.
What do first proposals usually underestimate? | Time for agreement, clean-up and ownership rather than installation.
```

## References

- NTT DATA, *Dimension Data rebrands as NTT DATA*: [nttdata.com](https://www.nttdata.com/en-za/insights/blog/same-local-focus-greater-global-expertise-dimension-data-rebrands-as-ntt-data)
- Splunk Validated Architectures: [help.splunk.com](https://help.splunk.com/en/splunk-cloud-platform/splunk-validated-architectures/introduction-to-splunk-validated-architectures/about-splunk-validated-architectures)
- Cisco, *CCNA exam topics*: [cisco.com](https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccna.html)
