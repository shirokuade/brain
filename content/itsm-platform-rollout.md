---
title: ITIL deep dive: replacing the service desk platform for 50,000 users
group: practice
summary: What makes a service-request platform succeed after the servers are running. A catalogue in the users' words, forms with five questions, approvals that cost more than they protect, a CMDB small enough to be true, what to do with old tickets, going live in waves, and seven interview questions.
order: 2.1
tags: itsm, bmc, remedy, helix, service catalogue, service request, request fulfilment, approvals, cmdb, reconciliation, data migration, self-service adoption, go-live, itil, interview questions
links: itil4-service-management, project-itsm-private-cloud, itil-incident-problem-change, service-ownership-lifecycle, stakeholder-management, automation-self-service, chargeback-first-year, sla-slo-kpi, single-sign-on-keycloak, steering-committee-practice
---

*A deep dive that continues [[itil4-service-management|ITIL 4 service management]].*

I was project manager for a **BMC ITSM pilot** and for the **$2.4M modernisation** that followed, a request platform for 50,000 users. What I did there, and how to size the servers, is described in [[project-itsm-private-cloud]]. This page covers the other half, which decides if people *use* such a platform. The methods are typical practice, and the numbers and cases are invented unless a source is given.

```mermaid
flowchart LR
  A[Catalogue<br/>in users' words] --> B[Short<br/>forms]
  B --> C[Few<br/>approvals]
  C --> D[Work goes to<br/>the right team]
  D --> E[Measure<br/>and remove]
  E --> A
```

## 1. Begin with twenty requests, not four hundred

Every department has a list of what it offers. Put together, these are 400 entries, and they're written in the language of the departments: "Provisioning of SMB share, tier 2".

Count what people actually asked for in the last year instead:

| Requests a year (invented) | Number | Share |
|---|---|---|
| The 20 most frequent types | 84,000 | 70% |
| The next 60 | 27,600 | 23% |
| The other 320 | 8,400 | 7% |
| **Total** | **120,000** | |

The first twenty get a good form, automation and a tested text. The next sixty follow in the months after. The remaining 320 share **one form**, "Something else", with a person who reads it. This isn't a gap in the project. It's the decision that makes the rest possible.

**Names come from the users.** Write each entry on a card, give the cards to ten people from different departments and ask: "You need a place for files for your team. Which one do you take?" If seven of ten choose the wrong card, the name is wrong, however correct it may be.

| IT's name | A name that is found |
|---|---|
| SMB share provisioning | A folder for my team |
| MFA token reset | I have a new phone and can't log in |
| Onboarding workflow | A new colleague starts |

The third example is the most valuable kind. One request triggers an account, a computer, a desk and access rights. The user sees **one event in their life**, and not four departments.

## 2. A form is a conversation

Every question costs something. With 84,000 requests a year, one question that takes ten seconds costs the company **233 working hours a year**. So each question must earn its place:

- **Don't ask what you know.** Name, department, manager and location come from the directory.
- **Ask only what changes the outcome.** If the answer never leads to a different action, remove the question.
- **Offer choices instead of free text.** "How large? *Up to 50 GB, up to 200 GB, more*" is better than an empty field into which people write "normal".
- **Say what will happen**: "You usually receive this within one working day. The cost for your department is 12 a month." The price in the form prevents most later complaints ([[chargeback-first-year]]).

Five questions are a good limit. A form with twenty-three will be answered with a telephone call.

## 3. The approval that protects nobody

Old processes collect approvals the way old houses collect keys. Look at the figures for one type, "standard software":

```text
Requests with approval by the manager       40,000 a year
Approved                                    39,400    98.5%
Rejected                                       600     1.5%

Average waiting time for the approval        9 working hours
Managers' time, 3 minutes each            2,000 hours a year
Time per rejected request                  3.3 hours of managers' work
```

What do the 600 rejections protect? If it's software for 30 a month, then rejecting it costs more than allowing it. Replace the approval with a **rule** (under 50 a month, automatically), a **report** for the manager each month and a **way back** (licences that nobody has opened for 90 days are taken back).

Keep the approvals that are about **power and risk**: access to payroll data, administrator rights, exceptions from security rules. There, the approval should come from the **owner of the data**, and not from the manager of the person who asks. The manager knows whether Anna needs it. Only the owner knows what it opens.

