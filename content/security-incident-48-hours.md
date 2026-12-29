---
title: Security deep dive 2: the first 48 hours of an attack
group: practice
summary: What an infrastructure team does when files begin to change their names. Isolate or switch off, what to save as evidence, why nobody may be quick with the restore, whom you must inform and when, and seven interview questions about security.
order: 14.2
tags: security incident, incident response, ransomware, isolation, evidence, forensics, memory image, krbtgt, communication, nis2, gdpr, tabletop exercise, backup, nist 800-61, interview questions, crisis
links: zero-trust-security, segmentation-in-practice, risk-management, dr-patterns-ransomware, ad-operations-security, nis2-dora-compliance, itil-incident-problem-change, sre-failing-safely, splunk-in-practice, netbackup-operations, dr-test-playbook, stakeholder-management
---

*Part 2 of the [[zero-trust-security|security chapter]]. Previous: [[segmentation-in-practice|segmentation without stopping the company]].*

A technical fault wants nothing. An attacker does. They read your e-mails, they wait for the weekend, and they change what they do when you react. This makes a security incident different from every other outage, and some habits of good operations people become dangerous. This page is typical practice with an invented case. In a real one, the decisions belong to your security team, your lawyers and specialists.

## Saturday, 05:40

The service desk gets a call: the documents on the shared drive have strange endings. Two minutes later the backup system reports failed jobs. What's your first movement?

## Hour 0 to 1: stop it without destroying anything

The reflex of an operations engineer is to restart, clean and restore. **All three are wrong now.** They destroy traces and warn the attacker, while the way in stays open.

| Do | Why |
|---|---|
| **Disconnect from the network**, but don't switch off | In memory there may be keys, processes and connections. When the power goes, they're gone |
| **Separate the backup system first** | It's the attacker's last target and your only future |
| Cut the connections **between sites** and to partners | Doors, if you have them ([[segmentation-in-practice]]) |
| Change to **another way of talking** | They may be reading your mail and chat. Telephone, and a group that was prepared |
| Start a **handwritten log** with times | In three days nobody will know what happened first |

There's one exception. If a machine is visibly encrypting at this moment and you can't separate it, switch it off. Lost traces are better than lost data.

For virtual machines there's a good trick: a **snapshot with memory** freezes everything, and you can disconnect the network card with one click. Then the evidence is saved in a minute. If the hypervisor itself has been attacked, this doesn't hold.

## Hour 1 to 6: who decides?

Now a crisis needs the same calm roles as any large incident ([[sre-failing-safely]]), and some more chairs:

- **Commander.** One person. Not the best technician.
- **Technology.** Two groups: one *investigates*, the other *prepares the recovery*. If the same people do both, both are done badly.
- **Law and data protection.** Clocks have started that nobody in IT can hear.
- **Communication.** Employees, customers, press. One text, one voice.
- **Business.** What must work on Monday? Wages? Deliveries?
- **From outside:** specialists for forensics, insurance, police. Their telephone numbers belong on paper, and the contract must have been signed *before*. On Saturday morning nobody negotiates well.

And a list of everything that has been changed since 05:40. "I just quickly closed a port" is a line on this list.

## Hour 6 to 24: how did they get in, and since when?

This is the question on which the whole recovery depends:

```mermaid
flowchart LR
  A[Day 0<br/>way in] --> B[Day 3<br/>first admin account] --> C[Day 21<br/>domain] --> D[Day 34<br/>data copied out] --> E[Day 41<br/>encryption]
  B -.->|clean backup<br/>must be older| X[(Backup<br/>of day -1)]
```

What you noticed is day 41. The backup from day 40 contains the attacker, neatly secured with a checksum. So the team looks *backwards*: new accounts, unusual sign-ins at night, new scheduled tasks, large transfers to the outside, a deleted event log. That's why logs must be on a **separate** system and be kept long enough ([[splunk-in-practice]]). If they're kept for 30 days, day 0 is invisible.

Also ask: was data **stolen**? Most groups copy it first and then encrypt. Then a perfect restore solves only half of the problem.

## Hour 24 to 48: whom do we have to tell?

The laws don't wait until you know everything. As a rough picture (details and countries in [[nis2-dora-compliance]]):

| Rule | First message | To |
|---|---|---|
| **NIS2** | Early warning within **24 hours**, then a report within 72 | National authority |
| **GDPR**, if personal data is at risk | Within **72 hours** | Data protection authority |
| **DORA**, for the finance sector | Hours after classification | Financial supervision |
| Contracts | What is written there | Customers, partners |

The clock begins when you *become aware* of it, not when you've understood it. So prepare a first message with three gaps: *what has happened, what is affected, what we're doing.* And say honestly what you don't know. A first number that has to be corrected upwards three times costs more trust than "we're still investigating".

## And the recovery?

It starts later than everybody wants, and it has its own chapter ([[dr-patterns-ransomware]]). The short version:

1. **A clean room.** A separate network in which nothing old can reach anything new.
2. **Identity first.** The directory, with all keys changed, including `krbtgt` twice ([[ad-operations-security]]). Without it, you're restoring into the attacker's house.
3. **Data yes, systems no.** Build servers new from templates, and bring back only the data, scanned.
4. **In the order of the business**, and not of the server names.
5. **Watch closely for weeks.** They know the way, and like to come back.

