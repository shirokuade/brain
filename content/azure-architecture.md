---
title: Azure architecture (AZ-305 level)
group: cloud
summary: Azure for someone who built data centres: what translates and what misleads, landing zones, zones and regions with real availability arithmetic, network paths, identity first, and design questions of the kind AZ-305 asks.
order: 1
tags: azure, az-305, az-104, landing zone, entra id, well-architected, caf, hub and spoke, private endpoint, bicep, terraform
links: azure-network-deep-dive, azure-identity-governance, azure-recovery, azure-cost-design-questions, era-ai-platform, azure-app-service, cross-tenant-migration, windows-server-ad, certifications, enterprise-architecture, kubernetes, object-storage-s3
---

*This page is the overview. Four deep dives follow: [[azure-network-deep-dive|the network]], [[azure-identity-governance|identity and rules]], [[azure-recovery|recovery and backup]], and [[azure-cost-design-questions|cost and design questions]].*

I hold **Azure Solutions Architect Expert (AZ-305)** and **Azure Administrator Associate (AZ-104)**, both earned in 2026, and I design Azure hosting for business applications ([[era-ai-platform]]).

Azure is easier to learn after data centres, and there is one trap: the familiar words mean slightly different things.

## A dictionary, with warnings

| In my data centre | In Azure | Careful |
|---|---|---|
| Two data centres | Availability zones | Zones are close together. They protect from a building fire, not from a regional fault |
| VLAN | Subnet in a virtual network | Subnets in the same network can talk by default |
| Firewall rule | Network security group | Applied at subnet or card; no central view unless you build one |
| Active Directory | Entra ID | Not the same product: no group policies, no computer tree |
| NetBackup | Azure Backup | Deleted resources may take their short-term backups with them; read the retention rules |
| Buying a server | An API call | The budget owner finds out next month |

## Landing zones: rules before applications

```mermaid
flowchart TB
  T[Entra ID] --> MG[Management groups<br/>rules are inherited]
  MG --> P[Platform<br/>network, identity, logs]
  MG --> A[Applications]
  A --> S1[Finance<br/>production]
  A --> S2[Finance<br/>test]
  P --> HUB[Hub network<br/>firewall, DNS,<br/>link to office]
  HUB <--> S1
  HUB <--> S2
```

A **landing zone** is the prepared ground an application is placed on: network, rules, logging and access already exist. The unit is the **subscription**, one for each application and environment, because cost, access and limits are all cut along that line.

Rules live in **Azure Policy**, and the strong ones *deny*: no public address on a database, only European regions, no resource without a cost owner. A rule in a document is a wish. A rule in Policy is a property of the platform.

## Availability with real numbers

Each service has an SLA, and a request needs **all** of them:

```text
Front Door 99.99% × App Service 99.95% × SQL Database 99.99%
= 99.93%  →  about 30 minutes a month
```

Zones raise the individual figures. A second **region** protects from what zones can't, and roughly doubles the cost. It also adds the difficult part: data copied between distant regions is always a little behind. So choose from the business side:

| May be down for | Design |
|---|---|
| A day | One region, zones, backups copied elsewhere |
| A few hours | The same, plus everything as code and a practised rebuild |
| Minutes | Second region running small, database replicated |
| Never noticed | Active in both; the application must be *written* for it |

**Don't assume that your region has a partner.** Older material teaches "paired regions" as the standard answer. Many newer regions have [no pair](https://learn.microsoft.com/azure/reliability/regions-paired), Indonesia Central, Italy North and Poland Central among them. Sweden Central is paired with Sweden South, which has restricted access. Where there is no pair, geo-redundant storage may not be offered, and you choose the second region and the replication yourself.

## Network: which door?

| Need | Use |
|---|---|
| An app reaches a database privately | Private endpoint, **and** its private DNS zone |
| Public web traffic | Front Door or Application Gateway, with a web firewall |
| Office to Azure | VPN to begin with; ExpressRoute for steady, large traffic |
| Many networks | Hub and spoke, or Virtual WAN when there are many sites |

Private endpoints fail in one typical way. The endpoint exists, but the name still resolves to the public address. When "it works from the portal but not from the app", ask for the DNS answer first: `nslookup mydb.database.windows.net` must return a private address.

## Identity is the real perimeter

- **People:** Entra groups, never individual assignments. Administrator roles activated for an hour through Privileged Identity Management.
- **Applications:** managed identities. If there is a password in a configuration file, the design isn't finished ([[azure-app-service]]).
- **Emergency:** two break-glass accounts outside the normal sign-in rules, each with a hardware key, because Microsoft's mandatory MFA applies to them too. Monitored, and tested twice a year.

## Five pillars, one honest question each

The Well-Architected Framework has **cost, reliability, operational excellence, performance and security**. The pillars conflict, and that is the point. A second region improves reliability and hurts cost. A strict network improves security and slows operations. A review is good when somebody can say **what we gave up, and why**.

## Think like the exam

*A finance application needs at most 15 minutes of data loss and one hour of recovery if a region fails. The team is small.* Which database design?

Not backups alone: restoring in another region can take longer than an hour. Not an active-active design either, which a small team can't run. **A failover group** for Azure SQL fits. Replication is asynchronous with seconds of delay, there is one name for the application, and the switch itself typically takes less than a minute. The words "small team" were the decisive hint. The exam, like real life, hides the answer in the constraints.

::: remember CROPS
**Cost, Reliability, Operations, Performance, Security.** Always name what you traded.
:::

```flashcards
Do availability zones protect from a regional failure? | No, only from the loss of a building or zone.
99.99% × 99.95% × 99.99%? | About 99.93%, or 30 minutes a month.
Does every Azure region have a pair? | No. Many newer ones, such as Indonesia Central, don't.
Unit of cost, access and limits in a landing zone? | The subscription.
Private endpoint exists but the app fails: first check? | Whether the name resolves to the private address.
Azure SQL design for 15 min data loss and 1 h recovery across regions? | A failover group.
```

## References

- Microsoft, *Azure Well-Architected Framework*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/)
- Microsoft, *What is an Azure landing zone?*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/)
- Microsoft, *Azure region pairs and nonpaired regions*: [learn.microsoft.com](https://learn.microsoft.com/azure/reliability/regions-paired)
- Microsoft, *AZ-305 study guide*: [learn.microsoft.com](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305)
