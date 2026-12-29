---
title: AI at work 2: from a pilot to daily work
group: cloud
summary: Why nearly everybody uses AI and only a third see it in the result. Changing the work and not only adding a tool, measuring without fooling yourself, what a famous study on developers really shows, when to stop, and seven interview questions.
order: 8.2
tags: ai adoption, pilot, scaling, roi, workflow redesign, measurement, controlled comparison, metr, mckinsey, change management, training, champions, stop criteria, interview questions, coding assistants, productivity
links: ai-governance, ai-intake-governance, ai-use-cases-interview, era-ai-platform, software-team-lead, llm-serving-vllm, stakeholder-management, chargeback-finops, proof-of-concept, llmops-evaluation
---

*Part 2 of the chapter on [[ai-governance|AI governance]]. Previous: [[ai-intake-governance|from an idea to a yes or no]].*

I run a proof of concept for coding assistants and business chatbots ([[era-ai-platform]]). The step after such a test is the difficult one. This page collects evidence and typical practice for it. The calculations are invented.

## 1. The gap

McKinsey asked 1,719 people in companies worldwide in the early summer of 2026 ([report](https://www.mckinsey.com/~/media/mckinsey/business%20functions/quantumblack/our%20insights/the%20state%20of%20ai/the-state-of-ai-in-2026-on-the-road-to-roi.pdf)):

| | Share |
|---|---|
| Use AI regularly in at least one area | Nearly 90% |
| Say that it's being scaled across the company | 44% |
| See a positive effect on the operating result | **37%**, hardly changed from the year before |
| Belong to the "high performers" | About 6% |

These are answers in a survey by a consultancy, and not audited accounts. But one difference in it is large enough to be interesting. Of the high performers, nearly **three quarters** say that they have fundamentally changed the *way of working* around AI. Of the others, about a quarter do.

It's an old story. When factories replaced steam with electric motors, many simply put the motor where the steam engine had been. The large gain only came when the whole hall was arranged differently.

## 2. Don't add, rebuild

An invented example, the reply to a tender question:

```text
Today        Search old answers 90 min, write 60, wait for expert 2 days, review 30
With a tool  Search 90, write 15 with AI, wait 2 days, review 45 (more careful!)
             Saved: 30 minutes. The customer notices nothing.

Rebuilt      Assistant finds the five nearest old answers and drafts: 10 min
             Expert corrects the draft instead of writing: same day, 20 min
             Each correction goes back into the collection
             The answer is there tomorrow and not in three days
```

The tool is the same in both. In the second case, somebody has asked where the work **waits**. So before you give anybody a licence, draw the way of the work with its times, and look for the longest pause. If AI doesn't touch it, it will only make something faster that wasn't the problem.

## 3. Who'll really use it?

You give 300 people access. A typical course, in invented numbers:

| Month | Active at least once a week |
|---|---|
| 1 | 210, out of curiosity |
| 2 | 120 |
| 4 | 75 |
| 8 with nothing done | 60 |
| 8 with work on it | 170 |

What does "work on it" mean?

- **Tasks and not functions.** Not a course "Introduction to prompting", but thirty minutes on *"How we write the monthly report now"*, with the real report.
- **One person in each team** who's a few weeks ahead, and has time for it. Colleagues ask colleagues, not a portal.
- **The boss uses it visibly,** and tells of a mistake it made. This allows others to speak about theirs.
- **Say honestly what will happen to the time saved.** If people fear that their job is meant, they'll quietly prove that it doesn't work.

## 4. Measuring without fooling yourself

The best-known warning comes from software development. In an experiment in early 2025, experienced developers worked on their own projects, and chance decided for each task whether AI was allowed. They *felt* faster. With AI, the tasks took **19% longer**.

This number is quoted everywhere, usually without the second half. In February 2026 the same researchers [published an update](https://metr.org/blog/2026-02-24-uplift-update/). In the newer data the same developers appear to be about 18% *faster*, and newly recruited ones about 4%, with wide ranges that include zero. The authors themselves call it very weak evidence, among other reasons because many developers no longer wanted to take part without AI.

What do I take from it?

1. **Feeling isn't measuring.** In both directions.
2. **A number has a date.** Tools from spring 2025 aren't those of today.
3. **An honest range is worth more** than a clear headline.

A usable measurement in your company doesn't have to be science. It needs a **comparison**:

- *Before you start*, note four weeks of the present state. Afterwards it's too late.
- Two similar teams, one begins eight weeks later.
- Measure the result at the *end* of the road: time until the customer has the answer, errors, rework. Not the number of questions to the chatbot.
- Count the **new** work too: checking, correcting, operating.

And the calculation for finance, in the careful version:

```text
170 active people × 20 minutes a day × 21 days        = 1,190 hours a month
Half of it is really used for something else          =   595 hours
At €40 an hour                                         = €23,800
Costs: servers, licences, operation, 1.5 people        = €20,000
```

It's just about positive, and it hangs on a word: *half*. Say that openly. And add what can't be calculated but may matter more: that data stays in the house, that nobody pastes contracts into a website.

## 5. Decide beforehand when you'd stop

A pilot without an end never fails. It fades. Write three sentences at the beginning:

> *We continue if after 12 weeks at least 40% of the team use it weekly **and** the time until the answer has fallen by a quarter.*
> *We change it if only one of the two is true.*
> *We stop if neither is, or if a wrong answer reaches a customer twice.*

Stopping is a result. It cost twelve weeks and saves years. Celebrate it a little, otherwise nobody will propose anything daring again. And delete the access, the data and the entry in the register, not only the enthusiasm.

## 6. From one team to a thousand people

What works with 20 friendly people breaks with 1,000 for boring reasons:

| With 20 | With 1,000 |
|---|---|
| Questions go to the person who built it | A service desk needs answers and a page |
| One model | Models are replaced. Who tests the 14 use cases again? |
| "It's slow today" | A promise and a measurement ([[sla-slo-kpi]]) |
| Costs disappear in the project | Each department wants to see its own bill ([[chargeback-finops]]) |
| Everybody knows what not to paste | Somebody pastes it |

So it becomes a service like any other, with an owner, a price and an end date. The unusual part is only the second line: every new model version is a change that can make *every* use case different overnight. Without test questions, you're changing in the dark ([[llmops-evaluation]]).

## Seven interview questions

**1. How would you introduce AI in a company like ours?**
"With one task that hurts, in a team that wants to. I'd measure before, change the way of working and not only add a tool, and measure after. In parallel I'd build the simple rules: which data, which platform, who decides. The second use case then costs half."

**2. Our board wants "AI everywhere" by the end of the year.**
"I'd ask what should be better in December, and translate that into three goals. Then I'd show what we have, what's missing, and one quick success. If I only say 'that's not realistic', I'm out of the conversation, and somebody else will promise it."

**3. What return can we expect?**
"I'd be suspicious of anyone who gives you a number now. In surveys, about a third of companies see an effect on the result. I'd rather measure one case for twelve weeks and then calculate, with the assumption that decides everything written beside it."

**4. Employees are afraid for their jobs.**
"I don't say that nothing will change, because nobody would believe me. I say what we're planning and what we don't know yet, and who gets the time that is saved. And the people who do the work design the new way of doing it. It's fairer, and the result is better."

**5. Own servers or a cloud service?**
"First the data, then the quantity. If the data must not leave the house, the question is answered. Otherwise I calculate from which use an own platform pays off, and it's usually higher than expected. I'd build a gateway in front of it in any case, so that we can change our minds." ([[ai-platform-architecture]])

**6. A pilot gives good results, but nobody uses it.**
"Then the results aren't good. They were only measured in the wrong place. I sit beside three people for a morning. Usually the tool is one window too far away, or the old way is still required as well."

**7. Tell me about an AI project of yours.**
*(Your own case: the assistants on your own servers, or sorting tickets.)* Which problem, how you measured before, what surprised you, what you'd do differently. If there's no number yet, say so, and say how you're going to get it.

::: gap Interview the copy of me
- ✏️ How many people use our platform weekly, and how has that changed since the first month?
- ✏️ Where does the work wait, in the process that we chose?
- ✏️ Did we write down when we'd stop?
- ✏️ What did the assistant get wrong, and who noticed?
:::

::: remember Before, rebuild, after, or stop
Measure **before**. **Rebuild** the work, don't decorate it. Measure **after**, against a comparison. And know when you'd **stop**.
:::

```flashcards
Share of companies that use AI regularly, and share that see it in the result (McKinsey 2026)? | Nearly 90% and 37%.
What do high performers do more often than others? | They fundamentally redesign the way of working (nearly 3 in 4, against 1 in 4).
What should you look for before handing out licences? | Where the work waits.
What did METR find in early 2025? | Experienced developers took 19% longer with AI, although they felt faster.
And in the 2026 update? | Signs of a speed-up of 4 to 18%, with wide ranges. The authors call it very weak evidence.
What does every measurement of benefit need? | A comparison: before and after, or two similar teams.
What must be fixed at the start of a pilot? | When you continue, change or stop.
What is a new model version, seen from operations? | A change that can alter every use case at once, so run the test questions.
```

## References

- McKinsey (August 2026), *The state of AI in 2026: On the road to ROI*: [mckinsey.com](https://www.mckinsey.com/~/media/mckinsey/business%20functions/quantumblack/our%20insights/the%20state%20of%20ai/the-state-of-ai-in-2026-on-the-road-to-roi.pdf)
- METR (February 2026), update on the developer productivity study: [metr.org](https://metr.org/blog/2026-02-24-uplift-update/)
- Becker, J. et al. (2025), *Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity*: [arxiv.org](https://arxiv.org/pdf/2507.09089)
- David, P. (1990), *The Dynamo and the Computer: An Historical Perspective on the Modern Productivity Paradox.* American Economic Review 80(2), 355–361 (electric motors in factories).
