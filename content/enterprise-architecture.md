---
title: Enterprise and solution architecture
group: practice
summary: What an architect really produces: decisions. How requirements become numbers, a worked comparison of two options, a complete decision record, roadmaps with states you can live in, and how to use TOGAF without drowning in it.
order: 9
tags: enterprise architecture, solution architecture, togaf, adm, archimate, adr, c4 model, roadmap, target state, principles, non-functional requirements
links: enterprise-architecture-first-year, architecture-worked-case, architecture-exercises, era-ai-platform, ai-platform-architecture, azure-architecture, project-erp-migration, service-ownership-lifecycle
---

*This page is the overview. Three deep dives follow: [[architecture-worked-case|one case from wish to decision]], [[architecture-exercises|five design exercises for an interview]] and [[enterprise-architecture-first-year|an enterprise architect's first year]].*

Part of my work is **solution architecture** across applications, infrastructure, Azure and on-premises systems, including the reference architecture and early roadmap for the AI platform ([[era-ai-platform]]).

People expect architects to draw. Drawing is the visible part. The product is a set of **decisions that are expensive to reverse, made on time, with reasons that survive the meeting**.

## Two jobs with similar names

| | Solution architect | Enterprise architect |
|---|---|---|
| Question | How do we build *this* well? | What should we build, share and stop? |
| Horizon | Months | Years |
| Success looks like | It works in production | Five projects reuse one identity service |
| Typical failure | A beautiful solution to one problem, the fifth of its kind | Principles nobody has read |

## Turn adjectives into numbers

"Fast, secure and highly available" can't be designed, and nobody will disagree with it either. Ask until it hurts:

| They say | You ask | It becomes |
|---|---|---|
| "Always available" | What happens if it's down for an hour on a Tuesday? | 99.5% in office hours, recovery in 4 hours |
| "Fast" | Which screen, how many people, when? | 95% of searches under 2 s with 300 users |
| "No data loss" | Could you re-enter ten minutes of work? | At most 5 minutes lost |
| "Secure" | Who must *not* see what? | Suppliers see only their own invoices |

The cost sits in these answers. Going from 99.5% to 99.95% may double the price, and the business often chooses differently once it sees both numbers side by side.

## Compare options, honestly

*Illustrative.* Internal document search with a language model:

| Criterion | Weight | External service | Own servers |
|---|---|---|---|
| Data stays in-house | 5 | 2 | 5 |
| Time to first users | 3 | 5 | 2 |
| Cost in year one | 2 | 4 | 2 |
| Skills we have | 3 | 4 | 3 |
| Freedom to change model | 2 | 2 | 4 |
| **Weighted total** | | **49** | **52** |

A difference of three points is **not a result**. It says that the options are close, and that the weight on data decides. Change that weight from 5 to 4 and the external option draws level. So show the sensitivity, not only the winner. And if one criterion is a legal requirement, it isn't a weight at all. It is a gate, and an option that fails it leaves the table.

## Write the decision down

```text
ADR 007: Applications reach language models only through the gateway
Status       Accepted, 12 March. Review when a second region is planned.
Context      Four teams want models. Each would handle keys, limits and logs.
Decision     One gateway. No application holds a model provider's key.
Rejected     Direct access with a shared library: cannot be enforced.
Consequences + One place for cost, access and logs
             + Models can be replaced without changing applications
             − The gateway is now critical: two instances, its own monitoring
```

One page, stored next to the code, in the format Michael Nygard [proposed in 2011](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions). Two lines are often forgotten and matter most: **what was rejected**, and **the consequences you don't like**. In two years someone will ask why. This page answers, even if you have left.

## Roadmaps: only states you can live in

```mermaid
flowchart LR
  N[Now] --> T1[State 1<br/>one identity] --> T2[State 2<br/>shared gateway] --> T3[Target]
  T1 -.->|budget stops here?<br/>still worth having| X((Stable))
  T2 -.-> X
```

Few roadmaps reach the end. Priorities change after two years, always. So design every step as **a place where you could stop** and still be better off. A roadmap that pays only at the last step is a bet, and should be presented as one.

## TOGAF without drowning

The TOGAF method moves from vision through **business, data, application and technology** to migration planning and governance, with requirements in the centre. As a checklist it is excellent, because it stops you from starting with servers. As a process followed literally, it produces documents. Take three things from it: the four domains, the gap between today and target, and the idea that architecture needs a way to handle change.

My own path ran through the domains backwards, from technology to business. That has a use: it trains you to ask whether a target picture can be built, powered, licensed and operated.

For drawings, the [C4 model](https://c4model.com/) solves the commonest problem, mixing levels. Context for managers, containers for teams, components for developers. **One diagram, one level, one audience.**

::: remember Number, option, decision, state
Make it a **number**. Compare two **options**. Record the **decision**. Move through **states** you could live in.
:::

```flashcards
What is an architect's real product? | Expensive-to-reverse decisions, with reasons that last.
Which two parts of a decision record are often missing? | Rejected options and unwelcome consequences.
Criterion that must be met by law: weight or gate? | A gate.
Property of a good roadmap step? | You could stop there and still be better off.
TOGAF's four domains? | Business, data, application, technology.
Main rule of C4? | One level of detail per diagram.
```

## References

- Nygard, M. (2011). *Documenting Architecture Decisions*: [cognitect.com](https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions)
- The Open Group, *TOGAF Standard, 10th Edition*: [opengroup.org](https://www.opengroup.org/togaf)
- Brown, S., *The C4 model*: [c4model.com](https://c4model.com/)
- Bass, L., Clements, P., Kazman, R. (2021). *Software Architecture in Practice*, 4th ed. Addison-Wesley. ISBN 9780136886099.