And define what happens if nobody answers: a reminder after one day, a deputy after two. A request that waits for someone on holiday is the most common reason for "the new system is slow".

## 4. A CMDB that is small enough to be true

The configuration database should know which things exist and what depends on what. Many fail in the same way: somebody decides to record *everything*, and after a year nothing can be trusted.

**Work backwards from questions.** Three are enough at the beginning:

1. This server is down. Which services are affected, and whom do I call?
2. We want to change this on Saturday. Who must know?
3. Who pays for it?

They need services, applications, servers, databases, their connections and an owner. They don't need the serial number of a mouse.

**No field without a source.** Data that people must type in is wrong after three months. Let it come from vCenter, from the discovery tool, from the HR system. If two sources know the same server, a tool must bring them together. In BMC's CMDB this happens in two steps. **Normalisation** gives the same thing the same name, so "MS SQL Srv 2019" and "SQL Server 2019" become one. **Reconciliation** decides which source wins for each field. The result is a [production dataset](https://docs.helixops.ai/bin/Service-Management/IT-Service-Management/BMC-Helix-CMDB/ac254/Getting-started/Product-overview) that serves as the single source of truth for the other applications.

**An example of a rule:** memory and processors come from vCenter, the owner from the request form, the location from the network system. Nobody may change these fields by hand, because the next run would overwrite the change anyway.

Test the quality each month with 20 random entries. Go and check them. "17 of 20 were right" is a number that people understand and that you can improve.

## 5. What happens to the old tickets?

The first wish is always: "Take everything with us." There are ten years of tickets, 1.4 million of them. Think before you agree:

| Data | Suggestion | Reason |
|---|---|---|
| Closed tickets | Stay in the old system, read only, for an agreed time | Rarely needed, and expensive to convert |
| Open tickets | Move them by hand or by a script, after cleaning up | Usually only some hundred are really alive |
| Known errors and articles | Move the ones used in the last year | The rest is wrong by now |
| Users and organisation | Don't move: load them fresh | The old structure has errors |
| Reports | Export the monthly totals | So that next year can be compared |

The clean-up of open tickets brings a surprise every time. Write to everybody whose ticket is older than 90 days: "Do you still need this? If we don't hear from you within two weeks, we'll close it." Most don't answer.

Tickets also contain **personal data**: illnesses, conflicts, copies of passports. Decide with the data-protection officer how long the old system may keep them. "Forever, just in case" isn't a legal basis.

## 6. Going live in waves

Fifty thousand people on one Monday would be brave. If 5% have a question on the first morning, 2,500 people call a service desk that normally has 300 calls a day.

```mermaid
flowchart LR
  A[IT itself<br/>300 people] --> B[One friendly<br/>unit: 2,000]
  B --> C[Two units:<br/>10,000]
  C --> D[Everyone<br/>else]
  D --> E[Old system<br/>read only]
```

- **IT goes first.** If your own colleagues avoid the platform, you've learned something important, cheaply.
- **Two weeks between the waves**, with a fixed rule: the next one starts only when the three most frequent complaints are solved.
- **Someone who walks around.** On the first day, one person per building with a yellow badge solves more than any manual.
- **Switch the old way off on a date.** As long as the old email address works, people will use it. For a month, it sends an automatic answer with the link. After that it's closed.

**Four faults that appear in the first week**, and can be tested beforehand:

1. **An email loop.** The platform sends "ticket received" to an address which answers automatically, and this opens a new ticket. Limit the number of messages per sender and hour.
2. **People without a manager** in the directory: the approval goes nowhere. Search for them before, and name a deputy.
3. **The nightly import** of the organisation finds an empty file and deactivates everyone. Set a limit: if more than 5% would change, stop and call someone.
4. **Sign-on works for employees, but not for external staff**, who live in another directory ([[single-sign-on-keycloak]]).

## 7. Will they use it?

A master's thesis from Chalmers looked at exactly this question in 2024. Its authors [interviewed 32 people](https://odr.chalmers.se/bitstreams/c1f000df-661b-4f16-83d2-bc7536f24a0b/download) about the self-service portal of Mölnlycke Health Care, a Swedish company. About 3,000 of its 9,000 employees used the portal each month. Use had risen after a large information campaign and had recently flattened. Many people still preferred to ask a colleague.

