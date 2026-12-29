---
title: Infrastructure as code with Terraform / OpenTofu
group: cloud
summary: Declarative infrastructure for someone who comes from vRealize blueprints. State, plans, modules, secrets, drift and pipelines, with a working example and the Terraform and OpenTofu split explained.
order: 10
tags: terraform, opentofu, iac, infrastructure as code, state, modules, gitops, azure, aws, drift, policy as code
links: terraform-in-practice, automation-self-service, vrealize-automation, azure-architecture, kubernetes, sre-bridge, cross-tenant-migration
---

*This page is the overview. Two deep dives follow: [[terraform-in-practice|Terraform in a real company]] and [[automation-self-service|what to automate, and with which tool]].*

My automation background is [[vrealize-automation|VMware vRealize]]: a private-cloud portal whose blueprints cut provisioning time by 87%. Infrastructure as code pursues the same goal by another route. A blueprint sits in a product and is requested through a portal. Terraform code sits in Git and is changed through a review.

::: gap Interview the copy of me
Have I written Terraform or Bicep/ARM for the Azure work? Which resources, and was it run from a pipeline?
:::

## Declare the destination, not the route

A script lists steps: create this, then attach that. Run it twice and you may get two of everything. Terraform code describes the **desired result**. The tool compares it with what exists and works out the steps.

```hcl
terraform {
  required_version = ">= 1.11"
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.0" }
  }
  backend "azurerm" {
    resource_group_name  = "rg-tfstate"
    storage_account_name = "sttfstateexample"
    container_name       = "state"
    key                  = "network/prod.tfstate"
  }
}

provider "azurerm" {
  features {}
}

variable "location" {
  type    = string
  default = "swedencentral"
}

resource "azurerm_resource_group" "net" {
  name     = "rg-network-prod"
  location = var.location
}

resource "azurerm_virtual_network" "hub" {
  name                = "vnet-hub"
  location            = azurerm_resource_group.net.location
  resource_group_name = azurerm_resource_group.net.name
  address_space       = ["10.20.0.0/16"]
}
```

The network refers to the resource group, so Terraform knows the order. You did not write it anywhere. References build a graph, and unrelated branches of the graph run in parallel.

| Terraform | Meaning | Nearest vRealize idea |
|---|---|---|
| Provider | Plugin that talks to one API | Endpoint |
| Resource | One managed object | Blueprint component |
| Module | Reusable group of resources with inputs and outputs | Blueprint |
| State | Record that links code to real objects | Deployment record |
| Plan | Preview of the changes | No close equivalent |

## State, the part that hurts people

State maps `azurerm_virtual_network.hub` to one real network ID. Lose it, and Terraform no longer recognises what it built. Let two people write to it at once, and it can be corrupted.

- **Store it remotely with locking.** The Azure backend locks with a blob lease. The S3 backend can lock with a file in the bucket (`use_lockfile = true`), and the older DynamoDB method is deprecated.
- **Turn on versioning** for that storage, and limit who can read it.
- **Assume it contains secrets.** Marking a value as sensitive hides it on screen but still stores it. Since Terraform 1.11, *write-only arguments* let a password reach a resource without being saved in the plan or the state.

### How large should one state be?

Suppose refreshing a resource takes about 0.3 seconds and ten run in parallel. A state of 2,000 resources then needs about 2,000 × 0.3 ÷ 10 = **60 seconds** before the plan even starts, and one mistake can touch all 2,000. Split into ten states of 200, each refresh takes about 6 seconds and a mistake is contained. The price is wiring outputs between states. Split along ownership and rate of change, for example network, platform and application, for each environment.

## The pipeline

```mermaid
flowchart LR
  PR[Pull request] --> CHK[Format, validate,<br/>security and policy checks]
  CHK --> PLAN[Plan saved<br/>as an artefact]
  PLAN --> REV[Person reads the plan]
  REV --> APPLY[Apply that saved plan]
  APPLY --> DRIFT[Nightly plan<br/>detects drift]
  DRIFT --> PR
```

```bash
terraform fmt -check && terraform validate
terraform plan -out=tfplan
terraform apply tfplan                 # exactly what was reviewed
terraform plan -detailed-exitcode      # 0 no change, 1 error, 2 changes
```

The exit code is what makes drift detection possible: a nightly job that returns 2 means reality and code disagree.

::: remember Read the plan for one word: replaced
"Update in place" is usually safe. **"Must be replaced" means destroy and create again.** On a database that is data loss. Protect such resources with `prevent_destroy`, and still take backups.
:::

## Adopting what already exists

Most companies start with infrastructure that was built by hand. Write the resource, add an `import` block with its real ID, and run a plan. Adjust the code until the plan shows no changes. Rename things with `moved` blocks, so that Terraform does not read a rename as a delete and a create. Start with something that is harmless to lose.

## Terraform, OpenTofu or Bicep

In August 2023 HashiCorp changed Terraform's licence from the open-source MPL 2.0 to the Business Source Licence. The community forked the last open version as **OpenTofu**, which the Linux Foundation hosts. IBM completed its purchase of HashiCorp in 2025. The language is still largely shared, but features now differ. OpenTofu has had built-in state encryption since 1.7. Terraform 1.15 (April 2026) added variables in module sources, which OpenTofu already had.

- **OpenTofu** when an open-source licence or built-in state encryption matters.
- **Terraform** when the company uses HCP Terraform or wants vendor support.
- **Bicep** when everything is in Azure. It keeps no separate state file, because Azure itself is the record.

Pick one per organisation, and write down why.

## Common mistakes

| Mistake | Consequence | Better |
|---|---|---|
| Fixing production in the portal "just once" | The next apply silently reverts it | Change the code, or import the fix the same day |
| Using `count` for a list of named things | Removing the first item renumbers the rest | `for_each` with stable keys |
| No provider version limits | A new major version breaks the build | Pin versions and commit the lock file |
| Applying from laptops | No review, no record | Only the pipeline has write credentials |

```flashcards
What does Terraform compare in a plan? | Desired code against state, refreshed from the real infrastructure.
Why does state need a lock? | Two simultaneous applies could corrupt it.
Does "sensitive" keep a value out of state? | No. It only hides it on screen. Write-only arguments or ephemeral values keep it out.
What does exit code 2 from plan -detailed-exitcode mean? | The plan succeeded and there are changes, which reveals drift.
Which phrase in a plan is most dangerous? | "Must be replaced": the object is destroyed and created again.
How do you bring existing resources under code? | An import block, then adjust until the plan is empty.
Why does OpenTofu exist? | It forked the last open-source Terraform after the August 2023 licence change.
```

## References

- HashiCorp, Terraform language documentation: [developer.hashicorp.com](https://developer.hashicorp.com/terraform/language)
- HashiCorp (2025), *Terraform 1.11: ephemeral values and write-only arguments*: [hashicorp.com](https://www.hashicorp.com/blog/terraform-1-11-ephemeral-values-managed-resources-write-only-arguments)
- InfoQ (2026), *Terraform 1.15*: [infoq.com](https://infoq.com/news/2026/06/terraform-1-15)
- OpenTofu documentation: [opentofu.org](https://opentofu.org/docs/)
- Microsoft, *Terraform on Azure*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/developer/terraform/)
- Morris, K. *Infrastructure as Code.* O'Reilly.
