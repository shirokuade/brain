---
title: Private cloud today 1: how VMware Cloud Foundation 9 is built
group: infra
summary: If you know vSphere and vRealize, you know most of the parts. What is new is how they belong together. Fleet, instance and domain, what the management itself costs in memory, two kinds of customers in the self-service, and a licence that must report twice a year.
order: 4.1
tags: vcf, vmware cloud foundation, vcf 9, fleet, instance, workload domain, management domain, nsx, vsan, sddc manager, vcf operations, vcf automation, supervisor, vpc, licensing, private cloud, aria
links: vrealize-automation, vcf-migration-path, vmware-broadcom-changes, vmware-vsphere, vsphere-design-operations, cisco-networking-aci, kubernetes, project-itsm-private-cloud, capacity-planning
---

*Part 1 of a deep dive that continues [[vrealize-automation|the page on vRealize Automation]]. Next: [[vcf-migration-path|the way there, and whether to go]].*

I introduced a private cloud with vRealize ([[project-itsm-private-cloud]]). I haven't run VMware Cloud Foundation 9. This page is what I'd read before a first conversation about it: taken from Broadcom's documentation for 9.0 and 9.1, as of December 2026, with invented calculations.

## 1. The old names and the new

| You know it as | In VCF 9 |
|---|---|
| vRealize / Aria Operations | **VCF Operations**, now the central console |
| vRealize / Aria Automation | **VCF Automation** |
| vRealize / Aria Operations for Logs | VCF Operations for Logs |
| vRealize / Aria Operations for Networks | VCF Operations for Networks |
| vRealize / Aria Suite Lifecycle | Fleet management in VCF Operations |
| vCenter, ESX, vSAN, NSX | The same, but delivered and updated *together* |

The products were once bought, installed and updated one by one, by whoever needed them. VCF turns this round. You get one system that contains everything, in versions that fit together.

It's like the difference between a kitchen built from single appliances and a fitted kitchen. The second one looks better and fits. But you no longer change the oven on your own.

## 2. Three levels

```mermaid
flowchart TD
  F[Fleet<br/>one Operations,<br/>one Automation] --> I1[Instance A<br/>first site]
  F --> I2[Instance B<br/>second site]
  I1 --> M1[Management<br/>domain]
  I1 --> W1[Workload<br/>domain<br/>ERP]
  I1 --> W2[Workload<br/>domain<br/>general]
  I2 --> M2[Management<br/>domain]
  I2 --> W3[Workload<br/>domain]
```

From the [documentation](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/overview-of-vmware-cloud-foundation-9/workload-domains-in-vmware-cloud-foundation.html), in short:

- **Fleet:** everything that is managed by *one* VCF Operations and *one* VCF Automation.
- **Instance:** a self-contained unit with its own management domain. Often one for each site.
- **Domain:** a vCenter with one or more clusters. The **management domain** carries the machinery of the platform. **Workload domains** carry your systems, each with a vCenter of its own.

**Why separate domains at all?** Because each can be updated on its own. The ERP waits until after the year-end, and the test environment moves tomorrow. A fault in one vCenter doesn't take the others with it. The price: a further vCenter, further hosts as a reserve, more to look after. *So divide by "must be updated or fail separately", and not by department.*

## 3. What does the machinery itself need?

This is where small companies are startled. The management needs resources before the first machine of yours is running. Broadcom's [figures for version 9.1](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/design/vmware-cloud-foundation-concepts/vcf-fleet-sizing-models-9-x.html), for the first instance:

| Model | vCPU | Memory | Disk |
|---|---|---|---|
| Simple | 76 | 251 GB | 7.4 TB |
| High availability, small | 106 | 335 GB | 8.4 TB |
| High availability, medium | 184 | 656 GB | 11.4 TB |
| High availability, large | 298 | 949 GB | 15.4 TB |

Calculate for two companies, each with hosts of 512 GB, one of them kept as a reserve:

```text
Small    4 hosts:  3 × 512 = 1,536 GB usable    335 ÷ 1,536  = 22% for the management
Large   40 hosts: 39 × 512 = 19,968 GB usable   656 ÷ 19,968 =  3%
```

And since licences are counted by core, the small company also pays licences for that fifth. **VCF is built for large estates.** For four hosts, this table alone is an argument for something smaller ([[vmware-broadcom-changes]]).

## 4. The self-service has two doors

VCF Automation distinguishes [two kinds of organisation](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/design/design-library/vcf-automation-deployment-models-9-x/multi-tenancy-design-patterns/shared-tenancy-design.html), and this choice shapes everything after it:

