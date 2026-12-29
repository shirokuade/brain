---
title: Cross-tenant Azure migration
group: cloud
summary: Moving a multi-tenant document-generation platform (51 resources) from one Entra tenant to another: why it's hard, the layer-by-layer plan, and cutover.
order: 3
tags: azure, cross-tenant, tenant migration, entra id, subscription transfer, managed identity, key vault, dns, cutover, backup, dr
links: era-ai-platform, azure-architecture, azure-app-service, data-center-migration-playbook, bcp-dr-fundamentals
---

I **designed a cross-tenant Azure migration** for a multi-tenant document-generation platform: about **51 resources** across network, compute, data, storage, application and edge layers, including storage, backup/DR, downtime planning and post-cutover validation ([[era-ai-platform]]).

## Why moving between tenants is hard

A subscription can be **transferred** to another Entra tenant, but everything bound to the *old identity directory* breaks or is removed:

| Breaks on transfer | Why |
|---|---|
| **RBAC role assignments** | They reference principals in the old tenant; they are deleted |
| **Managed identities** | System-assigned must be re-enabled; user-assigned must be recreated |
| **Key Vault** | Tenant ID and access policies are tied to the old tenant; must be updated |
| **Entra app registrations, SSO** | Live in the tenant, not the subscription; must be recreated |
| **Some resources** (e.g. AKS identities, certain SQL Entra admins) | Need reconfiguration or redeployment |

Microsoft documents this list; it is the starting checklist for any plan.

## Two strategies

```mermaid
flowchart TB
  S{Strategy} --> A[Transfer the subscription<br/>keeps resources, re-bind identity]
  S --> B[Rebuild in target tenant<br/>IaC + data migration]
  A --> A1[Faster, fewer data moves<br/>but everything identity-related must be fixed]
  B --> B1[Clean, repeatable, testable<br/>but data copy + DNS cutover]
```

## The layer-by-layer plan (how I'd explain it)

```mermaid
flowchart LR
  N[Network<br/>VNets, DNS, certs] --> C[Compute<br/>App Service, functions]
  C --> D[Data<br/>SQL, backups]
  D --> ST[Storage<br/>blobs, keys]
  ST --> AP[App config<br/>identities, Key Vault, app regs]
  AP --> E[Edge<br/>Front Door, custom domains]
  E --> V[Validate<br/>smoke tests, tenants, rollback window]
```

1. **Inventory and dependency map** of all resources and identities.
2. **Target landing zone** prepared first (policy, networking, RBAC) in the new tenant.
3. **Data** copied with a final delta sync inside the downtime window; backups verified in the target.
4. **Identities and secrets** recreated (managed identities, Key Vault access, app registrations).
5. **DNS and custom domains** moved last; low TTLs set days in advance.
6. **Validation** per customer tenant of the platform, with a defined rollback window.

::: remember Cross-tenant rule
**Subscriptions move, identities don't.** Plan the identity layer first.
:::

::: gap Interview the copy of me
- Which strategy did I choose, and why?
- Planned vs actual downtime, and what surprised us?
:::

```flashcards
What happens to RBAC assignments on subscription transfer to a new tenant? | They are removed.
Why lower DNS TTLs days before cutover? | So clients pick up the new address quickly at cutover.
Main thing to recreate after a tenant move? | Identity: managed identities, Key Vault access, app registrations.
```

## References

- Microsoft Learn, *Transfer an Azure subscription to a different Microsoft Entra directory*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/role-based-access-control/transfer-subscription)
