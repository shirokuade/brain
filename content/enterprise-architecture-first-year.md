---
title: Architecture deep dive 3: an enterprise architect's first year
group: practice
summary: 214 applications, no list and a budget round in September. An inventory people don't refuse, a map of what the company can do, deciding what to keep and what to stop, the saving that only comes when something is switched off, principles with teeth, exceptions with an end date, what research really shows, and seven interview questions.
order: 9.3
tags: enterprise architecture, application portfolio, capability map, time model, rationalisation, principles, exceptions, architecture board, governance, togaf, kotusev, target architecture, evidence, interview questions
links: enterprise-architecture, architecture-worked-case, architecture-exercises, infrastructure-business-case, service-owner-decisions, chargeback-finops, ai-intake-governance, stakeholder-management, leading-difficult-conversations, risk-in-numbers, oracle-licence-review
---

*Part 3 of the deep dive on [[enterprise-architecture|enterprise and solution architecture]]. Previous: [[architecture-exercises|five design exercises]].*

The first two parts design *one* solution. An enterprise architect asks the question above it: **do we need it at all, and what can we stop in return?** Solution architecture and an early roadmap for the AI platform are part of my work ([[era-ai-platform]]). The company in this chapter is invented, and the method is typical practice, compared with research.

The case: 3,000 employees, probably 200 applications. Nobody knows exactly. In September, the budget for the next year is decided.

## 1. What research really shows

It's worth being modest first. [Gong and Janssen (2019)](https://repository.tudelft.nl/file/File_d1f73747-bb6c-4c29-818f-d2e3131d6031) looked at the literature on the value of enterprise architecture. Of about 47 articles that discussed its value, only **18** supported their claims with evidence. They name five myths. Two of them should hang in every architect's office:

- *Introducing architecture creates value.* No. Value comes when somebody **uses** it for a decision.
- *Only the target picture counts.* No. Today's state decides which steps are possible.

