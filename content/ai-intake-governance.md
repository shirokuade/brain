---
title: AI at work 1: from an idea to a yes or no in ten days
group: cloud
summary: Governance that people use, because it is faster than avoiding it. One page for each idea, three lanes, the arithmetic that turns "90% accurate" into three wrong alarms out of four, why a human in the loop is not a safety device by itself, and what to do with AI that arrives inside other products.
order: 8.1
tags: ai governance, use case intake, risk classification, register, base rate, precision, false positives, human oversight, automation bias, shadow ai, vendor ai, incident, eu ai act, deployer, transparency, threshold
links: ai-governance, ai-pilot-to-daily-work, ai-use-cases-interview, llmops-evaluation, era-ai-platform, ai-platform-architecture, risk-management, nis2-dora-compliance, stakeholder-management, contract-negotiation-exit
---

*Part 1 of the chapter on [[ai-governance|AI governance]]. Next: [[ai-pilot-to-daily-work|from a pilot to daily work]].*

I defined a framework to classify AI use cases for an enterprise platform ([[era-ai-platform]]). This page isn't that document. It describes how such a process typically works in daily life, with an invented company and invented figures. The law behind it is in the [[ai-governance|overview]].

## 1. The real competitor is the browser

An employee has an idea. The official way takes three months and a form with 60 questions. The other way takes ten seconds: open a website, paste the contract, ask. According to Verizon's 2026 data, the share of employees who regularly use AI tools at work [rose from 15% to 45% within a year](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds).

So a process that only says "no" doesn't prevent AI. It only makes it invisible. The design goal is therefore unusual for governance: **be faster than the bypass**. For most ideas, an answer within ten working days, and for the harmless ones on the same day.

## 2. One page, eight lines

| Question | Example: checking invoices |
|---|---|
| **What does it do, in one sentence?** | Marks invoices that look unusual, for a person to check |
| **Who decides in the end?** | An accountant |
| **Whom does it affect?** | Suppliers: payment may come later |
| **Which data?** | Invoices, bank details, some names |
| **What happens if it's wrong?** | A supplier waits. Or an error gets through, as today |
| **How will we know that it's right?** | 500 old invoices with a known result |
| **What do we do today without it?** | Spot checks of 3% |
| **Who's responsible in a year?** | Head of accounts payable (a name, not a department) |

The sixth and the eighth line do the work. If nobody can say what "right" is, it can't be tested. If nobody wants to be responsible in a year, nobody needs it.

## 3. Three lanes

```mermaid
flowchart TD
  I[Idea on one page] --> A{Decides about people,<br/>safety or money<br/>without a person?}
  A -->|yes| R[Red: law, security,<br/>works council, test plan]
  A -->|no| B{Confidential or<br/>personal data?}
  B -->|yes| Y[Yellow: approved<br/>platform, short review]
  B -->|no| G[Green: go,<br/>entry in the register]
```

| Lane | Share, in our example | Answer | By whom |
|---|---|---|---|
| **Green** | 60% | The same day | The person themselves, after a short course |
| **Yellow** | 30% | 10 days | Platform team and data protection |
| **Red** | 10% | Weeks | A small board, with law and business |

If everything goes through the board, the board becomes the bottleneck, and the serious cases drown between birthday poems. *The green lane is what makes the red one possible.*

The register behind it can be a simple table: name, owner, lane, model, data, date of the next look. Connect it to something technical, such as "no key without an entry" ([[llm-gateway-observability]]). Otherwise it's out of date after two months.

## 4. "It's 90% accurate." At what?

Back to the invoices. The vendor says that the system finds 90% of the faulty ones, and only raises a false alarm for 5% of the good ones. That sounds excellent. Calculate for a month, if 2% are faulty:

```text
Invoices                                    40,000
Faulty, 2%                                     800
  found, 90%                                   720
Good ones                                   39,200
  false alarm, 5%                            1,960
Alarms in total          720 + 1,960  =      2,680   = 128 a day
Of these, really faulty  720 ÷ 2,680  =        27%
```

**Nearly three out of four alarms are wrong.** Nobody has cheated. It's what always happens when the thing you're looking for is rare. An accountant who clicks away three false alarms in a row will click the fourth away too.

What can you do with this?

