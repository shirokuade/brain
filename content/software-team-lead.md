---
title: Software projects 2: leading a development team
group: practice
summary: How to lead people whose code you couldn't write yourself. Good questions instead of good answers, technical debt with a price, meetings that earn their cost, AI assistants without illusions, external developers, and eight interview questions.
order: 1.6
tags: team lead, engineering management, software team, technical debt, code review, ai coding assistants, dora, one-on-one, outsourcing, security, sbom, product owner, interview questions, leadership, delegation
links: software-delivery-flow, project-management-pmp, pm-difficult-situations, era-ai-platform, stakeholder-management, llmops-evaluation, sre-in-a-traditional-company, risk-management, service-owner-decisions, ai-governance
---

*Part 2 of the software chapter. Previous: [[software-delivery-flow|from a wish to a release]].*

Anyone who moves from infrastructure to software leads people who know more about their work than the leader does. It can be uncomfortable. It's also normal: a hospital director doesn't operate. This page is typical practice with invented cases. My own answers belong in the box at the end.

## 1. Your value isn't the code

What does the team need from you, if not technical answers?

| The team needs | You do |
|---|---|
| **To know why** | Tell what the finance department really suffers from. Better: bring them along |
| **One order of priority** | Protect them from five people with five "most urgent" things |
| **An empty road** | Test access, licences, firewall rules, decisions. *This is your home ground* |
| **Honest limits** | Say "no" to the outside, so that they needn't |
| **A mirror** | Ask the question that everyone is too deep in to ask |

And your infrastructure past is worth more than you think. Many developers have never seen what a slow disk does, what happens to a connection when a cluster switches over, or how long 4 TB take to restore. Bring it in early, as a question.

## 2. Seven questions that always work

You can ask them without reading a line of code:

1. *What happens if the user clicks twice?*
2. *What does the user see if the ERP system is down?*
3. *How would we notice that it's broken, before they call?*
4. *How do we go back?*
5. *What is the largest customer, file or list that we've tried it with?*
6. *Who may see this, and how do we know?*
7. *What are you least sure about?*

The seventh is the best one. Ask it often, and thank people for the answer. The first time that somebody is punished for an honest one, it was the last.

## 3. Technical debt, with a price

"We need to clean up the code" is refused every time. It's a feeling without a figure. Translate it:

> Each change in the approval module takes 5 days. In comparable modules it takes 2. We make about 12 such changes a year.
> **Cost of the debt: 36 days a year.** Repair: 25 days. It pays back in eight to nine months.

```text
12 × (5 − 2) = 36 days a year          25 ÷ 36 = 0.69 years ≈ 8.3 months
```

Now it's an investment and can compete with others. And some debt doesn't have to be paid: an ugly module that nobody has touched for three years costs nothing. Leave it alone, and spend the money where you change things every week.

As a rhythm, many teams reserve about a fifth of their time for repair and improvement. Don't ask for permission each time. Tell people once, and show what came of it.

## 4. Meetings have a price too

Eight people, one hour a day, 220 days a year: 1,760 hours, so one full-time person. Which of the meetings would you hire somebody for?

- **Daily, 15 minutes:** not "what did I do yesterday?" but "what is *oldest* on the board, and who helps?"
- **Demonstration, every second week:** with real users, in the real system. No slides. If there's nothing to show, show that.
- **Looking back, once or twice a month:** *one* change, with a name. A list of twelve is a wish list.
- **One to one, every second week, half an hour:** it belongs to the other person. Never cancel it. Move it if you must.

## 5. AI assistants, without illusions

I have worked on a proof of concept for coding assistants on our own servers ([[era-ai-platform]]), so I follow the question closely. What does the evidence say?

