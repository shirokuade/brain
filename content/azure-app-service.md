---
title: Azure App Service for business applications
group: cloud
summary: Plans, slots, scaling, managed identity, private networking and Application Insights. How finance and procurement apps run reliably on PaaS.
order: 2
tags: azure app service, paas, deployment slots, autoscale, managed identity, vnet integration, private endpoint, application insights, dotnet, azure devops
links: era-ai-platform, azure-architecture, sql-server, cross-tenant-migration, itil4-service-management
---

My team's finance and procurement applications run on **Azure App Service** with **.NET**, **SQL Server**, **Entra ID** and **Azure DevOps** pipelines ([[era-ai-platform]]).

## Key concepts

| Concept | Meaning | Why I care |
|---|---|---|
| **App Service Plan** | The compute: tier, instance size, instance count, shared by its apps | Cost and noisy-neighbour boundary |
| **Scale up / scale out** | Bigger instance vs more instances (manual or autoscale rules) | Match load patterns (month-end close!) |
| **Deployment slots** | Staging slot, then **swap** to production | Near-zero-downtime release, instant rollback |
| **Managed identity** | The app gets an Entra identity to reach Key Vault, SQL, Storage | No secrets in config |
| **VNet integration** | Outbound access to private resources | Reach on-prem or private DBs |
| **Private endpoint** | Private inbound access | App not exposed to the internet |
| **Health check** | Removes unhealthy instances from rotation | Self-healing |
| **Application Insights** | APM: requests, dependencies, exceptions, availability tests | Find slow SQL calls fast |
| **Zone redundancy** | Instances spread across availability zones (Premium v3+) | Survive a DC failure |

```mermaid
flowchart LR
  DEV[Azure DevOps pipeline] -->|deploy| STG[Staging slot<br/>warm-up + smoke tests]
  STG -->|swap| PRD[Production slot]
  U[Users via Entra ID SSO] --> FD[Front Door / App Gateway + WAF] --> PRD
  PRD -- managed identity --> KV[Key Vault]
  PRD -- private endpoint --> SQL[(Azure SQL / SQL Server)]
  PRD --> AI[Application Insights]
```

::: remember Release safely in three words
**Slot, smoke, swap.** And if it goes wrong: **swap back**.
:::

## Reliability checklist (typical practice)

At least 2–3 instances across zones; health checks; autoscale on CPU/memory/queue length; slots for deployment; App Insights alerts on failure rate and latency; database HA and backups with tested restore; runbooks for common incidents.

```flashcards
How do deployment slots enable rollback? | Swap back: the previous version is still in the other slot.
How should an app get secrets? | Managed identity to Key Vault; no secrets in app settings.
VNet integration vs private endpoint? | VNet integration = outbound to private network. Private endpoint = private inbound.
Which tier family supports zone redundancy? | Premium v3 and above (and Isolated v2).
```

## References

- Azure App Service documentation: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/app-service/)
- Azure Well-Architected service guide for App Service: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/service-guides/app-service-web-apps)
