---
title: Incident deep dive 1: a major incident, minute by minute
group: practice
summary: One morning without invoices, told with the log, the messages and the decisions. What the commander says aloud, how to search in halves, when to stop searching and switch, what a status page must not depend on, handing over after six hours, and seven interview questions.
order: 11.1
tags: major incident, incident commander, communication, status page, decision log, escalation, handover, google cloud outage, itil, service desk, interview questions
links: itil-incident-problem-change, problem-change-practice, sre-failing-safely, alerting-on-call, service-level-negotiation, era-service-delivery, project-itsm-private-cloud, security-incident-48-hours, leading-difficult-conversations, dr-test-playbook
---

*Part 1 of the deep dive on [[itil-incident-problem-change|incident, problem and change]]. Next: [[problem-change-practice|problems and changes that are worth the effort]].*

I led teams that delivered incident, problem and change management for services across 11 offices ([[era-service-delivery]]). The rules for the first hour are in the [[itil-incident-problem-change|overview]], and the roles are in [[sre-failing-safely]]. Here you see them at work. The incident is invented, and the way of working is typical practice.

## 1. The log of one morning

*Tuesday. An application for invoices, 400 users, several offices.*

| Time | What happened | What it shows |
|---|---|---|
| 08:52 | First call: "I can't save" | |
| 09:04 | Seventh call, three offices | **One** call is a user. Seven from three places are a service |
| 09:06 | Service desk declares a major incident | Fourteen minutes after the first call. The desk is *allowed* to do this |
| 09:10 | Dewi takes command, says so aloud, opens the call and the log | |
| 09:15 | First message to users | Contains no cause |
| 09:20 | "What changed since yesterday?" Nothing in the calendar | |
| 09:31 | Two engineers are testing two theories in parallel | |
| 09:45 | Update: no new facts, next message at 10:15 | Silence would have cost more calls |
| 09:50 | Someone wants to restart the database. Dewi asks three questions, then says no | See section 3 |
| 10:05 | Found: the disk for database logs is full | |
| 10:12 | Space extended, postings run again | **Restored, not finished** |
| 10:40 | Finance confirms: 14 postings missing, being entered again | |
| 11:00 | End declared, review on Thursday | |

Eighty minutes of outage. The repair took seven of them.

## 2. What the commander says

A commander isn't the person who knows the most. It's the person who makes sure that knowledge arrives in the right place. You can hear good command in a few sentences:

- "**I'm in command.** Rina leads the technical search. Budi writes to the users."
- "**What do we know, and what do we assume?**" In the first half hour, people sell assumptions as facts. Separate them in the log.
- "**Who's doing what, until when?** Rina, storage until 09:40. Then we talk."
- "**Nobody changes anything without saying so first.**" Two silent repairs at the same time make the cause impossible to find.
- "**I repeat:** we extend the disk now, and if it isn't better by 10:15, we switch to the standby."

A sentence without a name and a time isn't an instruction. "Somebody should look at the network" means that nobody will.

### The director joins the call

It always happens around minute 25. "Do you know how much this is costing? When will it be fixed?" The team stops working and listens.

The commander answers, briefly and at once: "Postings have been down since 08:50 in all offices. We're testing two causes. The next decision comes at 10:00, and I'll call you myself at 10:05." Then the director gets a *different* channel. A promise with a time calms people more than an explanation.

## 3. Search in halves

A request passes five stations: user, network, application, database, storage. If you check them in order, you may need five steps. If you begin in the **middle**, you halve the area each time:

```mermaid
flowchart TB
  A{Does a test query<br/>on the database answer?} -->|yes, reading works| B{Does writing work?}
  A -->|no| N[Network or database<br/>itself]
  B -->|no| C{Space for logs<br/>and data?}
  B -->|yes| D[Application<br/>or its connections]
  C -->|full| E[Extend it]
  C -->|free| F[Locks, storage,<br/>read-only mode]
```

"I can't save, but I can read" is a precious sentence. It removes the network, the sign-in and half of the database in one step. That's why the service desk should ask at the first call: *what still works?*

### Three questions before a restart

At 09:50 somebody says the sentence that somebody always says: "Let's just restart it." Sometimes that's right. Before it, ask:

1. **What do we lose?** Traces in memory, open work, the evidence.
2. **How long until it's back?** A large database needs time to recover after a restart. Here it would have been 25 minutes.
3. **What makes us think it helps?** With a full disk, it wouldn't have started at all.

### Decide when you'll stop searching

The most expensive habit in an outage is "just ten more minutes". So set the point beforehand: *"If we don't have a cause by 10:15, we switch to the standby."* Then the hope of the moment doesn't decide, and the agreement does. The time comes from the calculation:

```text
Promise to the business: back within 2 hours after 08:50   →  10:50
Switching to the standby takes 25 minutes                  →  10:25
Reserve for surprises, 10 minutes                          →  10:15  latest decision
```

## 4. Four messages

**First, at 09:15. Fast is more important than complete:**

> Since about 08:50, invoices can't be saved. All offices are affected. Reading works. Please note new postings and don't send them several times. Next message at 09:45.

**In between, at 09:45. Nothing new is also news:**

> Invoices still can't be saved. We're examining the database and storage. Next message at 10:15 or as soon as it works.

**Restored, at 10:15:**

