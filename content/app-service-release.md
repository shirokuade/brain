---
title: Azure App Service deep dive: a safe .NET release, a wrong swap, and the bill
group: cloud
summary: One small change to a finance application, from the pull request to production. A pipeline without passwords, a database change that old and new code both survive, a slot swap that sent invoices to the test database, health checks, connection limits, and seven interview questions.
order: 2.2
tags: azure app service, .net, azure devops, azure pipelines, deployment slots, slot swap, ef core migrations, managed identity, workload identity federation, health check, connection pool, scaling, interview questions
links: azure-app-service, software-delivery-flow, software-team-lead, sql-server, sql-server-internals, azure-identity-governance, azure-cost-design-questions, observability-opentelemetry, sre-failing-safely, itil-incident-problem-change, terraform-in-practice
---

*A deep dive that continues [[azure-app-service|Azure App Service]].*

I led a team that delivered finance and procurement applications with .NET, Azure DevOps, App Service, SQL Server and Entra ID. This page describes how a release on that kind of platform should run. The incident and the figures are invented, and the technical rules come from Microsoft's documentation.

The change: an invoice gets a new field, "cost centre". One column, one input box. What can go wrong?

## 1. The path of a release

```mermaid
flowchart TB
  A[Pull request<br/>review and tests] --> B[Build once<br/>one zip file]
  B --> C[Database change<br/>only additions]
  C --> D[Deploy to the slot staging]
  D --> E[Check staging<br/>with real settings]
  E --> F{Approval}
  F -->|yes| G[Swap]
  G --> H[Watch for 30 minutes<br/>swap back if needed]
```

**Build once.** The file that was tested is the file that goes to production. If you build again for production, you deploy something that nobody has tested.

