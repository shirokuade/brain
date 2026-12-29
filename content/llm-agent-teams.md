---
title: Agents deep dive 1: when is a team of agents better than one?
group: research
summary: What measurements say about several language-model agents working together. Plus 81% on one kind of task and minus 70% on another, why mistakes multiply, what a team costs, four ways to divide work, and a test to run before you build.
order: 5.1
tags: llm agents, multi-agent, orchestrator, subagents, coordination, error amplification, token cost, scaling agents, parallel, sequential, verification, evaluation, langgraph, mast, contract net
links: multi-agent-systems, agent-operations-security, rag-and-agents, llmops-evaluation, era-kth, ai-pilot-to-daily-work, llm-gateway-observability, sre-failing-safely, software-team-lead
---

*Part 1 of the deep dive on [[multi-agent-systems|multi-agent systems]]. Next: [[agent-operations-security|running agents safely, and seven interview questions]].*

At KTH I built agents that followed beliefs, desires and intentions ([[multi-agent-systems]]). Teams of language models are a different material with an old problem: *who does what, and who checks?* This page is based on published measurements. The calculations of costs are mine and invented.

## 1. More isn't better. It depends on the task

It sounds plausible: one agent plans, one researches, one writes, one checks. Like a department. Researchers at Google and MIT tried it systematically: [180 configurations, five ways of organising, models from three manufacturers](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/). Two results stand opposite each other:

| Kind of task | Compared with a single agent |
|---|---|
| **Can be divided** (such as analysing several financial documents at once) | **+81%** with a coordinator |
| **Step after step** (each step builds on the one before) | **−39% to −70%**, in *every* form of team |

Why does the second become so much worse? Think of ten people writing one letter. Each knows only what the last one passed on. What was meant along the way gets lost, and more time goes into talking than writing.

So the first question isn't "how many agents?", but: **can two people work on this without speaking to each other?** If so, a team may help. If they'd have to talk constantly, let one do it.

## 2. Mistakes multiply

The same study measured what happens to errors. With agents working independently, they were amplified up to **17-fold**. With a coordinator who looked at the results, about **4-fold**.

A small calculation shows the mechanism. Four agents each do a quarter, each is right 90% of the time, and all four parts are needed:

```text
Without a check     0.9⁴  = 66% of the results are completely right
A check that finds and repairs 4 of 5 mistakes:
                    each part 98% right  →  0.98⁴ = 92%
```

The checker brings more than any better model. But it mustn't be the same model with the same question. That one tends to overlook the same things. Better checkers, in this order:

1. **Something that calculates:** a test, a sum that must match, a rule, a database query.
2. **Comparison with the source:** "Is this sentence on page 14 of the document?"
3. **A different model with a narrow question:** not "Is this good?", but "Which of these five numbers isn't in the source?"
4. **A person**, for whatever is expensive or can't be undone.

And three agents that *vote*? In theory, three with 80% each yield 90%. This only holds if their errors are independent. Three copies of the same model aren't.

## 3. What does a team cost?

