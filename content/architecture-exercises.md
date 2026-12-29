---
title: Architecture deep dive 2: five design exercises for an interview
group: practice
summary: One sentence, a whiteboard and 45 minutes on the clock. A way through the hour, five exercises from the infrastructure world with calculations and a solution, the typical traps, and what interviewers really write down.
order: 9.2
tags: system design interview, solution architect, exercises, video surveillance, latency, chatty application, disaster recovery budget, rag, permissions, file exchange, sizing, trade-offs, whiteboard, interview questions
links: enterprise-architecture, architecture-worked-case, edge-ai-vss, bia-dr-strategy, rag-deep-dive, cross-tenant-migration, data-center-migration-playbook, azure-network-deep-dive, capacity-planning, s3-operations-security, llm-serving-vllm
---

*Part 2 of the [[enterprise-architecture|architecture chapter]]. Previous: [[architecture-worked-case|one case from wish to decision]]. Next: [[enterprise-architecture-first-year|the first year as an enterprise architect]].*

In a design interview nobody expects the right solution. There isn't one. They want to see how you behave when information is missing. All figures here are invented for practice. Try each exercise on paper first, for ten minutes, *before* reading on.

## A way through 45 minutes

| Minutes | Do | Say |
|---|---|---|
| 0–8 | **Ask.** Who, how many, what's the worst that can happen? | "I'd like to understand two things first" |
| 8–13 | **Calculate** roughly, aloud | "So that's about one a second. Then size isn't the problem" |
| 13–23 | **Draw** the simplest thing that works | "I begin simply and look for where it breaks" |
| 23–38 | **Go deep** in one place, let them choose | "The most dangerous part is this arrow. Shall we look there?" |
| 38–45 | **Criticise yourself** | "With more time I'd check … What I don't like is …" |

The most common mistake happens in the first minute: drawing at once. The second most common is a product name in every box. A box is called "queue" first, and only later has a brand.

## Exercise 1: Video from 40 sites

> *2,000 cameras at 40 sites. Recordings are kept for 30 days. The security centre is at headquarters.*

**Calculate.** With 4 Mbit/s for each camera:

```text
Everything to headquarters   2,000 × 4 = 8,000 Mbit/s = 8 Gbit/s, day and night
Storage for 30 days          8 Gbit/s ÷ 8 × 86,400 s × 30 ≈ 2.6 PB
One site with 50 cameras     200 Mbit/s and about 65 TB
```

**The core.** Almost nobody ever looks at these recordings. Why carry 8 Gbit/s across the country? Keep them **at the site**, and send only what's needed: live pictures on request, clips of events, and the state of each camera. The line then needs a few Mbit/s instead of 200.

**What you pay for it.** Forty small storage systems, each with a power supply, a fan and a door. If one is stolen together with the burglar's picture, everything is gone. So the clips of events go to headquarters *immediately*, and critical sites get a second copy.

**The trap.** Not storage but silence: a camera that has recorded black for three weeks. Test every day whether yesterday can be played ([[era-service-delivery]]). In Europe, also ask how long you're *allowed* to keep the pictures ([[edge-ai-vss]]).

## Exercise 2: The application goes to the cloud, the ERP stays

> *We're moving our order application to Azure. Since the test, every page takes three seconds.*

**Ask.** How many times does one page call the ERP system? They look: 400 times.

**Calculate.** Before, each trip took 0.3 ms, now it's 8 ms:

```text
400 × 0.3 ms = 0.12 s        400 × 8 ms = 3.2 s
```

**The core.** A faster line doesn't help at all. It isn't width, it's distance. There are four ways, from cheap to expensive:

1. **Ask once and not 400 times.** One request that returns the whole order: 8 ms.
2. **Keep a copy** of what rarely changes, such as materials and cost centres.
3. **Move the talkative part** next to the ERP system, and only the web pages into the cloud.
4. **Don't move** the application. This is an answer too, and a brave one.

**The trap.** Someone proposes a faster connection for €8,000 a month. It's the most expensive way to change nothing.

## Exercise 3: Disaster recovery for 30 applications with too little money

> *All 30 applications are "critical". The budget is enough for about five.*

**Ask.** Not "how critical is it?", because then all are. Ask: *"What do you do in the first four hours without it?"* If the answer is "we use paper", it isn't in the first class. *"And which of the 30 would you give up, if you could save only one more?"*

**The core.** Three classes instead of one:

| Class | How many | Method | Back after |
|---|---|---|---|
| 1 | 5 | A second copy that runs along | 1 hour |
| 2 | 10 | Data is copied, servers are built when needed | 1 day |
| 3 | 15 | Restore from backup | 1 week |

Then the line that's always missing: **what do the five need?** Sign-in, names, network, the queue. If the directory is in class 3, class 1 isn't either. In practice there's a class 0 that nobody has applied for ([[bia-dr-strategy]]).

