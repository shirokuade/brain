---
title: Risk deep dive: how much reserve is enough, and who may say yes
group: practice
summary: Why the average reserve is too small in more than half of all cases, how five safe tasks become one unsafe date, a scale that a management can decide on, signing for what remains, and seven interview questions.
order: 15.05
tags: risk management, quantitative risk, monte carlo, expected value, contingency, merge bias, risk appetite, tolerance, risk acceptance, key risk indicator, risk report, bow tie, interview questions, reserve
links: risk-management, nis2-dora-in-practice, pm-schedule, pm-money-change, project-erp-migration, bcp-dr-fundamentals, security-incident-48-hours, stakeholder-management, service-owner-decisions
---

*A deep dive that continues [[risk-management|project and operational risk management]].*

The [[risk-management|overview]] shows how to write a risk down and put money on it. This page goes one step further: *what does the number mean when you have to decide?* All cases are invented and aren't taken from the register of my projects.

## 1. The average isn't a safe amount

Three independent risks in a project:

| Risk | Probability | Damage | Expected value |
|---|---|---|---|
| Storage arrives late | 30% | 200,000 | 60,000 |
| Copying takes longer | 40% | 150,000 | 60,000 |
| Specialist leaves | 20% | 100,000 | 20,000 |
| **Sum** | | | **140,000** |

So a reserve of 140,000? Three risks can happen in only eight combinations. You can calculate each one by hand:

```text
Damage      Probability   Added up
      0        34%           34%
100,000         8%           42%
150,000        22%           64%   ← 140,000 isn't enough here any more
200,000        14%           79%
250,000         6%           84%
300,000         4%           88%
350,000        10%           98%
450,000         2%          100%
```

**The reserve of 140,000 is enough in only 42% of the cases.** The average is an amount that never actually occurs. Whoever wants to be 80% certain needs about 250,000, and for 90% it's 350,000.

That's the sentence for the steering group: *"With 140,000 we'll have to come back to you in more than half of all cases. With 250,000, in about one of six. Which do you prefer?"* That isn't IT asking for money. It's a choice.

With thirty risks nobody does this by hand. A program throws the dice 10,000 times and counts (a *Monte Carlo simulation*). It's a dozen lines of Python, or a spreadsheet. But the idea is entirely in the table above.

## 2. Five safe tasks, one unsafe date

Dates have a trap of their own. Five teams must all be ready by the Friday of the cutover. Each says: "80% certain." It sounds good.

```text
0.8 × 0.8 × 0.8 × 0.8 × 0.8 = 33%
```

**Two times out of three somebody isn't ready.** Even with 90% each it's only 59%. And nobody has lied. Everyone looked at their own task, and only you see the place where they all meet.

What helps: fewer things that must be finished on the *same* day. Bring forward whatever can be tested early. And ask each one not for a date, but for two: *"When do you expect to be ready? And when would you bet a month's salary on it?"* Plan the meeting point with the second ([[pm-schedule]]).

## 3. Appetite: where does somebody have to decide?

"We don't accept any risks" sounds responsible and is nonsense. Every running server is a risk. What a company needs is a line, set *before* the case arises:

| Level | For one event | Who may accept it |
|---|---|---|
| Green | Under €50,000, no customers affected | Service owner |
| Yellow | Up to €500,000, or an outage of up to a day | Head of IT and the business, together |
| Red | Above, or a danger to people, or a breach of law | Management, in writing |

Three things make such a table useful:

- **Amounts and hours, not "medium".** In a workshop, ask six people what "unlikely" means in percent. You'll get answers from 1 to 40.
- **A few lines that nobody may cross**, not even for money: danger to people, breaking the law.
- **An end date for every yes.** An acceptance is valid for twelve months at most. Otherwise the company is still living with the decisions of people who left long ago.

## 4. A picture that everyone understands

For a single large risk, draw a **bow tie**. On the left what can lead to it, on the right what follows, and between them your barriers:

```mermaid
flowchart LR
  A[Phishing] --> P1[Second<br/>factor] --> E((Attacker<br/>encrypts<br/>servers))
  B[Old<br/>weakness] --> P2[Patches in<br/>14 days] --> E
  E --> R1[Separate<br/>networks] --> F[A few<br/>servers]
  E --> R2[Backup that<br/>can't be<br/>changed] --> G[Work again<br/>in 2 days]
```

Then ask a single question for each barrier: ***When did we last test it?*** The picture usually shows at once that all the money went into the left side, and that the barrier on the right hasn't been tried for three years ([[security-incident-48-hours]]).

## 5. Signs in place of feelings

A risk rarely comes overnight. Find *one* number for each large one that moves early:

