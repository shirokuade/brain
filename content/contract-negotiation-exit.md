---
title: Procurement deep dive 2: negotiation, contracts and the way out
group: practice
summary: Preparation that is worth more than talent. How to calculate your walk-away price, what a harmless 5% a year costs, why credits don't compensate, the new European right to leave a cloud provider, the value that disappears after the signature, and seven interview questions.
order: 3.2
tags: negotiation, batna, contract, renewal, price increase, liability cap, service credits, exit, lock-in, eu data act, cloud switching, egress, contract management, handover, interview questions, vendor management
links: procurement-vendor-management, proof-of-concept, tender-rfp-evaluation, pm-money-change, vmware-broadcom-changes, oracle-licensing, nis2-dora-compliance, service-owner-decisions, chargeback-finops, sla-slo-kpi, cross-tenant-migration
---

*Part 2 of the [[procurement-vendor-management|procurement chapter]]. Previous: [[proof-of-concept|a proof of concept that decides]].*

Good negotiators in films talk quickly. In reality they've done their homework. This page is typical practice with invented figures. It isn't legal advice, and in public procurement stricter rules apply about what may be negotiated at all ([[tender-rfp-evaluation]]).

## 1. Your strength is the other offer

The support contract for a platform is up for renewal. The vendor asks for €500,000 a year for three years. Is that expensive? The only useful question is: *what do we do if we don't sign?* This best alternative has a name in the literature, **BATNA**. Give it a price:

```text
Alternative product             3 × 430,000 = 1,290,000
Migration, once                               150,000
                                            ─────────
Three years with the alternative            1,440,000   = 480,000 a year
```

So **€480,000 is the point at which you should rather leave**. Not a wish and not a bluff, but a result. Now you know three things: the offer is too high, a price of €450,000 would be good, and at €485,000 you can say goodbye politely and mean it.

Then calculate *theirs*. What does the vendor lose if you go? Three years of income, a reference, perhaps a bonus on the 31st of December. Often you're more important to them than they show.

If you have no alternative, this is the actual problem, and it can't be solved at the table. It must be solved a year earlier, with a small test of another product ([[proof-of-concept]]). Its costs are your cheapest bargaining tool.

## 2. Time decides quietly

| Before the end | Do |
|---|---|
| 12 months | Do we still need it? How much do we really use? |
| 9 months | Look at the market, prepare the alternative |
| 6 months | First offer. Tell the vendor that there's an alternative |
| 3 months | Decision |
| 1 month | Paper |

Whoever begins in the last month negotiates with a clock on their own side only. Look in the contract for the **notice period** and for automatic renewal. A forgotten letter can cost a whole year.

## 3. Interests instead of positions

"10% discount!" "Impossible!" That's a wrestling match about one number. The classic of the field, *Getting to Yes*, advises asking **why** the other side wants something.

The vendor's salesperson can't give a discount, because it lowers the price list for everyone. But what they need is a signature *this quarter*, and three years rather than one. What you need is a budget that doesn't jump. So:

> *"We'll sign for three years, and before the 31st. In return the price stays fixed, training for four people is included, and we may give back up to 20% of the licences each year."*

Nobody has lost. You've exchanged things that are **cheap for one side and valuable for the other**. Make a list of them beforehand:

| Cheap for you to give | Valuable for you to get |
|---|---|
| Date of signature | Fixed price for later years |
| Length | The right to reduce |
| Reference, a talk at their conference (ask your management first) | Named engineer |
| Payment in 15 days and not in 60 | Help with the exit |

And one rule at the table: **never give, always exchange**. "If you…, then we…". A concession without something in return only tells them that there was still room.

## 4. The small print with the large numbers

**"The price is adjusted by 5% annually."** It sounds like nothing. For €1,000,000 in the first year:

| Increase | Five years | Extra |
|---|---|---|
| 0% | €5,000,000 | – |
| 3% | €5,309,000 | €309,000 |
| 5% | €5,526,000 | **€526,000** |

