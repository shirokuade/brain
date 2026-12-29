---
title: Service levels deep dive: agreeing on a number, measuring it honestly, paying for a miss
group: practice
summary: The finance department wants 100%. How to get from that wish to a number both sides can defend, why the same outage passes one agreement and fails another, what a service credit is really worth, how to write the monthly report, and seven interview questions.
order: 12.1
tags: sla, slo, negotiation, service credits, availability window, service report, xla, supplier management, error budget policy, back-to-back, service review, interview questions
links: sla-slo-kpi, sre-bridge, service-owner-year, service-owner-decisions, procurement-vendor-management, contract-negotiation-exit, tender-in-practice, alerting-on-call, chargeback-finops, itil-incident-problem-change, infrastructure-business-case
---

*A deep dive that continues [[sla-slo-kpi|SLAs, SLOs, KPIs and error budgets]].*

The [[sla-slo-kpi|overview]] explains the words and the arithmetic of nines. This page is about people: how to reach an agreement, how to measure it so that nobody feels tricked, and what to do when it's missed. Tracking supplier performance against SLAs and drafting SLA terms are part of my work. The case and all figures here are invented.

The case: a finance department uses an application for incoming invoices. 60 people work with it, on weekdays from 07:00 to 19:00.

## 1. "We need 100%"

Don't answer with a number. Answer with questions that a finance manager can answer:

1. **When does it hurt?** "In the last three days of the month. On other days we can wait an hour."
2. **What happens after 30 minutes, four hours, one day?** "Thirty minutes: coffee. Four hours: overtime. One day at month end: the closing is late, and that goes to the board."
3. **What do you do without the system?** "We collect the invoices in a folder and enter them later."
4. **How much old data could you enter again?** "One hour. Not one day."

The four answers contain nearly everything: a time window, a tolerable outage, a workaround and a recovery point. None of them contains "100%".

Then put a price next to the wish. The figures are examples:

| Level | Longest total outage in 30 days | What it takes | Extra cost a year |
|---|---|---|---|
| 99.5% | 3.6 hours | What exists today | €0 |
| 99.9% | 43 minutes | Second application server, on-call duty | €70,000 |
| 99.99% | 4 minutes | Second site running at the same time, team around the clock | €400,000 |

Now the conversation changes. The question isn't "how good can you be?" any more. It's "**is it worth €70,000 to you to go from hours to minutes?**" The manager may say yes, and that's a good answer too, because now someone owns the cost.

::: tip Look at the past first
Before promising 99.9%, calculate what the last twelve months would have given. If the service reached 99.6%, the promise is a project and not an agreement.
:::

## 2. The chain underneath

The application depends on four things. If each of them must work, the availabilities multiply:

```text
application 99.9%  ×  database 99.95%  ×  network 99.9%  ×  sign-in 99.99%
=  99.74%   →  about 112 minutes of outage in 30 days
```

So 99.9% (43 minutes) isn't possible with these parts, however hard everyone works. You have three honest choices: improve a part, remove a dependency, or promise 99.5%. The calculation assumes that the parts fail independently of each other and not at the same time. That makes it a cautious estimate, and a good start for the conversation.

## 3. The same outage, two results

On a Wednesday the service is down for **two hours**, from 10:00 to 12:00. The agreement says 99.5%. Was it kept?

| How time is counted | Total time | Outage | Result |
|---|---|---|---|
| Day and night, 30 days | 43,200 min | 120 min | **99.72%, kept** |
| Weekdays 07–19, 21 days | 15,120 min | 120 min | **99.21%, missed** |

Both are calculated correctly. That's why the measuring rule belongs in the agreement as much as the number. Finance only works in the second window, so for them the second result is the true one.

Six details decide more than the percentage:

- **Window.** Which hours count, and in which time zone? What about public holidays?
- **Place.** Is it measured at the server or where the user is?
- **What counts as down?** Slow for ten minutes, is that an outage? Say so: "more than 5% of requests fail or take longer than 5 seconds, for 5 minutes".
- **Planned work.** Excluded only if it was announced, for example five working days before, and not in the last three days of a month.
- **Start of the clock.** From the failure, from the alarm or from the first call? The three can be half an hour apart.
- **Who measures?** If the supplier measures itself, you need access to the raw data.

### Percentages hide small numbers

The application handles 12,000 invoices a month, and the target is that 99.9% are posted without an error. So 12 may fail. On the last day, a wrong setting causes 90 errors in half an hour: the target is missed for the whole month. Is this right? For finance, yes: it was the worst half hour of the month. A yearly average would have hidden it. With few events, look at the individual cases as well as the percentage.

