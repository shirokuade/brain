---
title: Project management deep dive 3: difficult situations and interview questions
group: practice
summary: What to do when a project is late, when more people make it later, when nobody decides, when two teams fight, and when it should be stopped. With calculations, words you can use, and nine interview questions answered in full.
order: 1.3
tags: project recovery, brooks law, escalation, conflict, premortem, go no-go, sunk cost, stopping a project, handover, lessons learned, sponsor, interview, leadership, reporting bad news
links: project-management-pmp, pm-schedule, pm-money-change, stakeholder-management, risk-management, sap-cutover-runbook, service-ownership-lifecycle, itil-incident-problem-change, interview-the-copy-of-me
---

*Part 3 of the [[project-management-pmp|project management chapter]]. Previous: [[pm-money-change|money, contracts and change]].*

Methods are written for projects that go well. You are paid for the others. This page is typical practice, and its cases are invented. My own stories belong in the box at the end.

## 1. The project is late

The first instinct is to work harder. The first *step* is to find out what is true.

```mermaid
flowchart TB
  S[Late] --> F[Two or three days:<br/>what is really finished?]
  F --> R[New forecast,<br/>as if starting today]
  R --> Q{Can the date<br/>still be met?}
  Q -->|no change needed| K[Continue,<br/>watch weekly]
  Q -->|with help| O[Options with<br/>price and risk]
  Q -->|no| O
  O --> D[Sponsor decides]
  D --> N[One new plan,<br/>announced once]
```

There are only five levers, and each has its price:

| Lever | Works when | Price |
|---|---|---|
| **Deliver less at first** | Something can come later without harm | A conversation with the business. Usually the best lever |
| **Overlap work** | Tasks are only loosely linked | Rework if the first one changes |
| **Pay for speed** | The critical path can be bought shorter ([[pm-schedule]]) | Money |
| **Add people** | Work divides easily, and early | See below |
| **Move the date** | The date was only a wish | Trust, once. Twice is expensive |

Overtime isn't on the list. It works for two or three weeks. After that you pay with mistakes, and at a cutover those are the most expensive thing you can buy.

**Move the date once.** A project that slips by a week, six times, destroys more confidence than one that slips by eight weeks one time. So the new date must be one that you would bet on, with the 80% line and not the 50% line.

## 2. Why more people can make it later