The authors found seven factors, among them how fast an answer comes, whether the information is right, and whether it's easy. Creating a ticket was seen as easier than finding an article. It's one case and not a law, but it fits a simple idea: **people don't avoid the portal because they don't know it. They avoid it because a colleague is faster.**

So measure it like a product and not like a project:

| Measure | What it tells you |
|---|---|
| Share of requests that arrive through the portal | Do people choose it freely? |
| Searches without a result, as a weekly list | Which words are missing in your catalogue |
| Forms that were started and not sent | Which question stops people |
| Requests done without human work | Real relief for the team |
| Requests that were sent on more than twice | The routing is wrong |

The list of searches without a result is a gift. If forty people search for "wifi guest" and your entry is called "temporary network access", you can repair it in five minutes.

::: remember Words, questions, rules, truth, waves
Use the users' **words**. Ask few **questions**. Replace approvals by **rules**. Keep the CMDB small enough for the **truth**. Go live in **waves**.
:::

::: gap Interview the copy of me
- ✏️ Which requests were in the first catalogue of our platform, and who chose them?
- ✏️ How did the pilot change what we built afterwards?
- What did users complain about in the first weeks?
:::

## Seven interview questions

**1. You must introduce a new service-management platform. What do you do first?**
I look at last year's requests and find the twenty most frequent. They define the first version. In parallel I look for an owner for each service, since a platform without owners only moves requests around faster.

**2. The business wants all 400 services in the catalogue from day one. How do you answer?**
I show the distribution: a few types make up most of the volume. I offer a date for the first eighty and one general form for the rest. If a rare service is critical, it goes to the front, because frequency isn't the only criterion.

**3. How do you keep a CMDB correct?**
By keeping it small, by filling every field from a source system, and by using it daily. Data that is used for incidents and changes gets corrected, because people notice errors. I check a random sample each month and publish the result.

**4. Do you adapt the tool or the process?**
The process, wherever the tool's standard is good enough, because every adaptation must be tested again at each upgrade. I'd adapt the tool where the company really is different, and would write down who asked for it and why.

**5. How do you reduce the number of approvals?**
With numbers: how many were rejected, how long people waited, what a rejection saves. Then I propose rules with a limit and a report afterwards. For sensitive access I keep the approval, but give it to the owner of the data.

**6. What do you do if nobody uses the portal after three months?**
I sit beside five users and watch them. Usually the names are wrong, the forms too long, or the answer comes later than from a colleague. Another campaign helps only after that is repaired.

**7. How do you prove that the investment was worth it?**
With figures from before the project: waiting time, work per request, requests sent on. Without a measurement from before, nobody can prove anything. So I measure two months before the start, even if it's inconvenient.

```flashcards
Where should a service catalogue begin? | With the most frequent requests of last year, in the users' words.
When does a question belong in a form? | When its answer changes what happens and you can't know it already.
Who should approve access to sensitive data? | The owner of the data, not only the requester's manager.
Normalisation versus reconciliation in a CMDB? | One gives the same thing one name; the other decides which source wins.
How do you decide what a CMDB contains? | Work backwards from the questions it must answer.
What should happen to closed old tickets? | They stay in the old system, read only, for an agreed time.
How do you protect against an empty nightly import? | Stop if more than a few percent of the records would change.
Best source for missing catalogue words? | The list of searches without a result.
```

## References

- Bademo, J., Dylind, G. (2024). *Transforming Enterprise Service Management with Employee Self-Service Technology: A Case Study at Mölnlycke Health Care.* Master's thesis, Chalmers: [odr.chalmers.se](https://odr.chalmers.se/bitstreams/c1f000df-661b-4f16-83d2-bc7536f24a0b/download)
- BMC Helix, *CMDB product overview*: [docs.helixops.ai](https://docs.helixops.ai/bin/Service-Management/IT-Service-Management/BMC-Helix-CMDB/ac254/Getting-started/Product-overview)
- AXELOS (2019). *ITIL Foundation: ITIL 4 Edition.* TSO. ISBN 9780113316076.

*Checked in December 2026.*
