---
title: NIS2 and DORA deep dive: the first year, seen from the server room
group: practice
summary: From a text of law to a list for Monday. When is an incident "significant", a decision at 02:40, what supervisors have really found, supplier contracts, evidence that appears by itself, a plan for twelve months, and seven interview questions.
order: 13.1
tags: nis2, dora, compliance, significant incident, incident classification, register of information, supplier contracts, exit plan, evidence, gap analysis, enisa, afm, tabletop exercise, interview questions, resilience
links: nis2-dora-compliance, risk-in-numbers, security-incident-48-hours, contract-negotiation-exit, dr-test-playbook, itil-incident-problem-change, linux-security-patching, azure-identity-governance, service-owner-year
---

*A deep dive that continues [[nis2-dora-compliance|NIS2 and DORA for infrastructure leaders]].*

The [[nis2-dora-compliance|overview]] says who is covered, which deadlines apply and what the laws demand. This page asks what you do with them on a Monday morning. The company is invented: an energy supplier with 900 employees. This isn't legal advice, and in each country the national law decides.

## 1. Begin with a list of services

Many begin with the text of the law and write a table with 200 rows. Two months later everybody is tired, and nobody knows what matters. Begin at the other end:

1. **Which services would hurt society or our customers if they failed?** For the supplier: control of the grid, the emergency line, billing. That's perhaps eight, not 300.
2. **What does each depend on?** Servers, network, sign-in, people, suppliers.
3. **Only then** the requirements of the law, one after the other, *for these eight*.

