---
title: SRE deep dive 2: in a traditional company, with interview questions
group: practice
summary: ERP, night batches and a vendor who releases twice a year. What an objective looks like when there are only 22 events a month, a first quarter that costs almost nothing, a practice day for failure, what not to copy from Google, and seven interview questions.
order: 10.2
tags: sre, erp, batch, slo, toil, game day, production readiness review, change freeze, operating model, legacy, on-call, interview questions, troubleshooting, system design, leadership
links: sre-bridge, sre-failing-safely, sla-slo-kpi, sap-infrastructure, dr-test-playbook, automation-self-service, alerting-on-call, stakeholder-management, itil-incident-problem-change, service-ownership-lifecycle
---

*Part 2 of the [[sre-bridge|SRE chapter]]. Previous: [[sre-failing-safely|releasing and failing safely]].*

The books describe a company that writes its own software and can release it a hundred times a day. Most companies buy theirs. The database has a support contract, the ERP system is changed twice a year, and the night batch decides if the morning is a good one. My own background is that kind of company. I haven't worked under the title "SRE", so this page is typical practice, and a proposal for how I'd carry the ideas over.

## 1. An objective for a system with few events

"99.9% of requests" is meaningless for a job that runs once a night. Count **nights**:

> *The financial batch has finished by 06:00.*

There are about 22 working nights in a month. One miss gives 21 ÷ 22 = 95.5%. So in one month you can only be perfect or at 95%, and the number jumps. Take a longer window:

```text
22 nights × 12 months              = 264 nights
Objective 99 %                     = 2.6 late nights a year
Two late nights so far, it is June = the budget is nearly gone
```

This sentence can be used in a meeting: *"We've had two late nights and can afford none before the closing of the year. I'd like to move the upgrade to January."* It isn't fear any more. It's bookkeeping.

More objectives that suit a bought system:

| Service | Objective in the user's words |
|---|---|
| ERP screens | 95% of the ten most used transactions answer within 2 seconds |
| Interfaces | No message is older than 15 minutes |
| Backup | Every critical database was restored successfully in the last 90 days |
| Standby database | Never more than 5 minutes behind |
| Service desk | A new colleague can work on the first morning |

And because failures are rare, watch the **near misses** too. Batch finished at 05:50? Nobody noticed, and it's the most valuable event of the month. A trend from 04:10 to 05:50 is an outage with a date.

## 2. The first quarter costs almost nothing

Don't begin with a new team, a new title or a new tool.

**Month 1: look.** Choose *one* service that matters and whose owner is willing. Agree on two objectives, and measure them, even in a spreadsheet. Everybody in the team notes for two weeks what they were interrupted by.

**Month 2: remove.** Sort the notes. Take the most frequent one away for good ([[automation-self-service]]). Delete the alerts that nobody acts on ([[alerting-on-call]]).

**Month 3: learn.** Hold one good postmortem, in public, about something that *you* did wrong yourself. It does more for the culture than any presentation. Then show the numbers to management, and ask for one thing only: **a protected fifth of the team's time** for improvement.

If it has worked, the second service comes by itself. If it hasn't, you've lost a quarter and no reputation.

## 3. The question list before go-live

Google calls it a *production readiness review*. In the ITIL world it's the acceptance into operations. Ten questions are enough:

1. What does the user notice first when it fails?
2. Which objective, and who agreed to it?
3. What does it depend on, and what happens without each of them?
4. When was the last restore, and how long did it take?
5. How do we go back after a bad change?
6. What happens at double load?
7. Which alerts wake somebody, and what should that person do?
8. Who may do what? Who can get in when the login service is down?
9. When do certificates, licences and support end?
10. What will annoy us most in a year?

The list is discussed at the **beginning** of a project. At the end it's only an examination, and everybody cheats a little in examinations.

## 4. A practice day for failure

A full disaster recovery test once a year is an event ([[dr-test-playbook]]). A **game day** is its small sister: two hours, one fault, the real team.

| Step | Example |
|---|---|
| **Guess** | "If the first application server dies, users notice nothing for longer than 30 seconds" |
| **Limit** | Test environment, Tuesday at 10:00, with a stop word |
| **Do** | Switch it off, and tell only the referee when |
| **Observe** | Who noticed first, the monitoring or a person? |
| **Compare** | It took four minutes. The login sessions weren't shared |
| **Repair** | One action, one name, and repeat it in a month |

The result "everything worked" is rare and pleasant. The result "nobody could find the password" is worth the whole day. Begin in the test environment. Go to production only when you're *bored* by the results, and with the business owner's agreement.

## 5. What not to copy

