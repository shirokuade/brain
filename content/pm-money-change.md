---
title: Project management deep dive 2: money, contracts and change
group: practice
summary: Who carries the risk in each type of contract, with a target-cost contract calculated to the last unit, two kinds of reserve, three forecasts from the same figures, and a change process that protects the project without stopping it.
order: 1.2
tags: budget, contingency, management reserve, contract types, fixed price, time and materials, target cost, eac, tcpi, change request, change control, scope creep, acceptance, payment milestones, liquidated damages
links: project-management-pmp, pm-schedule, pm-difficult-situations, procurement-vendor-management, tender-rfp-evaluation, risk-management, stakeholder-management, chargeback-finops
---

*Part 2 of the [[project-management-pmp|project management chapter]]. Previous: [[pm-schedule|schedules]]. Next: [[pm-difficult-situations|difficult situations and interview questions]].*

Scope, time and money are often drawn as a triangle. In a project with suppliers there is a fourth corner, **risk**, and the contract decides who is standing in it. All figures here are invented.

## 1. A budget has layers

```mermaid
flowchart TB
  W[Estimated work<br/>860,000] --> B[Baseline<br/>955,000]
  C[Contingency<br/>95,000<br/>known risks] --> B
  B --> T[Approved money<br/>1,050,000]
  M[Management reserve<br/>95,000<br/>the unknown] --> T
```

| Layer | For what | Who may use it |
|---|---|---|
| **Contingency** | Risks in the register: late hardware, a failed interface test | The project manager |
| **Management reserve** | What nobody thought of | The sponsor |

Keep them apart and visible. A hidden reserve ("I added 20% everywhere") disappears in the first budget round, because the person cutting it can't see what it was for. A reserve with a calculation behind it ([[risk-management]]) can be defended, and returned if the risk is over.

## 2. The contract decides who worries

| Type | The supplier is paid | Risk of extra cost | Good when | Watch for |
|---|---|---|---|---|
| **Fixed price** | One agreed sum | Supplier | The result can be described exactly | Every unclear sentence becomes a change request |
| **Time and materials** | Hours used | **You** | Work is unknown: analysis, repair | No reason to finish. Set a ceiling and a review |
| **Unit price** | Per server, user or terabyte | Shared | Quantity unknown, unit known | The minimum quantity |
| **Target cost** | Cost, with the difference shared | Shared | Large, uncertain, long cooperation | You must be able to check the books |

A fixed price is not automatically the safe choice. If the scope is unclear, the bidder either adds a large margin for risk, or bids low and earns the money back through changes. In both cases you pay for the uncertainty. You only choose where.

### A target-cost contract, calculated

- Target cost 1,000,000 and supplier's fee 80,000, so the target price is 1,080,000.
- Differences are shared: 60% buyer, 40% supplier.
- Ceiling price: 1,200,000.

| Real cost | Difference | Supplier's fee | Buyer pays |
|---|---|---|---|
| 900,000 | 100,000 saved | 80,000 + 40,000 = 120,000 | **1,020,000** |
| 1,000,000 | none | 80,000 | **1,080,000** |
| 1,100,000 | 100,000 over | 80,000 − 40,000 = 40,000 | **1,140,000** |
| 1,300,000 | 300,000 over | 80,000 − 120,000 = −40,000 | 1,260,000, limited to **1,200,000** |

Saving helps both, and that is the beauty of it. But look at the last line. Where does the supplier begin to carry everything?

```text
(ceiling − target price) ÷ buyer's share + target cost
= (1,200,000 − 1,080,000) ÷ 0.6 + 1,000,000 = 1,200,000
```

Beyond a real cost of 1,200,000, each extra unit comes out of the supplier's own pocket. From there on they are working on *their* loss and not on your project. Expect the best engineers to leave. If the forecast approaches this point, talk before you reach it.

## 3. Pay for results, not for the calendar

A payment plan is the strongest management tool in a contract, and it is written on one afternoon.

| Milestone | Proof | Share |
|---|---|---|
| Design approved | Signed document | 10% |
| Hardware delivered and checked | Delivery list, serial numbers | 40% |
| Installed and tested | Test report **with our witness** | 25% |
| Accepted after 30 days of operation | No open severe faults | 15% |
| Documentation, training, handover | Operations team signs | 10% |