The core of the pipeline, following [Microsoft's example](https://learn.microsoft.com/en-us/azure/app-service/deploy-azure-pipelines):

```yaml
- task: AzureWebApp@1
  inputs:
    azureSubscription: 'sc-invoices-prod'
    appType: webAppLinux
    appName: 'invoices'
    deployToSlotOrASE: true
    resourceGroupName: 'rg-invoices'
    slotName: staging
    package: '$(Pipeline.Workspace)/drop/*.zip'

# in a later stage, after the approval:
- task: AzureAppServiceManage@0
  inputs:
    azureSubscription: 'sc-invoices-prod'
    WebAppName: 'invoices'
    ResourceGroupName: 'rg-invoices'
    SourceSlot: staging
    SwapWithProduction: true
```

If `slotName` is missing, the first task deploys to **production**. This is a good line to look for in a review.

### Who may do this?

The pipeline needs rights in Azure. The old way was a password that lay in Azure DevOps and expired on a Sunday. Microsoft recommends [workload identity federation](https://learn.microsoft.com/en-us/azure/devops/pipelines/library/connect-to-azure?view=azure-devops): Azure trusts the identity of the pipeline, and there's no stored secret. Older connections can usually be converted.

Three limits belong to it:

- The connection may only reach the resource group of this application, and not the whole subscription.
- Only the main branch may use it.
- The approval is attached to the *connection* or the *environment*, not written into the pipeline file. Otherwise whoever changes the file can remove the approval.

## 2. The database is the hard part

Code can be swapped back within a minute. A deleted column can't. And during a swap, old and new code run for a while against the **same** database. So the database must suit both.

The method is called *expand and contract*:

| Release | Database | Code | Can you go back? |
|---|---|---|---|
| 1 | Add `CostCentre`, **may be empty** | Writes it if it's there | Yes, old code ignores the column |
| 2 | Fill in old rows, in small portions | Reads it, requires it on screen | Yes |
| 3 | Make it mandatory | Unchanged | Only with a database change |

Three releases for one field sounds slow. But each one is boring, and none needs a night shift. Renaming a column works the same way: add the new one, write to both, move the readers, and remove the old one weeks later.

### How the change gets there

It's tempting to let the application update the database when it starts. [Microsoft's EF Core guidance](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying) prefers a separate step for production, for good reasons: the application would need the right to change tables permanently, nobody sees the SQL beforehand, and going back is harder. Two ways are suggested:

```bash
# a script that a person can read, and that skips what is already applied
dotnet ef migrations script --idempotent --output migrations.sql

# or one executable file for the pipeline
dotnet ef migrations bundle --self-contained --target-runtime linux-x64 --output efbundle
```

Use the script if a database administrator reviews changes, and the bundle if the pipeline does everything. In both cases, use a **separate identity** that may change tables. The application itself only reads and writes rows.

And look at the SQL. A harmless-looking change can rebuild a table with 40 million rows and block it for the time ([[sql-server-internals]]).

The same method for *renaming* a column, together with the way of working around it, is in [[software-delivery-flow]].

## 3. The case: invoices disappear

*Tuesday, 14:05.* Swap completed, all lights green. *14:20:* Finance calls. New invoices can be saved, but nobody finds them afterwards. Old invoices are missing too.

**First action, 14:24: swap back.** No investigation. Swapping the same two slots again restores the state before, and that is exactly what [Microsoft describes](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots) for this situation. *14:26:* the old invoices are visible again. The analysis starts now, without pressure.

**What was it?** Staging had its own connection string that pointed to the test database. App settings and connection strings **move with the code** in a swap, unless they're marked as *deployment slot setting*. This one wasn't marked. For 21 minutes, production wrote into the test database.

**The repair.** 41 invoices are in the test database. The team exports them, compares them with production and enters them with finance. Nobody writes them in by script without a check, because invoice numbers may have been given twice.

**What changes:**

- The setting is marked as belonging to the slot. The infrastructure code sets this, so that nobody has to remember it.
- After the swap, the pipeline calls a page that returns the *name of the database*. If it isn't the production one, the pipeline swaps back.
- The test database accepts only the identity of the staging slot.

The last point would have been enough on its own: the application would have failed loudly before the swap was completed, instead of writing quietly to the wrong place.

### What moves and what stays

| Moves with the code | Stays with the slot |
|---|---|
| App settings and connection strings, unless marked | Those marked as slot settings |
| Framework version, 32 or 64 bits | **Managed identity** |
| Mounted storage, path mappings | Custom domains and certificates |
| WebJobs content | Scaling, IP restrictions, Always On |
| | Virtual network integration |

The managed identity stays. That has two consequences. Staging needs its own rights on the database, or its test fails. And a test in staging doesn't prove that the *production* identity has the rights that the new version needs. Check this separately before the swap.

::: remember Settings move, identities stay
In a swap, the **code and its unmarked settings** move. **Names, networks and identities** stay. If a setting points to an environment, mark it.
:::

### Or let a few people go first

A slot can receive a share of the traffic, for example 5%. Users are chosen at random and stay with the slot for up to an hour through a cookie. That's useful for changes in behaviour or speed. It isn't suitable if both versions can't work with the same data.

## 4. When an instance is ill

App Service can check each instance itself. According to the [documentation](https://learn.microsoft.com/en-us/azure/app-service/monitor-instances-health-check):

- It requests a path that you choose **once a minute** on each instance.
- After **10 failures** in a row, the instance gets no more traffic. You can lower this to 2.
- After one hour, an ill instance is replaced, at most one an hour and three a day for each plan.
- By default, at most half of the instances are taken out. With only one instance, it stays in traffic, because otherwise nobody would answer.

So with the default settings, a broken instance receives requests for about ten minutes. With two instances, that's every second request. Three failures are often a better value, and one instance is no protection at all.

**What should the page check?** Here lies a trap. If it checks the database and the database has a short problem, *all* instances report themselves ill. A useful division:

| Page | Checks | Used by |
|---|---|---|
| `/health/live` | The process answers and can work | App Service |
| `/health/ready` | Database, sign-in, storage | Monitoring and the pipeline |

The path mustn't answer with a redirect, because the check doesn't follow it and counts it as a failure. A classic: the page redirects to the sign-in, and every instance counts as ill.

### Restarts are normal

Microsoft updates the platform underneath, and your application moves to another machine, one instance after another. You [can't prevent it](https://learn.microsoft.com/en-us/azure/app-service/routine-maintenance-downtime), only make it harmless: several instances, a fast start, a warm-up path, and nothing important in local memory or on the local disk. If a session gets lost at each restart, the problem was there all along. The restart only shows it.

## 5. How many instances?

Measure instead of guessing. In a load test, one instance handles 75 requests per second at 60% CPU. At month end, 180 are expected:

```text
180 ÷ 75 = 2.4   →  3 instances for the load
              + 1   →  one may fail or be updated
              = 4 instances
```

Before scaling to ten, look at the database. In .NET, each process keeps a pool of connections to SQL Server, by default **up to 100**. Ten instances can therefore open 1,000. If the database is the bottleneck, more instances only push harder on it. Then the page gets *slower* when you scale out.

| Signal | Cause | Does scaling help? |
|---|---|---|
| CPU high on all instances | Work in the code | Yes |
| CPU low, answers slow | Waiting for the database or another service | **No** |
| "Timeout expired… obtaining a connection from the pool" | Connections aren't returned, or queries take too long | **No.** Look at queries and at missing `using` |
| Memory rises for days, then a restart | A leak | Only hides it |

### The bill

You pay for the plan, meaning for its machines, and not for the applications on it. So the usual savings are: put small applications together on one plan, switch to fewer instances at night, and reserve the basic load for one or three years. Slots run on the **same** machines as production. That makes them free, and it also means that a load test in staging slows down production.

## 6. The version clock

Support for **.NET 8 and .NET 9 ended on 10 November 2026**. The applications continue to run, but [without security updates](https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/). .NET 10 is supported until November 2028.

For a service owner this is a calendar entry, not a surprise. Long-term versions get three years. So plan an upgrade every two years, as a small, normal release: change the version, run the tests, use the slot, swap. An application that nobody has released for two years is the difficult one. There, the first task is to make the pipeline work again.

## 7. Interview questions

**"How do you release without an outage?"**
"I build once, deploy to a staging slot, check it there with real settings, and swap. The database change goes first and only adds things, so old and new code both work. If something is wrong, I swap back first and look for the cause afterwards."

**"Is swapping back always possible?"**
"For the code, yes. For the data, only if the database change was compatible. That's why I never delete a column in the same release that stops using it."

**"What typically goes wrong with slots?"**
"A setting that points to an environment isn't marked as a slot setting. Then production uses the test database after the swap. I set the mark in the infrastructure code and let the pipeline check the database name."

**"Should the application migrate its database at start?"**
"In development, gladly. In production I prefer a separate step with its own identity, so that someone can read the SQL and the application doesn't need the right to change tables."

**"The application is slow. Do you scale out?"**
"First I look at whether the CPU is busy or waiting. If it's waiting for the database, more instances make it worse. Then I look at the slowest queries and the connection pool."

**"How do you secure the pipeline?"**
"No stored password, with federation instead. The connection reaches only one resource group and only from the main branch. The approval lies outside the pipeline file, and nobody approves their own change."

**"When would you not use App Service?"**
"If the application needs its own drivers or special access to the operating system, or if many small services have to be operated together. Then I'd compare virtual machines and Kubernetes. For a normal web application with a database, App Service leaves the team more time for the application."

::: gap Interview the copy of me
- ✏️ How many applications did the team deliver, and how often did we release?
- ✏️ Did we use slots, or how did we go back after a bad release?
- ✏️ Who reviewed database changes?
- ✏️ Which release went wrong, and what did we change afterwards?
:::

```flashcards
Why build only once? | So that exactly the tested file goes to production.
What does expand and contract mean? | First add to the database, then change the code, and remove the old part in a later release.
What do you do first after a bad swap? | Swap the same two slots again. Analyse afterwards.
Which settings move in a swap? | App settings and connection strings that are not marked as slot settings.
Does a managed identity move in a swap? | No, it stays with the slot.
Health check with default settings: how long can a broken instance get traffic? | About ten minutes, 10 failures at one check a minute.
Ten instances with the default pool: how many SQL connections are possible? | Up to 1,000.
When did support for .NET 8 and 9 end? | 10 November 2026. .NET 10 is supported until November 2028.
```

## References

- Microsoft, *Configure CI/CD with Azure Pipelines*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/app-service/deploy-azure-pipelines)
- Microsoft, *Set up staging environments*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/app-service/deploy-staging-slots)
- Microsoft, *Applying migrations, EF Core*: [learn.microsoft.com](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying)
- Microsoft, *Monitor the health of App Service instances*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/app-service/monitor-instances-health-check)
- Microsoft, *Routine maintenance, restarts and downtime*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/app-service/routine-maintenance-downtime)
- Microsoft, *Secure your Azure Pipelines*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/devops/pipelines/security/overview?view=azure-devops)
- .NET Blog, *.NET 8 and .NET 9 will reach end of support*: [devblogs.microsoft.com](https://devblogs.microsoft.com/dotnet/dotnet-8-9-end-of-support/)
