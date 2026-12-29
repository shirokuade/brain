---
title: vRealize Automation: a self-service private cloud
group: infra
summary: How a server request goes from a ticket to a finished machine. The moving parts, a blueprint you can read, where the time really goes, day-two actions and expiry, how these projects fail, and what the product is called today.
order: 4
tags: vrealize, aria automation, vcf automation, orchestrator, self-service, private cloud, blueprint, cloud template, lease, day 2, platform engineering, golden path
links: private-cloud-day-two, vcf-architecture, vcf-migration-path, project-itsm-private-cloud, project-bcp-chargeback, vmware-vsphere, chargeback-finops, terraform-iac, sre-bridge, kubernetes, vmware-broadcom-changes, capacity-planning
---

*Deep dives: [[private-cloud-day-two|keeping such a portal alive]], and what came after: [[vcf-architecture|how VCF 9 is built]] and [[vcf-migration-path|the way there, and whether to go]].*

I introduced a **VMware vRealize** self-service portal at Pertamina. It cut the time to provision a server by **87%**, and it included an automated **disposal** process that returned unused resources ([[project-itsm-private-cloud]]). The rest of this page explains the technology and typical practice.

## Where the time goes

Building a VM takes minutes. *Getting* one took organisations days, because the work passed through several queues:

| Step in a manual process | Working time | Waiting time |
|---|---|---|
| Request read and clarified | 10 min | 1 day |
| Approval | 5 min | 1 day |
| VM cloned | 15 min | 4 hours |
| IP address and DNS | 10 min | 1 day |
| Domain join, access rights | 10 min | 4 hours |
| Backup and monitoring | 15 min | 1 day |
| **Total** | **about 1 hour** | **about 4–5 days** |

*Illustrative figures, not measurements from my project.* The lesson is general: **automation wins by removing the handovers, not by typing faster.** A portal that still opens tickets to five teams saves an hour and changes nothing.

## The moving parts

```mermaid
flowchart LR
  CAT[Catalogue<br/>what people may ask for] --> POL{Policies<br/>quota, approval, lease}
  POL --> BP[Blueprint<br/>what will be built]
  BP --> VC[vCenter<br/>clone and customise]
  BP --> ORC[Orchestrator workflows]
  ORC --> IP[IP address and DNS]
  ORC --> AD[Directory join]
  ORC --> BK[Backup]
  ORC --> CM[Monitoring and CMDB]
  VC --> LIFE[Day-two actions<br/>resize, extend, retire]
  LIFE -->|lease ends| REC[Reclaim everything<br/>that was created]
```

**Events connect the two halves.** The engine announces moments in a machine's life, such as "address needed" or "about to be destroyed", and Orchestrator workflows subscribe to them. That is how a company's own rules enter the product without changing it.

## A template you can read

Newer versions describe the result in YAML:

```yaml
formatVersion: 1
inputs:
  size:
    type: string
    enum: [small, medium, large]
    default: small
  owner:
    type: string
    title: Cost centre
resources:
  app_vm:
    type: Cloud.Machine
    properties:
      image: rhel9-hardened
      flavor: ${input.size}
      constraints:
        - tag: 'env:prod'
      tags:
        - key: cost-centre
          value: ${input.owner}
      networks:
        - network: ${resource.app_net.id}
  app_net:
    type: Cloud.Network
    properties:
      networkType: existing
```

Read it as a contract. The user chooses **a size and a cost centre**, nothing else. Image, network and placement are decided by the platform team. Few choices make the service quick to use, easy to patch and possible to price.

## Design decisions that matter

| Decision | Good default | Why |
|---|---|---|
| Number of catalogue items | Five to ten | Every item is a promise to maintain |
| Sizes | Three or four fixed sizes | Predictable capacity and price ([[chargeback-finops]]) |
| Approval | Automatic below a limit, manual above | Approving everything rebuilds the queue |
| Lease | 30–90 days for test, reviewed yearly for production | Without expiry, nothing is ever returned |
| Naming, address and directory entries | Created **and removed** by the workflow | Orphaned records cause strange faults years later |
| Changes to templates | In version control, tested | The template is production code |

**Retirement is the half that teams forget.** Building without expiry just makes sprawl faster. A complete disposal warns the owner, powers off, waits, takes a last backup if policy says so, deletes, and then releases the address, DNS name, directory object, monitoring and CMDB entry.

## How these projects fail

- **The portal goes around the old process rather than replacing it.** Senior people still phone a friend. Close the side door once the portal works.
- **Workflows without error handling.** Step 6 of 9 fails and a half-built machine is left behind. Every step needs an undo.
- **One person understands Orchestrator.** Treat the workflows as software, with reviews and documentation.
- **Success is measured in number of VMs.** Measure lead time, failure rate and capacity returned.

## What it is called today

The product has had several names: vRealize Automation, then **VMware Aria Automation** (2022), and with VMware Cloud Foundation 9 **VCF Automation**. Broadcom documents an upgrade from Aria Automation 8.18.1 to [VCF Automation 9.1](https://blogs.vmware.com/cloud-foundation/2026/07/27/modernizing-infrastructure-vmware-aria-automation-8-18-1-to-vmware-cloud-foundation-automation-9-1-upgrade-technical-deep-dive/). Two consequences for an architect: it now comes as part of the VCF bundle ([[vmware-broadcom-changes]]), and the built-in **Pipelines** component [isn't available in version 9](https://knowledge.broadcom.com/external/article/378424/broadcom-is-announcing-deprecation-of-vm.html).

The *idea* outlived the product names. A catalogue with safe defaults, automatic policy and a full lifecycle is what platform teams now call a **golden path**, built with Terraform, Kubernetes operators and developer portals ([[terraform-iac]], [[sre-bridge]]).

::: remember Request, build, change, return
A private cloud has four verbs. Most projects automate the second and forget the fourth.
:::



```flashcards
Where does most of the time go in manual provisioning? | Waiting between teams, not doing the work.
What does Orchestrator add to the automation engine? | The company's own steps: addresses, directory, backup, CMDB.
Why keep choices in the catalogue few? | Easier to use, patch, plan and price.
What must a disposal workflow remove besides the VM? | IP address, DNS, directory object, monitoring and CMDB entries.
vRealize Automation's name in VCF 9? | VCF Automation (Aria Automation in between).
Which component is missing in version 9? | Pipelines.
Better success measure than number of VMs? | Lead time, failure rate and capacity returned.
```

## References

- Broadcom (2026), *VMware Aria Automation 8.18.1 to VCF Automation 9.1 upgrade: technical deep dive*: [blogs.vmware.com](https://blogs.vmware.com/cloud-foundation/2026/07/27/modernizing-infrastructure-vmware-aria-automation-8-18-1-to-vmware-cloud-foundation-automation-9-1-upgrade-technical-deep-dive/)
- Broadcom, *Deprecation of VCF Automation Pipelines*: [knowledge.broadcom.com](https://knowledge.broadcom.com/external/article/378424/broadcom-is-announcing-deprecation-of-vm.html)
- CNCF (2023), *Platforms White Paper*: [tag-app-delivery.cncf.io](https://tag-app-delivery.cncf.io/whitepapers/platforms/)
- Skelton, M., Pais, M. (2019). *Team Topologies.* IT Revolution Press. ISBN 9781942788812.
