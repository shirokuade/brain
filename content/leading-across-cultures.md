---
title: Leadership deep dive 1: teams in several countries
group: practice
summary: What research says about national culture (less than most courses claim), six questions that replace stereotypes, the two shared hours between Stockholm and Jakarta, why your e-mail sounds different at the other end, and how a team learns to bring you bad news.
order: 16.1
tags: leadership, culture, hofstede, culture map, distributed teams, time zones, written communication, psychological safety, feedback, trust, hierarchy, consensus, nordic, indonesia, handover, working agreement
links: stakeholder-management, leading-difficult-conversations, software-team-lead, sre-failing-safely, alerting-on-call, era-kth, era-service-delivery, pm-difficult-situations
---

*Part 1 of the chapter on [[stakeholder-management|stakeholders and leadership]]. Next: [[leading-difficult-conversations|difficult conversations and seven interview questions]].*

I've worked in Indonesia, with suppliers from several countries, and studied in Stockholm ([[era-kth]]). This page doesn't collect anecdotes about nations. It asks what is known, and which habits work anywhere. The examples are invented.

## 1. How much does a passport explain?

Everybody knows the charts on which countries have points for hierarchy or individualism. They're useful for one thing: noticing that your own normal isn't *the* normal. As a forecast about a person, they're weak.

