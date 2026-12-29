---
title: Incident deep dive 2: problems worth solving, changes that don't hurt
group: practice
summary: Why the most frequent incident is rarely the most expensive one, a review of a full disk that ends with three good actions, known errors people can use, why ten safe changes together aren't safe, a risk score that fits on a card, what CrowdStrike teaches about small updates, and seven interview questions.
order: 11.2
tags: problem management, change enablement, known error, root cause, blameless postmortem, cab, change risk, standard change, staged rollout, crowdstrike, dora metrics, rework rate, ai ticket classification, interview questions
links: ticket-sorting-ai, itil-incident-problem-change, major-incident-practice, itil4-service-management, sre-failing-safely, software-delivery-flow, project-itsm-private-cloud, automation-self-service, service-owner-year, ai-use-cases-interview, risk-in-numbers
---

*Part 2 of the deep dive on [[itil-incident-problem-change|incident, problem and change]]. Previous: [[major-incident-practice|a major incident, minute by minute]].*

I managed the modernisation of a BMC service management platform and introduced Azure AI for sorting tickets and suggesting solutions ([[project-itsm-private-cloud]]). A tool like that ([[ticket-sorting-ai]]) makes the work faster. It doesn't decide **which** problem is worth solving. This page is about that decision, with invented figures and typical practice.

## 1. Count the hours, not the tickets

One quarter, sorted by number:

| Cause | Tickets | Lost time per case | People affected | **Hours lost** |
|---|---|---|---|---|
| Printer queue stuck | 62 | 25 min | 1 | **26** |
| Password locked | 48 | 15 min | 1 | **12** |
| Certificate expired | 3 | 90 min | 120 | **540** |
| Report too slow | 11 | 40 min | 8 | **59** |

Every monthly report would put the printers at the top. The three certificates cost twenty times as much. They hide in the list, because they came as three separate, quickly solved incidents.

So sort by *lost hours* once a quarter and choose **three** problems. Not ten. Three with an owner and a date.

The printers don't disappear from the picture. For a frequent, small and well-understood fault, you need no root cause analysis. You need a button that empties the queue ([[automation-self-service]]).

## 2. A review that ends with something

The incident from [[major-incident-practice|part 1]]: a disk area for database logs was full, and invoices couldn't be saved for 80 minutes. The first sentence in the review is often: "The database team didn't watch the disk." If you stop there, the action is "be more careful". That's a wish and not an action.

Four questions lead further:

| Question | Answer in this case |
|---|---|
| **What triggered it?** | A backup failed on Sunday. So the logs weren't deleted, and the disk filled up |
| **What let it spread?** | One area for all logs. When it's full, the whole database waits |
| **Why did we notice late?** | The warning "85% full" came on Monday at 23:10, as one of 212 messages that night |
| **What made recovery slow?** | Three people had the right to extend the area. None of them was in the call before 10:00 |

None of the four answers is a person. From each comes an action, but not all are worth it:

| Action | Prevents | Effort | Decision |
|---|---|---|---|
| Failed backup alarms the on-call phone | This and other cases | 2 hours | **Yes** |
| Forecast "full in x hours" and not "85%" | Every full disk | 2 days | **Yes** |
| On-call staff may extend the area, with a runbook | Slow recovery | 1 day | **Yes** |
| New monitoring tool | Perhaps | 4 months | Not from this incident |

**Good actions change the system, weak ones appeal to people.** Test each with a question: would it still work if everybody involved had left the company? "Train the team" fails this test. "The alarm rings" passes it.

### The review meeting: 45 minutes

1. **Timeline first**, 15 minutes. Only facts, everyone adds. No "should have".
2. **The four questions**, 15 minutes. If somebody blames, ask: "What did they see at that moment, and why did it look right?"
3. **Actions**, 10 minutes. At most three, each with a name and a date.
4. **What went well?** 5 minutes. The service desk declared it after fourteen minutes. That's worth keeping.

