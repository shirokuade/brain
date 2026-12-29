---
title: Running a tender (RFI, RFP, evaluation, award)
group: practice
summary: A tender from first question to signed contract. Requirements that can be tested, a fully worked scoring example, the flaw in relative price scoring, and the EU rules including the 2026 reform proposal.
order: 17
tags: tender, rfp, rfi, rfq, procurement, evaluation criteria, weighted scoring, meat, tco, negotiation, eu procurement directive, lou
links: tender-in-practice, procurement-vendor-management, oracle-licensing, risk-management, sla-slo-kpi, project-nonerp-platform, nis2-dora-compliance
---

*This page is the overview. A deep dive follows: [[tender-in-practice|writing the document, evaluating, defending the decision]].*

A tender is a structured way to make a decision that others can check. If a losing bidder, an auditor or your successor asks why vendor B won, the file should answer without you in the room.

I have worked on requests for proposal and quotation, budget estimation, and vendor evaluation and selection ([[procurement-vendor-management]], [[project-nonerp-platform]]). This page describes the method in general. The bidders and figures are invented.

## Which document, when

| Document | Use it when | It leads to |
|---|---|---|
| **RFI**, information | You do not know the market yet | Knowledge. Nobody is chosen |
| **RFP**, proposal | You know the problem, and solutions differ | Scores for quality and price |
| **RFQ**, quotation | You know exactly what you want | Mostly a price comparison |

```mermaid
flowchart LR
  A[Market scan] --> B[Requirements] --> C[Criteria and<br/>weights fixed] --> D[Publish] --> E[Questions,<br/>answered to all] --> F[Bids opened<br/>together] --> G[Score, first alone<br/>then as a group] --> H[Award decision] --> I[Standstill] --> J[Contract]
```

## Requirements that can be tested

| Weak | Testable |
|---|---|
| "High performance" | "200,000 IOPS, 8 KB blocks, 70% reads, under 1 ms average, shown at acceptance" |
| "Good support" | "Spare part on site within 4 hours, all days, with two reference customers" |
| "Must be vendor X model Y" | The function you need, "or equivalent" |

Separate **must** from **should**. A *must* disqualifies, so each one needs a reason. Twenty careless musts can remove every good bidder and leave the one that wrote the most optimistic answers.

## A worked evaluation

The weights were fixed before publication: technical 40, support 15, supplier risk 10, five-year cost 35. Quality is scored from 0 to 5. Price points are the lowest cost divided by the bidder's cost, multiplied by the weight.

| | Technical (40) | Support (15) | Risk (10) | Five-year cost (35) | Total |
|---|---|---|---|---|---|
| **A** | 3.5 → 28.0 | 3 → 9.0 | 4 → 8.0 | $1.900M → 27.6 | **72.6** |
| **B** | 4.0 → 32.0 | 4 → 12.0 | 4 → 8.0 | $1.795M → 29.2 | **81.2** |
| **C** | 2.5 → 20.0 | 2.5 → 7.5 | 3 → 6.0 | $1.500M → 35.0 | **68.5** |

B wins. It is neither the cheapest nor the most expensive.

**Test how firm the result is.** Raise the price weight to 50 and scale the others down, and the totals become about 74.1, 81.7 and 75.8. B still wins, although A and C change places. If a small shift in the weights changes the *winner*, tell the decision maker that it was close.

**Know the flaw in this price formula.** Points depend on the lowest bid, so one very cheap bidder changes the distance between all the others, even when it cannot win. An alternative is to give each quality level a money value announced in advance, and to compare adjusted prices. Each bid is then judged independently of the rest.

::: remember Weights before envelopes
Fix the criteria, the weights and the price formula before any bid is opened. Score alone first and discuss afterwards. Write one sentence of reason for each score.
:::

## Scoring as a team

Three habits keep the scores honest. Evaluators score **individually** before they meet, so that the most senior voice does not set the number. Technical evaluators do **not see prices** until the quality scores are locked. Everyone signs a declaration of interests before the bids arrive, not afterwards.

When two people score 2 and 5 for the same answer, do not average. The difference means that the question was unclear or someone missed a page. Find out which.

## The EU rules in brief

Public bodies follow **Directive 2014/24/EU**. Energy, water and transport utilities follow **2014/25/EU**. In Sweden these are the acts known as LOU and LUF. For 2026 and 2027 the rules apply in full from these contract values:

| Buyer | Supplies and services | Works |
|---|---|---|
| Central government | €140,000 | €5,404,000 |
| Other public bodies | €216,000 | €5,404,000 |
| Utilities | €432,000 | €5,404,000 |

- The award goes to the **most economically advantageous tender**, which may weigh quality beside cost.
- Criteria must be published, and answers to questions go to all bidders.
- An unusually low bid must be questioned before it can be rejected.
- After the decision comes a **standstill** period, normally at least 10 days when notices are electronic, so that losers can challenge it before the contract is signed.

**Negotiation is not automatic.** A private company may ask for a "best and final offer" whenever it likes. A public buyer using the open or restricted procedure may only clarify bids. Bargaining after submission requires a procedure that permits it, and utilities have more freedom than ministries.

### A reform is on its way

On 9 September 2026 the Commission proposed a single **EU Public Procurement Act** to replace the directives. As proposed, quality would normally count for at least 30%, negotiation would be available more widely, and buyers could favour suppliers from the EU and partner countries. It is a proposal. Lawyers at Clifford Chance expect that it will not apply before about 2030.

## After the decision

Tell every losing bidder why, with their scores and the strengths of the winner. It is a legal duty for public buyers and good sense for everyone else, because you want those companies to bid again. Then compare the signed contract with the winning bid, line by line. Promises made in a proposal do not bind anyone unless the contract includes them.

```flashcards
RFI, RFP or RFQ when solutions differ? | RFP, scored on quality and price.
Why must every "must" have a reason? | It disqualifies bidders, so careless ones remove good offers.
Price points with a weight of 35, lowest bid 1.5 and this bid 1.9? | 35 × 1.5 ÷ 1.9 ≈ 27.6.
Flaw in relative price scoring? | One very low bid changes the gaps between all the others.
What if two evaluators score 2 and 5? | Find the reason instead of averaging.
May a public buyer negotiate in an open procedure? | No, only clarify. Negotiation needs a procedure that allows it.
What is the standstill for? | It gives losing bidders time to challenge the decision before the contract is signed.
EU threshold for utilities, supplies and services, 2026 and 2027? | €432,000.
```

## References

- Directive 2014/24/EU, public procurement: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/24/oj)
- Directive 2014/25/EU, utilities: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/dir/2014/25/oj)
- Arthur Cox, *Public procurement thresholds for 2026 and 2027*: [arthurcox.com](https://www.arthurcox.com/insights/public-procurement-thresholds-for-2026-2027/)
- Clifford Chance (September 2026), *EU public procurement reform: the Commission proposes major changes*: [PDF](https://www.cliffordchance.com/content/dam/cliffordchance/briefings/2026/09/eu-public-procurement-reform-the-commission-proposes-major-changesdocx.pdf)
- Upphandlingsmyndigheten, *General rules on review procedures*: [upphandlingsmyndigheten.se](https://www.upphandlingsmyndigheten.se/en/conducting-business-with-public-sector-stakeholders/general-rules-on-review-procedures/)