| Risk | Early sign | Alarm at |
|---|---|---|
| Loss of data | Days since the last successful restore test | 90 |
| Attack through a known weakness | Critical patches older than 14 days | 5 |
| A key person leaves | Systems that only *one* person knows | 3 |
| Supplier in difficulty | Answers later than promised, per month | 4 |
| Project late | Assumptions past their date without proof | 2 |

These numbers should come out of systems, and not out of a questionnaire. A dashboard that's always green means that the limits are wrong.

## 6. The yes with a signature

*An old laboratory system runs on Windows 2012. A replacement costs €180,000, and the department says no.*

The usual mistake: IT is annoyed, writes "risk known" into a list and is guilty when something happens. A better way is a page with six lines:

1. **What can happen:** in one sentence, without technical terms.
2. **How likely, how bad:** as a range. "Between 5% and 15% a year, €200,000 to €900,000."
3. **What we're doing anyway:** own network, no internet, daily backup. Remaining cost €8,000 a year.
4. **What it would cost to remove it:** €180,000.
5. **Accepted until:** 31 December next year.
6. **Name and signature** of the person whose *business* it affects, not that of IT.

A strange thing often happens at line 6. The person who'd said "it isn't so bad" would like to talk about the budget once more. That's not a trick. It's the first time that the risk is on the right desk.

## Seven interview questions

**1. How do you decide on the size of a reserve?**
"I don't just add up the expected values, because this covers less than half of the cases when there are few risks. I show the distribution and offer two levels, for example 50% and 80% certainty, with a price. The client chooses. And I release it as risks expire."

**2. What's the difference between risk appetite and tolerance?**
"Appetite is the general attitude: how much do we want to risk for our goals? Tolerance is the measurable limit in a single case, such as four hours of outage. Without the second, the first is only a sentence in an annual report."

**3. All risks in your register are yellow. What now?**
"Then nobody has decided anything. I'd ask for money and probability as a range, sort by the product, and talk only about the first five. And I'd ask which of them we can close."

**4. A risk that you had reported happened. How do you react?**
"Not with 'I told you so'. The plan for it exists, so we carry it out. Later I ask whether I reported it in such a way that somebody *could* decide. If it was on page 14 of a table, then I informed, but I didn't warn."

**5. How do you deal with a risk that has a tiny probability and terrible consequences?**
"There, the multiplication misleads. 0.1% times 100 million looks like 100,000, but the company wouldn't survive it. For these I don't ask about the average, I ask: could we live with it? If not, we need a barrier, regardless of the product."

**6. Who owns a risk?**
"The one whose goal is in danger and who may spend money on it. Usually that's not IT. IT owns the measures. If both are mixed up, IT carries risks that it can neither pay for nor refuse."

**7. Give an example of a risk that you managed.**
*(Your own, for example from the ERP migration.)* Cause, event, effect. What you did before it, what sign you watched, what really happened. If it never came: how do you know whether that was luck?

::: gap Interview the copy of me
- ✏️ Which risk of the ERP migration really happened, and was there a reserve for it?
- ✏️ Who was allowed to accept a risk with us, and up to what amount?
- ✏️ Is there a barrier I rely on that hasn't been tested for a year?
:::

::: remember Average, meeting point, signature
The **average** covers less than half. Where many tasks meet, certainty **multiplies away**. And the **signature** belongs to the one whose business it is.
:::

```flashcards
Expected value 140,000 in the example: in how many cases is it enough? | 42%.
Five tasks at 80% each must all be ready: probability? | 33%.
What is a Monte Carlo simulation? | Playing a plan through thousands of times with random events, and counting the results.
Three features of a useful risk scale? | Amounts and hours, some lines that may never be crossed, an end date for each acceptance.
Which question do you ask about each barrier in a bow tie? | When did we last test it?
Who signs for an accepted risk? | The person whose business is affected and who has the budget.
Why does multiplication mislead for rare catastrophes? | The product looks small, but the company wouldn't survive the event.
What is a key risk indicator? | A number that moves early, before the damage.
```

## References

- Hubbard, D. W. (2020). *The Failure of Risk Management*, 2nd ed. Wiley. ISBN 9781119522034.
- PMI (2025). *PMBOK Guide*, eighth edition: [pmi.org](https://www.pmi.org/standards/pmbok)
- ISO 31000:2018, *Risk management: Guidelines*: [iso.org](https://www.iso.org/standard/65694.html)
- Flyvbjerg, B. et al. (2022). *The Empirical Reality of IT Project Cost Overruns.* [arXiv:2210.01573](https://arxiv.org/abs/2210.01573)
