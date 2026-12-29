---
title: Chargeback, showback and FinOps
group: practice
summary: Turning a pile of infrastructure cost into a price people accept. A complete worked rate card, the choice of utilisation that decides whether you recover your cost, showback before chargeback, how prices change behaviour, and the same discipline in the cloud.
order: 8
tags: chargeback, showback, finops, unit cost, rate card, tco, depreciation, cost allocation, tagging, utilisation, private cloud pricing, cloud cost, unit economics
links: chargeback-first-year, infrastructure-business-case, project-bcp-chargeback, service-ownership-lifecycle, vrealize-automation, capacity-planning, oracle-licensing, azure-architecture, stakeholder-management, llm-gateway-observability
---

*This page is the overview. Two deep dives follow: [[infrastructure-business-case|the business case, own room or cloud]] and [[chargeback-first-year|the first year of chargeback]].*

As infrastructure and cloud architect I **built the pricing and chargeback model with finance** for a VMware private cloud, which presented IT as a service provider to the group's subsidiaries ([[project-bcp-chargeback]]). The numbers below are invented to show the method.

## Why put a price on a server?

When infrastructure is free, demand has no limit and nobody returns anything. A price does three jobs. It **recovers cost**, it **makes waste visible** to the person who can stop it, and it turns "IT is expensive" into a conversation about **which** service, **how much** of it, and **whether** it is worth it.

## A rate card, step by step

**1. The yearly cost pool**

| Cost | Calculation | Per year |
|---|---|---|
| Servers | 1,500,000 ÷ 5 years | 300,000 |
| Storage | 1,000,000 ÷ 5 years | 200,000 |
| Hypervisor and management licences | Subscription | 250,000 |
| Hardware support | | 100,000 |
| Power, cooling, space | | 100,000 |
| People who run it | | 250,000 |
| **Total** | | **1,200,000** |

**2. Split it over what customers can count.** Say compute carries 800,000 and storage 400,000. Within compute, divide the cost between processor and memory. A half-and-half split is a common simple start.

**3. Divide by what you expect to sell, not by what you own**

```text
Installed for sale:   8,000 vCPU,  32,000 GB memory,  1,000 TB storage
Expected to be sold:  70%  →  5,600 vCPU,  22,400 GB,  700 TB

vCPU      400,000 ÷ 5,600 ÷ 12   =  5.95 per vCPU per month
Memory    400,000 ÷ 22,400 ÷ 12  =  1.49 per GB per month
Storage   400,000 ÷ 700,000 ÷ 12 =  0.048 per GB per month
```

**4. A price someone can recognise.** A machine with 4 vCPU, 16 GB and 200 GB costs 23.8 + 23.8 + 9.5, about **57 a month**.

**The mistake that sinks models** is in step 3. Dividing by the full 8,000 vCPU gives a rate of 4.17, which looks more attractive. With 70% sold it recovers only 70% of the cost, and the platform loses 360,000 a year while everyone praises its prices. Then the opposite trap: if customers leave and the same cost is spread over fewer of them, rates rise and more leave. Agree in advance who carries unused capacity. A strategic platform usually needs a central budget for its first two years.

## Showback, then chargeback

| | Showback | Chargeback |
|---|---|---|
| What happens | You report what each unit used and what it would cost | The amount moves between budgets |
| Needs | Metering and tidy ownership data | Finance, tax and legal agreement, a dispute process |
| Changes behaviour | Somewhat | Strongly |
| Risk | Reports nobody reads | Arguments about cents |

Run showback for several months first. It exposes wrong owners and strange numbers while they are still embarrassing and not yet expensive. Between separate legal entities, such as subsidiaries, real invoices raise transfer-pricing and tax questions, so **finance designs that part, not IT**.

## Prices are design decisions

People respond to what you charge for, so choose deliberately:

- **Charge for what was reserved, not only for what was used.** A large idle machine blocks capacity for others.
- **Show expensive software separately.** If an Oracle licence hides inside "VM price", everyone subsidises it and no one questions it ([[oracle-licensing]]).
- **Make the right choice the cheap one.** A lower price for automatic expiry fills the test environment with things that disappear by themselves.
- **Keep the card on one page.** Ten lines people understand beat sixty precise ones.

## FinOps: the same discipline, faster

In the cloud, engineers spend money by deploying, so finance can't act as gatekeeper before each purchase. The FinOps Foundation's 2026 definition calls FinOps "an operational framework and cultural practice which maximizes the business value of **technology**". The word used to be *cloud*. The framework now covers SaaS, **data centres**, data platforms and AI as well ([2026 update](https://www.finops.org/insights/2026-finops-framework/)), which brings on-premises chargeback back into the same field.

| Phase | Question | On-premises equivalent |
|---|---|---|
| **Inform** | Who spends what, and on what? | Metering, the rate card |
| **Optimize** | What can be smaller, off, or bought better? | Reclaiming, right-sizing, vendor negotiation |
| **Operate** | How do we keep it that way? | Quotas, leases, monthly review |

The mature measure is **unit cost**: cost per invoice processed, per active user, per thousand answers from an assistant. A bill that rises 20% while the business doubles is good news, and only a unit cost can say so.

::: remember Pool, split, divide, show
**Pool** the cost. **Split** it into things people can count. **Divide** by what you will really sell. **Show** it before you charge it.
:::



```flashcards
Three jobs of a price on infrastructure? | Recover cost, make waste visible, make value discussable.
Divide the cost pool by what? | Expected sold capacity, not installed capacity.
What happens if rates assume 100% sold and you sell 70%? | You recover only 70% of the cost.
Showback versus chargeback? | Showback reports the cost; chargeback moves the money.
Why charge for reserved, not just used, capacity? | Idle reservations still block others.
What did FinOps widen to in 2026? | From cloud to technology, including data centres and AI.
Best mature measure of spending? | Unit cost, such as cost per transaction or per user.
```

## References

- FinOps Foundation (2026), *2026 FinOps Framework*: [finops.org](https://www.finops.org/insights/2026-finops-framework/)
- FinOps Foundation, *Invoicing & Chargeback* capability: [finops.org](https://www.finops.org/framework/capabilities/invoicing-chargeback/)
- Storment, J. R., Fuller, M. (2023). *Cloud FinOps*, 2nd ed. O'Reilly. ISBN 9781492098355.
- Hamilton, J., cost models for large data centres: [perspectives.mvdirona.com](https://perspectives.mvdirona.com/)
