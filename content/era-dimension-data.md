---
title: Dimension Data (NTT): networks and monitoring
group: career
summary: My first job. Cisco network support and Splunk/SolarWinds monitoring projects for banks and telcos, between client, engineering and sales.
order: 2
years: 2012–2014
tags: dimension data, ntt, cisco, splunk, solarwinds, consulting, banking, telco
links: career-journey, education-its, cisco-networking-aci, splunk-observability, era-infra-engineer
---

**Dimension Data** was a global ICT systems integrator founded in South Africa; it was acquired by Japan's **NTT** in 2010 and is now part of **NTT DATA**. In Indonesia I worked for its local arm from **October 2012 to January 2014**.

## What I did

| Role | Period | Work |
|---|---|---|
| Associate Engineer | 2012–2013 | Operational support for **Cisco** networks at banking and telecom clients; daily troubleshooting; requirements gathering with cross-functional teams |
| Associate Consultant, Performance Optimization | 2013–2014 | Designed and delivered **Splunk** and **SolarWinds** monitoring and dashboards; sat between the client (needs), engineering (design) and sales (man-hour and cost estimates) |

```mermaid
flowchart LR
  C[Client<br/>needs & pain] <--> ME((Me<br/>Associate Consultant)) <--> E[Engineering<br/>solution design]
  ME <--> S[Sales<br/>man-days, licence, price]
```

That triangle is the seed of my later architect and procurement work: **translate a need into a design and then into a cost**.

## The technology, briefly

- **Cisco routing and switching**: VLANs, trunking, OSPF/EIGRP/BGP basics, ACLs. Backed by my **CCNA (2013)**. See [[cisco-networking-aci]].
- **SolarWinds NPM**: polls devices via SNMP (and flow data) for availability and interface utilisation, with alerting.
- **Splunk**: indexes machine data; forwarders → indexers → search heads; SPL searches; dashboards. See [[splunk-observability]].

### Typical practice: how a Splunk deployment is sized
*How practitioners usually do it, not a claim about a specific client.*
1. Estimate **daily ingest (GB/day)**; it drives the licence and the number of indexers.
2. Set **retention** per data type; it drives storage (hot/warm/cold buckets).
3. Estimate **search concurrency**; it drives search-head count.
4. Count sources; it drives forwarder deployment and the deployment server.
5. Turn the design into **man-days and licence cost** for the proposal.

::: remember Hook
**"Banks taught me that 'minimal downtime' is a number, not an adjective."** Use this to explain why I measure everything later on.
:::

::: gap Interview the copy of me
- One concrete incident I solved for a bank or telco (link flapping, routing loop, wrong VLAN?).
- The biggest Splunk or SolarWinds project and what the dashboard showed.
:::

```flashcards
Who owns Dimension Data today? | NTT. It became part of NTT Ltd and then NTT DATA.
What does SolarWinds NPM mainly use to collect data? | SNMP polling (plus flow data such as NetFlow) for availability and utilisation.
Splunk's three main tiers? | Forwarders (collect) → indexers (store, index) → search heads (query, dashboards).
What drives Splunk licence size? | Daily ingest volume (GB/day).
```

## References

- NTT DATA, *Same local focus, greater global expertise: Dimension Data rebrands as NTT DATA*: [nttdata.com](https://www.nttdata.com/en-za/insights/blog/same-local-focus-greater-global-expertise-dimension-data-rebrands-as-ntt-data)
- Splunk Validated Architectures: [help.splunk.com](https://help.splunk.com/en/splunk-cloud-platform/splunk-validated-architectures/introduction-to-splunk-validated-architectures/about-splunk-validated-architectures)
- Cisco CCNA exam topics: [cisco.com](https://www.cisco.com/site/us/en/learn/training-certifications/exams/ccna.html)