> Saving works again. Please check your last entries from 08:45 to 08:55, because some may be missing. If anything is unusual, call the service desk. We're watching the system until 11:00.

**Afterwards, on Thursday:**

> On Tuesday, invoices couldn't be saved for 80 minutes because a disk area was full. Growth is now watched and extended two weeks in advance. 14 postings were entered again. We're sorry for the lost morning.

What's *not* in them: technical names, "a few users" (when it's all of them), "should be" and guilty parties.

::: remember What, since when, what to do, when next
Every message during an outage answers four questions: **what** is affected, **since when**, what should I **do**, and **when** will I hear from you **next**?
:::

## 5. The status page that was down too

On 12 June 2025, large parts of Google Cloud failed. The [report](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW) is worth an evening, because even very good engineers meet the ordinary problems there:

- The cause was understood **within about 10 minutes**, and a switch to turn off the faulty function was ready after about 25.
- The first public message came only **about an hour** after the beginning. The status page depended on the platform that had failed.
- Customers who monitored on the same platform lost their alarms together with their services.
- In the largest region, everything restarted **at the same time** and overloaded the database underneath. There it took about 2 hours and 40 minutes.

Three questions for your own house follow from it:

1. If the main system is down, does the **telephone list** still open? Does the chat work if sign-in is down?
2. Is there anything that monitors the monitoring, from **outside**?
3. If everything starts again at once, which system is overrun first?

A printed page with 20 telephone numbers looks old-fashioned. It has never been affected by an outage.

## 6. When it takes longer than a working day

After about six hours, people make mistakes and don't notice. The commander plans for the second shift in the *second hour* and not when somebody is falling asleep.

A handover takes ten minutes, aloud, with the log on the screen:

- What works, what doesn't, since when?
- What did we change today? What must be **undone** later?
- Which theories are *excluded*, and by which test?
- What has been promised to whom, for which time?
- "**You're in command now.**" "**Yes, I'm in command.**"

The last two sentences look like theatre. Without them there are two commanders for an hour, or none.

## 7. Restored isn't finished

The service is running. Now come the four jobs that are forgotten when everyone is relieved:

1. **Data.** What was lost or entered twice? The business checks this, not IT.
2. **Temporary things.** The extended disk, the opened firewall, the additional right for a supplier. Write each on a list with an end date.
3. **Watching.** At least one full busy period before you declare the end.
4. **The log.** Complete it on the same day. On Thursday nobody will remember whether it was 09:31 or 09:51.

And thank people, by name. They'll be called again.

## 8. Practice without an outage

An hour once a quarter is enough. One person knows the scenario and gives only the information that's asked for. The others do what they'd really do, up to the point of changing something. Afterwards one question: **what did we look for and not find?** Usually it's a telephone number, a right or a diagram. Three findings, three owners, done.

## 9. Interview questions

**"Describe how you handle a major incident."**
"I confirm the impact and declare it early. One person commands, one leads the technical search, one communicates. I set the next decision time and send messages on a fixed rhythm. We restore first and look for the cause afterwards."

**"What do you do in the first ten minutes?"**
"Take command aloud, open one call and one log, get the scope: who, since when, what still works. Then the first message, without a cause."

**"The experts disagree about the cause."**
"Then I ask which test decides between the two theories, and how long it takes. If both can be tested in parallel without changing the system, we do that. If time runs out, we take the way back that works in both cases."

**"When do you switch to the recovery site?"**
"At a time agreed beforehand. I count back from the promise to the business: time to switch, a reserve, and what remains is the latest decision."

**"A manager puts pressure on the team."**
"I take the conversation away from the team, give facts and the time of my next call. Then I keep that time exactly."

**"How do you know that the incident is over?"**
"The business confirms that it can work, the data are checked, and the system has survived a busy period. A green light alone isn't enough."

**"What was the hardest thing for you in such a situation?"**
*(Only your own case fits here: the situation, what you did, and what you'd do differently. A common honest theme is how hard it is for a technical person to command and not repair.)*

::: gap Interview the copy of me
- ✏️ My longest night: what was down, and what brought it back?
- ✏️ Who declared a major incident, and was the service desk allowed to?
- ✏️ Which message did I once regret?
- ✏️ What did we never find in time: a number, a right, a diagram?
:::

```flashcards
One call is a user. What are seven calls from three offices? | A service problem, and time to declare a major incident.
Which question at the first call saves the most time? | What still works?
Why start searching in the middle of the chain? | Each test removes half of the possible places.
Three questions before a restart? | What do we lose, how long until it is back, why should it help?
Back by 10:50, switching takes 25 minutes, reserve 10: latest decision? | 10:15.
Which four questions does every message answer? | What is affected, since when, what to do, when the next message comes.
What delayed Google's first public message on 12 June 2025? | The status page depended on the platform that had failed.
How does a commander hand over? | Aloud, with the log, ending with "you're in command" and "yes, I'm in command".
```

## References

- Google Cloud (2025), *Incident report, 12 June 2025*: [status.cloud.google.com](https://status.cloud.google.com/incidents/ow5i3PPK96RduMcb1SsW)
- Beyer, B. et al. (2016). *Site Reliability Engineering*, chapter 14, *Managing Incidents*: [sre.google](https://sre.google/sre-book/managing-incidents/)
- Google, *The Site Reliability Workbook: Being on-call*: [sre.google](https://sre.google/workbook/on-call/)
