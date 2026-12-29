---
title: Service owner deep dive 2: difficult decisions, and interview questions
group: practice
summary: Six situations without a comfortable answer, from a vendor who is always nearly good enough to a director who wants an exception. A calculation for keep or replace, a handover you can refuse, and eight interview questions with full answers.
order: 4.2
tags: service owner, decision making, vendor escalation, exceptions, handover, acceptance, keep or replace, break-even, outsourcing, insourcing, prioritisation, single point of failure, interview questions, leadership
links: service-ownership-lifecycle, service-owner-year, era-service-delivery, procurement-vendor-management, sla-slo-kpi, stakeholder-management, pm-difficult-situations, risk-management, chargeback-finops, alerting-on-call
---

*Part 2 of the [[service-ownership-lifecycle|service ownership chapter]]. Previous: [[service-owner-year|one service, one year]].*

A service owner rarely has the authority to order anybody. The network belongs to another team, the technician to a vendor, and the money to finance. What remains is preparation, clear words and a good memory. The six cases are invented, and the answers are typical practice.

## 1. The vendor who is always nearly good enough

The target is 95% of visits on time. The vendor delivers 93, 94, 92, 94. Each month there is an apology and an explanation. Nothing is bad enough for a scandal.

**What helps:** stop discussing the month and show the *year*. Four misses in a row aren't bad luck, they are the vendor's normal performance. Then ask one question: *"What will you change, so that this is different in March?"* A promise to "pay more attention" isn't a change. A second technician in the south is one.

Write it down, with a date. If March looks the same, use the next step in the contract, and tell the vendor so *in advance*. And be honest with yourself: if 93% has hurt nobody for a year, perhaps the target is wrong and you are paying for it ([[procurement-vendor-management]]).

## 2. The director wants an exception

The standard is one type of room. A director wants a different screen, and by Thursday.

**What helps:** don't say "no", and don't say "of course". Say what it costs over its life:

```text
The screen                                   3,000
Own spare part, because no other room has it 3,000
Training, separate updates (2 h × 12 × 5 y × €60)  7,200
                                            ───────
Over five years                             13,200
```

Then offer the other way: *"With the standard you'll have a working room on Thursday. If you need the special one, I need your signature for €13,200 and an end date."* Surprisingly often, the need was simply "bigger".

Keep a list of exceptions, each with an owner and an end date. An exception without an end date is a second standard.

## 3. The project wants to hand over on Friday

The project is finished, the party is ordered, and operations will take over on Monday. The restore was never tested, and two of five administrators have been trained.

**What helps:** a list that was agreed at the **start** of the project, so that nobody invents rules at the end. Then there are three answers, and not two:

| Answer | When |
|---|---|
| **Yes** | Everything important is there |
| **Yes, with a list** | Gaps are small. Each has a name and a date, and the project keeps the **money and the people** until they're closed |
| **Not yet** | Something is missing that you'd need in the worst night: a restore, access, somebody to call |

An untested restore belongs to the third row. The sentence is: *"I'd like to accept it. Show me one restore, and I'll sign the same day."*

## 4. Keep the old one, or replace it?

The old platform costs €240,000 a year. A new one costs €300,000 once and then €150,000 a year.

| After | Old | New |
|---|---|---|
| 1 year | €240,000 | €450,000 |
| 2 years | €480,000 | €600,000 |
| 3 years | €720,000 | €750,000 |
| 4 years | **€960,000** | **€900,000** |
| 5 years | €1,200,000 | €1,050,000 |

The saving is €90,000 a year, so the investment returns after 300 ÷ 90 = **3.3 years**. Is this good? It depends on a question that isn't in the table: *how long will we need the service?* With a plan for ten years, yes. If the office moves in three, no.

Two mistakes are common. The first is to forget the months in which **both** are running: half a year costs €120,000 for the old one, and moves the break-even from 3.3 to 4.7 years. The second is to defend the old one with the money already spent. That money is gone in both columns.

## 5. Only one person knows how it works

Everybody goes to Budi (invented). Budi hasn't had a real holiday in two years. The service is green, because of Budi.

**What helps:** treat it as what it is, a **single point of failure**, and put it on the risk list ([[risk-management]]). Then take work *away* before adding "please document everything":

- For two weeks, somebody else takes each request first, with Budi beside them.
- What Budi explains twice becomes a page. The *other* person writes it, because they know what was unclear.
- Then Budi takes a holiday, planned, with the telephone off. It's a disaster recovery test for people.