The European agency ENISA has published [guidance with examples of evidence](https://enisa.europa.eu/publications/nis2-technical-implementation-guidance) for each requirement. It's written for digital providers and isn't binding, but it's the best free answer to the question *"What would an auditor like to see?"*

## 2. When is an incident "significant"?

The clock of 24 hours starts when you become aware of a *significant* incident. So what is that? For energy companies, the national rules say so. For digital providers such as data centres and cloud services there's an [EU regulation with numbers](https://advisera.com/cir-2024-2690/significant-incidents/). It's a good model for your own scale:

- damage above €500,000 **or** 5% of last year's turnover, whichever is **lower**
- trade secrets have flowed out
- a person died, was seriously harmed, or could have been
- somebody broke in, probably with bad intent, and *could* cause a severe disruption
- plus limits for each kind of service

Planned maintenance doesn't count. And note the word *could* in the fourth line. You may have to report although nothing has failed yet.

Now turn this into something a tired person can use:

```mermaid
flowchart TD
  A[Incident] --> B{One of the eight<br/>services affected?}
  B -->|no| N[Normal process]
  B -->|yes| C{Out for more than 2 h,<br/>or intruder likely,<br/>or people in danger?}
  C -->|no| W[Watch, ask again<br/>every hour]
  C -->|yes| D[Call the duty<br/>decision-maker.<br/>Note the time]
  D --> E[Early warning<br/>within 24 h]
```

*(The 2 hours are this company's own limit, chosen with its lawyer.)*

## 3. 02:40 on a Sunday

*The monitoring reports: sign-ins with an administrator's account from abroad. The person is asleep at home.*

| Time | What | Why it matters |
|---|---|---|
| 02:40 | Alarm | |
| 02:55 | On-call engineer calls the owner of the account: "Was that you?" "No." | **From now on you know.** The clock may be running |
| 03:05 | Account blocked, sessions ended | |
| 03:15 | Calls the *duty decision-maker* | A list with names, not "the management" |
| 03:30 | Decision: treat it as significant. Noted with the reason | The reason is evidence, also if you decide *against* |
| 09:00 | Lawyer and communication informed | |
| 14:00 | Early warning sent: what we know, and what we don't | Ten lines are enough |
| Wednesday 02:55 | Notification at the latest | 72 hours from awareness |

Two things don't work without practice. The engineer has to *dare* to wake somebody. And the access to the authority's portal must exist beforehand. Registering on a Sunday, with a code that's sent by post, is a bad moment.

Report early rather than perfectly. An early warning can be withdrawn. In May 2026 the member states agreed on [common forms](https://digital-strategy.ec.europa.eu/en/news/nis2-cooperation-group-adopts-common-templates-incident-reporting), which the Commission intends to make mandatory. Take their fields for your own template now.

## 4. What supervisors have really found

DORA has been in force for longer, so there's experience. The Dutch market authority AFM [reported](https://www.afm.nl/~/profmedia/files/publicaties/2026/dora-update-7-en.pdf) on 2025:

- **Fewer incidents than expected:** 65 reports of serious ones. The authority's conclusion wasn't "well done", but: check whether you're *recognising* them at all.
- **The register of suppliers** was accepted for 40% of firms in the first year, and for 94% in the second. So it can be learned. Much of it was a matter of format.
- **Detecting works better than preventing.** Weaknesses were found above all in **access rights** and **patches**.
- **A group policy isn't enough.** The licensed company itself is responsible, even if the parent company wrote the document.

The third point is remarkable. After all these pages of law, the supervisors come back to the two oldest tasks of every administrator ([[linux-security-patching]]).

## 5. Suppliers: 180 contracts and one afternoon

Sort them before you read them:

| Class | Question | Number | What you do |
|---|---|---|---|
| A | If they fail, does one of the eight services fail? | 12 | Talk, change the contract, exit plan, yearly review |
| B | Do they have access to our systems or data? | 35 | Additional clauses, check the access |
| C | Everything else | 133 | Standard conditions |

For class A, these belong in the contract. For banks many of them are compulsory, for others they're simply wise ([[contract-negotiation-exit]]):

- They report incidents to us **within hours**, so that *we* can meet 24. "Without undue delay" isn't enough.
- We may audit, or receive a recognised report.
- Where the data is, and which subcontractors there are. Changes in advance.
- Help with leaving, with a price and a duration.
- They take part in our exercise once a year.

A large cloud provider won't sign your clauses. It has its own supplement for regulated customers. **Ask for it**, read it, and write down which gaps remain and who has accepted them.

And an *exit plan* isn't a sentence such as "we'd change provider". It answers: to whom, in how many months, with which people, and what happens in the meantime? Try one of them out on a small scale.

## 6. Evidence that appears by itself

If somebody has to collect evidence for three weeks before each audit, something's wrong. Good evidence is a **by-product of work**:

| Requirement | Bad evidence | Good evidence |
|---|---|---|
| Patches | A policy as a PDF | The weekly curve of open critical ones, from the tool |
| Restoring | "Backup OK" | Monthly report: which system, how long, checked by whom |
| Access | A list from January | Tickets with "removed" from the last quarterly review |
| Training of management | An invitation | Attendance, and a decision they made in the exercise |
| Suppliers | A folder of contracts | Minutes with open points and dates |

Rule of thumb: *an auditor believes a system more than a document, and a document with a few faults more than a perfect one.*

## 7. Twelve months

| Quarter | Result |
|---|---|
| 1 | Registered with the authority. The eight services. Decision-makers on duty. **First exercise of an hour, on paper** |
| 2 | Access rights and patches: the two large gaps. Second factor for all administrators |
| 3 | The twelve suppliers. A real restore test of one of the eight services |
| 4 | Large exercise with management. Review, budget for year two |

Why the exercise at the start and not at the end? Because it shows in 60 minutes what a table with 200 rows doesn't: that nobody knows who's allowed to decide.

## Seven interview questions

**1. What do NIS2 and DORA mean for an infrastructure team?**
"The work is familiar: backup, patches, access, suppliers, incidents. New are the proof, the deadlines, and that the management is personally involved. I'd use the law to get the time for things that we should have been doing anyway."

**2. How would you start in a company that has done nothing yet?**
"With the few services that really matter, the reporting path and an exercise in the first month. Then access and patches, because that's where supervisors find most. The big table of requirements comes along, but it isn't the beginning."

**3. Who decides whether an incident has to be reported?**
"A named person on duty, with a deputy, on the basis of fixed criteria. The engineer supplies facts. The decision is written down with its time and its reason, also when it's no."

**4. We have ISO 27001. Is that enough?**
"It's a good foundation. What's typically missing are the reporting deadlines, the registration, the duties of the management and a deeper look at suppliers. I'd do a comparison and close only the gaps, instead of building a second system."

**5. A critical supplier refuses to accept our clauses.**
"First I check whether they have a supplement of their own. If not, I look at what we can do ourselves: a second provider, copies of the data, more monitoring. The rest is a risk that the business signs for, with a date. And at the next tender the clauses are a condition."

**6. How do you talk to management about this without spreading fear?**
"With a service that they know and the question of how long we could do without it. The fines get mentioned once. A one-hour exercise is more convincing than any slide."

**7. What have you done that fits these laws?**
"I led the continuity plan for the secondary data centre and a 17-hour recovery test with business users. I've been responsible for incident, problem and change management, drafted service terms and chaired supplier reviews." *(Say too that this was outside the EU, and which part of the law it corresponds to.)*

::: gap Interview the copy of me
- ✏️ If I had to choose eight services at my employer, which would they be?
- ✏️ The report on our 17-hour test: would it be good evidence in the sense of section 6?
- ✏️ How quickly did our suppliers tell us about their own incidents?
:::

::: remember Eight, a name, by-product
**Eight** services and not 300. **A name** that decides at night. Evidence as a **by-product** of work.
:::

```flashcards
What do you list before the requirements of the law? | The few services whose failure would really hurt.
EU criteria for digital providers: financial damage? | Above €500,000 or 5% of turnover, whichever is lower.
Must you report if nothing has failed yet? | Possibly: an intrusion that could cause severe disruption counts.
What should be written down when you decide not to report? | The time and the reason.
Where did the Dutch supervisor find most weaknesses? | In preventive controls: access rights and patches.
What must critical suppliers promise so that you can meet 24 hours? | To report their incidents to you within hours.
What is good evidence? | A by-product of daily work, from a system and with a date.
Why hold an exercise in the first quarter? | It shows at once who doesn't know that they have to decide.
```

## References

- Commission Implementing Regulation (EU) 2024/2690, criteria for significant incidents: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg_impl/2024/2690/oj?locale=en), Article 3 in readable form: [advisera.com](https://advisera.com/cir-2024-2690/significant-incidents/)
- ENISA (June 2025), *NIS2 Technical Implementation Guidance*: [enisa.europa.eu](https://enisa.europa.eu/publications/nis2-technical-implementation-guidance)
- European Commission (May 2026), *NIS2 Cooperation Group adopts common templates for incident reporting*: [digital-strategy.ec.europa.eu](https://digital-strategy.ec.europa.eu/en/news/nis2-cooperation-group-adopts-common-templates-incident-reporting)
- AFM (2026), *DORA update 7*: [afm.nl](https://www.afm.nl/~/profmedia/files/publicaties/2026/dora-update-7-en.pdf)
