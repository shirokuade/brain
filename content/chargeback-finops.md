---
title: Chargeback, showback and FinOps
group: practice
summary: How to turn infrastructure cost into unit prices, how to bill or show it, and how the same idea became FinOps in the cloud.
order: 8
tags: chargeback, showback, finops, unit cost, tco, cost allocation, tagging, private cloud pricing, cloud cost
links: project-bcp-chargeback, service-ownership-lifecycle, vrealize-automation, capacity-planning, oracle-licensing, azure-architecture
---

As infrastructure and cloud architect I **created a pricing and chargeback model with finance** for the VMware private cloud, positioning IT as a service provider to subsidiaries ([[project-bcp-chargeback]]).

## From cost to price

```mermaid
flowchart LR
  CP[Cost pool<br/>hardware depreciation, licences,<br/>support, DC power & space, people] --> AL[Allocate to services<br/>VM, storage tier, backup, VDI]
  AL --> UR[Unit rate<br/>cost ÷ expected units<br/>at target utilisation]
  UR --> ME[Metering<br/>usage per business unit]
  ME --> BILL[Showback report<br/>or chargeback invoice]
  BILL --> BEH[Behaviour change<br/>reclaim, right-size]
  BEH --> ME
```

Example unit rates: per vCPU-month, per GB-RAM-month, per GB-month of storage per tier, per GB protected by backup, per VDI desktop-month.

::: remember Showback before chargeback
**Show the bill for a few months, then send it.** People change behaviour when they see costs; they fight when surprised by invoices.
:::

## Typical pitfalls

- **Under-recovery**: rates based on 100% utilisation never cover costs. Price at a realistic target utilisation.
- **Too many line items**: keep the catalogue simple enough to understand.
- **Licences hidden in "VM" price**: Oracle or Windows Datacenter costs must land on the services that cause them ([[oracle-licensing]]).

## FinOps: the cloud version

The **FinOps Foundation** defines FinOps as an operational framework and cultural practice that maximises the business value of cloud through collaboration between engineering, finance and business. Its lifecycle has three phases: **Inform → Optimize → Operate**. Tagging plays the role my metering did; reservations and savings plans replace hardware purchase decisions.

```flashcards
Showback vs chargeback? | Showback reports cost; chargeback bills it.
Why not price at 100% utilisation? | You would under-recover costs; price at a realistic target.
FinOps phases? | Inform, Optimize, Operate.
Cloud equivalent of metering by business unit? | Resource tagging + cost allocation.
```

## References

- FinOps Foundation, *FinOps Framework*: [finops.org/framework](https://www.finops.org/framework/)
- FinOps Foundation, *Invoicing & Chargeback* capability: [finops.org](https://www.finops.org/framework/capabilities/invoicing-chargeback/)