You've fought for a week over a discount of €50,000, and nobody mentioned the clause for half a million. Ask for a ceiling, for example inflation, but at most 3%.

**"Liability is limited to the fees of the last twelve months."** For a service of €200,000 a year whose failure costs you €400,000 a *day*, you're insured for half a day. The limit won't disappear. But some things should be outside it or have a higher one: loss of data, breach of confidentiality, gross negligence.

**"5% credit if availability is missed."** For a monthly fee of €20,000, that's **€1,000**. Credits don't compensate. They're a thermometer. More valuable are the *right to terminate* after the third miss in six months, and the duty to explain the cause in writing.

A survey by the CCM Institute from October 2026 describes the same paradox: [liability, price and indemnification](https://www.sirion.ai/press/contract-negotiators-right-terms-research/) have been the most negotiated terms for more than twenty years, and only **16%** of the 1,300 people asked believe that they are concentrating on the right ones. Disputes are more often about duller things: what's included, when it's accepted, who had to supply what. So give the afternoon to the **scope**.

## 5. The right to leave

Every contract ends. The question is only if you planned it. Agree on the way out *while everybody is still in love*:

1. **What do we get back?** Data, configuration, documentation, log files. In which format, and has anybody ever opened it?
2. **How long** will the old provider still help, and at which daily rate?
3. **Who deletes what**, and who confirms it?
4. **What do we keep using** that belongs to them? Names, addresses, certificates, scripts?

For cloud services in the EU, the law now helps. The **Data Act** gives customers a right to switch ([overview by DLA Piper](https://www.dlapiper.com/en-cl/insights/publications/law-in-tech/2026/cloud-exit-under-the-eu-data-act)):

- Notice of **at most two months**, then normally **at most 30 days** for the move. If that's technically impossible, the provider must justify it, and there's a limit of seven months.
- After that, at least 30 days to fetch your data.
- **From 12 January 2027, charges for the switch itself are forbidden**, including those for taking the data out for this purpose. Your own work, and help that you order in addition, still cost money.

There are still open points. A fee for ending a fixed term early can remain possible, and the EU is negotiating relief for certain older contracts ([as of July 2026](https://www.gtlaw.com/en/insights/2026/7/eu-digital-omnibus-package-proposes-amendments-to-data-act)). In October 2026, the Commission also published [voluntary standard clauses](https://digital-strategy.ec.europa.eu/es/library/recommendation-non-binding-model-contractual-terms-data-access-and-use-and-non-binding-standard) for cloud contracts, one of them for switching and exit. It's a good template even if you change it.

But the law can't remove the deepest dependence, the *technical* one. If your application uses twelve special services of one provider, you may leave in 30 days, and you'll need two years. Ask with each special service: **what would replacing it cost?** Sometimes the answer is "a lot, and it's worth it". Then it's a decision and not an accident.

## 6. After the signature, the value drips away

Research by World Commerce & Contracting, published with a vendor of contract software in 2026, estimates that companies lose on average [**11% of a contract's value after signing**](https://news.marketersmedia.com/worldcc-and-ironclad-report-reveals-organizations-lose-an-average-11percent-of-contract-value-after-signature/89182773). (The vendor sells the remedy, so read the number with care.) The reasons sound familiar: changes without a written order, price rises that nobody checked, promised improvements that nobody called in.

And above all the **handover gap**. Those who negotiated go on to the next contract. Those who live with it have never read it. The cure takes two hours:

> **One page for operations:** What did we buy? What did they promise, with numbers? What must *we* deliver? Which dates matter? Whom do we call? What did we specially fight for?

Then put three dates into the calendar: the price adjustment, the last day for notice, and the review. This page is worth more than the last percent of discount.

## Seven interview questions

**1. How do you prepare for a negotiation?**
"I calculate the price at which we'd rather leave, and I try to do the same for the other side. Then I list what we can exchange, and what we need for five years and not only at the signature. I spend far more time on this than at the table."

**2. The vendor is the only one who can deliver it. What now?**
"Then I don't pretend otherwise, because they know it. I look for time and for size: longer, larger, earlier against a fixed price. I fight for the later years and for the exit. And I begin to build an alternative, because next time I don't want to sit there like this."

**3. A price increase of 40% at the renewal. What do you do?**
"First I count what we really use, because the cheapest licence is the one we give back. Then I work out the cost of leaving, honestly, with migration and training. Then I bring three options to management. This happened to many VMware customers, and those who had begun early had a choice." ([[vmware-broadcom-changes]])

**4. Give an example in which the cheapest offer didn't win.**
*(Your own case. Structure:)* The criteria that were fixed beforehand, the calculation over the whole life, how you explained it to finance and to the loser, and whether it proved right afterwards.

**5. What matters most to you in an SLA?**
"That it measures what users feel, that the clock runs around the clock if we do, and that something happens after repeated misses which the vendor really doesn't want. The amount of the credit is the least important." ([[sla-slo-kpi]])

**6. A salesperson invites you to a football match in the middle of the tender.**
"I thank them and decline, and I tell our compliance officer. It isn't about whether I could be influenced. It's about whether the losing bidder could believe it."

**7. How do you avoid lock-in?**
"I don't avoid it everywhere, that would be too expensive. I choose where it's worth it. For the rest: open formats, our own accounts and keys, an exit clause, and once a year I ask what leaving would cost today. If that sum rises faster than the benefit, it's time to move."

::: gap Interview the copy of me
- ✏️ What was my best exchange: something cheap for us and valuable for the other side?
- ✏️ Which clause did I overlook, and what did it cost?
- ✏️ Question 4: which tender, which criteria, and was it right?
- ✏️ Which of our contracts has no way out?
:::

::: remember Alternative, exchange, exit
Know your **alternative** and its price. Never give, **exchange**. Agree the **exit** on the first day.
:::

```flashcards
What is a BATNA? | The best thing you can do if you don't sign. It decides your walk-away price.
Alternative costs 430,000 a year plus 150,000 once: walk-away price over three years? | 480,000 a year.
5% increase a year on 1,000,000: extra cost over five years? | About 526,000.
What are service credits good for? | As a signal. They rarely cover the damage, so secure a right to terminate.
Maximum notice for a cloud switch under the EU Data Act? | Two months, then normally up to 30 days for the move.
What is forbidden from 12 January 2027? | Charges for switching the cloud provider, including for taking the data out for the switch.
What is the handover gap? | Those who negotiated leave, and operations never learns what was agreed.
How do you give a concession? | Only in exchange: "if you…, then we…".
```

## References

- Fisher, R., Ury, W., Patton, B. (2011). *Getting to Yes*, 3rd ed. Penguin. ISBN 9780143118756 (interests, BATNA).
- DLA Piper (2026), *Cloud exit under the EU Data Act*: [dlapiper.com](https://www.dlapiper.com/en-cl/insights/publications/law-in-tech/2026/cloud-exit-under-the-eu-data-act)
- European Commission (October 2026), *Recommendation on model contractual terms and standard contractual clauses*: [digital-strategy.ec.europa.eu](https://digital-strategy.ec.europa.eu/es/library/recommendation-non-binding-model-contractual-terms-data-access-and-use-and-non-binding-standard)
- CCM Institute and Sirion (October 2026), survey on negotiated terms: [sirion.ai](https://www.sirion.ai/press/contract-negotiators-right-terms-research/)
- World Commerce & Contracting and Ironclad (February 2026), on value lost after signature: [press release](https://news.marketersmedia.com/worldcc-and-ironclad-report-reveals-organizations-lose-an-average-11percent-of-contract-value-after-signature/89182773)