## 4. The agreement on one page

```mermaid
flowchart TB
  N[What finance needs<br/>closing on time] --> T[Two or three targets<br/>with a measuring rule]
  T --> O[What our teams promise<br/>each other]
  T --> S[What suppliers promise us<br/>same window, stricter number]
  T --> C[What happens after a miss]
  C --> R[Monthly review<br/>changes the targets if needed]
  R --> T
```

An example of the text:

> **Service:** posting of incoming invoices. **Hours:** weekdays 07:00–19:00, Stockholm time. In the last three working days of a month 06:00–22:00.
> **Target 1:** available 99.5% of these hours, measured each minute by a test posting from the office network.
> **Target 2:** 95% of postings are finished within 3 seconds.
> **Target 3:** after an outage, at most one hour of entries is lost and the service is back within four hours.
> **After a miss:** cause and measures in writing within five working days. After two misses in three months, reliability work goes before new features until the target is met for one month.

The last sentence is the most important one. Google's [SRE workbook](https://sre.google/workbook/implementing-slos/) asks for agreement from three sides: the product side confirms that the threshold is good enough for users, the developers agree to reduce risk when the budget is used up, and the operations team says that it can defend the target without heroic effort. If one of them wouldn't act after a miss, the number is decoration.

### Pass it on to the suppliers

If the supplier's contract uses other hours or another way of counting, a gap opens, and you're standing in it. Compare line by line:

| Point | We promise finance | The supplier promises us | Gap |
|---|---|---|---|
| Hours | 07–19, month end 06–22 | 08–17 | **Evenings, and month end** |
| Back after failure | 4 hours | *response* in 4 hours | **Repair isn't promised** |
| Measuring | Each minute, by us | Monthly, by the supplier | Two truths |

"Response" is the classic trap. A supplier who calls back after four hours and says "we're looking at it" has kept the contract.

## 5. What a service credit is worth

The hosting supplier charges €8,000 a month. If it misses the target, 10% is credited. An outage lasts three hours, and 60 people can't work:

```text
Credit:          10% of €8,000                     =    €800
Lost work:       3 hours × 60 people × €45 an hour =  €8,100
```

The credit covers a tenth of the damage. It isn't compensation, and in cloud contracts it's usually the only remedy. An analysis of Azure's terms by [Directions on Microsoft](https://www.directionsonmicrosoft.com/blog/azure-slas-what-customers-need-to-know/) from 2024 describes how it works there: credits apply to future invoices, some are capped at 25% of the amount charged, and **the customer** has to notice the miss and file the claim within two months. Outages caused by the customer's own configuration don't count. Read the current terms, because they change.

What follows from this?

- Don't build a business case on credits. Build a second path.
- Do claim them. A claim gives you the supplier's written statement about the cause, and that's worth more than the money.
- In a contract that you negotiate yourself, ask for things that change behaviour: a plan for improvement with a date, an escalation to a named manager, and the **right to leave** after repeated misses.

Penalties also have a side effect. If each miss costs money, people begin to argue about what counts. If you hear more about the definition of an outage than about its cause, the penalty has become the goal.

## 6. A report that somebody reads

A bad report has 30 pages and is green on each of them. A good one fits on a page and answers three questions: *How was it? Why? What will change?*

> **October.** Target 1 missed: 99.2% (target 99.5%). Target 2 met: 97%. Target 3 not tested.
> **Why:** One outage on Wednesday 14 October, 10:00–12:00. An expired certificate between the application and the database. 34 people were affected.
> **What changes:** All certificates are monitored from 30 days before expiry (Sara, 6 November). A list of the other 11 certificates is ready.
> **Please decide:** The supplier's support ends at 17:00. Extension for month end: €6,000 a year. Yes or no by 20 November?

"Target 3 not tested" is honest. Many reports write "met", because no accident happened. A recovery target is met when a recovery has been *shown*.

### Averages and single cases

Ten serious incidents happened in a quarter. The target is "restored within 4 hours", and nine kept it: 90%. The tenth took 31 hours. The percentage looks acceptable, but the department only talks about the tenth. Report the share **and** the worst case.

### When everything is green and people are unhappy

This happens so often that it has a name: the *watermelon*, green outside and red inside. The workbook has a useful habit for it. Put user tickets and known outages next to the measurements. If many tickets arrive on a day when the indicator shows nothing, the indicator is measuring the wrong thing.

