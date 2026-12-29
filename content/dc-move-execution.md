---
title: Data-center move 2: the weekend, and closing the old room
group: practice
summary: Carrying machines that haven't been switched off for seven years, a room with one voice, what to check in which order, erasing disks by the current rules, the long tail that keeps an empty room expensive, and seven interview questions.
order: 6.2
tags: data center migration, physical relocation, cutover weekend, command centre, disk failure, spare parts, labelling, hypercare, decommissioning, media sanitization, nist 800-88, certificate, insurance, chain of custody, interview questions
links: data-center-migration-playbook, dc-move-planning, project-erp-migration, sap-cutover-runbook, dr-test-playbook, sre-failing-safely, blade-design-operations, storage-fundamentals, pm-difficult-situations, itil-incident-problem-change, service-owner-year
---

*Part 2 of the [[data-center-migration-playbook|migration chapter]]. Previous: [[dc-move-planning|the plan behind the plan]].*

Most systems move as copies, and the old one stays where it is as a way back. A few must really be carried. This page is about those 24 machines, about the night itself, and about the end that everybody forgets. It's typical practice with invented numbers, and not our own runbook.

## 1. Old machines don't like being switched off

A disk that has turned for seven years may not start again. Nobody knows before. Assume that half a percent fail:

```text
480 old disks × 0.5%                    = 2.4 failures expected
Chance of at least one  1 − 0.995⁴⁸⁰    = 91%
```

So it isn't a risk but an appointment. Prepare for it:

- **Two complete, tested backups** before the move, one of them in another building. The machine on the truck *isn't* a copy.
- **A trial two weeks before:** switch it off and on at the old place, on a quiet evening. Whatever is going to fail should do so there, where the spare part is.
- **Spare disks, power supplies and cables** on the truck. A second person of the same trade in the new building.
- Two failures in the *same* group are the real danger. That's why the backup must be younger than the last invoice ([[storage-fundamentals]]).
- Ask the manufacturer *beforehand* whether the support contract survives if you carry it yourselves. And ask the insurer who pays if the truck brakes.

## 2. Labels are stronger than memory

Everyone remembers where the cable was. Until 3 a.m.

| Label | Example |
|---|---|
| Device, both ends of the journey | `ERP-DB-01  old R07/U12 → new R03/U20` |
| **Every** cable, at both ends | `R03/U20 port 3 → R02/SW1 port 14` |
| Colour of the day | Green goes on truck 1, red stays, yellow is disposed of |

Take photographs of the front and the back of each rack before anything is pulled out. And lay the cables in the new racks a week before, measured and labelled. Then the night consists of carrying, plugging in and checking, and not of searching.

## 3. The night

```mermaid
flowchart LR
  A[Fri 18:00<br/>last backup<br/>checked] --> B[20:00<br/>switch off<br/>in order] --> C[22:00<br/>carry] --> D[Sat 02:00<br/>install,<br/>network] --> E[06:00<br/>switch on<br/>in reverse] --> F[10:00<br/>technical<br/>checks] --> G[14:00<br/>users test] --> H{16:00<br/>decision}
```

**Off in one order, on in the reverse.** Off: users, applications, databases, storage, network. On: network, storage, databases, applications, users. It sounds childish. Anyone who has once started a database before its storage never forgets it.

**One room, one voice.** There's a command centre with one person who gives the word. Nobody begins a step because they *think* the previous one is finished. The status is reported every hour, even if it says "nothing new" ([[sre-failing-safely]]).

**Two shifts.** Whoever has been carrying since Friday evening doesn't decide on Saturday at 16:00. The second shift was *asleep* before, at a hotel and not at home with children.

**Food, water, warm jackets.** A data centre has 20 degrees and wind. It's a line in the plan with a name beside it.

### Check from the bottom to the top

