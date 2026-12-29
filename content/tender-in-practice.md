---
title: Tenders deep dive: writing the document, running the evaluation, defending the decision
group: practice
summary: A storage tender from the first market talk to the last question from a losing bidder. How to cut 180 requirements to the ones that matter, compare five-year cost, deal with a price that looks too good, and keep a file that survives a challenge.
order: 17.1
tags: tender, rfp, evaluation, requirements, abnormally low tender, whole-life cost, market consultation, clarification, debrief, standstill, procurement, lou, luf, interview questions
links: tender-rfp-evaluation, procurement-vendor-management, proof-of-concept, contract-negotiation-exit, infrastructure-business-case, risk-in-numbers, service-level-negotiation, nis2-dora-in-practice, stakeholder-management, storage-fundamentals
---

*A deep dive that continues [[tender-rfp-evaluation|Tenders and evaluating bids]].*

The [[tender-rfp-evaluation|overview]] explains the kinds of request, the scoring arithmetic and the EU rules. This page follows one tender from beginning to end. Preparing RFPs and RFQs and evaluating vendors is part of my own work. The company, the bidders and the figures here are invented, and the method is typical practice.

The case: a company needs a new storage platform for five years. The budget is about €2 million.

## 1. Talk to the market before you write

A document written alone in an office describes last year's product. Before writing, invite several suppliers to separate one-hour talks and ask all of them the same questions:

- What would make you decide **not** to bid?
- Which of our draft requirements costs the most, and what would you do instead?
- How long is delivery at the moment, and what does it depend on?
- What do customers of our size usually get wrong in this kind of project?

The first question is the most valuable. If three of four suppliers say that your eight-week delivery is impossible, you have learned it for free. Otherwise you would learn it on the closing day, with one bid on the table.

Keep notes of every talk and give all bidders the same information later. For public buyers in the EU, consulting the market is allowed as long as it doesn't distort competition. A supplier who helped to shape the document must not gain an advantage from it.

## 2. From 180 requirements to 52

Requirements collect like dust. Every team adds its own, nobody removes any, and the old document is copied for the next purchase. The cost becomes visible when you calculate the reading:

```text
180 requirements × 4 bids × 3 min = 2,160 min = 36 h per person
 40 requirements × 4 bids × 3 min =   480 min =  8 h per person
```

Nobody reads carefully for 36 hours. In the long version, the last bids get tired eyes. In the short one, each answer gets a fair reading.

So each requirement passes through three questions:

```mermaid
flowchart TB
  R[A proposed requirement] --> A{Would we reject<br/>the best bid for it?}
  A -->|yes| M[MUST<br/>12 in our case]
  A -->|no| B{Would we pay<br/>more for it?}
  B -->|yes| S[SCORED<br/>40 in our case]
  B -->|no| D[Delete it, or put it<br/>into the contract]
```

The third box is often forgotten. "The supplier shall deliver documentation in English" isn't a competition between bidders. It's a contract term that everyone accepts.

### Describe the need, not the product

| Written like this | What happens | Better |
|---|---|---|
| "Controllers with at least 512 GB of cache" | You buy a data sheet | "95% of 8 KB reads finish within 1 ms at 60,000 operations per second" |
| "Highly available" | Everyone says yes | "The failure of any one controller, disk or switch doesn't interrupt a running database" |
| "Experienced engineers" | Everyone says yes | "Name two engineers. Each has completed two migrations of at least 200 TB in the last three years" |
| "Good support" | Everyone says yes | "On site within four hours, day and night. Show last year's results for one comparable customer" |

A useful requirement says what must be true, **under which conditions**, and **how you'll check it**. If you can't describe the check, the bidder can't describe an honest answer.

### Write the scale before you open a bid

"0 to 5 points" isn't a scale. Say what each number means:

| Points | Meaning for "failure of a component" |
|---|---|
| 0 | No answer, or an interruption that needs manual work |
| 1 | Automatic, but the database has to be restarted |
| 3 | Automatic, without a restart, described convincingly |
| 5 | As 3, and shown in our test or at a named customer |

Written beforehand, the scale protects you from adjusting it to a favourite without noticing.

## 3. The questions during the bidding time

Bidders ask questions, and the questions show how well you wrote. Three rules keep the process fair:

1. **One channel.** Questions come in writing to one address. A friendly phone call to an engineer is answered with "please send it in".
2. **Same answer for all.** Publish question and answer to every bidder, without the name of the one who asked.
3. **If the answer changes the task, extend the time.** Otherwise only the bidder who already expected the change can react.

