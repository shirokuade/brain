---
title: Leadership deep dive 2: difficult conversations, and how decisions are made in the Nordics
group: practice
summary: Feedback that changes something, leading people who don't report to you, delegating in steps, how a proposal is anchored in a Swedish company and when a union must be asked first, a conflict played through, and seven interview questions with answers.
order: 16.2
tags: leadership, feedback, conflict, delegation, influence without authority, matrix organisation, förankring, mbl, union, consensus, disagreement, one to one, performance, interview questions, nordic
links: steering-committee-practice, stakeholder-management, leading-across-cultures, software-team-lead, pm-difficult-situations, service-owner-decisions, project-erp-migration, itil-incident-problem-change
---

*Part 2 of the chapter on [[stakeholder-management|stakeholders and leadership]]. Previous: [[leading-across-cultures|teams in several countries]]. Next: [[steering-committee-practice|a steering committee through one project]].*

A technical lead rarely has the power to order anything. Most of the people needed report to somebody else. What remains are conversations. These are typical ones, with invented people.

## 1. Feedback: what I saw, what it did, a question

*"You're unreliable"* is a judgement about a person. It can only be denied. Try three sentences instead:

> **What I saw:** "The change on Tuesday started without the test being entered."
> **What it did:** "Operations searched for two hours, because they didn't know about it."
> **A question:** "What happened there?"

Then be quiet. The third sentence isn't politeness. Often you'll learn something that you didn't know: that the tool was down, that somebody had pushed.

- **Within two days,** or not at all. Feedback about March, given in September, is a list of charges.
- **Praise as precisely as you criticise.** "Good job" teaches nothing. "You called the network team *before* the change, and that saved us the night" will be repeated.
- **Criticism in private.** That applies everywhere. In a setting where losing face weighs heavily, even *praise* for one person in front of the group can be uncomfortable. Ask how people like to have it.
- **In a direct culture,** wrapping it up too much is unfair as well: "there might perhaps be a small improvement" can be missed completely.

## 2. Delegating in steps

"I've delegated it and it went wrong" usually means that two people had two different steps in mind. Say which one you mean:

| Step | "You..." | For example |
|---|---|---|
| 1 | look into it and tell me, I'll decide | A new area, or a high risk |
| 2 | propose something, we'll decide together | |
| 3 | decide, but tell me before you act | |
| 4 | decide and act, tell me afterwards | Most daily work |
| 5 | decide. I don't need to know | |

Go up one step after each success and say it aloud: *"From now on, changes to the test systems are step 4."* It costs nothing, and hardly anything motivates more. If you never get beyond 2, you're the bottleneck, and you'll notice it on your holiday.

## 3. Leading without being the boss

Why should the network team help you, when their boss has other goals? "Because the project is important" is *your* reason. Ways that work:

1. **Find out what they're measured by.** If your work makes their number worse, no friendliness will help. Then the two bosses must talk, and it's your job to bring that about.
2. **Give before you ask.** Bring them the prepared list of ports, and not the question.
3. **Make it visible.** Thank them by name in the report that their boss reads.
4. **Ask for something small and exact.** "Two hours on Thursday for these six rules" gets a yes. "Support for the project" gets a nod.
5. **Escalate together.** *"We both want this, and we can't solve it at our level. Shall we write to them jointly?"* Then it isn't a complaint. It's a question about priorities.

## 4. How a proposal travels through a Nordic company

The [[stakeholder-management|overview]] mentions *förankring*, anchoring. What does it look like in the calendar? An invented example, a new backup system:

```mermaid
flowchart LR
  A[Week 1–2<br/>talk to six<br/>people alone] --> B[Week 3<br/>draft, open<br/>for comments] --> C[Week 4<br/>change it<br/>visibly] --> D[Week 5<br/>union, if<br/>needed] --> E[Week 6<br/>meeting:<br/>20 minutes]
```

The meeting in week 6 looks like a formality, and newcomers think that the decision was made there. It was made in the coffee breaks before. Three practical hints:

- **Show what has changed because of whom.** "Point 4 is new. Karin noticed that the lab has no line at night." It's the currency in which consent is paid.
- **Nobody says no.** You hear *"Interesting, have you thought about...?"* That's often a no with a way out. Write it down and come back with an answer.
- **A consensus isn't unanimity.** Ask at the end: *"Can everyone live with this, even if it isn't your favourite?"* And if it doesn't go on, somebody must still decide. Say beforehand who and when.

**When must a union be asked?** In Sweden this isn't only politeness. An employer that is bound by a collective agreement must negotiate with the union on its *own* initiative **before** it decides on [significant changes](https://ledarna.se/ledarna-in-english/labor-law/obligation-to-negotiate) to the business or to working conditions. Outsourcing, reorganisation and major investments are among the examples. Poor planning isn't an excuse for asking late. As a project manager you don't conduct this negotiation yourself, HR does. But you must know that it exists, because "decided on Monday, announced on Tuesday" can break the law. **Ask HR in the first week**, and put it into the schedule. In other countries there are works councils with their own rules.

## 5. A conflict, played through

