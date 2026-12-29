---
title: Leadership deep dive 3: a steering committee through one project
group: practice
summary: Who sits in the room and what each person may decide, limits that make meetings unnecessary, a complete one-page decision paper, minutes in five lines, the sponsor who disappears, a department that quietly resists, go-live communication, and why failing projects are so hard to stop.
order: 16.3
tags: steering committee, project board, sponsor, governance, decision paper, tolerance, manage by exception, minutes, resistance, communication plan, escalation of commitment, de-escalation, prince2, pmp, interview questions
links: stakeholder-management, leading-across-cultures, leading-difficult-conversations, project-management-pmp, pm-difficult-situations, pm-schedule, risk-in-numbers, project-erp-migration, chargeback-first-year, service-ownership-lifecycle
---

*Part 3 of [[stakeholder-management|stakeholder management]]. Previous: [[leading-difficult-conversations|difficult conversations and decisions in the Nordics]].*

I have managed infrastructure projects with many departments and vendors around the table, among them the [[project-erp-migration|ERP data-centre migration]]. This page isn't about one of them. It follows an **invented** project from the first meeting of its steering committee to the last. The methods are typical practice, with sources where research exists.

**The project.** A company with 14 warehouses replaces its old warehouse system. The budget is 1,200,000 and the time is ten months. The project manager is called Sara, and the sponsor is Henrik, the head of logistics.

## 1. Who sits in the room