When several bidders misunderstand the same requirement, it isn't their fault. Correct the text.

## 4. The week of evaluation

Four bids arrive. This plan keeps price and quality apart until the end:

| Day | Work | Result |
|---|---|---|
| Monday | Formal check: on time, complete, all musts met | Three or four valid bids |
| Tuesday, Wednesday | Everybody scores **alone**, with a reason for each number | Individual sheets |
| Thursday | Meeting about the differences only | One agreed score with a written reason |
| Friday morning | The envelope with prices is opened, whole-life cost calculated | Price points |
| Friday afternoon | Ranking, sensitivity, open questions | Draft report |

Why keep the prices closed? A person who knows that bid C is cheap reads its technical part with kinder eyes. The person who scores quality shouldn't know the price.

### Compare five years, not the first invoice

| | Bid A | Bid B |
|---|---|---|
| Purchase and installation | €1,800,000 | €1,920,000 |
| Support, years 1 to 5 | 5 × €160,000 = €800,000 | 5 × €100,000 = €500,000 |
| **Five years** | **€2,600,000** | **€2,420,000** |

A looks €120,000 cheaper and is €180,000 more expensive. Ask for support prices for the *whole* period in the bid, including the price for adding capacity later. After signature you ask alone, without competition. Electricity, rack space and licences that depend on the hardware belong in the calculation too, if they differ between bids.

## 5. The price that looks too good

The four prices are €1.80, €1.92, €2.05 and **€1.15 million**. The average is €1.73 million, so the lowest bid is 34% below it.

There are three possible explanations, and you can't tell from outside which one is true:

- The bidder is really cheaper, for example because it has equipment in stock.
- The bidder has misunderstood something and left half of it out.
- The bidder knows exactly what it's doing and will earn the difference on every later change.