- **The size.** Google needs software to manage its machines, because people couldn't do it. With 200 servers, a good checklist can be better than a clever platform.
- **Stopping releases** when the vendor's security patch is due. The budget doesn't overrule a known hole.
- **"You build it, you run it"**, if you haven't built it. With bought software, the lever is the contract: put your objectives into it ([[service-ownership-lifecycle]]).
- **Deleting and creating new.** It's right for a web server. For a database with 20 TB it's a very bad day.
- **Abolishing the change board** in the first week. First show three months of small, tested changes without damage. Then ask whether *these* need the board ([[itil-incident-problem-change]]).

What you *can* take without a licence fee: count what users feel, agree beforehand what happens after a failure, take repeated work away, and look for causes instead of culprits.

## Seven interview questions

**1. You come from traditional infrastructure. Why should we take you for an SRE role?**
"Because I know what's underneath, and I have carried responsibility for systems that couldn't simply be restarted. I led a 17-hour disaster recovery test with business users, and I launched a self-service portal that cut provisioning time by 87%. What I still do more slowly than your people is write software. I'd say that openly, and I can show you what I've built since." *(Be ready to show it: the VERA code, for example.)*

**2. A website is slow. What do you do?**
"First: for whom, since when, how slow? Then, what was changed? If there was a release an hour ago, I go back first and search afterwards. If not, I follow one slow request through the layers and look at which step takes the time. For each layer I ask about utilisation, queues and errors. And I say every fifteen minutes what I know, even if it's only what I've ruled out."

**3. Developers want to release, and the budget is spent. The product manager says this release is an exception.**
"I look at what we signed. If it's a security fix, it goes. Otherwise there's a person who decides, and I give them both prices: what the delay costs and what another outage would cost. If they release anyway, it's written down and it goes out as a canary. If we make three exceptions in a row, the policy is wrong, and we should change *it*."

**4. How would you choose an SLO for a service that has none?**
"I look at what it has achieved in the last three months, and ask users at which point they get angry. Between the two there's usually a sensible number. I begin a little lower and tighten later. And I wouldn't promise 100%, because users can't feel the difference behind their own network, and we'd pay for it with every release we don't dare to do."

**5. Tell me about a failure of your own.**
*(Your own case. What they listen for:)* You say "I" and not "we". You describe what you saw at the time, and not what you know today. And at the end there's a change in the *system* and not only the promise to be more careful.

**6. How do you get a team to write honest postmortems?**
"I begin with mine. I never let one be used in a salary discussion. In the meeting I replace each 'who' with 'what made it look right?'. And I make sure that the actions are really done, because nothing teaches cynicism faster than a report with ten open points from last year."

**7. Design monitoring for an ERP system.**
"From outside to inside. First, can a test user log in and open an order, every five minutes, from two offices? Second, does the night batch finish on time, with a warning at *halfway* if it's late already? Third, interfaces: the age of the oldest message. Only then processors and disks, and those mainly for planning. An alert wakes somebody only for the first three."

::: gap Interview the copy of me
- ✏️ Question 5: which failure would I tell, and what did we change in the system?
- ✏️ What was our most repeated interruption at night, and is it still there?
- ✏️ What have I programmed that runs without me?
:::

::: remember One service, two numbers, three months
Start with **one** willing service, **two** objectives in the user's words, and **three** months. No new titles.
:::

```flashcards
How do you set an objective for a nightly batch? | Count nights on time over a year: 99% of 264 nights allows 2.6 late ones.
Why is a batch that ends at 05:50 with a limit of 06:00 interesting? | It's a near miss. The trend shows an outage with a date.
What do you ask management for after the first quarter? | A protected fifth of the team's time.
When do you discuss the production readiness list? | At the beginning of the project.
What is a game day? | A small planned failure with the real team: guess, limit, do, observe, compare, repair.
Which release is allowed although the budget is spent? | A security fix or a most urgent fault.
Website slow, release an hour ago: first step? | Go back, then search for the cause.
Best first alert for an ERP system? | A test user who logs in and opens an order from outside.
```

## References

- Beyer, B. et al. (2016). *Site Reliability Engineering*: [sre.google](https://sre.google/sre-book/table-of-contents/), especially ch. 5 (toil), 15 (postmortems) and 32 (engagement model)
- Beyer, B. et al. (2018). *The Site Reliability Workbook*, *Example Error Budget Policy*: [sre.google](https://sre.google/workbook/error-budget-policy/)
- Gregg, B., *The USE Method* (utilisation, saturation, errors): [brendangregg.com](https://www.brendangregg.com/usemethod.html)