[Kotusev (2019)](https://aisel.aisnet.org/jit/vol34/iss2/1) examined which documents were actually used in 27 organisations. He found 24 kinds that proved useful, and concluded that the usual picture of "four layers, current state, target state, roadmap" doesn't describe well what happens in practice.

What does that mean for the first year? **Don't begin with a framework. Begin with a decision that's coming anyway**, and deliver what helps with it. Here it's the budget in September.

## 2. An inventory that people don't refuse

The classic mistake is a table with 60 columns, sent by email to all departments. After three months, 30% are filled in, and the figures are from the previous year.

Better: **eight fields**, and you fill in the first draft yourself.

| Field | Where does it come from? |
|---|---|
| Name, and one sentence about what it does | Invoices, sign-in system, installed software |
| Owner in the **business** | Ask. If nobody is found, that's a result too |
| Number of people who signed in last month | Sign-in system |
| Cost per year | Accounts department |
| Which ability does it serve? | Your draft, section 3 |
| Where does it run, who supports it? | IT |
| How critical is it? | From the recovery plan ([[bia-dr-strategy]]) |
| End date of contract or support | Purchasing |

Then go to each department with *their* page, 30 minutes: "This is what I found. What's wrong?" People like to correct mistakes. They don't like filling in empty tables.

The result in our case: **214 applications**. For 31 there's no owner. 22 had no sign-in at all last month. These two numbers alone justify the first eight weeks.

## 3. A map of what the company can do

A list of 214 lines can't be discussed with a management board. A page with 25 boxes can. The boxes are **abilities** (*capabilities*): things that a company must be able to do, no matter who does it and with which system. "Pay suppliers" is an ability. "SAP" isn't one, and neither is "Finance department".

```mermaid
flowchart TB
  subgraph P[Buy and pay]
    P1[Choose suppliers<br/>3 applications]
    P2[Order<br/>1 application]
    P3[Pay invoices<br/>2 applications]
  end
  subgraph D[Work with documents]
    D1[Store and find<br/>4 applications]
    D2[Sign<br/>3 applications]
  end
  subgraph M[Maintain equipment]
    M1[Plan maintenance<br/>1 application]
    M2[Spare parts<br/>none, only Excel]
  end
```

Now you see two things that were invisible in the list: "Store and find" is served **four times**, and "Spare parts" **not at all**. This is the moment when the discussion moves from "which tool is better?" to "why do we pay for the same ability four times?"

Colour the map with only one question at a time: cost, or risk, or end of support. A map with five colours for five subjects explains none.

## 4. Four drawers

For each application, you ask two questions. Does it fit the business? Is it technically healthy? A widely used method calls the answers [TIME](https://www.leanix.net/en/wiki/ea/gartner-time-model):

| | Technically healthy | Technically weak |
|---|---|---|
| **Fits the business well** | **Invest:** 48 | **Migrate:** 37 |
| **Fits badly** | **Tolerate:** 85 | **Eliminate:** 44 |

*The numbers add up to our 214.*

- **Invest:** extend it, and offer it to others.
- **Migrate:** the content is right, the foundation isn't. Renew it.
- **Tolerate:** it works, it disturbs nobody. Leave it alone, and don't put any money into it.
- **Eliminate:** switch it off.

Two warnings. **The drawer is the beginning of a conversation and not a verdict.** If you publish the list before the owners know about it, you have 44 enemies. And **"tolerate" needs an end date**, or it becomes the place where everything lands about which nobody wants to argue.

::: remember Fit and health
Two questions sort any portfolio: does it **fit** the business, and is it **healthy**? Yes/yes: invest. Yes/no: migrate. No/yes: tolerate, with a date. No/no: switch off.
:::

## 5. The saving that only comes at the end

Four systems for documents, one is to remain:

```text
Today:    90 + 60 + 45 + 30                =  €225,000 a year
Target:   one system for everybody         =  €110,000 a year
Saving                                     =  €115,000 a year
One-off cost for moving and training       =  €180,000

Payback:  180 ÷ 115                        =  1.6 years
```

That looks good. Now reality: one of the four can't be switched off, because an old interface depends on it. It costs €45,000.

```text
Saving:   115 − 45                         =   €70,000 a year
Payback:  180 ÷ 70                         =  2.6 years
```

One remaining system has extended the payback by a year. This is the most common way in which such programmes disappoint. Three moved, one stayed, and afterwards there are *two* worlds instead of four, but the promised sum never arrives.

So don't measure "number of migrated users". Measure **switched off, contract cancelled**. And give the project money for the last, unpleasant 5%, because that's where the saving is.

## 6. Principles with teeth

"We use standards." "Security is important." Nobody disagrees, so nobody changes anything. Try this test: **could a reasonable person say the opposite?** If not, it isn't a principle, it's a greeting.

| A greeting | A principle |
|---|---|
| "We think cloud-first" | "New applications run as a service. Own operation only if data or delay demand it, with a reason in one paragraph" |
| "We avoid duplicates" | "Whoever introduces something new for an existing ability names the date on which the old one is switched off" |
| "Data are valuable" | "Each piece of master data has exactly one source. Copies are never corrected, only the source" |
| "We're open" | "Without an interface and a way to export the data, we don't sign" |

Six such sentences are enough. Each costs somebody something, and that's how you recognise them.

### Exceptions, with an end date

Every rule has good exceptions. Without a path for them, there are secret ones. The path fits into one line of a list:

> *What* deviates, *why*, *who* accepts the risk, *until when*, *what* happens then.

After a year, read the list as a report about **your rules**. If 14 of 20 exceptions concern the same principle, it isn't the teams that are wrong.

## 7. An hour that people come to voluntarily

An architecture board has a bad reputation when it comes at the end and says no. Turn the time around: teams come in week 2, with **one page**, before anything has been decided.

1. **The question** (5 minutes): what should be better afterwards, and how do you measure it?
2. **What exists already?** (10 minutes) That's your contribution. "Procurement already has this. Talk to Sari." In this way you save teams months, and they'll come again.
3. **The riskiest assumption** (15 minutes). How do you test it in two weeks?
4. **The result**, in one sentence: go on, go on with a condition, or answer this question first.

Measure yourself by three numbers: days from the request to the answer (target: five), how often existing things were reused, and how many teams came **without being made to**. The third is the honest one.

If the answer to small proposals takes three weeks, people learn to go around you. They're right to do so.

## 8. The year on one page

| Quarter | Result | For which decision |
|---|---|---|
| 1 | Inventory with eight fields, map with 25 abilities | Which applications have no owner? |
| 2 | Four drawers, agreed with the owners. 22 unused ones switched off | First cancellations, first trust |
| 3 | Two proposals with a calculation, one for documents, one for end of support | **Budget in September** |
| 4 | Six principles, exceptions list, the hour for teams | How new things are begun |

Notice what's missing: a target picture for 2031 with 80 boxes. It may come in the second year, when you know who's asking for it.

**The quick win in quarter 2 isn't decoration.** 22 unused applications at €4,000 each are €88,000 a year. This pays for the patience that the rest needs.

## 9. Interview questions

**"What does an enterprise architect do?"**
"Help the company decide what to build, share and stop. A solution architect makes one project good. An enterprise architect makes sure that the fifth project doesn't solve the same problem a fifth time."

**"How would you begin with us?"**
"By asking which big decision comes next. Then I'd create what helps with it: a short inventory, a map of abilities, a comparison with figures. The framework comes afterwards, if at all."

**"How do you show the value of architecture?"**
"With things that have been switched off, contracts that have been cancelled and things that have been reused. And I say honestly that the research on this is thin. That's why I prefer counting results to counting documents."

**"A department wants its own tool, although one exists."**
"First I ask what the existing one can't do. Sometimes they're right, and then it's an exception with an end date, or an improvement for everybody. If it's only habit, I show the price of having two."

**"How do you deal with projects that ignore the rules?"**
"I look at how long our answer takes. If going around us is quicker, I change our process first. For the rest, there's a rule that needs no police: without an owner and an operations concept, nothing goes live."

**"Do you use TOGAF?"**
"As a checklist, so that I don't forget business and data. I don't follow it step by step. What counts is whether somebody decides something with it."

**"What's the difference between a principle and a standard?"**
"A principle helps with decisions that I don't know yet. A standard answers one that comes up all the time, such as the version of the database."

::: gap Interview the copy of me
- ✏️ How many applications did my company have, and who knew the number?
- ✏️ Which system did I succeed in switching off, and who was against it?
- ✏️ Which rule did I introduce that people followed voluntarily?
- ✏️ What did my roadmap look like after two years, compared with the plan?
:::

```flashcards
Of about 47 articles on the value of enterprise architecture, how many had evidence (Gong and Janssen)? | 18.
How many kinds of documents did Kotusev find useful, in how many organisations? | 24 kinds in 27 organisations.
What is a capability? | Something the company must be able to do, independent of the department and the system.
Which two questions lead to the four drawers of TIME? | Does it fit the business, and is it technically healthy?
Good fit, weak technology: which drawer? | Migrate.
€180,000 one-off, €115,000 saving a year: payback? | About 1.6 years. If one system for €45,000 stays, 2.6 years.
How do you recognise a real principle? | A reasonable person could say the opposite, and it costs somebody something.
What does a list of exceptions tell you after a year? | Which of your own rules is wrong.
```

## References

- Gong, Y., Janssen, M. (2019). *The value of and myths about enterprise architecture.* International Journal of Information Management: [repository.tudelft.nl](https://repository.tudelft.nl/record/uuid:9fa41fe7-21d4-4b26-8244-e2a2b7328894)
- Kotusev, S. (2019). *Enterprise architecture and enterprise architecture artifacts: Questioning the old concept in light of new findings.* Journal of Information Technology 34(2): [aisel.aisnet.org](https://aisel.aisnet.org/jit/vol34/iss2/1)
- Tiitinen, S., Nurmi, J., Seppänen, V. (2024). *Enterprise Architecture Management value creation mechanisms* (survey of 47 Finnish stakeholders): [ceur-ws.org](https://ceur-ws.org/Vol-3804/paper1.pdf)
- LeanIX, *Gartner TIME model*: [leanix.net](https://www.leanix.net/en/wiki/ea/gartner-time-model)