And say in public that sharing the knowledge is the achievement. Whoever is praised only for rescues will need rescues.

## 6. Do it ourselves, or buy it?

Don't ask "which is cheaper?" first. Ask three other questions:

1. **Does it make us different?** Nobody chooses an energy company for its meeting rooms.
2. **Can we judge the work?** If you buy something that nobody in the company understands, you can't tell good from bad. Keep enough knowledge to ask hard questions.
3. **Can we come back?** Whose are the documentation, the configuration, the accounts and the data on the last day?

You can hand over the work. You **can't** hand over the responsibility. When the service fails, the users won't call the vendor's director.

## Eight interview questions

**1. What's the difference between a service owner and an operations manager?**
"Operations keeps it running today. I answer for whether it's the *right* service: what we promise, what it costs, and whether we should still have it in three years. In a small company it may be one person, and then the second part needs its own hours in the calendar."

**2. How did you handle a vendor who missed the SLA?**
"I chaired the reviews and tracked the performance against the agreement. When targets were missed, I escalated, and the record went to procurement for the renewal. What I believe in is escalating without surprise: the vendor knows the steps before we take them." *(Add one real case with numbers.)*

**3. All targets are green and the users complain. What do you do?**
"I believe the users first. Then I look for the reason: is one office hidden in an average, does the clock stop when we wait for an answer, or do we measure something that nobody feels? I'd spend a day with them. Afterwards I change the measure, even if my own report becomes red."

**4. How do you choose between ten wishes?**
"I ask what happens if we *don't* do it. Safety, law and end of support come first. Then I compare how many people it helps, and how much, with the effort. And I publish the list with the reasons, including the wishes that were refused. People accept a 'no' much better than silence."

**5. You must save 15%. How?**
"Not with 15% everywhere. I look for what nobody uses, then for contracts that can be renegotiated, then for a smaller promise. I show the customer two or three choices with their consequences. They choose, because it's their service."

**6. How do you lead people who don't report to you?**
"I learn what *they* are measured on. A network team that is judged on stability won't love my urgent change, so I bring them the plan early and take the paperwork off them. I thank them by name in front of their manager. And I keep my own small promises, because it's the only currency I have."

**7. Tell me about a service that you ended.**
*(Your own case. A possible structure:)* "Who was still using it and how I found out, what I offered them first, what had to be kept, how long it was switched off before we deleted it, and what we saved."

**8. What would you do in your first 90 days here?**
"The first month I listen, walk around, and check the lists against reality. In the second, I repair one thing that has annoyed everybody for a long time, because trust is built with results. In the third, I bring you one page: what we promise, what it really costs, the three largest risks, and what I'd do next. I wouldn't reorganise anything before that page."

::: gap Interview the copy of me
- ✏️ Question 2: which vendor problem was the most difficult, and what was different three months later?
- ✏️ Question 7: which service did I end, or should I have ended?
- ✏️ Which exception did I allow that I regretted?
- ✏️ Who was my "Budi", and did they get a holiday?
:::

::: remember Price it, date it, sign it
Every exception, gap and risk gets a **price**, a **date** and a **name**. Without these three it isn't a decision. It is only a feeling.
:::

```flashcards
A vendor misses the target slightly, four months in a row. What is it? | The vendor's normal performance, not bad luck. Discuss the year and ask what will change.
What turns an exception into a second standard? | A missing end date.
Three possible answers at a handover? | Yes; yes with a list, names, dates and project money; not yet.
€300,000 once to save €90,000 a year: break-even? | 3.3 years.
What does running old and new together for six months do to that? | Adds €120,000, and moves it to about 4.7 years.
How do you test whether a service depends on one person? | Let that person take a planned holiday with the telephone off.
What can't be outsourced? | The responsibility.
First question when choosing between wishes? | What happens if we don't do it?
```

## References

- UK Government, *Service owner*, role description and skills: [understand-digital-data-roles-skills.service.gov.uk](https://understand-digital-data-roles-skills.service.gov.uk/role/service-owner/)
- AXELOS (2019). *ITIL Foundation, ITIL 4 Edition.* TSO. ISBN 9780113316076.
- Fisher, R., Ury, W., Patton, B. (2011). *Getting to Yes*, 3rd ed. Penguin. ISBN 9780143118756.
