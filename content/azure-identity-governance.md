---
title: Azure deep dive 2: identity and rules
group: cloud
summary: Who may do what in Azure, and why the owner of a storage account may be refused its files. Two systems of roles, a sign-in without passwords for pipelines, emergency accounts under the new MFA rules, and how to introduce a policy without stopping the company.
order: 1.2
tags: azure, entra id, rbac, role assignment, managed identity, service principal, workload identity federation, oidc, github actions, pim, break glass, mfa, azure policy, deny, audit, deployifnotexists, management group, governance, landing zone
links: azure-architecture, azure-network-deep-dive, azure-recovery, azure-cost-design-questions, windows-clustering-hybrid-identity, zero-trust-security, terraform-iac, cross-tenant-migration, nis2-dora-compliance, cross-tenant-runbook
---

*Part 2 of the [[azure-architecture|Azure chapter]]. Previous: [[azure-network-deep-dive|the network]]. Next: [[azure-recovery|recovery and backup]].*

In a data centre, a strong protection is a door. In Azure there is no door. Whoever holds a valid sign-in stands in the middle of the room. So two questions carry most of the security: **who may do it**, and **what may nobody do**? The first is answered by roles, the second by policies. This page describes typical practice.

## 1. Two sets of keys

The most frequent confusion first. There are two separate systems of roles:

| | Entra roles | Azure roles (RBAC) |
|---|---|---|
| About | People, groups, applications, sign-in | Servers, networks, databases |
| Example | User Administrator, Global Administrator | Owner, Contributor, Reader |
| Valid for | The directory | A management group, subscription, resource group or resource |

A Global Administrator sees no virtual machine at first. But they can **give themselves** access to all subscriptions with one switch. So a Global Administrator is in effect the owner of everything, and must be protected as such.

Inside Azure, there is a second division, between **managing** a thing and **reading what is in it**:

```mermaid
flowchart LR
  U[Person] -->|Contributor| C[Control plane<br/>create, delete,<br/>configure]
  U -->|Blob Data Reader| D[Data plane<br/>read and write<br/>the contents]
  C -.->|side door:<br/>read the access key| D
```

That is why a colleague with the role *Owner* gets "access denied" when opening a file: Owner is a role for the storage account, and not for its data. And that is also why the diagram has a dotted line. A Contributor may read the account's **access key**, and with the key everything is open, without a name in the log. Switch key access off wherever the applications can sign in with an identity.

## 2. Giving rights that you can still explain in a year

Microsoft's own [list of good practices](https://learn.microsoft.com/en-us/azure/role-based-access-control/best-practices) is short:

- **At most three owners** for each subscription.
- Roles for **groups**, not for people.
- The **smallest scope** that is enough.
- Strong roles only **for a limited time**, through Privileged Identity Management (PIM).
- No `*` in your own role definitions.

Rights are **inherited downwards and only added up**. Reader on the subscription plus Contributor on one resource group makes Contributor there. You can't take a right away further down. So a role given too high can't be repaired below, and this is the reason for the third point.

A pattern that works for a business application:

| Group | Role | Where | How long |
|---|---|---|---|
| `finance-dev` | Contributor | Resource group, test | Always |
| `finance-dev` | Reader | Resource group, production | Always |
| `finance-ops` | Contributor | Resource group, production | **Two hours, with a reason** |
| The pipeline | Contributor | Resource group, production | Always, because changes come through it |

Developers can look at production and can't change it by hand. Whoever does it in an emergency leaves a trace with a name and a reason.

## 3. Programs without passwords

A password that doesn't exist can't be stolen, can't expire on a Sunday, and can't be found in an old repository.

| The program runs | Use |
|---|---|
| In Azure | **Managed identity.** Azure changes the secret itself |
| In GitHub or another cloud | **Federation:** Azure trusts the other side's signed statement |
| On a server in the office | Azure Arc gives the server an identity; otherwise a certificate |
| Nothing else works | A secret, in Key Vault, with an end date and an owner |

A **system-assigned** managed identity lives and dies with its resource. A **user-assigned** one stands on its own and can be used by several. With ten copies of an application, choose the second, or you will assign rights ten times.

How does federation work? GitHub says, signed: "this is the workflow of repository X, in the environment *production*." Azure compares it with what you registered, and gives a token that is valid for a short time.

```yaml
permissions:
  id-token: write          # may ask GitHub for the signed statement
  contents: read
jobs:
  deploy:
    environment: production
    runs-on: ubuntu-latest
    steps:
    - uses: azure/login@v2
      with:
        client-id: ${{ vars.AZURE_CLIENT_ID }}        # names, not secrets
        tenant-id: ${{ vars.AZURE_TENANT_ID }}
        subscription-id: ${{ vars.AZURE_SUBSCRIPTION_ID }}
```

The danger moves into the comparison. If you accept *any* branch of the repository, then everybody who may open a branch can deploy to production. Register the **environment** `production`, and protect it in GitHub with an approval.