Two weeks later, look at one thing only: are the three actions done?

## 3. A known error that helps somebody

A **known error** is understood but not yet repaired. Its entry is written for a person on the telephone who has 60 seconds:

> **Symptom, in the user's words:** "The report shows last month's figures."
> **Check:** Is the date at the bottom right older than today?
> **What to do:** Menu → Refresh data. Takes 2 minutes. No loss of data.
> **If it doesn't help:** pass to team Reporting, with a screenshot.
> **Final repair:** planned for March. **Owner:** Sari.

The first line decides whether the entry is ever found. Technicians write "cache invalidation fails after ETL". Users say "old figures".

This is also what makes an AI assistant useful for tickets. It can only suggest a solution that someone has written down clearly. Whoever invests in the assistant and not in the entries gets fast, polite, useless answers ([[ai-use-cases-interview]]).

## 4. Why ten safe changes aren't safe

Each change has a 95% chance of going well. That sounds reassuring. Ten of them in one weekend:

```text
all ten go well:        0.95¹⁰  =  60%
at least one fails:     1 − 0.60  =  40%
```

And if something fails, there are ten suspects. Ten single changes over ten days have the same total risk of a fault, but each fault is small and points to its cause. That's the case for small steps, in one line of arithmetic. It assumes that the changes are independent of each other. On one weekend they usually aren't, and that makes it worse.

### A risk score for the back of a card

A long form gets filled in with "low" everywhere. Four questions are enough, each 0, 1 or 2 points:

| Question | 0 | 1 | 2 |
|---|---|---|---|
| **How many feel it if it fails?** | A team | A department | Everybody |
| **How do we go back?** | A click, tested | Possible, takes an hour | Not possible |
| **How often have we done it?** | Monthly | Once or twice | Never |
| **Can we start with a small part?** | Yes, 5% | Half | All or nothing |

```mermaid
flowchart LR
  S[Points] --> A[0 to 2<br/>a colleague approves]
  S --> B[3 to 5<br/>team and service owner]
  S --> C[6 to 8<br/>board, with a rehearsal]
```

The effect that matters most isn't the approval. It's that people want fewer points. They ask themselves whether they could begin with 5%, or test the way back. The form has improved the change before anybody has read it.

One rule stands above the points: **if there's no way back, two people think about it**, whatever the total says.

## 5. "It was only a content update"

On 19 July 2024 at 04:09 UTC, the security company CrowdStrike sent out a small update. It wasn't new software, only new recognition data, and it went to all customers at once. At 05:27 it was withdrawn. In these **78 minutes**, Windows computers around the world crashed and couldn't start again by themselves.

