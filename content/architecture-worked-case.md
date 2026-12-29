---
title: Architecture deep dive 1: one case from wish to decision
group: practice
summary: A supplier invoice portal, designed step by step. Why 40,000 invoices a month is a small number, how one queue turns five hours of failure a month into thirty minutes, what happens when each arrow breaks, and what the review found.
order: 9.1
tags: solution architecture, worked example, non-functional requirements, sizing, availability, queue, asynchronous, integration, erp, idempotency, failure analysis, architecture review, atam, strangler fig, threat model, cost
links: enterprise-architecture, architecture-exercises, azure-app-service, azure-network-deep-dive, sla-slo-kpi, sre-failing-safely, capacity-planning, software-delivery-flow, sap-infrastructure, azure-cost-design-questions, risk-management, s3-for-applications
---

*Part 1 of the [[enterprise-architecture|architecture chapter]]. Next: [[architecture-exercises|five design exercises]].*

Most texts on architecture show the finished picture. The interesting part is how it came about, and what was thrown away. So here's a complete case. The company, the numbers and the people are invented. The subject, finance and procurement applications between Azure and an ERP system on our own servers, is close to my work ([[era-ai-platform]]).

> *"Suppliers send us invoices as PDF by e-mail. Somebody types them in. We need a modern portal. It must be scalable, secure and always available."* (The finance director)

## 1. First, the numbers

"Scalable" sounds like a hundred servers. Ask, and calculate:

```text
Invoices a month                              40,000
A normal day        40,000 ÷ 21 days         ≈ 1,900
Month-end: 40% arrive in the last three days ≈ 5,300 a day
Busiest hour, 15% of the day                  ≈ 800
                    800 ÷ 3,600 s             ≈ 0.22 a second
Storage             40,000 × 1.5 MB = 60 GB a month, 7.2 TB in ten years
```

One invoice every four or five seconds, *at the worst moment*. A telephone could do it. This isn't a scaling problem, and whoever proposes a cluster with twelve services now has misunderstood the task. What makes it difficult is something else: the ERP system, money, and people outside the company.

## 2. Then the wishes, with a price

| Said | Asked | Result |
|---|---|---|
| "Always available" | What does a supplier do if it's down for an hour? *"Tries again later."* | 99.5% is enough |
| "Nothing may get lost" | What if an invoice disappears and nobody notices? *"A legal dispute."* | **This is the hard requirement** |
| "Secure" | What's the worst case? *"Someone changes a bank account number."* | Second person confirms, by another route |
| "Fast" | How soon must it be in the ERP system? *"The same day."* | Minutes are allowed! |

The last two lines decide everything that follows. *The same day* means that the portal doesn't have to wait for the ERP system. And the most dangerous attack isn't a hacker with a hood, but a polite e-mail with a new bank account.

## 3. Three sketches, not one

```mermaid
flowchart LR
  S[Supplier] --> P[Portal]
  P --> Q[(Queue)]
  Q --> W[Worker]
  W --> E[ERP<br/>own data centre]
  P --> D[(Invoices<br/>and status)]
  W --> D
```

| | A: Buy a finished service | B: Portal calls ERP directly | C: Portal, queue, worker |
|---|---|---|---|
| Time to first supplier | **6 weeks** | 3 months | 4 months |
| ERP is down | Depends on the product | **Portal is down too** | Portal goes on, queue waits |
| Our special rules | Partly | All | All |
| Who maintains it? | Vendor | We | We, with one part more |

Always look for a serious version of "buy". For a common task such as this one, it's often the right answer, and an architect who never recommends it is really a hobbyist. In our story the rules for joint ventures are too special, and A is rejected, *with this reason in writing*. If the rules change, somebody may take it up again.

Between B and C, let availability decide. The parts are the application (99.95%), the database (99.99%), sign-in (99.99%), the line to the data centre (99.9%) and the ERP system (99.5%):

```text
B: all five must work   0.9995 × 0.9999 × 0.9999 × 0.999 × 0.995 = 99.33%   4.8 hours a month
C: only the first three 0.9995 × 0.9999 × 0.9999                 = 99.93%   30 minutes a month
```

B misses the target of 99.5%, and no amount of money for the portal can change it. C reaches it with *the same* parts. It's the most useful trick in this trade: **don't make the weak part stronger, take it out of the path**.

It costs something, though. The supplier no longer sees "booked", only "received". Finance has to agree to that. It's a question for people and not for technology.

## 4. Follow one invoice

A picture with boxes always looks correct. So walk through it with one invoice in your hand, and ask at each step "and if it breaks *here*?"