Pay the ransom? That's a decision for the management, with lawyers, because it may even be forbidden. For orientation: in Verizon's study, [69% of the victims didn't pay](https://www.helpnetsecurity.com/2026/05/20/verizon-2026-dbir-findings). A key that you buy decrypts slowly and not completely, and a promise to delete stolen data is the promise of a thief.

## The two-hour exercise

You don't need an attack to find out what's missing. Eight people, one table, no computers, somebody reads aloud:

> *05:40. Files are renamed. **What do you do?** (10 minutes)*
> *06:10. E-mail and chat are down too. **How do you reach each other?***
> *07:00. The director wants to know if we can deliver on Monday. **Who answers?***
> *09:00. A journalist calls. **Who picks up?***
> *11:00. The last clean backup is 12 days old. **Who tells finance?***

The typical results are always the same: the telephone list is on the shared drive. The contract for outside help was never signed. Nobody knows who may decide to disconnect the whole company from the internet *at the weekend*. Each of these can be repaired with a sheet of paper.

NIST rewrote its guide on the subject in 2025 (SP 800-61, revision 3). Its main idea fits here: [incident response isn't a separate activity](https://www.nist.gov/news-events/news/2025/04/nist-revises-sp-800-61-incident-response-recommendations-and-considerations) that begins with an alarm, but part of all six areas of security work, and the largest part is preparation.

## Seven interview questions

**1. You discover ransomware on a file server. First step?**
"Separate it from the network, don't switch it off, and secure the backup system. In parallel I call the person who leads incidents. I don't delete and I don't restore before we know how they came in."

**2. Security wants to patch at once, operations refuses because of month-end.**
"I ask two things: is the weakness being exploited already, and can the system be reached? If both are true, it's patched, month-end or not, and I inform the finance director myself. Otherwise we look for a protection until Monday, such as closing the port or switching off the function, and write down the date."

**3. What is zero trust, without buzzwords?**
"Being in the building doesn't give you a key to every room. Each door asks who you are, whether your device is healthy, and whether you need this room now. I'd start with the administrators' doors, because there are few of them and they lead everywhere." ([[zero-trust-security]])

**4. How do you know that the backup would survive an attack?**
"I assume that the attacker has our administrator's password, and try what they could delete. Then I look for the copy that remains. If there's none, that's the project for this quarter. And I restore from this copy once a year, in a separate network." ([[netbackup-operations]])

**5. A developer has published a password on GitHub.**
"First change the password, then everything else. Deleting it there doesn't help, because machines find such things in minutes. Then look at whether it was used. I thank the person if they reported it themselves. And then the question to us: why could a password be in the code at all?"

**6. How much security is enough?**
"I can't say that alone. I show what could happen, how likely it seems and what a protection costs, and the owner of the business decides. My duty is that nobody can say later they hadn't known. The basics aren't negotiable, though: strong sign-in, patches, a backup that can't be deleted." ([[risk-management]])

**7. You have a Certified Ethical Hacker certificate. What did you learn from it?**
"To look at my own systems from outside. An administrator sees the 200 things that work. An attacker looks for the one that was forgotten. I took the exam in 2018, and I'm not a penetration tester. But I ask better questions in a design since then."

::: gap Interview the copy of me
- ✏️ Do I have the telephone numbers for the first hour on paper? Where?
- ✏️ Have I been through a security incident? What can I tell about it without harming anybody?
- ✏️ Question 7: is this really what I took from the course?
- ✏️ Who may disconnect our company from the internet at the weekend?
:::

::: remember Cut, keep, call, count back
**Cut** the connection. **Keep** the evidence and the power on. **Call** the people on the paper list. **Count back** to the day they came in, before you restore anything.
:::

```flashcards
Infected server: switch off or disconnect? | Disconnect. Switching off destroys the traces in memory. Exception: it's encrypting and can't be separated.
Which system do you protect first? | The backup system.
Why is yesterday's backup dangerous? | The attacker has often been inside for weeks, so it contains them.
Why not talk about it by e-mail? | The attacker may be reading it.
First NIS2 message: within how many hours? | 24, then a report within 72.
GDPR notification to the authority? | Within 72 hours of becoming aware, if personal data is at risk.
What is restored first after an attack on the whole company? | Identity, in a separate clean network.
Cheapest preparation? | A two-hour exercise at a table, and a paper list with telephone numbers.
```

## References

- NIST (April 2025), *SP 800-61 Rev. 3, Incident Response Recommendations*: [nist.gov](https://www.nist.gov/news-events/news/2025/04/nist-revises-sp-800-61-incident-response-recommendations-and-considerations)
- CISA, *#StopRansomware Guide*: [cisa.gov](https://www.cisa.gov/stopransomware/ransomware-guide)
- Help Net Security (May 2026), *Verizon 2026 DBIR findings*: [helpnetsecurity.com](https://www.helpnetsecurity.com/2026/05/20/verizon-2026-dbir-findings)
- Regulation (EU) 2016/679 (GDPR), Article 33: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