In a move to another directory every one of these identities has to be made anew. [[cross-tenant-runbook]] shows how the rest of such a move is planned around one evening.

## 4. The new sign-in rule, and the emergency accounts

Microsoft now demands multifactor authentication itself, whatever your own rules say ([documentation](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication)):

| Phase | Where | For |
|---|---|---|
| 1, since late 2024 | Azure portal, Entra and Intune admin centres | Every operation |
| 2, since 1 October 2025; could be postponed until 1 July 2026 | Command line, PowerShell, Terraform, REST | Creating, changing, deleting |

Two consequences are easily missed:

**Emergency accounts are not exempt.** The old advice was: two accounts, a very long password in an envelope, no second factor. Such an account is now refused at the portal, on exactly the day you need it. Give each one a **hardware key** (FIDO2) or a certificate, store the keys in two places, and test them twice a year.

**Scripts that sign in as a person stop working.** Every company has one: a user called `svc-backup` with a licence and a password. Managed identities and service principals aren't affected. So search now for user accounts that sign in without a person, and replace them.

## 5. Policies: what nobody may do

Roles answer *who*. Policies answer *what*, also for the owner. The important effects:

| Effect | Does | Use for |
|---|---|---|
| **audit** | Reports | The beginning of everything |
| **deny** | Refuses new and changed resources | Hard limits |
| **modify** | Corrects, for example adds a tag | Order |
| **deployIfNotExists** | Adds what is missing | Logs, backup, DNS entries |

They are evaluated in a fixed order: first *modify*, then *deny*, then *audit*. So a missing tag can be added before a rule would refuse the resource. And if several rules apply, the result is [the strictest combination](https://learn.microsoft.com/en-us/azure/governance/policy/concepts/effect-basics). A friendly rule at the bottom doesn't cancel a strict one above.

A useful first rule, *only our two regions*:

```json
{
  "mode": "Indexed",
  "policyRule": {
    "if": {
      "allOf": [
        { "field": "location", "notIn": ["swedencentral", "norwayeast"] },
        { "field": "location", "notEquals": "global" }
      ]
    },
    "then": { "effect": "deny" }
  }
}
```

The second line isn't decoration. Some services, such as Front Door, have no region and are called *global*. Without the exception you forbid them too.

### Introducing it without a revolt

```mermaid
flowchart LR
  A[Audit<br/>4 weeks] --> B[Look at<br/>the list] --> C[Repair or<br/>note exceptions] --> D[Deny<br/>in test] --> E[Deny<br/>in production]
```

An invented but typical course: the rule "no public address" goes live in audit mode and finds 43 cases. 31 are forgotten and can be removed. 9 are repaired in two weeks. 3 have a good reason and get an **exemption with an end date**. Only then does *deny* begin, and it hurts nobody. Anyone who begins with *deny* stops a release on the first Friday, and will spend the next year defending the word "governance".

What *deny* doesn't do: it leaves existing resources alone. It refuses the next change to them. That can be worse, because the harmless update of an old server suddenly fails, months later, and nobody thinks of the policy. The list from the audit phase is therefore not optional.

## 6. Where to put which rule

| Level | Good rules there |
|---|---|
| **Top** management group | Allowed regions, activity logs to the central place |
| **Production** | No public addresses on databases, backup required |
| **Test** | Fewer rules, but a limit for expensive sizes |
| **Sandbox** | No link to the company network; everything deleted after 30 days |

Few rules at the top, because everything below inherits them without a way out. Keep policies as code in a repository, like everything else ([[terraform-iac]]). The question "who allowed this, and when?" is then answered by the history. Auditors under [[nis2-dora-compliance|NIS2 and DORA]] ask exactly that.

::: remember Who, what, how long
**Roles** say who. **Policies** say what nobody may do. **PIM** says for how long. And the best password is none.
:::

```flashcards
Difference between Entra roles and Azure roles? | Entra: directory and sign-in. Azure RBAC: resources.
Why can an Owner be refused a file in a storage account? | Owner manages the account; reading data needs a data role.
Maximum recommended number of subscription owners? | Three.
Can a right inherited from above be removed further down by a role? | No, roles only add up.
Are emergency accounts exempt from Microsoft's mandatory MFA? | No. Use a FIDO2 key or a certificate.
Which identities are not affected by mandatory MFA? | Managed identities and service principals.
Order of evaluation: deny, audit, modify? | Modify, deny, audit.
What does a new deny policy do to existing resources? | Nothing until they are changed; then the change is refused.
```

## References

- Microsoft, *Best practices for Azure RBAC*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/role-based-access-control/best-practices)
- Microsoft, *Plan for mandatory multifactor authentication*: [learn.microsoft.com](https://learn.microsoft.com/en-us/entra/identity/authentication/concept-mandatory-multifactor-authentication)
- Microsoft, *Azure Policy effect basics*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/governance/policy/concepts/effect-basics)
- Microsoft, *Authenticate to Azure from GitHub Actions by OpenID Connect*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/developer/github/connect-from-azure-openid-connect)
