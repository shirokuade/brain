---
title: Project and operational risk management
group: practice
summary: How to write a risk that someone can act on, put money on it, choose a response and set a trigger. Includes a worked reserve calculation and research on why IT projects overrun more than plans assume.
order: 15
tags: risk management, risk register, pmp, pmbok, iso 31000, probability impact, contingency, reserve, issue, assumption, migration risk
links: risk-in-numbers, project-management-pmp, data-center-migration-playbook, project-erp-migration, procurement-vendor-management, bcp-dr-fundamentals
---

*This page is the overview. A deep dive follows: [[risk-in-numbers|how much reserve is enough, and who may say yes]].*

A risk register that nobody opens between steering meetings is a list of worries. A useful one changes decisions: it moves money, dates and people *before* something happens.

I managed large infrastructure projects, including the **$13.6M multi-vendor ERP data center migration** ([[project-erp-migration]]), and reported progress and risks to management. The examples and numbers below are invented for teaching. They are not from that project's register.

::: gap Interview the copy of me
What were the top three risks on the ERP migration, and which one actually happened? How was it handled? (This is a ready-made STAR story for story bank.)
:::

## Write the risk so that someone can act

"Hardware delay" is a topic, not a risk. Use three parts: **because of** a cause, **something may happen**, **which would lead to** an effect.

> Because the storage array has one factory source, delivery may slip by four weeks, which would push the cutover past the only long weekend this quarter.

Now each part offers a handle. You can work on the cause (order earlier), on the event (a loan array) or on the effect (a second cutover date).

| Word | Meaning | Example |
|---|---|---|
| **Risk** | May happen | Delivery may slip |
| **Issue** | Has happened | The array is held in customs |
| **Assumption** | Treated as true without proof | The new network link will be ready in week 10 |
| **Constraint** | A fixed limit | Cutover is only possible on a long weekend |

Assumptions deserve more attention than they get. Each one is a risk that has not been written down yet, so give each an owner and a date by which it must be proven.

## The loop

```mermaid
flowchart LR
  I[Identify] --> A[Assess]
  A --> R[Respond<br/>owner, action, trigger]
  R --> M[Review]
  M --> I
  R --> P[Change the plan,<br/>budget or design]
```

The arrow to the plan is the test of the whole process. If the register has never changed the schedule or the budget, it is decoration.

To find risks, ask four questions of every part of the plan. What must be true for this to work? What depends on one person, one supplier or one link? What have we never done before? How did similar projects fail? A **pre-mortem** works well: tell the team that the cutover has failed, and ask each person to write down why.

## Put money on it

A 5 × 5 grid sorts risks for discussion, but it cannot tell you how much reserve to hold. For the large ones, use **expected monetary value**: probability × impact.

| Risk | Probability | Impact | Expected value |
|---|---|---|---|
| Storage delivery slips | 30% | $200,000 | $60,000 |
| Data copy takes longer than planned | 40% | $150,000 | $60,000 |
| Key supplier engineer leaves | 20% | $100,000 | $20,000 |
| Opportunity: old hardware is sold | 10% | −$50,000 | −$5,000 |
| **Total** | | | **$135,000** |

That supports a **contingency reserve** of about $135,000. It is an average across many projects, not a safe amount for this one: if the first two both happen, the cost is $350,000. State this openly when you ask for the money.

The **management reserve** is separate. It covers what nobody foresaw, and management releases it, not the project manager.

### Why plans are too optimistic

Flyvbjerg and Budzier studied 1,471 IT projects in 2011. The average cost overrun was 27%, which sounds manageable. But about **one in six** overran by 200% on average, with schedules almost 70% late. A larger study of 5,392 projects in 2022 found that overruns follow a **power law**: small ones are common, and extreme ones are far more frequent than a bell curve predicts. The authors link this to dependencies between components, where one failure sets off the next.

Two practical consequences follow. Compare your estimate with what similar projects really cost, not only with your own bottom-up plan. And spend your effort on cutting dependencies, because the extreme cases come from chains.

## Choose a response

| Response | Meaning | Infrastructure example |
|---|---|---|
| **Avoid** | Change the plan so that it cannot happen | Migrate first, upgrade the version later |
| **Transfer** | Move the cost to someone else | Penalty clause, insurance |
| **Mitigate** | Lower the probability or the impact | Measure the real copy speed in a rehearsal |
| **Accept** | Live with it, with or without a reserve | A two-hour reporting delay |
| **Escalate** | Above the project's authority | A change in government import rules |

Opportunities have mirror images: exploit, share, enhance, accept, escalate.

Transfer moves the *money* and rarely the *consequence*. If the supplier pays a penalty, the ERP system is still down.

::: remember A risk needs OAT: Owner, Action, Trigger
**Owner:** one named person. **Action:** something with a date. **Trigger:** the sign that the risk is becoming real, for example "no shipping confirmation by 1 March".
:::

## Risks that infrastructure migrations share

This list is typical practice, collected as a starting point:

| Risk | Early sign | Response |
|---|---|---|
| Hidden dependency, such as an address written into code | Owners who "think" they know | Observe network flows for a full month-end cycle |
| Copy slower than calculated | Only the line speed was used in the plan | Test with real data, then plan with the measured speed |
| Rollback that exists only on paper | Nobody can say how long it takes | Rehearse it, and set the latest time to turn back |
| One indispensable engineer | Holiday stops the work | Pair people, write runbooks |
| Suppliers blaming each other | "Our part works" | One test plan and one shared incident call |

The cutover method itself is in [[data-center-migration-playbook]].

## Common misunderstandings

| Belief | Better |
|---|---|
| "More risks in the register means better control" | Ten live ones with owners beat eighty copied from a template |
| "Red means stop" | Red means a decision is needed at the right level |
| "Reporting a risk looks weak" | A late surprise costs far more trust than an early warning |
| "Residual risk is failure" | Something always remains. Someone must accept it knowingly |

The **PMBOK Guide, eighth edition**, makes risk one of its seven performance domains. **ISO 31000** describes the same loop for a whole organisation.

```flashcards
Three parts of a well-written risk? | Cause, uncertain event, effect.
Risk or issue? | A risk may happen; an issue has already happened.
Expected monetary value? | Probability × impact. 30% × $200,000 = $60,000.
Contingency or management reserve? | Contingency covers identified risks and sits in the project's baseline. Management reserve covers the unforeseen and is released by management.
What did the 2011 study of 1,471 IT projects find? | A 27% average overrun, but about one in six overran by 200% on average.
What does OAT stand for? | Owner, Action, Trigger.
Weakness of transferring a risk? | It moves the money, seldom the operational consequence.
What is a pre-mortem? | Imagine that the project has failed, and ask everyone to explain why.
```

## References

- Flyvbjerg, B., Budzier, A. (2011). *Why Your IT Project Might Be Riskier Than You Think.* Harvard Business Review. [arXiv:1304.0265](https://arxiv.org/abs/1304.0265)
- Flyvbjerg, B. et al. (2022). *The Empirical Reality of IT Project Cost Overruns: Discovering a Power-Law Distribution.* Journal of Management Information Systems 39(3). [arXiv:2210.01573](https://arxiv.org/abs/2210.01573)
- PMI (2025). *PMBOK Guide*, eighth edition: [pmi.org](https://www.pmi.org/standards/pmbok)
- ISO 31000:2018, *Risk management: Guidelines*: [iso.org](https://www.iso.org/standard/65694.html)
- Klein, G. (2007). *Performing a Project Premortem.* Harvard Business Review: [hbr.org](https://hbr.org/2007/09/performing-a-project-premortem)