Anthropic described its own research system: a coordinator that sends out several searching agents. In its internal evaluation it was [90% better than a single agent](https://www.anthropic.com/engineering/multi-agent-research-system). It's a manufacturer's own figure, but the same article names the price just as openly. An agent uses about **4 times** as many tokens as a chat, and a team about **15 times**.

What does this mean in a company? 500 people, 10 questions a day, 21 days, 3,000 tokens for a normal question, €2 for a million tokens:

```text
Chat          105,000 questions      →     €630 a month
Agent         × 4                    →   €2,520
Team          × 15                   →   €9,450
```

Not frightening for a question that saves half a day of work. Absurd for "What's on in the canteen?" So a **sorting step at the entrance** pays off: small questions go the short way, and only the few large ones reach the team. On your own servers it isn't the bill that grows, but the queue ([[vllm-internals-tuning]]).

The article also names what a team is *not* good at: work in which everyone needs the same knowledge or in which much has to be agreed. It mentions most programming tasks as an example.

## 4. Four ways to divide work

```mermaid
flowchart TD
  Q{What does the<br/>work look like?}
  Q -->|steps are known| P[Chain:<br/>fixed order,<br/>ordinary code]
  Q -->|different kinds<br/>of request| R[Reception:<br/>sorts and passes on]
  Q -->|many equal,<br/>independent parts| O[Coordinator<br/>with helpers]
  Q -->|quality can be<br/>checked| C[Author<br/>and checker]
```

- **Chain.** Extract, translate, put into the form. Hardly an agent at all, and therefore reliable.
- **Reception.** Holiday question to the HR path, password to IT. Simple and very useful.
- **Coordinator with helpers.** For research across twenty documents. The helpers don't see each other, and only the coordinator puts it together.
- **Author and checker.** One round, two at the most. After that they get polite and not better.

There's a fifth form that looks great in demonstrations: *everyone talks to everyone*. Avoid it. No one is responsible, it's expensive, and it can't be understood afterwards.

## 5. A good order

Most failures aren't a lack of intelligence. A team at Berkeley and others annotated more than 1,600 recorded runs and grouped them in [three families](https://arxiv.org/abs/2503.13657): the system was badly set up, the agents misunderstood each other, or nobody checked the result. Anybody who has ever led a project knows all three.

And the first remedy is the same as with people, a clear order:

| Part | Bad | Good |
|---|---|---|
| Goal | "Research supplier X" | "Find out whether X has had outages of more than 4 hours since 2024" |
| Limits | | "Only the supplier's status page and the trade press. At most 10 searches" |
| Not your job | | "Prices are being done by someone else" |
| Result | "A report" | "A list: date, duration, source. If you find nothing, write 'nothing found'" |

The last cell is the most important one. An agent that isn't allowed to come back empty-handed will find something, even if it doesn't exist.

## 6. The test before you build

A day's work that saves a quarter of a year:

1. Collect **20 real tasks** with a known good result.
2. Let *one* agent with good tools and a good order do them. Note quality, cost, time.
3. Look at the errors one by one. Is it lacking knowledge (→ better search), clarity (→ better order), room (→ context too full), or **a second pair of eyes** (→ checker)?
4. Only if there's too much *independent* work for one: build a team, and run the same 20 again.

In most cases you'll stop at step 3. If the team isn't at least clearly better at what matters to you, take the single agent. It's cheaper, faster, and somebody can still understand it at three in the morning.

::: gap Interview the copy of me
- ✏️ My GAMA simulation: which behaviour appeared that no agent had been told?
- ✏️ Have I tried a team of LLM agents, with what result compared with one?
- ✏️ Which task at work could be divided so that two people wouldn't have to talk?
:::

::: remember Divisible, checked, worth it
A team helps if the work is **divisible**, if somebody other than the author has **checked** it, and if the answer is **worth** fifteen times as much.
:::

```flashcards
On which tasks do teams of agents win? | Tasks that can be divided into independent parts (+81% in one benchmark).
And where do they lose? | Step-by-step tasks: 39 to 70% worse in every form of team.
How strongly did errors grow, without and with a coordinator? | Up to about 17-fold, and about 4-fold.
Four parts at 90% each, all needed: overall? | 66%.
Tokens compared with a chat: agent, and team? | About 4 times and 15 times.
Best kind of checker? | Something that calculates, such as a test or a sum. Not the same model with the same question.
Which sentence belongs in every order to an agent? | What to do if nothing is found.
What do you do before building a team? | Run 20 real tasks with a single good agent and study its errors.
```

## References

- Kim, Y. et al. (2025). *Towards a Science of Scaling Agent Systems.* [arXiv:2512.08296](https://arxiv.org/abs/2512.08296v1), and the summary by [Google Research](https://research.google/blog/towards-a-science-of-scaling-agent-systems-when-and-why-agent-systems-work/)
- Anthropic (2025), *How we built our multi-agent research system*: [anthropic.com](https://www.anthropic.com/engineering/multi-agent-research-system)
- Cemri, M. et al. (2025). *Why Do Multi-Agent LLM Systems Fail?* [arXiv:2503.13657](https://arxiv.org/abs/2503.13657)
