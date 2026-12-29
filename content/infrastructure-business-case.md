---
title: Cost deep dive: the business case for infrastructure, own room or cloud
group: practice
summary: Five years of the same 100 machines, once bought and once rented. Why the answer changes with one assumption, what money in the future is worth, the costs both sides forget, the price of one invoice, and seven interview questions with finance on the other side of the table.
order: 8.1
tags: business case, tco, npv, discounting, cloud versus on premises, break even, sensitivity, capex, opex, depreciation, unit cost, finops, cost optimisation, interview questions, finance
links: chargeback-first-year, chargeback-finops, capacity-forecast-practice, capacity-planning, azure-cost-design-questions, vmware-broadcom-changes, project-bcp-chargeback, stakeholder-management, pm-money-change, tender-rfp-evaluation, architecture-worked-case
---

*A deep dive that continues [[chargeback-finops|chargeback, showback and FinOps]]. It goes together with [[capacity-forecast-practice|the forecast]]. Next: [[chargeback-first-year|the first year of chargeback]].*

I built a pricing and chargeback model together with finance ([[project-bcp-chargeback]]). This page is about the question that comes *before* a price: should we spend the money at all, and where? The example is invented.

## 1. Two worlds under one roof

The old quarrel "cloud or own room" has turned out quite unspectacularly: both. In the Uptime Institute's survey for 2026, [46% of company IT ran in third-party facilities and 44% in the companies' own data centres](https://assets.theregister.com/2026/07/30/20267/). For the first time the others were ahead, by two points. And of the FinOps practitioners surveyed this year, [48% also look after data-centre costs](https://data.finops.org/), after 36% the year before.

So the interesting question isn't which is better. It's: *for these 100 machines, over this time, with this team?*

## 2. The same 100 machines

They run day and night, with an even load.

```text
                              Own room        Cloud
At the start                   600,000       80,000   (migration)
Each year                      180,000      330,000
Over 5 years                 1,500,000    1,730,000
```

230,000 in favour of the own room. Is that the answer? Look at *when* they cross:

| Used for | Own room | Cloud | Cheaper |
|---|---|---|---|
| 2 years | 960,000 | 740,000 | Cloud |
| 3 years | 1,140,000 | 1,070,000 | Cloud |
| **3.5 years** | | | **Equal** |
| 5 years | 1,500,000 | 1,730,000 | Own room |
| 7 years | 1,860,000 | 2,390,000 | Own room |

Everything hangs on a single question that isn't technical: **will we still need these machines in three and a half years?** If the business is being sold in two years, the "more expensive" way is the right one. That's what you have to discuss, and not the price of a gigabyte.

## 3. Money later is worth less

€100 today and €100 in five years aren't the same. With the first you could do something in the meantime. Finance calculates this with an interest rate, say 8%:

```text
Value today = amount ÷ 1.08 ^ years

Own room   600 + 180 for each of 5 years    = 1,319,000
Cloud       80 + 330 for each of 5 years    = 1,398,000
```

The advantage shrinks from 230,000 to 79,000, because with the own room you pay a lot *early*. It's called **net present value**. You don't have to be able to derive it. But ask finance for their rate *before* you calculate, use it, and they'll listen to you in a different way.

**And the famous capex and opex?** An investment is spread over years in the books, rent counts at once. Some companies prefer one, some the other, depending on debts, taxes and the budget rules. It can decide the matter without having anything to do with the total cost. So ask: *"Do you have more room in the investment budget or the running one?"*

## 4. What both sides forget

| Forgotten in the own room | Forgotten in the cloud |
|---|---|
| The room, power, cooling, fire protection | Data going out |
| The spare hosts that must stand empty | Logs, monitoring, backups, IP addresses |
| The working time for updates at night | Somebody who watches the bill |
| The next replacement in year 5 | Software licences that cost more there |
| | Both in parallel during the move |

The biggest mistake is the same on both sides: **unequal comparisons.** The cloud price for machines of the same size, although two thirds of them could be smaller. Or the own room without salaries, "because the people are there anyway". Either count them on both sides, or on neither.

And quantity has its place too. Can the machines be switched off at night and on weekends? 50 hours of 168 are 30%. For test systems like that, the cloud beats every room. For a database that's always at work, it seldom does.

## 5. Turn the screws

A business case with a single result is a claim. Change one assumption at a time and see what happens:

```mermaid
flowchart TD
  A[Own room is ahead<br/>by 230,000<br/>over 5 years] --> B[Used for 7 years:<br/>own room ahead<br/>by 530,000]
  A --> C[Cloud 30% cheaper<br/>by commitment:<br/>cloud ahead by 265,000]
  A --> D[Half a person more<br/>on site, 60,000 a year:<br/>cloud ahead by 70,000]
```

Two of three small turns reverse the result. So the honest sentence is: *"On paper the own room wins, but only if we can't get the discount and need nobody extra."*

The assumption that turns the result round is the one that belongs in the meeting. All others belong in the appendix.

## 6. The price of one invoice

"IT costs 6% more than last year." Good or bad? Nobody can say. Try it with the unit that the business lives on:

| | Last year | This year |
|---|---|---|
| Cost of the invoice system | 420,000 | 445,000 (+6%) |
| Invoices | 480,000 | 600,000 |
| **Cost per invoice** | **€0.88** | **€0.74** (−15%) |

The same truth, told differently. It's the number with which an infrastructure person becomes a partner. Choose *one* for each large service: per invoice, per patient, per desktop, per barrel. It doesn't have to be exact to the cent. It has to be calculated in the same way each year.

## 7. Saving, in the right order

1. **Switch off** what nobody needs. Saves 100% of it.
2. **Make smaller** what's too large.
3. **Switch on only when needed.**
4. **Buy better:** commitments, framework contracts, fewer licensed cores.
5. **Rebuild.** Only now. It's the most interesting and the most expensive.

Many begin with 4, because one signature is enough. But then they've signed for three years of discount on machines that step 1 would have removed ([[azure-cost-design-questions]]). According to this year's survey the easy savings have mostly been made, and what's left is [many small ones](https://data.finops.org/). So give the people who can do it, the developers and application owners, their own number and not a central campaign.

## Seven interview questions

**1. Is the cloud cheaper?**
"For something that varies, is small, or won't live long: usually. For a large, constant load over five years: often not. I'd calculate it for the specific case and name the assumption on which it turns. And cost isn't the only reason: speed and services that we couldn't build ourselves count too."

**2. How do you build a business case?**
"First the option of doing nothing, with its cost. Then two real alternatives, each complete over the same time. Then I discount with finance's rate, and turn the three most uncertain assumptions. In the end there's one recommendation and the condition under which it would be wrong."

**3. Cut the infrastructure budget by 15%.**
"I'd ask by when, and whether risk may rise. Then I'd bring three lists: what goes without anybody noticing, what is noticed (a smaller promise, slower help), and what I advise against, with the reason. The business picks from the second one. What I don't do is cut 15% everywhere, because that hits backup and patches as well."

**4. What does your service cost?**
"This much a year, and this much per user. A third is licences, a quarter people." *(Know this for your own service, and know what isn't included.)*

**5. How do you justify spending on something that prevents a failure?**
"With probability times damage, as a range, and with an example that everybody remembers. Then I offer three levels of protection with a price. The decision about the remaining risk belongs to the business, in writing." ([[risk-management]])

**6. Finance and IT don't understand each other. What do you do?**
"I learn their words: depreciation, accrual, net present value. And I bring them into the design of the model at the start. In the chargeback project the price model was built together with finance." *(Add what really was the hardest point.)*

**7. A project promises to save two million. How do you check it?**
"I ask which line in which budget will be smaller, in which month, and who has agreed to that. If nobody will give up a budget, then it's saved time and not saved money. It may still be good, but we shouldn't call it two million."

::: gap Interview the copy of me
- ✏️ Which unit would fit my services: per user, per invoice, per desktop?
- ✏️ Question 6: what was the most difficult point with finance in the price model?
- ✏️ Which saving promised by a project never arrived in a budget?
:::

::: remember How long, equal, turn, unit
**How long** will we need it? Compare **equal** things. **Turn** the assumptions. Tell it in the business's **unit**.
:::

```flashcards
Own room 600 + 180 a year, cloud 80 + 330 a year: when are they equal? | After about 3.5 years.
What is net present value? | Future payments converted into today's money with an interest rate.
Why does discounting favour the cloud in the example? | The own room pays much of its cost at the start.
Most frequent mistake in comparisons? | Comparing unequal things, such as salaries on one side only.
Office hours only: how much of the week is that? | About 30% (50 of 168 hours).
Cost +6%, invoices +25%: what happens to the unit cost? | It falls by about 15%.
First two steps in saving? | Switch off, then make smaller. Discounts come later.
How do you test a promised saving? | Ask which budget line will be smaller, when, and who has agreed.
```

## References

- The Register (July 2026), on the *Uptime Institute Global Data Center Survey 2026*: [theregister.com](https://assets.theregister.com/2026/07/30/20267/)
- FinOps Foundation, *State of FinOps 2026*: [data.finops.org](https://data.finops.org/)
- Storment, J. R., Fuller, M. (2023). *Cloud FinOps*, 2nd ed. O'Reilly. ISBN 9781492098355.
- Brealey, R., Myers, S., Allen, F., *Principles of Corporate Finance* (net present value). McGraw-Hill.
