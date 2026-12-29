---
title: Azure architecture (AZ-305 level)
group: cloud
summary: Landing zones, identity with Entra ID, networking, the Well-Architected Framework and how my data-center instincts translate to Azure.
order: 1
tags: azure, az-305, az-104, landing zone, entra id, well-architected, caf, hub and spoke, private endpoint, bicep, terraform
links: era-ai-platform, azure-app-service, cross-tenant-migration, windows-server-ad, certifications, enterprise-architecture, kubernetes, object-storage-s3
---

I hold **Microsoft Certified: Azure Solutions Architect Expert (AZ-305, 2026)** and **Azure Administrator Associate (AZ-104, 2026)**, and I design Azure hosting for business applications today ([[era-ai-platform]]).

## The mental model: data center → Azure

| Data-center concept I know | Azure equivalent |
|---|---|
| Two data centers + DR | **Availability zones** (separate DCs in a region) + **paired regions** |
| VMware cluster | VM Scale Sets, **Azure VMware Solution**, or PaaS (App Service, AKS) |
| VLANs, firewalls, ACI contracts | **VNets, subnets, NSGs, Azure Firewall**, private endpoints |
| Active Directory | **Microsoft Entra ID** (+ AD DS for legacy) |
| NetApp | Azure Files, **Azure NetApp Files**, managed disks, Blob |
| NetBackup | **Azure Backup**, Recovery Services vaults; **Azure Site Recovery** for DR |
| vRealize catalogue + chargeback | **Azure Policy**, management groups, tags, **Cost Management** |
| Splunk / SCOM | **Azure Monitor**, Log Analytics, Application Insights |

## A landing zone in one picture

```mermaid
flowchart TB
  T[Entra ID tenant] --> MG[Management groups<br/>policy & RBAC inheritance]
  MG --> PL[Platform subscriptions]
  MG --> LZ[Landing-zone subscriptions<br/>one per app / environment]
  PL --> HUB[Hub VNet<br/>Firewall · VPN/ExpressRoute · DNS]
  LZ --> SP1[Spoke VNet: app A]
  LZ --> SP2[Spoke VNet: app B]
  HUB <-- peering --> SP1
  HUB <-- peering --> SP2
  HUB --- ONP[On-prem data center]
```

The **Cloud Adoption Framework (CAF)** defines landing zones: identity, management groups, policy, networking (hub-and-spoke or Virtual WAN), and subscriptions as units of scale and billing.

## Well-Architected Framework: five pillars

::: remember "CROPS"
**C**ost optimisation · **R**eliability · **O**perational excellence · **P**erformance efficiency · **S**ecurity. Every design review should touch all five.
:::

## AZ-305 design areas

1. **Identity, governance and monitoring**: Entra ID, RBAC, Policy, management groups, logging.
2. **Data storage**: SQL options (Azure SQL DB, Managed Instance, SQL on VM), Cosmos DB, storage tiers and redundancy (LRS/ZRS/GRS).
3. **Business continuity**: backup, Site Recovery, zone/region redundancy, RTO/RPO mapping.
4. **Infrastructure**: compute choice, networking, migration (Azure Migrate), app architecture.

## Infrastructure as code

**Bicep** (Azure-native, compiles to ARM templates) and **Terraform** (multi-cloud). My CV lists both. Rule of thumb: Bicep for Azure-only shops, Terraform when the company is multi-cloud or already uses it.

```flashcards
Five Well-Architected pillars? | Cost optimisation, reliability, operational excellence, performance efficiency, security.
Availability zone vs region pair? | Zone: separate DC inside a region. Pair: two regions for geo-DR.
What groups subscriptions for policy? | Management groups.
Private endpoint? | A private IP in your VNet for a PaaS service, so traffic stays off the public internet.
Storage redundancy options? | LRS, ZRS, GRS, GZRS (and read-access RA-GRS/RA-GZRS).
```

## References

- Microsoft Azure Well-Architected Framework: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/well-architected/)
- Cloud Adoption Framework, Azure landing zones: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/)
- Exam AZ-305 study guide: [learn.microsoft.com](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-305)
