---
title: Cross-tenant Azure migration
group: cloud
summary: Moving an Azure platform from one Entra tenant to another: what is deleted the moment a subscription moves, what cannot move at all, a trap that can lock data forever, and how to choose between transferring and rebuilding.
order: 3
tags: azure, cross-tenant, tenant migration, entra id, subscription transfer, managed identity, key vault, dns, cutover, backup, dr
links: cross-tenant-runbook, era-ai-platform, azure-architecture, azure-app-service, data-center-migration-playbook, bcp-dr-fundamentals
---

*This page is the overview. A deep dive follows: [[cross-tenant-runbook|the runbook, step by step]].*

I **designed a cross-tenant Azure migration** for a multi-tenant document-generation platform of **51 resources**: network, compute, data, storage, application and edge, with backup and recovery, downtime planning and validation after the cutover ([[era-ai-platform]]). The facts below come from Microsoft's documentation. The reasoning is general.

## Two things called "tenant"

An **Entra tenant** is the directory: users, groups, applications. A **subscription** is a container for resources, and it *trusts* one directory. The platform here also has customers, which software people call tenants too. In a meeting, say "directory" for the first and "customer" for the last. It saves an hour.

You can point a subscription to another directory. It takes minutes, and that is the danger. The resources stay. **Everything that said who may touch them is gone.**

## What happens at the moment of transfer

From [Microsoft's list](https://learn.microsoft.com/en-us/azure/role-based-access-control/transfer-subscription):

| Resource | Effect | Repair |
|---|---|---|
| **Role assignments, custom roles** | **Permanently deleted** | Export before, map people, create again |
| **System-assigned managed identity** | Broken | Switch off and on, assign roles again |
| **User-assigned managed identity** | Broken | Delete, create, attach, assign |
| **Key Vault** | Still bound to the old directory | Change its tenant ID, replace access policies |
| **Storage, Data Lake** | Access lists lost | Create again |
| **Policies** | Not moved | Export, import, assign |

And some things **can't be transferred at all**:

- Azure SQL databases **while Entra authentication is enabled**. The same applies to MySQL and PostgreSQL flexible servers.
- AKS clusters, Azure Databricks workspaces and Entra Domain Services.

::: remember The trap
If storage or a database is **encrypted with your own key**, and the Key Vault that holds it moves in the same transfer, Microsoft warns that the result can be **unrecoverable**. Return to platform-managed keys first, or use another vault.
:::

## Transfer or rebuild?

```mermaid
flowchart TB
  A{Anything on the<br/>cannot-transfer list?} -->|yes, much| R[Rebuild in the<br/>new directory]
  A -->|no or little| B{Is it described<br/>as code?}
  B -->|yes| R
  B -->|no| C{Can customers accept<br/>one risky evening?}
  C -->|yes| T[Transfer the<br/>subscription]
  C -->|no| R
```

| | Transfer | Rebuild |
|---|---|---|
| Data | Stays where it is | Must be copied |
| Names and addresses | Mostly kept | New; names must be unique worldwide |
| Practice beforehand | Hard: the move happens once | Easy: build it as often as you like |
| Going back | Transfer again, and repair again | Point the names to the old one |
| Afterwards | Old habits move along | Clean, and documented by the code |

With around 50 resources, rebuilding is usually attractive. That number is small enough to describe in Bicep or Terraform, and the result can be tested for weeks with no effect on customers. With 5,000 resources the balance changes.

## A plan that keeps a way back

```mermaid
flowchart LR
  I[Inventory<br/>and identities] --> Z[Prepare the new<br/>landing zone] --> B[Build<br/>from code] --> C[Copy data<br/>early] --> P[Pilot<br/>one customer] --> D[Final copy,<br/>change names] --> V[Validate<br/>each customer]
```

1. **List identities before resources.** For each connection, ask who signs in, how, and in which directory. A table of 51 resources hides perhaps 80 such relations.
2. **App registrations** are created anew, so they get new client IDs and secrets. Customers who gave consent to the old one must consent again, and *they* need notice weeks ahead.
3. **Copy blobs early, then only the changes.** `azcopy sync` with short-lived signatures works between directories.
4. **Databases:** a copy across directories needs SQL logins, not Entra accounts, or an export for small ones. Measure the time with production-sized data.
5. **Names last.** Custom domains and certificates are validated in the new environment beforehand, and then the record changes.
6. **Backups don't follow.** Old recovery points stay in the old vault. Keep that subscription until their retention has ended, and make sure that the new one has a *tested* restore on day one.

## Validate per customer, not per server

A green dashboard says that the platform runs. It doesn't say that customer 7 can sign in and generate a document with *their* template and logo. Write one short test per customer: sign in, create, download, compare. Automate it, run it before and after, and keep the old environment ready until every line is green.

::: gap Interview the copy of me
- Which strategy did I choose, and why?
- Planned vs actual downtime, and what surprised us?
:::

```flashcards
What is deleted permanently when a subscription changes directory? | Role assignments and custom roles.
What blocks the transfer of an Azure SQL database? | Entra authentication being enabled.
Which transfer can make data unrecoverable? | Encryption with a customer key whose vault moves too.
Main advantage of rebuilding? | It can be practised and tested before anyone is affected.
What must customers do again after a new app registration? | Give consent.
Do backups move with the platform? | No. Keep the old vault until retention ends.
```

## References

- Microsoft, *Transfer an Azure subscription to a different Microsoft Entra directory*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/role-based-access-control/transfer-subscription)
- Microsoft, *Copy an Azure SQL database to a different subscription and tenant*: [techcommunity.microsoft.com](https://techcommunity.microsoft.com/t5/azure-database-support-blog/how-to-copy-azure-sql-database-to-a-different-subscription-and/ba-p/3965985)
- Microsoft, *Copy blobs between storage accounts with AzCopy*: [learn.microsoft.com](https://learn.microsoft.com/azure/storage/common/storage-use-azcopy-blobs-copy)
