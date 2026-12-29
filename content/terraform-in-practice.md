---
title: Automation deep dive 1: Terraform in a real company
group: cloud
summary: The part that tutorials leave out. Bringing a hand-built environment under code without breaking it, a folder structure that lasts, a module that people want to use, reading a plan like a contract, and six accidents with their way back.
order: 10.1
tags: terraform, opentofu, infrastructure as code, import block, moved block, removed block, module, state, drift, azurerm backend, oidc, pipeline, plan review, lifecycle, prevent_destroy, secrets, testing, brownfield
links: terraform-iac, automation-self-service, azure-identity-governance, azure-network-deep-dive, vrealize-automation, cross-tenant-migration, itil-incident-problem-change, sre-bridge, enterprise-architecture
---

*Part 1 of the [[terraform-iac|automation chapter]]. Next: [[automation-self-service|what to automate, and with which tool]].*

Every introduction begins on an empty field. Real companies have 300 resources that somebody created by hand, and that somebody left in March. This page starts there. It is typical practice with an invented company, and its commands follow the official documentation. My own hands-on part is still an open question in the [[terraform-iac|overview]].

## 1. Adopting what exists, in five calm steps

```mermaid
flowchart LR
  A[Choose a small,<br/>harmless part] --> B[Import<br/>blocks] --> C[Let Terraform<br/>write a draft] --> D[Tidy up until<br/>the plan is empty] --> E[Take away<br/>manual rights]
```

**First, choose.** Not the production database. A test network or the DNS zones are a good beginning: visible, useful, and not dangerous.

**Then say what belongs together**, code name and real ID:

```hcl
import {
  to = azurerm_virtual_network.finance
  id = "/subscriptions/<id>/resourceGroups/rg-fin-net/providers/Microsoft.Network/virtualNetworks/vnet-finance"
}
```

**Let Terraform write the draft:**

```bash
terraform plan -generate-config-out=generated.tf
```