| Target | Users | What to do |
|---|---|---|
| Met | Happy | Keep it. Perhaps spend effort elsewhere |
| Met | **Unhappy** | The target measures the wrong thing or is too loose |
| Missed | **Happy** | The target is stricter than needed. Loosen it |
| Missed | Unhappy | The service needs work |

The third line surprises people. A target that nobody misses you for missing costs money without giving anything back.

Some companies therefore agree on experience as well, often called an **XLA**: short surveys after a contact, or time lost per person. It's a good addition. As the only basis for a contract it's weak, because satisfaction also depends on things that the supplier can't influence.

## 7. The meeting after a miss

The first five minutes decide how the next year goes. This order works:

1. **Say it first.** "We missed the target in October." Without "but".
2. **Say what it meant for them.** "34 people couldn't post for two hours."
3. **Cause in one sentence**, without names of people.
4. **What's already done**, and what comes by which date.
5. **Ask:** "What did this look like from your side?" The answer often contains something that no monitoring shows.

If a supplier caused it, you may mention this, but the promise to finance is still **yours**. "It was the supplier" answers a question that the department didn't ask.

## 8. Interview questions

**"The business demands 100% availability. What do you say?"**
"I ask when an outage hurts and what they do without the system. Then I show two or three levels with their cost. Usually the need is a certain time window and a fast recovery, and not 100%."

**"How do you choose an indicator?"**
"I look for what the user notices, such as a completed posting within three seconds, and measure it near the user. Then I check against tickets and past outages whether it would have shown them."

**"All SLAs are green, but the users complain."**
"Then I believe the users first. I compare tickets with measurements day by day. Usually the measurement is in the wrong place, the hours are wrong, or an average hides a bad hour."

**"A supplier keeps missing its SLA."**
"I bring facts: dates, durations, effects. Then a plan with names and dates, and a review every two weeks. If that fails, I use the steps in the contract. In parallel I prepare the exit, because without an alternative the escalation is only talk."

**"Are service credits useful?"**
"As a signal, yes. They rarely cover the damage. More important to me are the cause in writing, a plan for improvement and the right to end the contract."

**"What is the difference between response and resolution time?"**
"Response means that somebody has started. Resolution means that the user can work. I promise the second to the business, so I need it from the supplier too, or enough protection of my own."

**"When would you loosen a target?"**
"When we miss it regularly and nobody is affected. Keeping it would take effort away from something that matters. I'd do it openly, together with the business."

::: gap Interview the copy of me
- ✏️ Which supplier missed its targets most often, and what finally helped?
- ✏️ Which service level did I negotiate myself, and what did the other side want at first?
- ✏️ Which report did I stop writing because nobody read it?
- ✏️ Did I ever use a penalty or a credit?
:::

::: remember When, how counted, and then what
A service level needs three answers: **when** does it matter, **how** is it counted, and **then what**, if it's missed? The percentage is the easy part.
:::

```flashcards
Which first question helps more than "how many nines"? | When does an outage hurt, and what do you do without the system?
99.9%, 99.95%, 99.9% and 99.99% in a chain: result? | About 99.74%, or roughly 112 minutes in 30 days.
Two hours of outage at noon: 24/7 or weekdays 07–19, which shows a miss of 99.5%? | Weekdays 07–19 (99.21%). Day and night gives 99.72%.
Why is a promised response time a trap? | The supplier only promises to begin, not to restore the service.
Who has to claim a missed Azure SLA? | The customer, by filing a claim. It is not credited by itself.
Target met but users unhappy: what does it mean? | The target measures the wrong thing or is too loose.
Target missed but users happy? | The target is stricter than needed and can be loosened.
What should a report show beside the percentage? | The worst case, the cause, the change with a date, and the decision needed.
```

## References

- Google, *The Site Reliability Workbook: Implementing SLOs*: [sre.google](https://sre.google/workbook/implementing-slos/)
- Google, *The Site Reliability Workbook: Example SLO document*: [sre.google](https://sre.google/workbook/slo-document/)
- Directions on Microsoft (2024), *Azure SLAs: what customers need to know*: [directionsonmicrosoft.com](https://www.directionsonmicrosoft.com/blog/azure-slas-what-customers-need-to-know/)
- TechTarget, *SLA vs. XLA*: [techtarget.com](https://www.techtarget.com/it-strategy/tip/SLA-vs-XLA-Which-one-measures-what-matters?amp=1)
