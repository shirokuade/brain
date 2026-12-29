---
title: Infrastructure as code with Terraform / OpenTofu
group: cloud
summary: Bridging from vRealize blueprints to the tool European platform teams expect. Declarative IaC, state, modules, plan/apply in CI, drift, and the Terraform vs OpenTofu licence split.
order: 10
tags: terraform, opentofu, iac, infrastructure as code, state, modules, gitops, azure, aws, drift, policy as code
links: vrealize-automation, azure-architecture, kubernetes, sre-bridge, cross-tenant-migration
---

My automation background is [[vrealize-automation|vRealize]] blueprints that cut VM provisioning time by 87%. Most Nordic platform teams express the same idea in **Terraform** (or its open-source fork **OpenTofu**). This page is the bridge.

::: gap Interview the copy of me
Have I written Terraform or Bicep/ARM for the Azure work? Which resources, and was it run from a pipeline?
:::

## The core idea

You describe the **desired state** in code; the tool computes the difference from reality and applies it.

```mermaid
flowchart LR
  CODE[.tf files in Git] --> PLAN[terraform plan<br/>diff desired vs state]
  STATE[(Remote state<br/>locked)] --> PLAN
  PLAN --> REVIEW[Pull-request review<br/>+ policy checks]
  REVIEW --> APPLY[terraform apply]
  APPLY --> CLOUD[Azure / AWS / VMware / K8s APIs]
  APPLY --> STATE
```

| Concept | What it means | vRealize analogy |
|---|---|---|
| **Provider** | Plugin that talks to an API (azurerm, aws, vsphere, kubernetes) | Endpoint / integration |
| **Resource** | One managed object (VM, subnet, bucket) | Blueprint component |
| **Module** | Reusable package of resources with inputs/outputs | Blueprint |
| **State** | Terraform's record of what it manages | vRA deployment records |
| **Plan** | Preview of changes | Request preview |
| **Drift** | Reality changed outside the code | Day-2 manual changes |

::: remember P-R-A: Plan, Review, Apply
Never apply from a laptop. **Plan** in CI, **review** the plan in a pull request, **apply** from the pipeline with a locked remote state.
:::

## Practices platform teams use (typical practice)

1. **Remote state** (Azure Storage, S3 + locking) with access tightly controlled; state can contain secrets.
2. **Small state files** per environment and component, to limit blast radius and speed up plans.
3. **Versioned modules** in a private registry; consumers pin versions.
4. **Policy as code** (Open Policy Agent, Sentinel, Azure Policy) to block e.g. public storage accounts.
5. **Drift detection** with a scheduled `plan`; alert when it's not empty.
6. **No secrets in code**: pull from Key Vault / Secrets Manager at apply time.

## Terraform or OpenTofu?

In August 2023 HashiCorp moved Terraform from the open-source MPL 2.0 licence to the Business Source Licence. The community forked the last open version as **OpenTofu**, now hosted by the Linux Foundation. IBM completed its acquisition of HashiCorp in 2025. For most users the language (HCL) and workflow are the same; the choice is about licence and governance. Azure-only shops may also use **Bicep**.

```flashcards
What does terraform plan show? | The diff between desired configuration and current state.
Why must state be remote and locked? | Shared, consistent, prevents concurrent applies; it can hold secrets.
What is drift? | Infrastructure changed outside Terraform so reality differs from state/code.
Why OpenTofu exists? | Fork after Terraform's 2023 licence change from MPL to BSL.
Policy-as-code examples? | OPA, Sentinel, Azure Policy.
```

## References

- HashiCorp, *Terraform documentation*: [developer.hashicorp.com](https://developer.hashicorp.com/terraform/docs)
- OpenTofu documentation: [opentofu.org](https://opentofu.org/docs/)
- Microsoft, *Terraform on Azure*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/developer/terraform/)
- Morris, K. (2020). *Infrastructure as Code*, 2nd ed. O'Reilly.