It creates the file with everything it finds. This function is still called experimental, and for complicated resources the result can contain settings that contradict each other ([documentation](https://developer.hashicorp.com/terraform/language/import/generating-configuration)). It's a draft and not a result.

**Tidy up.** Remove what is only a default value. Replace names with references. Then plan again, until you read the most beautiful sentence of the whole trade:

```text
No changes. Your infrastructure matches the configuration.
```

Before this sentence appears, `apply` is forbidden. A single difference may mean that Terraform "corrects" something that was done on purpose, by hand, two years ago.

**At the end, take away the right to change it by hand.** Otherwise you'll have two truths within a week ([[azure-identity-governance]]).

How long does it take? In an invented but plausible calculation: 300 resources, of which 40 kinds, half a day for each new kind and five minutes for each further one. That's 20 days plus 3 days. So it's a project of a month, and not of an afternoon. Do it by *area*, and each area is useful by itself.

## 2. A structure that lasts

```text
infrastructure/
├── modules/
│   └── web-app/            building block: app, database, private endpoint, logs
└── live/
    ├── platform/
    │   ├── network-prod/   own state, own rights
    │   └── network-test/
    └── finance/
        ├── invoices-test/
        └── invoices-prod/  calls the module at version v1.4.0
```

Three ideas are inside:

- **One state for each folder in `live`.** A mistake in `invoices-test` can't reach the network.
- **Test and production use the same module**, with different values. So the test is really a test.
- **Production names a fixed version** of the module. A change arrives there when somebody decides it, and not when somebody else saves a file. This only works if the module is fetched from Git with a tag (`?ref=v1.4.0`) or from a registry. A module called by its folder path has no version: whoever changes the folder changes production with the next apply.

It's tempting to have one folder and to switch between environments with a variable. It works until the day when somebody forgets to switch.

## 3. A module that people want to use

The number of variables decides. A module with 60 of them is only the provider in a more complicated form. A good one asks for what the *user* knows, and decides the rest:

```hcl
variable "name"        { type = string }
variable "owner"       { type = string }          # for the bill and for the phone call
variable "environment" {
  type = string
  validation {
    condition     = contains(["test", "prod"], var.environment)
    error_message = "environment must be test or prod."
  }
}
variable "size" {
  type    = string
  default = "small"                               # small, medium, large
}

locals {
  plan      = { small = "P0v3", medium = "P1v3", large = "P2v3" }[var.size]
  instances = var.environment == "prod" ? 2 : 1
}
```

Private access, logs, backup and tags aren't offered as options. They are simply there. This is the same thought as the small catalogue of a self-service portal ([[vrealize-automation]]): **few choices, and good ones**.

When do you write a module? At the third use. With the first you don't yet know what changes, and with the second you're guessing.

## 4. Reading a plan like a contract

A reviewer looks at the signs first, and only then at the text:

| Sign | Meaning | Reaction |
|---|---|---|
| `+` | Create | Name, region, size, cost |
| `~` | Change in place | Which line? Does it restart something? |
| `-` | Destroy | **Who asked for this?** |
| `-/+` | Destroy, then create | **Stop.** Find the line marked *forces replacement* |

```text
  # azurerm_mssql_database.invoices must be replaced
-/+ resource "azurerm_mssql_database" "invoices" {
      ~ collation = "SQL_Latin1_General_CP1_CI_AS" -> "Finnish_Swedish_CI_AS" # forces replacement

Plan: 1 to add, 0 to change, 1 to destroy.
```

A harmless-looking line about sorting letters, and the invoices are gone. This is why a second person reads the plan, and why the last line should be the first thing they look at. Put it into the title of the change: *"0 to destroy"* can be approved quickly. Anything else needs a conversation.

Two locks help. They protect in different places:

```hcl
lifecycle { prevent_destroy = true }     # Terraform refuses to plan it
```

The second is a lock in Azure itself (`CanNotDelete`). It also holds when somebody uses the portal. And note a gap in the first one: if you delete the **whole block** from the code, the `prevent_destroy` inside is gone too, and Terraform will plan to destroy the resource.

## 5. The pipeline has the keys

Nobody applies from a laptop. The pipeline signs in without a password, and the state is reached with an identity and not with an access key ([documentation](https://developer.hashicorp.com/terraform/language/backend/azurerm)):

```hcl
backend "azurerm" {
  use_oidc             = true
  use_azuread_auth     = true
  tenant_id            = "<tenant>"
  client_id            = "<client>"
  storage_account_name = "sttfstateexample"
  container_name       = "tfstate"
  key                  = "finance/invoices-prod.tfstate"
}
```

The identity needs `Storage Blob Data Contributor` on that container, and no more. Use **two** identities: one that may only read makes the plan for every proposal, and one that may write runs after the approval. Otherwise anyone who can open a proposal can run code with your production rights, because a plan executes programs.

In ITIL words, an approved plan is a **standard change** ([[itil-incident-problem-change]]). Who, what, when, approved by whom: it's all in Git. An auditor has never had it so easy.

## 6. Six accidents, and the way back

| What happened | The way back |
|---|---|
| **Renamed in the code**, and the plan wants to destroy and create | `moved { from = … to = … }`, then the plan is empty |
| **Somebody repaired it in the portal** at night | Good! Bring the change into the code the next morning, then plan |
| **The state is damaged or gone** | Restore the previous version of the blob. If there is none: import again |
| **The lock remains** after a crash | Make sure that nobody is really working, then `terraform force-unlock <id>` |
| **Apply broke in the middle** | Usually harmless. Plan again; it continues with what is missing |
| **A resource should leave Terraform** and go on living | `removed` block with `destroy = false` |

The last one looks like this ([documentation](https://developer.hashicorp.com/terraform/language/block/removed)):

```hcl
removed {
  from = azurerm_storage_account.archive
  lifecycle { destroy = false }          # forget it, don't delete it
}
```

And one accident without a way back: a password in the repository. Change the password. Everything else is cosmetics.

## 7. How do you test infrastructure?

In four rings, from cheap to expensive:

1. **Seconds:** format, validate, a search for typical security mistakes.
2. **A minute:** the plan, checked by rules. For example "no public address" and "every resource has an owner".
3. **Twenty minutes:** build the module in an empty subscription, check that the website answers, destroy it. Every night, because the cloud changes even if your code doesn't.
4. **Twice a year:** build a complete environment from nothing. This is your disaster recovery test ([[azure-recovery]]), and it finds everything that somebody once clicked together.

The fourth ring gives the only honest answer to "is everything in the code?".

::: gap Interview the copy of me
- ✏️ Which part of our environment would I bring under code first, and why is it harmless enough?
- ✏️ What would our team lose if nobody could use the portal for changes any more? What is the good reason behind that?
:::

::: remember Empty plan, small state, two eyes
Adopt until the plan is **empty**. Keep every state **small**. And no *destroy* without a **second pair of eyes**.
:::

```flashcards
When may you apply after importing existing resources? | Only when the plan shows no changes.
What does plan -generate-config-out create? | A draft of the code for resources named in import blocks.
Which sign in a plan means destroy and create again? | -/+
When does prevent_destroy not protect? | When the whole resource block is deleted from the code.
How do you rename without destroying? | A moved block.
How do you let a resource leave Terraform but live on? | A removed block with destroy = false.
Why use a read-only identity for plans? | A plan runs code, and anybody who opens a proposal could abuse write rights.
When is a module worth writing? | At about the third use.
```

## References

- HashiCorp, *Generate configuration for imported resources*: [developer.hashicorp.com](https://developer.hashicorp.com/terraform/language/import/generating-configuration)
- HashiCorp, *removed block*: [developer.hashicorp.com](https://developer.hashicorp.com/terraform/language/block/removed)
- HashiCorp, *Refactor Terraform state*: [developer.hashicorp.com](https://developer.hashicorp.com/terraform/language/state/refactor)
- HashiCorp, *Backend type: azurerm*: [developer.hashicorp.com](https://developer.hashicorp.com/terraform/language/backend/azurerm)
