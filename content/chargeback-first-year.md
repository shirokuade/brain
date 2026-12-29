---
title: Cost deep dive 2: the first year of chargeback
group: practice
summary: The rate card was the easy part. Finding an owner for a thousand machines, the first bill and the complaints it brings, a dispute process, four ways to split shared costs, a year-end gap worked out in numbers, legal entities, Kubernetes and AI, and seven interview questions.
order: 8.2
tags: chargeback, showback, cost allocation, metering, ownership, tagging, shared costs, dispute process, true-up, transfer pricing, kubernetes cost, opencost, ai cost, finops, interview questions
links: chargeback-finops, infrastructure-business-case, project-bcp-chargeback, vrealize-automation, private-cloud-day-two, service-ownership-lifecycle, service-owner-year, stakeholder-management, steering-committee-practice, llm-gateway-observability, kubernetes-operations, capacity-planning
---

*A deep dive that continues [[chargeback-finops|chargeback, showback and FinOps]]. Previous: [[infrastructure-business-case|own room or cloud]].*

I built a pricing and chargeback model together with finance for a VMware private cloud. That story is in [[project-bcp-chargeback]]. This page describes what typically happens in the twelve months after such a rate card is approved. The company, the names and all amounts here are invented.

The company has 1,000 virtual machines and four business units. The platform costs 1,200,000 a year. The rate card from the [[chargeback-finops|overview]] is approved: 5.95 for a vCPU, 1.49 for a GB of memory and 0.048 for a GB of storage, each per month.

```mermaid
flowchart LR
  A[Month 1–3<br/>find the<br/>owners] --> B[Month 4–6<br/>show, but<br/>don't charge]
  B --> C[Month 7<br/>first real<br/>bill]
  C --> D[Month 8–11<br/>disputes,<br/>returns]
  D --> E[Month 12<br/>close the<br/>gap]
```

## 1. Whose machine is this?

A price multiplied by a machine without an owner is a cost that comes back to IT. So the first quarter isn't about money at all. It's about a list.

The team exports all machines from vCenter and compares them with the CMDB and with the finance system's list of cost centres:

| Result of the comparison | Machines | What happens |
|---|---|---|
| Owner known, cost centre valid | 800 | Ready |
| Owner has left, or the cost centre is closed | 140 | Ask the head of that department |
| No information at all | 60 | Look for traces |

For the last 60, the useful traces are who logged in, which systems it talks to, who ordered the backup, and what the name might mean. If nobody answers after that, a careful sequence follows. **Announce** it with a date. **Disconnect the network** for two weeks, because that can be undone in a minute. **Switch it off** for a month. **Keep a backup** and delete the machine.

::: tip Check the calendar before you switch anything off
A machine that is used only for the yearly closing looks dead for eleven months. Ask finance and HR about yearly jobs before you call anything unused.
:::