[Brooks](https://courses.cs.duke.edu/compsci408/fall16/readings/mythical_man_month.pdf) said it in 1975: *adding manpower to a late software project makes it later.* Calculate it once and you will believe it.

Five people have four weeks of work left, so 20 person-weeks. You add three. For two weeks the new ones produce nothing, and each takes half the time of an experienced colleague.

```text
Weeks 1–2:  5 − 1.5 = 3.5 people working   →  7 done, 13 left
After that: 8 people, minus 10% for coordination = 7.2 a week
            13 ÷ 7.2 = 1.8 weeks
Total: 3.8 weeks instead of 4
```

Three people's salaries bought **one day**. And if finding them takes a week, you lost.

One reason is communication. The number of pairs who must understand each other grows much faster than the team:

| People | Pairs: n × (n − 1) ÷ 2 |
|---|---|
| 5 | 10 |
| 8 | 28 |
| 20 | 190 |

Extra people do help when the work can be cut cleanly: ten sites to equip, 400 servers to move, a night shift for testing. Then every newcomer needs the *runbook* and not the *history*.

## 3. Nobody decides

Three departments must agree on a cutover weekend. Each has a good reason for another one. Weeks pass.

What usually helps is changing the form of the question:

1. **Name one decider.** If the charter doesn't, ask the sponsor to.
2. **Bring a recommendation**, not a question. "I propose 14 November. The alternatives are the 21st, which costs one more week of rent, and January, which means closing the year on the old system."
3. **Give silence a meaning.** "Without objection by Thursday noon, I book the 14th." Use this only for steps you may decide yourself, and never for consent that somebody must give.
4. **Show the price of waiting**, for each week, in money.

::: tip Escalation is not betrayal
Escalate the **problem** and not the person, and tell the person first. "We see it differently and need a decision by Friday. I would like us to go to Anna together. Is this summary fair to your side?" After this sentence most conflicts are half solved, because the other side has read their own argument, fairly written.
:::

## 4. Two teams, one fault

The application is slow in the test. The database team blames the storage and the storage team blames the network. Each shows a green graph.

Don't act as the judge. Change the **object**: a single measured transaction, from the click to the disk, with the time each part takes. Put both teams in one room in front of one timeline. The argument about guilt becomes a question of milliseconds. The technique is the same as in a serious incident ([[itil-incident-problem-change]]).

## 5. Bad news

Bad news gets worse with age. Tell the sponsor on the day you know, before the meeting and never *in* it. Four sentences are enough:

> The servers will come three weeks later than promised. This moves the go-live from 14 November to 5 December, and costs about 75,000 in rent. We can win back two weeks with air freight for 30,000. I recommend that, and I need your answer by Wednesday.

Fact, effect, options, request. No history and no culprit. Those come later, if anybody still wants them.

## 6. Look for the failure before it happens

At the start, do a **premortem**. "It is one year from now, and the project has failed badly. Take five minutes and write down why." Then everybody reads aloud.

It works because it changes what is polite. In a normal meeting, the person with doubts is disturbing. Here, a good disaster is a contribution. Gary Klein, who made the method known, [describes it on two pages](https://hbr.org/2007/09/performing-a-project-premortem).

## 7. Should it be stopped?

Every project has an argument for continuing: *we have already spent so much.* This is the sunk cost, and it's gone in either case. Only the future counts:

```text
Spent so far:          800,000   not relevant to the decision
Still needed:          500,000
Value if finished:     400,000
Continue = 400,000 − 500,000 = −100,000   →  stop
```

The same project with 200,000 still to go should be **finished**, although the total, 1,000,000 for a value of 400,000, looks terrible. Both answers feel wrong. Both are right.

Set the conditions for stopping **at the beginning**, when nobody is defending anything: "If the pilot doesn't read 95% of the invoices correctly by June, we stop." And treat the person who ends a hopeless project well. Everybody is watching what happens to them.

## 8. The end

A project isn't over when the system runs. It is over when **somebody else** runs it ([[service-ownership-lifecycle]]).

- Operations has taken part since the design, and has solved a fault alone while the project team was still there.
- Known faults are written down with an owner and a date.
- Licences, contracts, warranties and certificates have an owner, **and their expiry dates are in a calendar**.
- Old systems are switched off. A project that leaves the old one running has *added* a cost.
- Lessons: three at most, each turned into a change of a template or a checklist. A list of thirty lessons has been read by nobody.

## Interview questions

The answers show a **structure**. Fill in your own case.

**1. Tell me about a project that failed or went badly.**
They test honesty and learning. Choose a real one with real damage. Spend one third on what happened, one third on *your* part in it, and one third on what you do differently since then. "I was too perfectionist" ends the interview quietly.

**2. How do you handle a sponsor who demands an impossible date?**
"I don't argue about whether it is possible. I show what it would take. For the full scope I can give you an even chance of June and a safe promise of August. For June, we can deliver finance first and the reports later. Which matters more, June or everything?" The date is then a choice, with a price.

**3. What is the difference between a risk and an issue?**
A risk may happen, and an issue has happened. In practice the difference is what you do: a risk gets a plan and a trigger, an issue gets an owner and a date.

**4. Predictive or agile?**
"I ask how expensive it is to change our minds. A data centre is predictive, and I wouldn't order cooling in sprints. A new application begins with what we don't know, so we build in short steps. Most programmes contain both: fixed dates and budget outside, iterations inside." ([[project-management-pmp]])

**5. How do you lead people who don't report to you?**
"With clarity about what I need and why, by when. With respect for their other work, so I ask their manager for time and not the engineer for a favour. By removing obstacles quickly. And by saying in public who did it."

**6. Your best engineer and your most important vendor can't work together.**
"I hear both separately, and I ask for examples and not opinions. Often it is an unclear border between their tasks. I write that border down with them. If it is really about behaviour, I speak with each about *that*, privately and soon."

**7. How do you report to a steering group?**
"One page: what changed, what worries me, what I need decided. The figures are attached. The members get it two days before. If a decision will be difficult, I have spoken with every member before the meeting." ([[stakeholder-management]])

**8. A go-live is tomorrow, and one test is still red.**
"I ask three things. What does the user see if it fails? Is there a workaround that somebody has tried? Can we still go back, and until when? Then I give a recommendation to the person who owns the decision. The rule was agreed weeks ago, because at midnight everybody is an optimist." ([[sap-cutover-runbook]])

**9. How do Nordic teams change your style?**
The honest frame, from a distance: decisions there are often described as consensus-based, with a flat hierarchy. "I would use the time before the decision to listen, and expect fewer surprises afterwards. I'd also ask my new colleagues in the first week how decisions really get made here, because a country isn't a team."

::: gap Interview the copy of me
- ✏️ One project of mine that was late: what did I see first, which lever did I pull, and what did it cost?
- ✏️ A decision that I escalated, and how the other side felt about it afterwards.
- ✏️ A project or an idea that I stopped, or should have stopped earlier.
- ✏️ The largest change request of my career: who asked, what did it move, who paid?
:::

::: remember FEOR
Bad news in four sentences: **F**act, **E**ffect, **O**ptions, **R**equest.
:::

```flashcards
Five levers for a late project? | Deliver less first, overlap, pay for speed, add people early, move the date once.
Pairs in a team of 20? | 190.
When does adding people help? | When the work divides cleanly and a newcomer needs only the runbook.
Spent 800,000, still needed 500,000, value 400,000? | Stop: only future cost and value count.
Four sentences of bad news? | Fact, effect, options, request.
What is a premortem? | Assume the project has failed, and let everybody write down why.
When is a project over? | When somebody else runs the result.
```

## References

- Brooks, F. (1975), *The Mythical Man-Month* (extract): [courses.cs.duke.edu](https://courses.cs.duke.edu/compsci408/fall16/readings/mythical_man_month.pdf)
- Klein, G. (2007), *Performing a Project Premortem*, Harvard Business Review: [hbr.org](https://hbr.org/2007/09/performing-a-project-premortem)
- PMI, *PMBOK Guide*: [pmi.org](https://www.pmi.org/standards/pmbok)
