---
title: Procurement deep dive 1: a proof of concept that decides
group: practice
summary: How to design a test that can fail. One question, a pass mark written before the start, the restore that succeeds today and fails next year, seven ways in which a test flatters the product, and a two-page report that a director can sign.
order: 3.1
tags: proof of concept, poc, pilot, demo, benchmark, acceptance criteria, backup, vdi, ai platform, vendor evaluation, test design, reference call, growth, sizing, decision report
links: procurement-vendor-management, contract-negotiation-exit, tender-rfp-evaluation, netbackup-operations, vdi-design-operations, era-ai-platform, capacity-planning, llm-serving-vllm, risk-management, project-nonerp-platform
---

*Part 1 of the [[procurement-vendor-management|procurement chapter]]. Next: [[contract-negotiation-exit|negotiation, contracts and the way out]].*

I have led proofs of concept for backup platforms, VDI and end-user devices, and I run one now for an AI platform ([[era-ai-platform]]). The method below is typical practice, and the figures are invented.

## 1. Four words that are often mixed up

| | Question | Who works? | Ends with |
|---|---|---|---|
| **Demo** | What does it look like? | The vendor | Applause |
| **Proof of concept** | Can it do the *one difficult thing* here? | You, with help | Yes or no |
| **Pilot** | Do real people work with it? | Real users, for some weeks | A decision about the roll-out |
| **Acceptance test** | Did we get what we bought? | You, after the purchase | A signature and a payment |

The most expensive mistake is a proof of concept that quietly becomes production. "It's running so well, let's just leave it on." Now you have a system without backup, without a contract and without an owner, and no bargaining power at all.

## 2. One question, and a number before the start

Bad: *"We're testing product X."* Every product passes this.

Good: *"Can our own team restore the 4 TB finance database within 4 hours, twice in a row?"*

Calculate what the number demands, before anything is installed:

```text
4 TB ÷ 4 hours  =  4,000,000 MB ÷ 14,400 s  =  278 MB/s, without a break
```

If the network between the backup and the server is 1 Gb/s, about 110 MB/s in practice, you've saved yourself the test. The product can't pass, and it isn't the product's fault.

Then write one page, and let **everybody sign it, the vendor too**:

| Point | Our example |
|---|---|
| **The question** | Restore of 4 TB, by our people |
| **Pass** | 4 hours or less, twice |
| **Fail** | Everything else. "Almost" is fail |
| **Data** | Copy of the real database, made anonymous |
| **Disturbance** | One node is switched off during the second run |
| **Not tested** | Tape, cloud copy, reports |
| **End** | Friday in week 6. The equipment goes back, and the data on it is destroyed, with a certificate |
| **What follows** | Passed: it's allowed into the tender. *Not:* it's bought |

The row *not tested* protects you later. Somebody will say, "but we did test it".

## 3. The test that passes today and fails next year

The first run takes 5 hours 10 minutes. A setting is wrong. The next two take 3 hours 36 minutes each. Passed! Champagne?

One more line of arithmetic. The database grows by 20% a year, and restore time grows with it:

| | Restore time |
|---|---|
| Today | 3.6 hours ✔ |
| In one year | **4.3 hours ✘** |
| In three years | 6.2 hours ✘ |

You're buying for five years. So the honest result is: *"Passed for today's size. From next summer we need the second network card or more parallel streams, and this belongs in the price."* Test with the size of year three if you can. If not, measure at **two** sizes and draw a line through them ([[capacity-planning]]).

And never throw away the first failed run. Those 5 hours and 10 minutes are what will happen at night, when the specialist isn't there.

## 4. Seven ways in which a test flatters