| Level | Question | Not enough |
|---|---|---|
| Power | Both feeds, both supplies? | "The light is on" |
| Hardware | Error lamps, number of disks as before? | |
| Network | Each path, also with one pulled out? | "Ping works" |
| Storage | All paths, copy to the second site running? | |
| System | Time correct? Everything started by itself? | |
| Application | A real transaction, written *and read again* | "The login page appears" |
| Around it | Backup ran, monitoring is **green for the right reason** | "No alerts" (it's looking at the old address) |

The last line has fooled many. Silence on the first evening often means that the monitoring is still standing in the old, empty room.

## 4. The way back is a truck as well

With a copied system, going back takes minutes. With a carried one it takes as long as the way there. If you come to a decision at 16:00 and need eight hours to return, everything is running in the old place at midnight at the earliest. So the last honest decision for carried machines is **early**, and often it's made before the truck leaves: *is everything ready over there?* A checklist, twenty lines, signed by both buildings. If one line is missing, nothing gets loaded.

Better still: don't carry anything critical. Rent or buy a second machine, copy, switch over, and carry the old one later, empty and without fear.

## 5. Monday, and the two weeks after

On Monday at 07:00 sit where the users are, and not in the cellar. Expect three kinds of calls: things that are really broken, things that were broken before and are now "because of the move", and "it's slower". The third can be measured, if you noted the times *before* the move.

Keep a daily list, visible to everybody, with three columns: open, solved, *wasn't us*. After two weeks, or after the first month-end, close the special phase officially. Otherwise it never ends.

## 6. The old room must die

The team is tired, there's cake, and in the old room 40 machines are still humming. **This is where the profit of a move is easily lost.** An empty room with three servers costs almost as much as a full one.

Name one person who has only this task, for eight weeks:

- Every remaining device has a name, a decision and a date
- Contracts: maintenance, lines, licences, cleaning, insurance, access cards
- Firewall rules, names and accounts that lead into the old room
- Keys, plans, batteries (hazardous waste!), cooling liquid
- Return of the room with a signed record. In which state does the landlord want it?
- The **last invoice** has been seen

### Erasing disks: what's right today

Data must really be gone, and you must be able to prove it. The standard reference, NIST SP 800-88, was revised in September 2025 ([questions and answers](https://csrc.nist.gov/files/pubs/sp/800/88/r2/final/docs/sp800-88r2-faq.pdf)):

| Level | Means | For example |
|---|---|---|
| **Clear** | Overwritten with normal commands | Reuse in your own house |
| **Purge** | Not recoverable even in a laboratory | Throw away the encryption key, or the device's own erase command |
| **Destroy** | The medium itself is gone | Melting, incineration |

Three habits are out of date: overwriting **seven times** (once is generally enough, and it wears out flash), **demagnetising** SSDs (they aren't magnetic), and the belief that a **shredder** is always the safest. For modern media, the fragments can still be large enough to hold data. For high demands, today's guidance prefers melting or burning.

The easiest way begins years earlier: **encrypt all disks from the first day**. Then at the end you only have to destroy the key, verifiably.

And keep the list: serial number, method, date, who, witness. Count at the end: 480 disks came in, 480 are on the list. If it's 479, you don't have a party. You have a possible data breach ([[security-incident-48-hours]]).

## Seven interview questions

**1. How do you move a data centre without stopping the business?**
"I don't move the data centre. I move applications, in small groups, and most of them as copies. So the interruption is as long as the switchover and not as long as the transport. For what I can't copy, I need a window, a way back, and somebody from the business who has agreed to both."

**2. What was the largest migration you've been responsible for?**
"ERP and non-ERP systems to a new data centre, $13.6 million, with around 300 engineers and more than 2,000 users in the go-live, and minimal downtime. We delivered the recovery site first." *(Then one difficulty, and what you'd do differently.)* ([[project-erp-migration]])

**3. At 15:00 on Saturday one of twelve systems isn't running. Go back or go on?**
"That was decided beforehand: which systems are conditions, and which aren't. If it's one of the conditions and there's no solution by the agreed time, we go back, and I don't discuss it at that moment. If it isn't, we go on, the owner is informed, and a team works on it."

**4. How do you find dependencies that nobody knows?**
"I look at the network traffic over at least one month-end, compare it with what the owners say, and talk about the differences. And I take a harmless wave first, because it shows how good my list really is."

**5. The project is late and the lease ends in eight weeks.**
"I calculate what an extension costs, today, and not in week seven. Then I sort again: what can be switched off, what can go to a rented room for a few months? What I don't do is to put two waves into one weekend. The cost of the lease is known. The cost of a failed weekend isn't."

**6. How do you keep 100 people coordinated during the night?**
"One runbook with times, one channel for decisions, one person who gives the word. Everybody knows three things: my step, what I'm waiting for, whom I tell. And there's a table with food where people really talk to each other."

**7. When is a migration finished?**
"When the old room is empty, the disks are provably erased and the last invoice has been paid. Not at the go-live. That's when the money begins to come back."

::: gap Interview the copy of me
- ✏️ Which machines did we really carry, and did all of them start again?
- ✏️ What did the monitoring show on the first evening?
- ✏️ What happened to the old room, and when did the last invoice come?
- ✏️ Question 2: which difficulty do I tell, and what would I do differently?
:::

::: remember Copy, label, reverse, empty
**Copy** whatever you can. **Label** everything else. Start in **reverse** order. And you're finished when the old room is **empty**.
:::

```flashcards
480 old disks, 0.5% fail at restart: chance of at least one failure? | About 91%.
When do you find out which old machine won't start? | Two weeks before, in a trial at the old place.
Order for switching off? | Users, applications, databases, storage, network. On again in reverse.
Why may "no alerts" on the first evening be a bad sign? | The monitoring may still be looking at the old room.
Clear, purge, destroy: which one resists a laboratory without breaking the device? | Purge.
Is seven-fold overwriting still necessary? | No. One pass is generally enough for clear.
Easiest preparation for erasing disks? | Encrypt them from the first day, then destroy the key.
When is the move finished? | When the old room is empty, the disks are provably erased and the last invoice is paid.
```

## References

- NIST (September 2025), *SP 800-88 Rev. 2, Guidelines for Media Sanitization*: [nvlpubs.nist.gov](https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-88r2.pdf) and its [questions and answers](https://csrc.nist.gov/files/pubs/sp/800/88/r2/final/docs/sp800-88r2-faq.pdf)
- Red Hat, *How to shut down a data center*: [redhat.com](https://www.redhat.com/en/blog/how-shutdown-datacenter)
- Limoncelli, T., Hogan, C., Chalup, S. (2016). *The Practice of System and Network Administration*, 3rd ed. Addison-Wesley. ISBN 9780321919168.