DORA asked nearly 5,000 professionals for its 2025 report ([summary](https://www.infoq.com/news/2025/09/dora-state-of-ai-in-dev-2025)). About 90% use AI at work, and more than 80% *believe* that they have become more productive. Delivery does get faster with it. And at the same time it becomes **less stable**. The authors' picture is an amplifier: it makes good organisations better, and disorder louder.

For a team lead it follows:

- **Writing was never the bottleneck.** If a change waits four days for a review, an assistant that writes it in one hour makes the queue longer.
- **Smaller changes, not larger ones.** An assistant likes to produce 800 lines. Nobody reads 800 lines.
- **Whoever submits it answers for it.** "The AI wrote that" isn't an explanation.
- **Tests first.** The more is generated, the more you need something that doesn't get tired.
- **Rules before the tool:** which code may leave the house, which data never ([[ai-governance]]).

Measure the *whole road*, from wish to use, and the errors in production. Not the number of generated lines.

## 6. External developers

Many projects in large companies are half external. Three things decide whether it goes well:

1. **One team, one board, one standard.** If the external half has its own list, you have two projects and one interface.
2. **Everything lies with you from the first day:** the source code, the pipeline, the cloud accounts, the keys. Try it once in the first month: can one of *your* people build and release without them?
3. **Knowledge has a date.** Not a "handover phase" at the end, but from the middle on: one of your people does each task, and the external person watches.

Don't pay for hours, and don't pay for lines. Pay for slices that a user has accepted ([[pm-money-change]]).

## 7. Security belongs to the daily work

Most of the code in an application comes from other people: libraries, and libraries of libraries. So four simple duties: a **list of the parts** in every version (SBOM), an automatic warning about known holes, no password in the code, and rights that are checked on the *server* and not only by hiding the button.

If you sell software or devices with software in the EU, this becomes law: the [Cyber Resilience Act](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act) brings duties to report exploited weaknesses and incidents from September 2026, and its main requirements from December 2027. It addresses manufacturers. An application that you write only for your own staff is another case, so ask your lawyers. But your *suppliers* may be affected, and you can already ask them for the list of parts.

## Eight interview questions

**1. You aren't a developer. Why should developers accept you?**
"Not because of my title. I take obstacles away that they can't move, I bring clear priorities, and I don't pretend. If I don't understand something, I ask until I do. What I bring is thirty questions about operation that others only ask after the first outage."

**2. A project is late. The director offers four more developers.**
"I thank them, and I ask what is slow. If we wait for decisions or for the test system, four more people will wait too. New people also cost the best of the old ones two or three weeks. If the remaining work can really be divided and there's more than half a year left, yes. Otherwise I'd rather cut the scope."

**3. How do you estimate?**
"For a tender, with a range and by comparing with finished projects. In a running project I count what we finish each week and simulate the rest. Then I give a date with a probability, and renew it every two weeks." ([[software-delivery-flow]])

**4. Your best developer refuses the code reviews.**
"I first ask why. Maybe they wait two days each time, and then they're right. Then I explain that the review isn't a control of *them*, but the way in which a second person learns the module. The rule applies to everybody, and I start with something of mine: a document, a plan."

**5. Business wants the function on Friday, the developers say it isn't safe.**
"I want to know what 'not safe' means: wrong invoices, or an ugly button? Then I look for a third way, for example for one department only, behind a switch. If it's about money, personal data or security, it doesn't go out on Friday, and I'm the one who says so, not the developer."

**6. How do you measure the team?**
"The team, never the individual. How long from wish to use, how often we release, how many releases cause trouble, how fast we repair. And whether the users really use it. If I counted lines or tickets per person, I'd get lines and tickets."

**7. Two developers have argued for weeks about the architecture.**
"I ask each to present the *other's* solution, so well that the other agrees. Then we write down what would have to be true for each one, and try the most uncertain point for two days. Then somebody decides, and we note why on one page. And above all: can we change it later? If so, we've argued long enough."

**8. How do you use AI in your team?**
"With a clear frame: which code, which data, which model. People choose themselves how they use it. I watch the errors after release and the waiting time for reviews, because that's where the bill arrives. I'd also say that I don't believe in a number like '50% faster' without a comparison."

::: gap Interview the copy of me
- ✏️ What did my infrastructure knowledge prevent in a software project? One case, with numbers.
- ✏️ The most difficult conversation with a developer: what did I say, and what would I say today?
- ✏️ Which technical debt did we pay, and did it get faster?
- ✏️ What did our own coding assistant really change?
:::

::: remember Why, what first, what's in the way
Explain **why**. Decide **what comes first**. Remove **what is in the way**. Leave the *how* to the people who can do it.
:::

```flashcards
Best single question to a developer? | What are you least sure about?
12 changes a year take 5 days and not 2: cost of the debt? | 36 days a year.
Which technical debt can wait? | That in code nobody changes.
What does DORA 2025 say about AI and delivery? | Faster, but less stable. It amplifies what is already there.
What should external developers never own alone? | Source code, pipeline, cloud accounts and keys.
When does adding people help a late project? | When the work can really be divided and enough time remains.
Whom do you measure? | The team and its results, never single developers.
Who says no to an unsafe release? | You do, not the developer.
```

## References

- InfoQ (September 2025), *DORA State of AI-assisted Software Development 2025*: [infoq.com](https://www.infoq.com/news/2025/09/dora-state-of-ai-in-dev-2025)
- European Commission, *Cyber Resilience Act*: [digital-strategy.ec.europa.eu](https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act)
- Brooks, F. (1995). *The Mythical Man-Month*, anniversary ed. Addison-Wesley. ISBN 9780201835953.
- Forsgren, N., Humble, J., Kim, G. (2018). *Accelerate.* IT Revolution Press. ISBN 9781942788331.