| Flattery | Reality | Counter |
|---|---|---|
| **Artificial data** | A file full of zeros shrinks 50 to 1 | Your own data |
| **An empty system** | The first week is always fast | Fill it to 70% first |
| **The cache** | The tenth run comes from memory | Test cold, and with more data than memory |
| **One user** | Alone, everybody is quick | As many at the same time as at 09:00 on Monday |
| **The vendor's best engineer** | They won't work for you | Your people drive, theirs sit beside them |
| **Better equipment** | The demo machine has twice the memory | Compare the parts list with the *offer* |
| **Only good weather** | Everything works when nothing breaks | Pull out a cable |

Two examples from my kind of work:

- **VDI:** 50 test users with 300 later. The average load scales nicely. The *Monday morning* doesn't. Start 50 desktops within the same two minutes, and look at the storage ([[vdi-design-operations]]).
- **AI platform:** the answers are impressive with one user. Measure with twenty at the same time: how long until the **first** word, how many words per second, and how good the answers are to *your own* forty questions, with the expected answers written down before ([[llm-serving-vllm]]).

## 5. A telephone call that costs nothing

The vendor names a reference customer. Of course it's a happy one. Ask questions to which happy people also give honest answers:

1. What surprised you *after* the purchase?
2. How many people look after it, and what did they do before?
3. When was the last serious fault, and who called you back?
4. What does it cost today, compared with the offer?
5. If you were starting again, what would you do differently?

And ask the vendor for a customer who has **left**. They won't give you a name. How they react tells you something.

## 6. The result fits on two pages

```mermaid
flowchart LR
  Q[Question and<br/>pass mark] --> R[Result:<br/>passed or failed] --> L[Limits:<br/>what we don't know] --> C[Cost and<br/>conditions] --> E[Recommendation]
```

> **Question.** Can our own team restore 4 TB in 4 hours?
> **Result.** Yes, twice, 3 h 36 min. The first attempt failed at 5 h 10 min because of a wrong setting.
> **Limits.** With 20% growth we'll exceed 4 hours within a year. Tape was not tested.
> **Conditions.** Second network card, €6,000. Two days of training. The setting belongs in our instructions.
> **Recommendation.** Admit it to the tender. Require 4 hours *at 7 TB* in the acceptance test.

The last sentence is the reason for the whole exercise. What you've learned becomes a **requirement**, and then a clause with a payment attached ([[pm-money-change]]). Otherwise you'll have a nice experience and a contract that says nothing about it.

And if two products pass? Then the test has done its job. Now decide by cost over the whole life, by the people and by the contract.

::: tip Fair play
Give every vendor the same question, the same data, the same time. Answer a question from one to all. Tell losers why they lost. You'll meet them again, sometimes as the only bidder.
:::

::: gap Interview the copy of me
- ✏️ Which proof of concept changed my mind, and what was the number?
- ✏️ Which product passed the test and disappointed later? What had we not tested?
- ✏️ For the AI platform: what is our pass mark, and did we write it down before?
:::

::: remember Write, break, grow
**Write** the pass mark first. **Break** something on purpose. Let the data **grow** to year three.
:::

```flashcards
Demo, proof of concept, pilot: what does each prove? | What it looks like; that it can do one difficult thing here; that real people can work with it.
4 TB in 4 hours needs which speed? | About 278 MB/s without a break.
Restore takes 3.6 hours today, data grows 20% a year, limit 4 hours. What follows? | It fails within a year (4.3 hours).
Why keep the result of the first failed run? | That's what will happen when no specialist is there.
Why is artificial test data dangerous for storage and backup? | It compresses and deduplicates far better than real data.
What must be written beside the results? | What wasn't tested.
What should a passed proof of concept lead to? | A requirement in the tender and a clause in the acceptance test, not directly to a purchase.
```

## References

- NIST SP 800-84, *Guide to Test, Training, and Exercise Programs*: [csrc.nist.gov](https://csrc.nist.gov/pubs/sp/800/84/final) (how to plan a test with objectives and an evaluation)
- Gregg, B. (2020). *Systems Performance*, 2nd ed., ch. 12, *Benchmarking*. Addison-Wesley. ISBN 9780136820154.