[PRINCE2 names three interests](https://www.open.edu/openlearn/money-business/project-governance-and-project-management-office-pmo/content-section-3.1) that belong on a project board: the **executive**, who owns the business reason, the **senior user**, who will live with the result, and the **senior supplier**, who provides people and technology. The project manager reports to the board and isn't a member of it.

| Person | Interest | May decide |
|---|---|---|
| Henrik, head of logistics | Executive, sponsor | Budget, go or no-go, stopping |
| Leila, warehouse manager South | Senior user | What is good enough for daily work |
| Jonas, head of IT operations | Senior supplier | People, technical standards |
| Finance controller | Adviser | Nothing, but is heard on money |

Three people decide. That's enough. If fifteen people sit in the room, it's an information meeting, and the real decision will be taken elsewhere. Offer the other twelve a good monthly email.

**The test for a member:** can this person say *yes* in the meeting, without asking someone else first? If not, you've invited a messenger.

## 2. Limits that make meetings unnecessary

In the first meeting, Sara asks for one thing: *how far may I go without asking you?* PRINCE2 calls this **tolerance**, and the principle *manage by exception*.

| Subject | Sara decides alone | The committee decides |
|---|---|---|
| Cost | Up to 5% more, so 60,000 | Above that |
| Time | Up to 3 weeks | Above that, or if the peak season is affected |
| Scope | Details within a function | Removing or adding a function |
| Risk | Risks inside the project | Risks that hit daily business |

The rule has a second half that people forget. Sara must report when she **expects** to pass a limit, and not when she has passed it. A forecast leaves options open. A fact leaves only explanations.

```mermaid
flowchart LR
  W[Work goes<br/>on] --> F{Forecast<br/>inside the<br/>limits?}
  F -->|yes| R[Short<br/>monthly<br/>report]
  R --> W
  F -->|no| P[Decision<br/>paper]
  P --> C[Committee<br/>decides]
  C --> W
```

## 3. The paper for month five

In month five, connecting the scanners turns out to be harder than expected. The forecast is 1,310,000. That is 110,000 more, or 9.2%, and outside of Sara's limit. She writes one page:

```text
DECISION NEEDED on 12 May: move the reporting module to phase 2?

Why now     The scanners in 5 of 14 warehouses need a new interface.
            Forecast 1,310,000 instead of 1,200,000 (+9.2%, limit 5%).
            The interface must be ordered by 15 May.

Options                       Cost        Go-live       Consequence
A  Everything as planned      +110,000    +5 weeks      Hits peak season
B  Reporting in phase 2       +40,000     on time       Old reports until spring
C  Only 9 warehouses first    +10,000     on time       Two systems for 6 months

I recommend B. The old reports continue to work. Warehouse staff
notice no difference. Leila and finance have agreed.

What argues against B: phase 2 has no budget yet. If it never comes,
we keep the old reporting server, about 15,000 a year.

If you don't decide on 12 May, option B is no longer on time.
```

Look at what makes it work:

- The **first line is the decision**, as a question that can be answered with yes.
- There is a **real alternative**. Two absurd options beside the favourite are noticed at once and cost trust.
- It contains **the argument against** the recommendation. Everybody would find it anyway. If it's in the paper, Sara is an adviser. If somebody else says it in the meeting, she is a salesperson.
- It says **what not deciding costs**.
- **Leila and finance already know.** Sara spoke to both before. A surprise in the meeting produces a "let's look at it again next month".

## 4. The meeting, and five lines afterwards

Sara plans 45 minutes. Five for open actions, five for the status, thirty for the decision, five to read the result aloud. The status is short because everybody received it in writing. If you read slides aloud, people learn that they don't have to prepare.

The minutes go out **the same day**, because on the third day, people remember different meetings:

```text
Steering committee, 12 May. Present: Henrik, Leila, Jonas. Advising: finance.
DECIDED   Reporting moves to phase 2. Extra budget 40,000. (Henrik)
DECIDED   Phase 2 is presented with its budget by 1 October. (Henrik)
ACTION    Order the scanner interface: Jonas, 15 May.
OPEN      Who trains the night shift? Leila answers by 20 May.
Corrections by Thursday. After that, these minutes stand.
```

There is no record of who said what. This allows people to change their minds in the room without losing face. If someone disagrees strongly and *wants* it written down, write it down.

A **decision log**, one row for each decision with its date, person and reason, is worth more than all the minutes. In month nine, somebody will ask: "Who actually decided that the reports are missing?"

## 5. The sponsor who disappears

In month six, Henrik gets another large task. He cancels two meetings and answers by "ok" from his telephone.

This is common enough to be studied. PMI's 2014 report calls an actively engaged sponsor [the top driver of project success](https://www.pmi.org/learning/thought-leadership/pulse/top-driver-project-program-success), and names being overextended as one of three things that limit sponsors. It's a survey of people's opinions, so read it as experience and not as proof.

What Sara can do, in this order:

1. **Ask for less.** "I need 15 minutes every second Thursday, and an answer within two days when I write DECISION in the subject." That is easier to promise than "more engagement".
2. **Take work away.** Write the email that he should send to the warehouses, so that he only has to change and send it.
3. **Ask for a deputy** with a clear mandate: "May Leila decide up to 30,000 while you're away?"
4. **Say the consequence plainly**, in private: "Without a sponsor I can finish the technology, but I can't get 14 warehouses to use it. If you don't have time, I'd rather look for another sponsor with you than continue like this."

What she shouldn't do is take the decisions herself, silently. It works well until the first one goes wrong. Then she has no mandate, and nobody remembers having been asked.

## 6. The warehouse that is "almost ready"

Warehouse North is always *almost* ready. The training is postponed twice. The data is "being checked". Nobody ever says no.

Repeating the date louder doesn't help. Sara drives there and asks the shift leader an open question: *"What will be worse for you with the new system?"* The answer comes after ten minutes. In the old system, his people can correct a wrong stock number themselves. In the new one, they need an approval. At night, nobody is there to give it. They'd stand still until morning.

This wasn't resistance. It was **a missing requirement** that nobody had asked about, delivered in the only form that seemed safe. The night shift leader gets the right to approve small corrections. North goes live second, and the shift leader trains the others.

It doesn't always end so well. Sometimes a person really does lose something: influence, a role, or a skill that took twenty years to build. Then say so honestly and speak about what comes next, instead of explaining the advantages of the new system for a third time ([[leading-difficult-conversations]]).

## 7. What people hear before the go-live

For the people in the warehouses, the project is not a plan. It's one Monday on which everything looks different. They want to know four things: *What changes for me? When? What do I have to do? Whom do I call?*

| When | Who hears | What | From whom |
|---|---|---|---|
| 8 weeks before | Everyone | Why, and the date | Henrik |
| 4 weeks | Each warehouse | What changes in *your* work | Own manager |
| 2 weeks | Users | Training, one hour, at the device | A colleague |
| 2 days | Users | What stops when, telephone number | Project |
| The day | Everyone | "It runs", or "we went back" | Project |
| 1 week after | Everyone | What we've repaired because of you | Henrik |

The *why* should come from the sponsor and *what it means for you* from one's own manager. This is also what people ask for. In Prosci's surveys, 58% of respondents [preferred to hear about the personal effect](https://www.prosci.com/blog/communications-checklist-for-change-management) from their own manager.

The last row is forgotten most often. It's also the one that decides if people will report problems next time.

Write the message for the **bad** case beforehand too. At four in the morning, no one writes a good sentence about a failed go-live.

## 8. Why it's so hard to stop

Suppose that the scanners had never worked. Would the committee have stopped the project?

The research isn't encouraging. Keil, Mann and Rai [asked IT auditors in 2000](https://scholarworks.gsu.edu/items/fe830b3b-e4cc-46ae-9320-f470053fb837) about projects they knew. Roughly **30 to 40%** showed some degree of *escalation*: people kept on investing although the signs were bad. One explanation stood out, the **completion effect**: the closer the end seems, the harder it is to stop. It alone sorted more than 70% of the projects correctly. "90% finished" is therefore a dangerous sentence.

How do organisations get out? A study of the baggage system at Denver airport describes [four phases](https://www.colorado.edu/business/news/2015/06/02/de-escalating-information-technology-projects-lessons-denver-international-airport): recognising the problem, examining the course again, searching for an alternative, and carrying out an exit. Another case study shows that it depends on **people in certain roles** and on how they interact. There is [a messenger, an exit sponsor, an exit champion, and also an exit blocker and a scapegoat](https://aisel.aisnet.org/jais/vol9/iss8/19).

From this, a steering committee can take three habits:

- **Set the conditions for stopping in the first meeting**, while nobody has anything to defend.
- **Ask at each stage: "Would we start this project today, with what we know now?"** The money already spent doesn't appear in this question ([[pm-difficult-situations]]).
- **Protect the messenger.** If the first person to say "this won't work" is punished, there won't be a second.

::: remember Limits, paper, minutes, log
Agree on **limits** in the first meeting. Bring decisions on one **page**. Send **minutes** the same day. Keep a **log** of who decided what, and why.
:::

::: gap Interview the copy of me
- Who sat in the steering committee of my largest project, and which decision was the hardest?
- ✏️ When did I bring a problem early, and when too late?
- ✏️ Which objection turned out to be a missing requirement?
:::

## Seven interview questions

**1. How do you prepare a steering committee meeting?**
I start with the decision I need, and write it as the first line of one page. I send it two days before and speak with the people who are most affected. If I don't need a decision, I send a report and give everybody their hour back.

**2. Your sponsor doesn't answer any more. What do you do?**
I make it easier first: short fixed times, prepared texts, a deputy with a limit. If it doesn't help, I explain in private what the project can't achieve without a sponsor and offer to look for another. I don't take their decisions silently.

**3. Two members of the committee disagree in the meeting. How do you react?**
I name the disagreement neutrally and separate facts from interests. If a fact is missing, I say by when I'll bring it. If it's about priorities, the sponsor decides, because that is the sponsor's role. Then I ask what the other person needs to be able to live with it.

**4. When do you escalate?**
When my forecast leaves the agreed limits, or when a decision isn't mine to take. I tell the people concerned first, and I bring options.

**5. How do you deal with resistance?**
I assume that there is a reason which I don't know yet, and I ask what will get worse. Often it's a requirement we've missed. If it's a real loss for that person, I don't talk it away.

**6. Would you recommend stopping your own project?**
Yes, if the remaining cost is higher than the remaining value. It helps if the conditions were agreed at the start. I'd bring the stop as an option with its costs, its date and what we can keep from the work.

**7. What is in your status report?**
What was achieved, the forecast for cost and date against the limits, the three largest risks, and the decisions I need. The colour comes from the limits and not from my mood.

```flashcards
Three interests on a PRINCE2 project board? | Executive, senior user, senior supplier.
Test for a committee member? | Can this person say yes in the meeting without asking someone else?
When must a project manager report a broken tolerance? | When it is forecast, not when it has happened.
Why put the argument against your own proposal in the paper? | Others will find it anyway; naming it makes you an adviser.
What should minutes contain? | Decisions, actions with names and dates, open points.
What is the completion effect? | The closer the end seems, the harder it is to stop.
How common was escalation in the 2000 study by Keil and others? | About 30 to 40% of projects showed some degree of it.
Best question at the end of each stage? | Would we start this project today, with what we know now?
```

## References

- Open University, *Project governance and PMO*: [open.edu](https://www.open.edu/openlearn/money-business/project-governance-and-project-management-office-pmo/content-section-3.1)
- PMI (2014), *Executive Sponsor Engagement: Top Driver of Project and Program Success*: [pmi.org](https://www.pmi.org/learning/thought-leadership/pulse/top-driver-project-program-success)
- Keil, M., Mann, J., Rai, A. (2000). Why software projects escalate. *MIS Quarterly*, 24(5), 631–664: [scholarworks.gsu.edu](https://scholarworks.gsu.edu/items/fe830b3b-e4cc-46ae-9320-f470053fb837)
- Mähring, M., Keil, M., Mathiassen, L., Pries-Heje, J. (2008). Making IT project de-escalation happen. *Journal of the AIS*, 9(8): [aisel.aisnet.org](https://aisel.aisnet.org/jais/vol9/iss8/19)
- Prosci, *Communications checklist for change management*: [prosci.com](https://www.prosci.com/blog/communications-checklist-for-change-management)
- University of Colorado, Leeds School (2015), *De-escalating IT projects: lessons from Denver airport*: [colorado.edu](https://www.colorado.edu/business/news/2015/06/02/de-escalating-information-technology-projects-lessons-denver-international-airport)

*Checked in December 2026.*