| Step | If it breaks here | Answer |
|---|---|---|
| Upload | Supplier clicks twice | Each upload has a number. The second is recognised as the same |
| Saved, but not yet in the queue | Lies there forever, unseen | Write both in one transaction, or search for forgotten ones every ten minutes |
| Worker reads the message, then dies | – | The message appears again. So the work must be **safe to do twice** |
| ERP has booked it, the answer gets lost | Worker tries again: **paid twice!** | The ERP checks the supplier's invoice number before booking |
| ERP says "unknown cost centre" | Tries forever and blocks the others | After three attempts to a separate list, with a person who looks at it daily |
| Everything works, but one is missing | Nobody notices | **Count every evening:** received = booked + waiting + rejected |

The last line is the most important in the whole design. It costs one day of work and is the real answer to "nothing may get lost". Without it you have a belief. With it you have a number.

For the uploaded file itself the same question has its own answer: the file first, then the row in the database ([[s3-for-applications]]).

## 5. What does the attacker want?

Money. So protect the *account number* more than the web server:

- Changing an account needs a second person and a call to the number that we **already have**, not to the one in the message.
- A supplier sees only their own invoices, and this is checked on the server with every request.
- Uploaded files are opened in a separate place and scanned. A PDF from outside is a parcel from a stranger.
- The portal has no direct way into the data centre. The worker fetches from the queue, from the inside to the outside. The firewall needs no opening inwards.

The last point is a gift of the queue that nobody ordered: better security as a side effect.

## 6. The review: find the weak point before it finds you

Before anything is built, invite three people who had nothing to do with it, for two hours: operations, security, and somebody from finance. The method behind it, ATAM, comes from the Software Engineering Institute at Carnegie Mellon University. The short version: go through *concrete situations* and look for places where one good property costs another.

What they found in our story:

1. **Operations:** "The ERP is closed for two days at the end of the year. How many messages are waiting then?" About 10,000 at month-end speed. *How long does it take to work through them, and does the ERP system survive it?* The worker gets a speed limit.
2. **Security:** "Who can read the list of failed messages?" All administrators. There are account numbers in it. Changed.
3. **Finance:** "And credit notes?" Silence. Nobody had thought of them.

Three findings for six hours of people's time. The third would have been found in month five.

## 7. The decision, on one page

```text
ADR 012: Invoices reach the ERP system through a queue
Status        Accepted. Review if finance needs an answer within seconds.
Context       ERP 99.5%, closed at year-end. Target for the portal 99.5%.
Decision      Portal confirms receipt. A worker books later, at most 2 a second.
Rejected      Direct call (99.33%). Bought service (joint-venture rules).
Consequences  + Portal works without ERP; no opening into the data centre
              − Supplier sees "received", not "booked"
              − One part more to watch: age of the oldest message, daily count
```

## 8. And the old way?

Nobody switches 3,000 suppliers in one night. Begin with ten friendly ones. The mailbox stays, and *behind* it the same queue takes over: first the portal, then the e-mails, and finally the typing disappears. Replacing an old system piece by piece behind an unchanged front is known as the [**strangler fig**](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig), after the plant that grows around a tree.

It needs a place where you can redirect the flow. If there isn't one, or if the system is small, replace it in one go. Not every tree needs a fig.

::: gap Interview the copy of me
- ✏️ Which requirement in my last project was the *really* hard one, and who said it?
- ✏️ Where in our integration can something disappear without anybody noticing? Do we count?
- ✏️ When did I recommend buying instead of building?
:::

::: remember Count, cut, walk, count again
**Count** the load before designing. **Cut** the weak part out of the path. **Walk** through with one real case. And **count** every evening what came in and what came out.
:::

```flashcards
40,000 invoices a month: how many a second in the busiest hour of month-end? | About 0.22, so it isn't a scaling problem.
Five parts in a row including ERP at 99.5% give how much? | About 99.33%.
How does a queue improve availability? | It takes the weak part out of the user's path.
What does the supplier lose through it? | An immediate "booked". They only see "received".
Why must the work of a queue worker be safe to do twice? | After a crash the message appears again.
Strongest answer to "nothing may get lost"? | A daily count: received = booked + waiting + rejected.
Most dangerous attack on an invoice portal? | Changing a bank account number.
What is the strangler fig pattern? | Replacing an old system piece by piece behind an unchanged front.
```

## References

- Microsoft, *Strangler Fig pattern*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig)
- Microsoft, *Asynchronous Request-Reply pattern* (how a portal can say "received" and later "done"): [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/architecture/patterns/asynchronous-request-reply)
- Software Engineering Institute, *Architecture Tradeoff Analysis Method collection*: [sei.cmu.edu](https://www.sei.cmu.edu/library/architecture-tradeoff-analysis-method-collection/)
- Bass, L., Clements, P., Kazman, R. (2021). *Software Architecture in Practice*, 4th ed. Addison-Wesley. ISBN 9780136886099.