*Two good engineers, Sara and Budi, no longer speak to each other. Reviews take a week. Sara says that Budi never documents anything. Budi says that Sara criticises him in front of everybody.*

**What doesn't help:** a team event. Or a mail to all about "our values". Or waiting.

1. **Each one alone, first.** "What happened, from your point of view? What do you need in order to work well?" Listen, and promise nothing except a next step.
2. **Look for the matter behind the mood.** Here it's: there's no rule for what documentation a change needs. Each has a different one in mind and thinks that the other breaks it on purpose.
3. **The three of you, 45 minutes.** One rule: speak about what happened and what you need, not about what the other one *is*. Begin with what both want: fewer calls at night.
4. **Agree on something tiny and testable.** "Each change has five lines: what, why, test, way back, who. Remarks about it go into the review tool, and if there are more than three, you call." For two weeks.
5. **Look at it after two weeks.** Really. If you don't, you've only held a conversation.

If it's about insults, discrimination or harassment, the way is a different one: don't mediate, go to HR, on the same day.

## 6. Disagreeing with your boss

Do it **once, clearly, in private, with an alternative**. *"I think moving the ERP and the mail on the same weekend is a mistake. If something fails, we won't know what it was. I'd suggest two weeks between them, and it costs 14,000. If you decide otherwise, I'll do it properly, and then I'd like to have two more people on call."*

Then it's decided, and you support it, outside as well. "I was against it from the start" is the most expensive sentence a leader can say in front of their own team. The exception is the law and safety. There, you don't go along.

## Seven interview questions

**1. What is your leadership style?**
"I say what we want to achieve and why, and leave the way open, as far as the person's experience allows. With someone new I look daily, with an experienced person once a week. If it's burning, I'm more directive, and I say so: 'I'm deciding now, we'll discuss it tomorrow.'"

**2. How would you, coming from a more hierarchical environment, lead a Nordic team?**
"I'd ask more and announce less, and I'd speak last. I'd also ask someone in the team to tell me in private if I decide too fast or miss an objection. What I keep is clarity: at the end there's a name and a date. Teams here need that too."

**3. Tell me about a conflict with a colleague.**
*(Your own.)* What was the matter behind it, and what did *you* contribute to it? Without the second part it sounds like an accusation.

**4. How do you deal with someone who isn't performing?**
"First I find out which of three it is: doesn't know, can't at the moment, or doesn't want to. The first needs help, the second perhaps time and a conversation about the load, the third a clear expectation with a date. I speak about it early, and with HR if it goes on. The unfair thing is to say nothing for a year."

**5. How did you coordinate hundreds of people?**
"In the ERP migration around 300 engineers were involved. You don't lead 300 people, you lead about eight who lead others. What scales is a shared plan, one channel for decisions, and everybody knowing whom to call." ([[project-erp-migration]]) *(Add what really happened. The number of eight is an example.)*

**6. A team member contradicts you in front of the customer.**
"In the room I say: 'Good point, let's look at that,' because it may be right. Afterwards I ask what they saw that I didn't. If the *way* was the problem, I say that as well, in private. If I punish it, nobody will warn me next time."

**7. What have you learned from a failure as a leader?**
*(Your own, and a real one.)* Situation in two sentences, your part in it, what you do differently today, with an example of when you did.

::: gap Interview the copy of me
- ✏️ Which conflict do I tell for question 3, and what was my part in it?
- ✏️ Question 5: how was the coordination really organised, and through how many people?
- ✏️ Whom have I taken from step 1 to step 4?
- ✏️ When did I disagree with a superior, and what became of it?
:::

::: remember Saw, did, ask. Then anchor
Feedback: what I **saw**, what it **did**, a **question**. Delegation: **name the step**. Decisions: **anchor** them before the meeting.
:::

```flashcards
Three sentences of useful feedback? | What I saw, what it caused, an open question.
Why do delegations go wrong? | The two had different steps of freedom in mind.
What does anchoring look like in practice? | Single talks, an open draft, visible changes, then a short meeting.
What is a better question than "Do all agree?" | "Can everyone live with this?"
When must a Swedish employer with a collective agreement negotiate? | On its own initiative, before deciding on significant changes.
First step in a conflict between two people? | Speak with each of them alone.
How do you disagree with your boss? | Once, clearly, in private, with an alternative. Then support the decision.
Three causes of poor performance? | Doesn't know how, can't at the moment, doesn't want to.
```

## References

- Ledarna (Sweden's organisation for managers), *Obligation to negotiate*: [ledarna.se](https://ledarna.se/ledarna-in-english/labor-law/obligation-to-negotiate)
- Government of Sweden, *Employment (Co-Determination in the Workplace) Act* (1976:580), English translation: [government.se](https://www.government.se/contentassets/bea67b6c1de2488cb454f9acd4064961/sfs-1976_580-employment-co-determination-in-the-workplace-act-sfs-2021_1114.pdf)
- Fisher, R., Ury, W., Patton, B. (2011). *Getting to Yes*, 3rd ed. Penguin. ISBN 9780143118756.
- Stone, D., Patton, B., Heen, S. (2010). *Difficult Conversations*, 2nd ed. Penguin. ISBN 9780143118442.