**Then close the door.** Cleaning up is pointless if new machines arrive without an owner. The FinOps Foundation describes the mature state as ownership fields that are ["enforced as a precondition for provisioning"](https://www.finops.org/framework/capabilities/allocation). In a self-service portal this is one required field, with a list to choose from and no free text ([[vrealize-automation]]). Free text gives you "Finance", "finance dept" and "FIN" in the first week.

**An owner is a role, not only a person.** Store the cost centre, the service and a named contact. People change jobs, and services remain.

## 2. Three months of bills that cost nothing

In month 4, each unit receives a statement. It says clearly: *for information, nothing will be charged before July.*

A good statement fits on one page and answers four questions:

```text
Sales, April                                    This month   Last month
  Machines                                             212          209
  Compute and memory                                 9,870        9,640
  Storage                                            2,410        2,395
  Total                                             12,280       12,035

What changed:     3 new machines for the web shop
Largest service:  Web shop, 4,150
Probably unused:  11 machines, 1,020 a month   (list attached)
Questions:        cost@example.com, answer within 5 working days
```

The line "what changed" is read first, and the line "probably unused" pays for the whole exercise. If the units return 90 machines at 57 each per month, that is 61,560 a year at list price.

Be careful with this number in front of finance. Returning a machine **doesn't lower the company's bill** on that day. The hosts are already bought. The saving becomes real when the freed space means that you *don't* buy the next host, or renew fewer licences. Say "61,560 of capacity is free again", and then say what it lets you postpone.

## 3. The first real bill

In month 7, money moves. For this, three things must have been agreed with finance beforehand:

1. **Where the budget comes from.** Before, IT held the 1,200,000. If the units must now pay, the money must be moved to them first, usually based on the months of showback. Without this step, a unit receives a bill for something that it never had a budget for, and the project is finished politically.
2. **When it is booked.** For example, usage is closed on day 2, the statement goes out on day 4, and finance books on day 6. Late IT numbers delay the whole company's monthly closing.
3. **What happens with errors.** Corrections go into the *next* month and are listed as a separate line. Never change a bill that was already sent.

### Disputes, and how to end them

Complaints are a good sign, because somebody is reading. Most fall into five types:

| Complaint | What is often behind it | Answer |
|---|---|---|
| "That isn't ours" | A wrong owner | Correct it, credit it next month, fix the source |
| "We hardly use it" | Reserved, not used | Show the usage and offer a smaller size |
| "The cloud is cheaper" | A comparison without backup, support or licences | Compare the same scope ([[infrastructure-business-case]]) |
| "We didn't know" | The price came after the order | Show the price in the order form |
| "We won't pay" | A disagreement about the model itself | Not a billing question: the sponsor decides |

A dispute process needs only four lines. *Objections within 10 working days. The first answer within 5. The amount stays booked until it's decided. If we don't agree, finance and the head of the unit decide together.* The third line matters most. If an objection stops the payment, everybody objects.

## 4. Costs that belong to nobody

The backup system, the monitoring, the network and the directory serve everyone. How do you split 90,000 a year of these costs? The [FinOps Framework](https://www.finops.org/framework/capabilities/allocation) names proportional, fixed and even splits. Here are the four units with their own costs:

| Unit | Own cost | Even split | Proportional | Mixed |
|---|---|---|---|---|
| Production | 600,000 | 22,500 | 54,000 | 43,500 |
| Sales | 300,000 | 22,500 | 27,000 | 25,500 |
| Finance | 80,000 | 22,500 | 7,200 | 12,300 |
| Laboratory | 20,000 | 22,500 | 1,800 | 8,700 |

- **Even** looks fair until you see the laboratory. It would pay more for the shared part than for everything it uses itself.
- **Proportional** is easy to explain and usually accepted. Its weakness is that a unit that grows also pays for things that didn't grow with it.
- **Mixed** splits a third evenly, as a base fee for being connected, and the rest proportionally.
- **By a better measure:** backup by stored terabytes, or a service desk by tickets. This is the most accurate, and each measure needs data that somebody maintains.

Choose *proportional* unless you have a strong reason, and write the reason down. Precision that nobody can follow creates more disputes than it solves. Whatever you choose, show shared costs **as a separate line**. People accept a visible share more easily than a price that is mysteriously higher.

## 5. December: the gap

The rates assumed that 70% of the platform would be sold. What really happened:

```text
              Planned       Sold       Share      Recovered
vCPU            5,600      5,040        90%         360,000
Memory, GB     22,400     20,160        90%         360,000
Storage, TB       700        644        92%         368,000
                                                  ---------
Recovered                                         1,088,000
Cost of the platform                              1,200,000
Gap                                                 112,000   (9.3%)
```

Part of this gap is a **success**. The units returned machines because they saw a price. This is exactly what you wanted, and in the first year it costs you money.

Who carries the 112,000? There are three usual answers:

1. **Distribute it afterwards** (a *true-up*). The books are clean, and everybody receives an unexpected bill in December. People remember that for years.
2. **Raise next year's rates.** This is simple and dangerous. Higher prices drive customers away, which raises the prices again. If a fifth of the sold capacity leaves and the cost stays, the vCPU rate goes from 5.95 to 7.44.
3. **IT keeps it as a visible item called unused capacity.** This is the most honest version. Unused space is partly a reserve that the company needs for growth and for a failed host, and partly a decision by IT about what to buy. The unit that has returned a machine shouldn't pay for it.

A good compromise is a rule set **before** the year starts: "IT carries a gap up to 10%. Above that, the steering group decides." In this example, 9.3% stays within the rule, and December is quiet.

::: remember Owner, show, charge, close
Find the **owner**. **Show** the cost for months. **Charge** only when the budget has moved. Agree in January how you will **close** the gap in December.
:::

## 6. When the customer is another company

Inside one legal entity, chargeback is bookkeeping. Between a parent and its subsidiaries, it's a **sale**, with invoices, VAT and tax rules. The tax authority in each country asks two questions.

**Was there a benefit?** The *benefit test* asks whether an independent company would have paid for this service, or done it itself. A subsidiary that never used the platform can't be charged for it simply because there is a key that says so.

**Is the price one that strangers would agree on?** For simple supporting services, the OECD guidelines offer a [simplified approach: cost plus 5%](https://kpmg.com/ch/en/insights/taxes/transfer-pricing-low-value-adding-intercompany-services.html), without a market study but with documentation. IT support can qualify. Countries apply this differently, and Ireland's tax authority, for example, has asked to [keep costs that are only passed on out of the mark-up](https://revenue.ie:443/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-35a/35a-01-03.pdf). In 2026 the OECD has been [revising this chapter](https://taxnews.ey.com/news/2026-2539-oecd-hosts-public-consultation-on-revisions-to-chapter-vii-of-the-oecd-transfer-pricing-guidelines-on-intra-group-services). The new text wasn't final at the end of the year.

You don't need to master this. You need to know that the question exists, ask the tax department in month 1 and keep what they'll need: the contract, the usage data and the calculation. This page isn't tax advice.

## 7. Kubernetes and AI: one server, many tenants

A virtual machine has an owner. A Kubernetes node has thirty containers from five teams. The question becomes: what did each one *take away from the others*?

The open [OpenCost specification](https://www.opencost.io/docs/specification) answers it with one rule. A workload costs **the larger of what it requested and what it used**. If you reserve and don't use it, you still block it.

A node with 16 cores and 64 GB costs 600 a month. We give half of that to processors and half to memory, so 18.75 for a core and 4.69 for a GB:

| Team | Requested | Used | Counted | Cost |
|---|---|---|---|---|
| A | 6 cores, 20 GB | 3 cores, 30 GB | 6 cores, 30 GB | 253 |
| B | 4 cores, 12 GB | 5 cores, 10 GB | 5 cores, 12 GB | 150 |
| C | 2 cores, 8 GB | 1 core, 4 GB | 2 cores, 8 GB | 75 |
| *Idle* | | | *3 cores, 14 GB* | *122* |

The idle 122 is the same problem as the gap in December, only smaller. The specification allows it to be shared evenly, proportionally or by another measure. Showing it as its own line is again the better start, because the platform team is the one that can reduce it.

For language models, the unit changes again. A shared model is usually measured in **tokens per team**, counted at the gateway ([[llm-gateway-observability]]). On your own graphics cards, the cost hardly depends on the number of tokens, since the card costs the same when it's idle. So use the same two steps as before: the yearly cost, divided by the tokens you *expect* to serve and not by the maximum of the card.

::: gap Interview the copy of me
- Which costs did our model charge for, and which did it leave out on purpose?
- ✏️ Was it used as showback, as chargeback, or both, and for how long?
- ✏️ Which complaint about a price was justified, and what did we change?
:::

## Seven interview questions

**1. How would you introduce chargeback in a company that has never had it?**
Ownership data first, then at least three months of statements without payment, then real charging. The budget moves to the units before the first bill. I'd start with one unit that is interested, because its questions improve the model for the rest.

**2. A business unit says that the public cloud is cheaper. What do you answer?**
It may be right, so I'd compare the same scope: backup, support, licences, network traffic and the hours of the people who run it. If the cloud is still cheaper for this workload, it should go there. I'd also say which costs stay behind in the company when it leaves.

**3. How do you treat unused capacity?**
As a visible line that IT owns. A planned reserve is part of the service and belongs in the rate. What goes beyond it is the result of IT's purchasing, and hiding it in the price punishes the customers who stay.

**4. Even or proportional: how do you split shared costs?**
Proportional by default, since it's simple and small units aren't crushed. I'd use a better measure where it is available for free, such as terabytes for backup. I'd always show it separately.

**5. After a year, usage has fallen and you haven't recovered the cost. Has the model failed?**
No, if usage fell because waste was returned. I'd separate returned waste from lost customers. The first means that we can buy less next time. The second is a signal about price or quality.

**6. How do you charge for a shared Kubernetes cluster?**
By namespace and team label, with the larger of request and usage for each container. Idle capacity and the control plane are shown separately. Labels are required at deployment, because nobody adds them later.

**7. When would you *not* introduce chargeback?**
When it costs more than it changes. In a small company with one budget, a monthly showback and a conversation about the ten largest services give most of the effect. Charging also hurts where you want people to experiment. There, a free allowance with an end date works better.

```flashcards
What must be solved before the first bill? | Who owns each machine, with a valid cost centre.
Safest first step with a machine nobody claims? | Disconnect its network, since that can be undone in a minute.
Why must budget move before charging starts? | Otherwise units receive a bill for something they have no budget for.
Should an objection stop the payment? | No. It stays booked until decided, or everyone objects.
Weakness of an even split of shared costs? | A small unit can pay more for the shared part than for its own use.
What is a true-up? | Distributing the difference between recovered and real cost afterwards.
What does the benefit test ask? | Would an independent company have paid for this service?
OpenCost's rule for the cost of a workload? | The larger of what it requested and what it used.
```

## References

- FinOps Foundation, *Allocation* capability: [finops.org](https://www.finops.org/framework/capabilities/allocation)
- OpenCost, *Specification*: [opencost.io](https://www.opencost.io/docs/specification)
- KPMG Switzerland, *Low value-adding intercompany services*: [kpmg.com](https://kpmg.com/ch/en/insights/taxes/transfer-pricing-low-value-adding-intercompany-services.html)
- EY (30 November 2026), *OECD public consultation on Chapter VII, intra-group services*: [taxnews.ey.com](https://taxnews.ey.com/news/2026-2539-oecd-hosts-public-consultation-on-revisions-to-chapter-vii-of-the-oecd-transfer-pricing-guidelines-on-intra-group-services)
- Irish Revenue, *Tax and Duty Manual 35A-01-03* (periods before 2020): [revenue.ie](https://revenue.ie:443/en/tax-professionals/tdm/income-tax-capital-gains-tax-corporation-tax/part-35a/35a-01-03.pdf)

*Checked in December 2026.*
