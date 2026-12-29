---
title: Azure App Service for business applications
group: cloud
summary: Running business applications on App Service: what a plan really shares, how a slot swap works step by step, the port limit behind mysterious timeouts, zones, secrets, and a method for "the site is slow".
order: 2
tags: azure app service, paas, deployment slots, autoscale, managed identity, vnet integration, private endpoint, application insights, dotnet, azure devops
links: app-service-release, era-ai-platform, azure-architecture, sql-server, cross-tenant-migration, itil4-service-management, cross-tenant-runbook
---

*This page is the overview. A deep dive follows: [[app-service-release|a safe .NET release and a wrong swap]].*

The finance and procurement applications my team delivers use **Azure App Service**, **.NET**, **SQL Server**, **Entra ID** and **Azure DevOps** ([[era-ai-platform]]). For someone who built server platforms, App Service is a pleasure and a small loss of control. This page is about knowing what you still control.

## The plan is the server

An **App Service plan** is a set of machines you rent. The **apps** in it share those machines. Most surprises come from forgetting this:

- Ten apps in one plan share its processor and memory. One memory leak hurts ten.
- **Deployment slots run in the same plan.** A load test in staging takes capacity from production.
- You pay for the plan, not for the app. An empty plan costs the same as a busy one.

A common arrangement is one plan per *importance* and not per app: one for critical systems, one for small internal tools, one for test.

## What happens in a swap

```mermaid
sequenceDiagram
  participant S as Staging slot
  participant P as App Service
  participant L as Live traffic
  P->>S: Apply production's slot settings, restart
  P->>S: Send warm-up requests
  S-->>P: All instances answered
  P->>L: Exchange the routing
  Note over L: Users now reach the new version, already warm
  P->>S: Old version sits here: swap again to go back
```

Three details from [the documentation](https://learn.microsoft.com/azure/app-service/deploy-staging-slots) decide whether a swap is safe:

1. **By default any answer counts as warm, even an error 500.** Set `WEBSITE_SWAP_WARMUP_PING_PATH` to a real health page and `WEBSITE_SWAP_WARMUP_PING_STATUSES` to `200`, so a broken version stops the swap.
2. **Settings travel with the app unless marked as slot settings.** Forget to mark the database connection, and production will talk to the test database.
3. **The database doesn't swap.** Going back is instant only if the old code still works with the new schema. So *expand* first (add the column), release, and *contract* later (remove the old one in another release).

Slots need the Standard tier or higher.

## The mysterious timeout

The app is fast. The database is idle. At peak, calls to an external service fail at random. The cause is often **SNAT ports**. Each instance starts with only **128** outbound ports for connections to the same public address, and a closed one returns [after about four minutes](https://learn.microsoft.com/azure/app-service/troubleshoot-intermittent-outbound-connection-errors).

```text
A new connection per call, 2 calls a second
Ports in use after 4 minutes: 2 × 240 = 480   → far above 128
```

Two calls a second is enough. The cure is to **reuse connections**: in .NET, `IHttpClientFactory` rather than a new `HttpClient` for every call. For Azure services use private endpoints, which avoid the limit. For large outside traffic add a NAT gateway.

## Surviving a zone

Zone redundancy is available on **Premium v2 to v4** plans with **at least two instances**. Traffic moves away from a failed zone by itself. However, Azure doesn't guarantee new instances *during* the failure ([reliability guide](https://learn.microsoft.com/azure/reliability/reliability-app-service)). So the question is whether the remaining ones can carry the load. If the application needs three instances at month-end, spread over three zones, run **five**: losing one zone then takes at most two.

## Secrets and the network

```mermaid
flowchart LR
  U[Users] -->|Entra ID sign-in| W[Web firewall] --> A[App]
  A -->|managed identity| KV[Key Vault]
  A -->|managed identity,<br/>private endpoint| DB[(Database)]
  A -->|VNet integration| ON[Company network]
  A --> AI[Application Insights]
```

A **managed identity** is an account the app receives from Azure, with no password to store or to leak. Direction is what people mix up in the network part. **VNet integration is for traffic out** of the app. **A private endpoint is for traffic in.** An internal finance system usually needs both.

How such an application moves to another company's directory, hour by hour, is in [[cross-tenant-runbook]].

## "The site is slow": a method

1. **All pages or one?** Look at response time per operation in Application Insights, at the 95th percentile and not the average.
2. **Ours or theirs?** The dependency view separates our code from the database and external calls.
3. **Resource or wait?** High processor means code. Low processor with slow answers means *waiting*: locks, connection pools, ports.
4. **Since when?** Compare with the last release. If they match, swap back first and investigate afterwards.

```text
requests
| where timestamp > ago(1h)
| summarize count(), p95=percentile(duration, 95) by operation_Name
| top 10 by p95 desc
```

::: remember Slot, health, swap, and back
A release is safe when the **way back** is tested too, and the database is what usually blocks it.
:::

```flashcards
What do apps in the same plan share? | Processor, memory and instances, including their slots.
What counts as a successful warm-up by default? | Any HTTP response; restrict it to status 200 yourself.
Why might swapping back fail? | The database schema changed and the old code no longer fits.
SNAT ports per instance to begin with? | 128.
VNet integration or private endpoint for outbound traffic? | VNet integration; private endpoints are for inbound.
Tiers and minimum instances for zone redundancy? | Premium v2 to v4, two instances.
```

## References

- Microsoft, *Set up staging environments*: [learn.microsoft.com](https://learn.microsoft.com/azure/app-service/deploy-staging-slots)
- Microsoft, *Reliability in Azure App Service*: [learn.microsoft.com](https://learn.microsoft.com/azure/reliability/reliability-app-service)
- Microsoft, *Troubleshoot intermittent outbound connection errors*: [learn.microsoft.com](https://learn.microsoft.com/azure/app-service/troubleshoot-intermittent-outbound-connection-errors)
- Microsoft, *App Service in the Well-Architected Framework*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/service-guides/app-service-web-apps)
