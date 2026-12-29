---
title: Stakeholder management and steering committees
group: practice
summary: Projects fail between people more often than between machines. Finding who can stop you, understanding why a sensible person says no, a steering meeting that ends in a decision, and why consensus is slower and then faster.
order: 16
tags: stakeholder management, raci, power interest grid, steering committee, communication plan, sponsor, change management, adkar, consensus
links: steering-committee-practice, leading-across-cultures, leading-difficult-conversations, project-management-pmp, risk-management, procurement-vendor-management, project-bcp-chargeback, service-ownership-lifecycle
---

*This page is the overview. Three deep dives follow: [[leading-across-cultures|teams in several countries]], [[leading-difficult-conversations|difficult conversations and decisions in the Nordics]], and [[steering-committee-practice|a steering committee through one project]].*

A price list for infrastructure ([[project-bcp-chargeback]]) and a go-live with about 300 engineers and more than 2,000 users ([[project-erp-migration]]) have something in common. The technical part can be planned. Whether people **accept** it has to be earned.

## Who can stop you?

Lists of stakeholders tend to contain those who like the project. Ask the opposite: *who could stop this, or quietly not help?* Typical forgotten answers are the security officer, the works council, the person who approves firewall changes, and the assistant who controls the director's calendar.

```mermaid
quadrantChart
  title Where to spend time
  x-axis Low interest --> High interest
  y-axis Low power --> High power
  quadrant-1 Meet often
  quadrant-2 No surprises
  quadrant-3 Keep an eye on
  quadrant-4 Inform and listen
  Sponsor: [0.85, 0.9]
  Finance: [0.6, 0.8]
  Security: [0.35, 0.75]
  App owners: [0.8, 0.6]
  End users: [0.75, 0.3]
```

The grid is a snapshot, and people move. A security officer sits quietly in the upper left until the week before go-live, and then arrives in the upper right with a veto. **Visit that corner early.**

## Why a reasonable person says no

Resistance usually has a good reason that nobody has said aloud.

| What you hear | What it may mean | What helps |
|---|---|---|
| "We have no time" | It isn't in my targets | Speak to whoever sets the targets |
| "The old system is better" | I am the expert in the old one | A visible role in the new one |
| "What about security?" | I heard of this last | An apology, and involvement from now on |
| "Let's wait for the strategy" | I don't want to be the one who decides | A smaller decision that can be reversed |

Before a difficult meeting, try to write the other side's argument so well that *they* would sign it. If you can't, you aren't ready to disagree.

With chargeback the pattern is well known. A department hears "you will pay" while the project says "transparency". Both are true. Showing the bill for some months before charging it lets people find the errors, influence the rules and reduce their use *before* it costs them ([[chargeback-finops]]).

## One person accountable

| Activity | Sponsor | Project manager | Infrastructure | Application owner | Vendor |
|---|---|---|---|---|---|
| Budget | **A** | R | C | C | |
| Design | I | **A** | R | C | C |
| Go or no-go | **A** | R | C | C | I |
| Acceptance test | I | C | C | **A/R** | |

**R** does the work. **A** answers for it, and there is exactly one. **C** is asked before. **I** is told after. The value isn't in the finished table. It is in the argument while filling it in, when two people discover that each thought the other was accountable.

## A steering meeting that decides

1. **Send one page two days before**, with the decision as the first line.
2. **Speak with the key members beforehand.** A steering group is a poor place for a first reaction.
3. **Present options with consequences:** "A costs 40,000 and keeps the date. B costs nothing and moves it four weeks. I recommend A."
4. **Read the decision aloud**, with name and date, before anyone leaves.

The status colour deserves honesty. *Green* means the plan will hold without help. *Yellow* means I have a problem and a plan. *Red* means I need **you**. Projects that go from green to red in one week were yellow for months, and someone knew.

## Bad news

Say it early, in one sentence, with what you know, what you don't, and when you'll know more: *"The storage arrives three weeks late. I don't yet know if it moves the go-live. I'll tell you on Thursday at ten."* Then call on Thursday at ten, even if you have nothing. Trust comes from the second call.

## Helping people change

Prosci's [ADKAR model](https://www.prosci.com/methodology/adkar) names five steps in order: **awareness, desire, knowledge, ability, reinforcement**. Its best use is diagnosis. Find the *first* step that is missing, since work on later ones is wasted. More training won't help someone who doesn't see why the change is needed.

## Two ways to decide

In a hierarchical organisation, the decision comes quickly from the top, and the discussion happens afterwards, during implementation. In consensus-oriented cultures such as the Swedish, the discussion comes first. The word is *förankring*, anchoring. It feels slow to newcomers, and then implementation is fast, since objections were already handled.

Neither is better. But using one method inside the other fails: pushing for a quick decision in Stockholm, or waiting for open objections in a room where contradicting a director isn't done. In the second case, ask in private.

::: remember Early, private, one page, one name
See people **early**. Ask in **private**. Put the decision on **one page**. Give it **one name**.
:::

::: gap Interview the copy of me
Who was the hardest stakeholder on the chargeback or ERP project, and what changed their mind?
:::

```flashcards
Best question for finding stakeholders? | Who could stop this, or quietly not help?
R versus A in RACI? | R does the work; exactly one A answers for it.
What should red mean in a status report? | I need help from you.
How do you use ADKAR as a diagnosis? | Find the first missing step and work there.
What is förankring? | Anchoring a decision with those affected before it is made.
What builds trust after bad news? | Calling back exactly when you said, even without news.
```

## References

- Prosci, *The ADKAR Model*: [prosci.com](https://www.prosci.com/methodology/adkar)
- PMI, *PMBOK Guide* (stakeholders): [pmi.org](https://www.pmi.org/standards/pmbok)
- Fisher, R., Ury, W., Patton, B. (2011). *Getting to Yes*, 3rd ed. Penguin. ISBN 9780143118756.
- Meyer, E. (2014). *The Culture Map.* PublicAffairs. ISBN 9781610392501.