- **Move the threshold.** Fewer alarms, fewer finds. It's a business decision and not a technical one: what does a missed error cost, and what does a check cost?
- **Sort instead of deciding.** Put the 40 most suspicious invoices on top each day. People can manage 40.
- **Compare with today.** 3% spot checks look at 1,200 invoices a month and find about 24 faulty ones. Against that, 720 is a revolution, even with the false alarms.

The last comparison is missing in most discussions. The question is never whether the system makes mistakes, but whether it's better than what you do *now*, and whether you'll notice when it isn't.

## 5. "There's a human in the loop"

This sentence ends many debates, too early. The European Data Protection Supervisor has collected [the comfortable assumptions behind it](https://www.edps.europa.eu/data-protection/our-work/publications/techdispatch/2025-09-23-techdispatch-22025-human-oversight-automated-making_en): that people aren't influenced by a suggestion (they are, it's called **automation bias**), that they have the time and authority to disagree, that an explanation makes them more critical (a simple one can make them *more* trusting), and that a person can make up for a bad system.

Test your human in the loop with four questions:

1. **Time:** 128 alarms a day at 8 minutes each are 17 hours. Who has them?
2. **Authority:** what happens to somebody who overrules the machine and is wrong? If that's worse than having followed it, everybody will follow.
3. **Knowledge:** could this person decide without the system? For how much longer, if they never have to?
4. **Attention:** slip in a known mistake each week. Is it noticed?

If they never disagree, there's no human in the loop. There's a signature.

## 6. AI that comes in through the back door

Most AI won't be built or bought by you. It will appear one Tuesday in software that you already have: a new button in the ticket system, a "smart summary" in the meeting tool. Nobody has filled in a page.

So ask your suppliers, in the contract and once a year ([[contract-negotiation-exit]]):

- Which functions use AI, and can we switch them **off**?
- Where is our data processed, and is it used for training?
- Do you tell us *before* you change the model?
- Who's liable if it gives a wrong answer to our customer?

And remember the roles: even with a purchased system you're a *deployer* with duties of your own. Since August 2026, a chatbot must say what it is, and [some kinds of generated content need to be marked](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force).

## 7. When it goes wrong

One day the assistant will tell a customer something that's false. Prepare a small version of the normal incident process ([[itil-incident-problem-change]]):

- **A switch** that turns off this *one* use case, and somebody who may press it without asking.
- **The traces:** question, sources, answer, model version. Without them you can only shrug.
- **Whom does it concern?** Everybody who received the same answer, and not only the person who complained.
- **A new test question.** Every real mistake goes into the test set, so that it never comes back unnoticed ([[llmops-evaluation]]).

::: gap Interview the copy of me
- ✏️ My classification framework: how many classes did it have, and which idea was the hardest to classify?
- ✏️ What did we say no to, and was it right?
- ✏️ Sorting tickets with Azure AI: did we compare with how well people did it before?
:::

::: remember Fast, rare, bypass
Be **faster** than the bypass. If the thing is **rare**, most alarms are false. And ask what comes in through the **back door**.
:::

```flashcards
What is the real competitor of an AI approval process? | The browser: employees who use public tools without asking.
Which two lines on the idea page matter most? | How we'll know that it's right, and who is responsible in a year.
2% faulty, 90% found, 5% false alarms: how many alarms are real? | About 27%.
Why? | The thing is rare, so even a small error rate on the many good ones gives more alarms.
What must an AI system be compared with? | How well the work is done today, not perfection.
What is automation bias? | People tend to follow a machine's suggestion, even when it's wrong.
How do you test whether human oversight works? | Slip in known mistakes and see whether they're noticed.
What do you do with every real mistake of an AI system? | Turn it into a test question.
```

## References

- European Data Protection Supervisor (2025), *TechDispatch 2/2025: Human Oversight of Automated Decision-Making*: [edps.europa.eu](https://www.edps.europa.eu/data-protection/our-work/publications/techdispatch/2025-09-23-techdispatch-22025-human-oversight-automated-making_en)
- Goodwin (August 2026), *EU AI Act transparency obligations now in force*: [goodwinlaw.com](https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force)
- Verizon (May 2026), on the *2026 Data Breach Investigations Report*: [verizon.com](https://www.verizon.com/about/news/breach-industry-wide-dbir-finds)
- NIST AI Risk Management Framework: [nist.gov](https://www.nist.gov/itl/ai-risk-management-framework)