Under the EU rules, a public buyer has to ask for an explanation. In Sweden, the [National Agency for Public Procurement](https://upphandlingsmyndigheten.se/en/conducting-business-with-public-sector-stakeholders/examining-the-tenders) describes it like this for procurements covered by the directives: ask in writing, let the bidder explain, and reject the bid if the explanation isn't satisfactory.

How low is suspicious? The [Swedish Competition Authority proposed in 2025](https://www.konkurrensverket.se/en/news/2025/the-swedish-competition-authority-proposes-measures-to-counter-abnormally-low-tenders-in-public-procurement/) that every bid **more than 30% below the average** should have to be examined. It is a proposal, used as a rule of thumb on this page. Check the current law before relying on it.

Ask questions that can be checked:

> Please show how your price is composed: hardware, installation, migration and support for each year. How many working days have you planned for the migration of 400 TB, and at which daily rate? Which parts of our requirements are not included?

In our invented case, the answer shows six days for the migration. The other bidders calculated between 45 and 60. That's not a cheap bid. It's a different job.

::: remember Low price: ask, don't guess
A low price is a **question**, not a verdict. Ask how it's composed, in writing, and decide on the answer.
:::

## 6. Would the result survive small changes?

Bid B wins with 81 points, and A follows with 78. Before you recommend B, test three things:

- **Weights.** Move five points from quality to price and back. Does B still win?
- **One evaluator.** Remove each person's scores once. Does the result depend on one opinion?
- **One requirement.** Which single score would change the order? Read that answer again.

If the ranking is stable, say so in the report. If it isn't, say that too: "A and B are practically equal, and the difference is the migration plan." The people who decide deserve to know this. A public buyer must still apply the published criteria and weights as they are. The test shows how careful the reasons must be. It isn't an invitation to change the rules afterwards.

## 7. The file that survives a challenge

A losing bidder may ask for reasons, and for a public contract it may go to court during the standstill period. Then only what was written down **at the time** helps you. The file contains:

- the published criteria, weights and scales, with dates
- the individual scores and the agreed ones, each with a sentence of explanation
- all questions and answers
- declarations about conflicts of interest from every evaluator
- the explanation for the low bid, and why it was accepted or not

Write each reason about the **bid** and not about the company:

| Doesn't survive | Survives |
|---|---|
| "Weak migration concept" | "The plan has no step for going back after the switch (requirement 23). Scale: 1 point" |
| "We had bad experience with them" | Nothing. If past performance matters, it must be a published criterion with evidence |
| "B was more convincing" | "B showed the controller failure in our test: 0 database errors. Scale: 5 points" |

### The conversation with those who lost

Call it a service and not a duty. Tell them their scores, what the winner did better, as far as confidentiality allows, and one thing that would have changed their position. Do **not** discuss whether the result is fair, and don't promise anything for next time. A bidder who understands why it lost comes back with a better bid. One who receives two lines by email may not come back at all, or may come with a lawyer.

## 8. A rule that may change

The Commission's proposal of 9 September 2026 would replace the directives with one regulation that applies directly in every member state. According to [CMS](https://cms.law/en/swe/legal-updates/european-commission-presents-proposal-for-a-new-public-procurement-regulation), the five procedures would become three, negotiation would also be possible for ordinary public bodies, and quality would normally count for at least 30%, or 50% where a contract consists mostly of labour. Parliament and Council still have to negotiate it, and the text may change a lot. For a tender this year, today's rules apply.

## 9. Interview questions

**"How do you make sure that an evaluation is fair?"**
"Criteria, weights and the meaning of each score are written before the bids arrive. Evaluators score alone first and explain each number. Then we discuss only the differences. Whoever scores quality doesn't see the prices."

**"One bid is 35% cheaper. Do you take it?"**
"First I ask how the price is composed. Often the difference sits in one place, such as migration days. If the explanation holds, a low price is good news. If it doesn't, I reject the bid, and for a public buyer the law has rules on that."

**"The technical team wants a certain product."**
"I ask what the product does that others can't. The answer is usually a requirement that can be tested, and I put that in the document. If only one product meets it and the reason is real, we should say so openly and use the procedure for such cases."

**"How do you shorten a requirements list?"**
"Two questions. Would we reject the best bid because of this? Then it's a must. Would we pay more for it? Then it's scored. Everything else goes into the contract or away."

**"How do you compare a purchase with a subscription?"**
"Over the same period, with the same scope, including support, growth, electricity and the cost of leaving at the end. I show the yearly payments as well as the total, because finance has to plan both."

**"What do you do if a bidder forgot a document?"**
"I look at what the rules of this procedure allow. A clarification may be possible, but improving the bid isn't. And whatever I allow one bidder, I allow all."

**"What if the winner withdraws or doesn't deliver what it promised?"**
"The promises that won the points are in the contract, with acceptance tests. The second bid stays valid until the contract is signed, so I ask for a long enough validity period."

::: gap Interview the copy of me
- ✏️ Which tender am I proudest of, and what was the hardest requirement to write?
- ✏️ Did I ever reject the cheapest bid, and how did I explain it?
- ✏️ How many people evaluated, and who had the last word?
- ✏️ What did a losing bidder ask us?
:::

::: remember Ask, cut, separate, explain
**Ask** the market before writing. **Cut** the list to what you'd reject or pay for. **Separate** quality from price. **Explain** every number in a sentence.
:::

```flashcards
Which question to suppliers before a tender is the most valuable? | What would make you decide not to bid?
Which two questions sort a requirement? | Would we reject the best bid for it (must)? Would we pay more for it (scored)?
180 scored requirements, 4 bids, 3 minutes each: hours per evaluator? | 36 hours. With 40 requirements it is 8.
Why do quality evaluators not see the prices? | Knowing that a bid is cheap colours how its technical part is read.
Purchase €1.80 million and €160,000 support a year for five years: total? | €2.6 million.
Which limit did the Swedish Competition Authority propose for examining low bids? | More than 30% below the average price.
What should a written reason refer to? | The bid, the requirement and the scale, never the reputation of the company.
What do you do if an answer to a question changes the task? | Tell all bidders and extend the time.
```

## References

- Upphandlingsmyndigheten, *Examining the tenders*: [upphandlingsmyndigheten.se](https://upphandlingsmyndigheten.se/en/conducting-business-with-public-sector-stakeholders/examining-the-tenders)
- Konkurrensverket (2025), *Measures to counter abnormally low tenders*: [konkurrensverket.se](https://www.konkurrensverket.se/en/news/2025/the-swedish-competition-authority-proposes-measures-to-counter-abnormally-low-tenders-in-public-procurement/)
- CMS (2026), *Proposal for a new public procurement regulation*: [cms.law](https://cms.law/en/swe/legal-updates/european-commission-presents-proposal-for-a-new-public-procurement-regulation)
- Directive 2014/24/EU, Articles 40 (market consultations) and 69 (abnormally low tenders): [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/24/oj)