The last 10% has a purpose. It is the documentation that nobody wants to write. If everything is paid at installation, you will be asking for diagrams for a year.

Write down **how** something is accepted before the work begins: which test, which result, who signs, and within how many days. "To the customer's satisfaction" is an invitation to a dispute.

## 4. Three forecasts from the same numbers

From the overview: budget 1,000,000; after month 4, 300,000 earned, 360,000 spent, 400,000 planned. What will it cost in the end? It depends on what you believe about the past:

| Belief | Calculation | Forecast |
|---|---|---|
| The overrun was a single event | 360,000 + 700,000 | **1,060,000** |
| We go on as before | 1,000,000 ÷ 0.833 | **1,200,000** |
| We go on as before *and* must catch up in time | 360,000 + 700,000 ÷ (0.833 × 0.75) | **1,480,000** |

Show the sponsor all three, with the belief beside each. And if somebody says "we will still make the original budget", calculate what that needs:

```text
work left ÷ money left = 700,000 ÷ 640,000 = 1.09
```

So far each unit of money produced 0.83 of work. From tomorrow it must produce 1.09. What exactly will be a third better on Monday? If there is no answer, the original budget is no longer a plan.

## 5. Change without chaos

Scope doesn't usually grow through one large decision. It grows through twenty sentences that begin with "could you quickly".

```mermaid
flowchart LR
  R[Request<br/>one page] --> A[Effect on time,<br/>money, risk,<br/>operations]
  A --> D{Within my<br/>limit?}
  D -->|yes| P[Project manager<br/>decides]
  D -->|no| S[Sponsor or<br/>steering group]
  P --> U[Update plan,<br/>contract, budget]
  S --> U
  S --> N[Rejected,<br/>with the reason]
```

Three rules make it work:

- **Limits agreed at the start.** For example: up to one week or 10,000, the project manager decides the same day. A process that needs a committee for everything will be avoided by everybody.
- **The effect in one sentence.** Not "this is out of scope", which begins a fight. Rather: "Yes, that is possible. It costs 18,000 and moves the go-live from the 4th to the 18th. Do you want it?" The requester decides surprisingly often that it can wait.
- **Agree before working.** Engineers are helpful, and a supplier's engineer who helps without a written change creates either an invoice or a grudge.

Watch the **sum**. Ten changes of 2% each are a different project, with 1.02¹⁰ = **22%** more. Show the running total in every steering report.

## 6. When a supplier is late

*Typical practice.* The contract may name **liquidated damages**, for example 0.5% a week up to 10%. Before you send the letter, calculate. On a 1,000,000 contract that is 5,000 a week. If the delay costs you 25,000 a week, the damages don't repair anything. They are a signal, and the real tools are others:

1. Ask for the supplier's **recovery plan**, with names and dates, in writing.
2. Check your own side. Did we approve the design on time? Was the room ready? The supplier's lawyer will ask.
3. Accept **partial delivery** if it frees the critical path.
4. Go up one level on both sides, early and politely.
5. Send the formal notice **within the contract's time limit**, even when relations are good. Rights that aren't claimed in time may be lost.

More on choosing suppliers in [[procurement-vendor-management]] and [[tender-rfp-evaluation]].

::: remember Describe, share, prove
Fix the price when you can **describe** the result. **Share** the risk when you can't. Pay when somebody can **prove** it.
:::

```flashcards
Contingency or management reserve: which one does the project manager use? | Contingency, for known risks. The sponsor releases the management reserve.
Who carries the cost risk under time and materials? | The buyer.
Target 1,000,000, fee 80,000, share 60/40, real cost 1,100,000: what does the buyer pay? | 1,140,000.
Work left 700,000, money left 640,000: needed efficiency? | 1.09.
Ten changes of 2% each make how much? | About 22%.
Best answer to a request outside the scope? | Yes, with its price and its new date.
Why hold back the last 10%? | Documentation and handover would otherwise never arrive.
```

## References

- PMI, *PMBOK Guide*: [pmi.org](https://www.pmi.org/standards/pmbok)
- CIPS, *Procurement and supply cycle*: [cips.org](https://www.cips.org/intelligence-hub/procurement/procurement-supply-cycle)
- GAO (2015), *Schedule Assessment Guide*, GAO-16-89G: [gao.gov](https://www.gao.gov/products/gao-16-89g)