According to the [company's report](https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/), a checking program had a fault and let the bad data pass. Among the consequences: more tests, distribution in **stages** beginning with a small group, and customers can decide when they receive such updates.

Google's outage in June 2025 had the same shape. A policy entry with empty fields was copied around the world [within seconds](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW), and met a function without error handling.

The lesson for every company: **data and settings are changes too.** Many organisations have a strict process for software and none for a firewall list, a price table or a group policy. Yet these often reach everybody within seconds. Ask of each channel: *can it reach all at once, and could it start with a few?*

::: remember Fast to all is a risk of its own
It isn't the size of a change that determines the damage. It's **how many it reaches before somebody notices**. Begin with a few, wait, then the rest.
:::

## 6. What to do with the change board

The research quoted by [DORA](https://dora.dev/capabilities/streamlining-change-approval/) is clear: approval by an external board or senior managers slows delivery, and there was no evidence that it lowers the share of failed changes. The requirement that a second person approves can be met by colleagues in the daily tool, with a record.

But "abolish the board" is bad advice in a company with auditors and an ERP system. A path that works in practice:

1. **Month 1:** List the last 100 changes. How many did the board refuse or alter? Often it's two or three.
2. **Month 2:** Changes with 0 to 2 points go to colleagues. The tool keeps the evidence for the auditors.
3. **Month 3:** Turn frequent changes without failures into *standard changes*, approved once.
4. **From then on:** The board meets for 30 minutes and talks about three things: conflicts in the calendar, changes with six or more points, and **what failed last week**.

The last item turns a gate into a place where people learn. Speak to the auditors *before* month 2. They usually don't want a meeting. They want to see that nobody approves their own change.

## 7. Numbers that can't be polished alone

| If you only measure… | …people learn to | So measure also |
|---|---|---|
| Closed tickets | Close early | Reopened within 7 days |
| Closed problems | Choose easy ones | Lost hours of the three largest causes |
| Share of failed changes | Make no changes, or call a failure "a follow-up" | Unplanned repairs after a release |

The last pair has a name in the DORA research: **rework rate**, added in 2024. It's the share of unplanned releases caused by a fault in production. The [2025 report](https://redmonk.com/rstephens/2025/12/18/dora2025/) has a warning in it. With more use of AI, teams delivered more, but instability rose too. So if code is written faster, then small steps, tests and a quick way back become more important and not less.

## 8. Interview questions

**"What is the difference between an incident and a problem?"**
"An incident is today's fire. A problem is the reason why it can burn again. I separate them, because under time pressure people should restore the service and not research."

**"How do you choose which problems to work on?"**
"By lost working hours and not by the number of tickets. Three at a time, each with an owner. Frequent small things I'd rather automate."

**"What makes a good root cause analysis?"**
"It finds several causes: trigger, spread, late detection, slow recovery. And it ends with at most three actions that would still work if the people changed."

**"How do you avoid blame?"**
"I begin with the timeline and ask what people saw at that moment. If the action looked reasonable then, the system is what we have to change."

**"Your change board is a bottleneck. What do you do?"**
"I look at the last 100 changes and what the board altered. Then small, reversible changes go to colleague review with a record. The board keeps the risky ones and the calendar. I bring the auditors in early."

**"A change failed. What do you say to the business?"**
"What was affected, that we went back, and what we'll do differently. Then I ask when a second attempt suits them. A failed change with a clean return is a sign of a working process."

**"Can AI help with ITSM?"**
"Yes, with sorting and with suggesting known solutions. The quality depends on the entries. I'd start with suggestions to the service desk, measure how often they're accepted, and only then think about answers directly to users."

::: gap Interview the copy of me
- ✏️ Which problem did we solve for good, and how many hours did it save?
- ✏️ How large was the change board, and what did it really decide?
- ✏️ How often were the AI suggestions for tickets right?
- ✏️ Which action from a review was never done, and what happened then?
:::

```flashcards
62 printer tickets of 25 minutes or 3 certificates of 90 minutes for 120 people: which costs more? | The certificates: 540 hours against 26.
How do you test whether an action from a review is good? | Would it still work if everybody involved had left the company?
How many actions should come out of a review? | At most three, each with a name and a date.
What must the first line of a known error contain? | The symptom in the user's words.
Ten changes with 95% success each: chance that at least one fails? | About 40%.
Four questions of the risk score? | How many feel it, how do we go back, how often done, can we start small?
What do the CrowdStrike and Google outages have in common? | Bad data reached everybody at once, without stages.
What is the rework rate? | The share of unplanned releases caused by faults in production.
```

## References

- DORA, *Streamlining change approval*: [dora.dev](https://dora.dev/capabilities/streamlining-change-approval/)
- CrowdStrike (2024), *Preliminary post incident review, Channel File 291*: [crowdstrike.com](https://www.crowdstrike.com/en-us/blog/falcon-content-update-preliminary-post-incident-report/)
- Google Cloud (2025), *Incident report, 12 June 2025*: [status.cloud.google.com](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)
- RedMonk (2025), *DORA 2025*, on the metrics and AI: [redmonk.com](https://redmonk.com/rstephens/2025/12/18/dora2025/)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 15, *Postmortem Culture*: [sre.google](https://sre.google/sre-book/postmortem-culture/)