| | **VM Apps** | **All Apps** |
|---|---|---|
| Resembles | vRealize as you know it | A public cloud |
| You order | Virtual machines from templates | Machines, Kubernetes clusters, databases |
| Network | Your existing VLANs or NSX segments | Virtual private clouds that a team creates itself |
| Needs | What you have | A cluster with the Kubernetes "Supervisor" switched on |
| For | What is moving over from Aria | Whatever is new |

Both can exist side by side, and that is the documented way for existing customers: old workloads in the first, a pilot in the second, moving bit by bit.

The *All Apps* door is the interesting one, because it changes who does what. In the classic portal the platform team builds **templates**. In the new one it sets **limits** (so much memory, these sizes, this network), and the teams build inside them, on their own, with the same YAML files as in Kubernetes ([[kubernetes]]). It's the same step from "ordering" to "having room" that public clouds have made ([[automation-self-service]]).

## 5. The network is no longer optional

NSX belongs to VCF, and a VCF domain contains it. For an estate with Cisco ACI this raises a question that isn't technical at first: **who owns the network rules?** ([[cisco-networking-aci]])

- **Possible division:** ACI carries the physical network and connects the buildings. NSX does the segments and the firewall *between machines*.
- **The trap:** both can do both. If a rule can exist in two places, a fault will be searched for in the wrong one. Decide for each kind of rule where it lives, and write it down *before* the installation.
- **Not possible** for the platform according to Broadcom's list: Cisco's virtual switches in place of VMware's own. More on such conditions in [[vcf-migration-path|part 2]].

## 6. A licence that has to report

The long keys with 25 characters are gone. Licences are a file, assigned centrally in VCF Operations. [Two rules](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/licensing/licensing-overview.html) concern operations, and not only purchasing:

1. **Usage has to be reported at least every 180 days.** With a connection to Broadcom it happens by itself. Without one, you export a file, upload it, and import the answer.
2. **If this doesn't happen, the licence expires.** Then there are 90 days. After that the hosts disconnect from vCenter, and no machine can be *started*. Those already running continue.

Read the second point again with a power failure in mind: running machines continue, but after a restart they'd stay off. For an isolated environment, as in industry, this is a **date in the calendar of two named people** and an alert in the monitoring, just like a certificate ([[alerting-on-call]]).

## 7. What does all of this change for the team?

| Earlier | Now |
|---|---|
| Storage, network and VMware experts, each with a product | A platform team with one release plan |
| Update vCenter when there's time | A version *set*, planned and tested as a whole |
| "Which version do we have?" has eleven answers | One |
| Problems are searched between products | More comfortable, but also more dependent on one manufacturer |

The last line is the true trade. You buy less integration work and pay with less freedom. Whether that's good depends on what your team's evenings have been spent on until now.

::: gap Interview the copy of me
- ✏️ Our vRealize portal: which parts of it would be VM Apps today, and is there anything that belongs in All Apps?
- ✏️ How much memory did our management machines need in those days?
- ✏️ Who owned the firewall rules between virtual machines?
:::

::: remember Fleet, instance, domain
One **fleet** with one console. One **instance** for each site. One **domain** for whatever must be updated or fail separately. And the management wants to eat first.
:::

```flashcards
What defines a VCF fleet? | One VCF Operations and one VCF Automation managing one or more instances.
What does each workload domain have of its own? | A vCenter.
By what criterion do you divide domains? | What must be updated or fail separately.
Memory for the management of a first instance, HA small, in 9.1? | 335 GB.
VM Apps or All Apps for workloads coming from Aria Automation? | VM Apps.
What does All Apps need technically? | A cluster with the Supervisor enabled.
How often must licence usage be reported? | At least every 180 days.
What happens 90 days after the licence has expired? | Hosts disconnect from vCenter and no machine can be started. Running ones continue.
```

## References

- Broadcom, *VCF Taxonomy* (9.1): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/overview-of-vmware-cloud-foundation-9/workload-domains-in-vmware-cloud-foundation.html)
- Broadcom, *VCF Fleet Sizing Models* (9.1): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/design/vmware-cloud-foundation-concepts/vcf-fleet-sizing-models-9-x.html)
- Broadcom, *Bimodal Consumption Design for VM Apps and All Apps Workloads*: [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/design/design-library/vcf-automation-deployment-models-9-x/multi-tenancy-design-patterns/shared-tenancy-design.html)
- Broadcom, *Licensing Overview* (9.1): [techdocs.broadcom.com](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/licensing/licensing-overview.html)