A team of researchers put together [558 studies from 32 countries](https://news.ncsu.edu/2016/05/nationality-as-work-value-indicator). About **80% of the differences** in work values lay *within* countries and only about 20% between them. For the attitude to hierarchy, occupation explained more than nationality.

So a network engineer in Bandung may have more in common with one in Gothenburg than with a salesperson next door. In practice:

- Use what you know about a country as a **question**, never as an answer.
- Expect differences between the *professions* in the room too. Finance and operations are two cultures in every country.
- If you hear yourself say "they're like that", you've stopped looking.

## 2. Six questions instead of a map

Ask these about any new team, and answer them about yourself first:

| Question | One end | The other end |
|---|---|---|
| How is a "no" said? | "No, that won't work" | "It may be a little difficult" |
| Who may contradict the boss? | Anyone, in the meeting | Nobody in the room, somebody afterwards |
| When is something decided? | When the boss has spoken | When nobody has objections left |
| What does silence mean? | Agreement | "I have a concern, and nobody asked" |
| What is a date? | A promise | An intention, if nothing comes up |
| Where does trust come from? | You did what you said | We've eaten together |

They're scales and not boxes, similar to those in Erin Meyer's *The Culture Map*. What matters is the **distance** between two people, and not where each of them is. A Dutch colleague may find a Swede indirect. An Indonesian may find the same Swede direct.

**The third line causes the most expensive misunderstandings.** One side leaves the meeting thinking that it's been decided, while the other thinks that it's been discussed. The cure is a sentence at the end: *"Is this a decision, or a proposal we'll come back to on Thursday?"*

## 3. Two shared hours

Stockholm and Jakarta, both working from 9 to 17:

```text
Winter   Stockholm 09:00 = Jakarta 15:00   →  2 shared hours
Summer   Stockholm 09:00 = Jakarta 14:00   →  3 shared hours
```

A question that is asked at 11:05 in winter gets its answer the next day. If the answer contains a question in return, it's the day after. Three rounds are most of a week, for something that takes ten minutes at a table.

```mermaid
flowchart LR
  A[Question<br/>without context] --> B[Next day:<br/>Which system?] --> C[Next day:<br/>And since when?] --> D[Day 4:<br/>answer]
  E[Question with<br/>context, attempt<br/>and proposal] --> F[Next day:<br/>answer]
```

So the shared hours are the most valuable thing the team has. Don't spend them on reading out status reports.

| Belongs in the shared hours | Belongs in writing |
|---|---|
| Disagreement, feelings, bad news | Status |
| A decision with several unknowns | Decisions, once made, with the reason |
| Getting to know each other | Instructions, handovers |

A written question that needs no second round has four parts: **what I want to achieve, what I've tried, what happened, and what I'd do if I don't hear from you.** The fourth is the best one. *"If nobody objects by tomorrow 10:00 your time, I'll restart the second node."* It turns waiting into working.

And share the discomfort. If a call must be at 20:00 for somebody, it should be for the others next time. Who always has the bad hour knows exactly who counts.

## 4. Your e-mail doesn't sound like you

In experiments, people were asked whether the receiver of their e-mail would notice if they were being serious or sarcastic. They expected success in 78% of the cases. It was [**56%, hardly better than guessing**](https://www.apa.org/monitor/feb06/egos). With the voice it was about 75%. And the receivers were convinced they had understood correctly in about 90%.

Both sides were wrong, and both were sure. Now add that for most of us English is the second or third language:

- No irony in writing. None at all.
- "Can you look at this when you have time?" from a boss: is it a favour or an order? Write *"Not urgent, next week is fine."*
- One request in each message, in the first line, with a date.
- If you're angry after reading something, assume that you've misheard the tone, and call.
- Avoid idioms. Nobody needs to know what "touch base" means.

## 5. How a team learns to bring bad news

In the 1990s Amy Edmondson studied mistakes in hospital teams. She expected that the better teams would make fewer. The data showed the opposite: [better teams reported **more** errors](https://www.aamc.org/news/amy-edmondson-psychological-safety-critically-important-medicine). Her explanation was that they didn't make more of them, they *talked* about them. She called this climate **psychological safety**.

It has nothing to do with being nice. It means that telling the truth costs less than hiding it. And where hierarchy counts for much, the boss has to make the first move, because nobody else can:

1. **Begin with your own mistake.** "I underestimated the firewall work. What have I missed this week?"
2. **Ask in a way that can't be answered with yes.** Not "Everything OK?", but "Which part worries you most?"
3. **Ask the most junior person first.** After the director has spoken, nobody has a different view.
4. **Offer a private way.** Some will never contradict in the room. A call afterwards isn't a failure of openness. It's the door that they can use.
5. **Then the decisive moment:** somebody brings you something terrible. What does your face do? The team will remember these three seconds for a year. Say *"Good that you're telling me now. What do we know?"* ([[sre-failing-safely]])

## 6. A page that the team writes together

In the first week, in one hour. It's worth more than any course on culture, because it's about *you*:

- Which channel is for what? Within which time do we answer?
- How do we say no to each other here?
- Who decides what alone, and what do we decide together?
- When may somebody be called outside working hours, and by whom?
- Which holidays are there? Put Eid, Midsummer, Nyepi and Christmas into **one** calendar, before the project plan is made.
- What annoys me in working together? (The most useful one.)

Read it aloud again after three months and strike out whatever nobody does.

::: gap Interview the copy of me
- ✏️ What did I do differently in a group project at KTH than in a team at home?
- ✏️ A misunderstanding with a supplier or a colleague abroad: which of the six questions was behind it?
- ✏️ Who brought me bad news early, and what had made that possible?
:::

::: remember Ask, write, move first
**Ask** about the person, not the passport. **Write** so that no second round is needed. And with bad news and mistakes, the leader **moves first**.
:::

```flashcards
How much of the difference in work values lies within countries? | About 80%.
Which sentence prevents "decided or only discussed"? | "Is this a decision, or a proposal we'll come back to?"
Shared office hours of Stockholm and Jakarta in winter? | Two.
Four parts of a good written question? | Goal, what I tried, what happened, what I'll do if I hear nothing.
How often was the tone of an e-mail understood in the experiment? | 56%, while senders expected 78%.
Why did better hospital teams report more errors? | They were more willing to talk about them.
Whom do you ask first in a hierarchical group? | The most junior person.
What belongs in the shared hours? | Disagreement, difficult decisions and getting to know each other. Not status.
```

## References

- Taras, V., Steel, P., Kirkman, B. (2016). *Does Country Equate with Culture? Beyond Geography in the Search for Cultural Boundaries.* Management International Review 56: [doi.org/10.1007/s11575-016-0283-x](https://doi.org/10.1007/s11575-016-0283-x), summary by [NC State University](https://news.ncsu.edu/2016/05/nationality-as-work-value-indicator)
- Kruger, J. et al. (2005). *Egocentrism over e-mail: can we communicate as well as we think?* [pubmed.ncbi.nlm.nih.gov](https://pubmed.ncbi.nlm.nih.gov/16393025/), summary by the [APA](https://www.apa.org/monitor/feb06/egos)
- Association of American Medical Colleges, on Amy Edmondson's research: [aamc.org](https://www.aamc.org/news/amy-edmondson-psychological-safety-critically-important-medicine)
- Meyer, E. (2014). *The Culture Map.* PublicAffairs. ISBN 9781610392501.