**The trap.** Promising "one hour" and never having tried it. Put the yearly test in the *same* budget, otherwise it's cut first.

## Exercise 4: An assistant that knows our documents

> *200,000 documents. Employees ask questions and get an answer with its source.*

**Calculate.** Ten pieces for each document make 2 million pieces. With 1,024 numbers of 4 bytes each that's about **8 GB**. It fits into the memory of a single server. So the search index isn't the problem either.

**The core.** *Who is allowed to see what?* The assistant answers a trainee politely with the director's salary, if the pieces don't carry the rights of the original document. So:

- Store with each piece who may read it.
- Filter **before** the search, using the rights of the person who asks, and never leave this decision to the language model.
- When a document's rights change, the index must follow. Ask: *within how many minutes?*

**The trap.** Judging quality by "looks good". Write down 100 real questions with the right source beforehand, and measure how often the right document is among the first five. If it isn't found, the best model can't help ([[rag-deep-dive]]).

## Exercise 5: Exchanging files with 300 partners

> *Partners send us files, today by FTP with passwords from 2011. One of them is a bank.*

**Ask.** How large, how many, who starts it, what happens if a file arrives twice or only half? And: which partners *can't* change?

**The core.** One entrance instead of many scripts:

```mermaid
flowchart LR
  P[Partner] -->|SFTP or HTTPS,<br/>own key| G[Gateway<br/>outside zone] --> C[Check: complete,<br/>virus, format] --> A[(Archive,<br/>unchangeable)] --> I[Internal system]
  C -->|bad| X[Set aside,<br/>tell someone]
```

- Each partner has their **own** key and folder. If one is stolen, 299 are untouched.
- The partner sends the file under a temporary name and renames it at the end, or sends a checksum. Otherwise your system reads *half* a file at 02:00, without any error.
- What *should* have arrived? A bank file that's missing at 07:00 is an alert. Silence isn't success.
- Keep the original unchanged. In a dispute it's your only witness ([[s3-operations-security]]).

**The trap.** The 20 partners who can't change. Give them a date, a fenced-off old entrance and a name on your side who's responsible. "Temporarily" without a date means until 2040.

## The pattern behind all five

In each exercise there was a number that seemed large and wasn't, and a quiet question that decided everything:

| Exercise | Seemed important | Was important |
|---|---|---|
| Video | Storage | Does anybody look? Does it record at all? |
| Cloud | Bandwidth | Number of round trips |
| Disaster recovery | Technology | What do people do in the first four hours? |
| Assistant | Model, index | Rights |
| Files | Protocol | What's missing, and who notices? |

So calculate early, in order to be able to *forget* the size. Then you have time for the real question.

## What interviewers write down

- Did they ask before drawing?
- Did they say **"I don't know, I'd check it like this"**? It's a plus. Guessing with a firm voice is a minus.
- Did they name the disadvantage of their own solution, without being asked?
- Did they change their mind when I brought a new fact? Or did they defend the first sketch?
- Did they think of the people who'll run it at night?
- Could I imagine them in a room with an angry customer?

And one sentence to practise, because it's difficult under pressure: *"That's a good objection. Then I'd do it differently."*

::: gap Interview the copy of me
- ✏️ Exercise 1: how did we really do it, and what would I change?
- ✏️ Exercise 2: did I ever see an application that became slow through distance? How did we find it?
- ✏️ Which design of mine was criticised in a review, and was the critic right?
:::

::: remember Ask, count, draw, dig, doubt
**Ask** eight minutes. **Count** aloud. **Draw** simply. **Dig** where it's dangerous. **Doubt** your own solution before they do.
:::

```flashcards
First thing to do in a design interview? | Ask questions for about eight minutes, before drawing.
2,000 cameras at 4 Mbit/s: total bandwidth, and 30 days of storage? | 8 Gbit/s and about 2.6 PB.
400 calls at 8 ms each: how long, and what helps? | 3.2 seconds. Fewer round trips, not more bandwidth.
Which question sorts "critical" applications? | What do you do in the first four hours without it?
Where must document rights be checked in an AI assistant? | Before the search, with the asker's rights, never by the model.
2 million pieces with 1,024 numbers of 4 bytes: how large? | About 8 GB.
How do you avoid reading a half-transferred file? | Temporary name and rename at the end, or a checksum.
What impresses interviewers more than a firm guess? | "I don't know, and I'd check it like this."
```

## References

- Bass, L., Clements, P., Kazman, R. (2021). *Software Architecture in Practice*, 4th ed. Addison-Wesley. ISBN 9780136886099.
- Kleppmann, M. (2017). *Designing Data-Intensive Applications.* O'Reilly. ISBN 9781449373320.
- Microsoft, *Cloud design patterns*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/)
