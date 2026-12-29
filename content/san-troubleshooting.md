---
title: SAN deep dive: finding the fault in a storage network
group: infra
summary: The database is slow, is it the SAN? An order for answering, port counters in plain words, a bad cable that shows up three switches away, a slow server that punishes the innocent, planning the links between switches, and seven interview questions.
order: 15.1
tags: san, fibre channel, troubleshooting, porterrshow, crc, crc_g_eof, enc out, slow drain, c3 discards, sfp, isl, oversubscription, latency, brocade, cisco mds, zoning change, interview questions, storage network
links: san-fibre-channel, aci-in-practice, storage-fundamentals, netapp-operations, linux-boot-storage, vsphere-design-operations, project-erp-migration, itil-incident-problem-change, alerting-on-call, storage-in-practice
---

*A deep dive that continues [[san-fibre-channel|SAN and Fibre Channel fabrics]]. Its sister page is about [[aci-in-practice|the data network]].*

As in the [[san-fibre-channel|overview]], this is general practice: my CV doesn't say which protocol each of my platforms used. The cases are invented. The meaning of the counters comes from the documentation of the manufacturers.

## 1. "Is it the SAN?"

Usually it isn't. But you have to be able to prove it, in ten minutes. A disk access passes through stations, and each one can measure:

```mermaid
flowchart LR
  D[Database<br/>12 ms] --> O[System<br/>11.8 ms] --> H[Port of<br/>the server] --> S[Switch] --> A[Storage<br/>0.6 ms]
```

The database says that a read takes 12 ms. The storage says it answers in 0.6 ms. **Both are right.** So 11 ms are lost *between* them, and there are only three places for that: the queue in the server, the path, or the port of the storage. If both had said 12, you'd be looking at the storage. If the system had said 0.7, at the database.

Always begin with this pair of numbers. It saves you the meeting in which three teams show each other green dashboards.

Then ask three questions:

1. **One server or many?** One: its card, cable, driver, queue. Many: what do they *share*, the same storage port, the same switch, the same link?
2. **One fabric or both?** If only fabric A is affected, switch the paths over there off for a test. If it becomes fast, you've found the half in which to search, and the users are happy already.
3. **Since when?** And what was changed at that time?

How to measure a disk by itself, before anybody argues about the path to it, is shown with a real test run in [[storage-in-practice]].

## 2. Counters in plain words

On a Brocade switch, `porterrshow` prints a table that puts many people off. Four columns are enough to begin with, following [Dell's](https://www.dell.com/support/kbdoc/329161) and [NetApp's](https://kb.netapp.com/on-prem/Switches/Brocade-KBs/What_is_the_information_given_from_a_portErrShow_output_on_a_Brocade_switch) explanations:

| Column | In plain words | Suspect |
|---|---|---|
| **crc g_eof** | "This packet broke *here*, on this link" | Cable, optical module (SFP) or the port of this device |
| **crc err** without g_eof | "It was already broken when it arrived" | Keep looking, further up |
| **enc out** | Noise between the packets | Often a dirty or bent cable |
| **disc c3** (timeout) | "I couldn't get rid of it, so I threw it away" | A congestion: somebody isn't accepting |

Two rules prevent wrong conclusions:

- **A number without a time is worthless.** 40,000 errors may be from the installation three years ago. Reset with `statsclear`, wait four to six hours, read again. What counts is whether it's *rising*.
- **Every restart leaves traces.** A few errors when a server boots are normal.

On faster links (from 16 Gbit/s) the encoding is a different one. There, the counter for **PCS** errors plays this role.

## 3. The bad cable is somewhere else

*Three servers report broken packets. All three are attached to switch 3. Somebody has already ordered three new cables.*

Many switches begin to pass a packet on before they've read its end. Only at the end can you see that it's damaged, and by then it has left. So a broken packet **travels through the whole fabric** and is counted at each port. [IBM's instructions](https://www.ibm.com/support/pages/troubleshooting-crc-errors-san) therefore follow the trail backwards:

```text
Switch 3, ports of the servers    crc err rising, g_eof 0    → only victims
Switch 3, link to switch 1        crc err rising, g_eof 0    → victim as well
Switch 1, link to switch 3        clean
Switch 1, port of storage 2       crc err rising, g_eof RISING  → here it is
```

One cable at the storage, and not three at the servers. (Cisco's MDS switches check the packet completely before passing it on. There, the port that reports the error is the right one.)

Then exchange **one** part, reset the counters, wait. Cable first, then the module, then the port. And don't forget the patch panel in between: "we've changed the cable" often only means one of three pieces. Before that, *clean* it. A speck of dust that can't be seen is enough for light.

## 4. The slow one punishes the innocent

Fibre Channel doesn't throw anything away. Whoever doesn't collect their packets makes the others wait. The [[san-fibre-channel|overview]] explains why. What does it look like in reality?

*Every day at 14:00, eleven servers become slow. The storage is bored. No broken packets anywhere.*

- The ports show **discards** and time without credits.
- The eleven have one thing in common: the link between two switches.
- Behind this link there's a twelfth server that *nobody* has reported. At 14:00 it starts a copy job, with an old 8 Gbit/s card, and requests more than it can take in.

It isn't complaining. It's just working slowly, as always. **In a congestion, look for the one who's silent.**

What helps, from quick to thorough: move the job. Limit the server (fewer requests at a time, or a limit on the storage). Let the switch move it to the slow lane, which modern ones can do by themselves. Give it a new card. And the lasting measure: don't let any server be more than two generations slower than the storage.

## 5. How thick must the link between two switches be?

```text
20 servers with 16 Gbit/s each at switch 1       = 320 Gbit/s possible
Storage at switch 2
Links between them: 2 × 32 Gbit/s                =  64 Gbit/s
Ratio                                               5 : 1
```

5:1 sounds bad and is usually fine, because servers seldom all want everything at once. But:

- **If one of the two fails**, it's 10:1. Calculate with *that* case.
- Measure the backup window. That's when they *do* all want everything.
- Attach whatever talks a lot to the **same** switch: the database and its storage. The best link between switches is the one that isn't needed.
- Two links are only better than one if they're grouped into a *trunk*. Otherwise one may be full while the other sleeps.

And watch the use over months. A link at 70% in the evening will be the reason for a very long night in a year ([[capacity-forecast-practice]]).

## 6. The change that took everything with it

The most expensive SAN faults aren't cables. They're **configurations**: somebody saves an old zone set on fabric A, and in the same second forty servers lose half of their paths. If they then do the same on fabric B "so that both are equal", it's dark.

1. **One fabric today, the other tomorrow.** Never on the same evening, no matter how harmless.
2. Before activating, look at the *difference*: "2 zones added, 0 removed". If it says "38 removed", you have the wrong file.
3. Afterwards count paths on **three servers**, not just on the one it was about.
4. And before touching the second fabric: count paths on *all* of them. Whoever was already hanging by one thread will fall now.

## Seven interview questions

**1. The database team says that the storage is slow.**
"I compare two numbers for the same minute: the response time as seen by the server and by the storage. If they agree, it's the storage. If there's a gap, it's the path or the server's queue. That takes ten minutes and replaces a long discussion."

**2. What is the difference between crc err and crc g_eof?**
"Both count damaged packets. With g_eof the damage happened on exactly this link. Without it, the packet arrived broken and I must search in the direction it came from."

**3. What is slow drain, and how do you find the culprit?**
"A device that accepts too slowly and thus blocks others. I look for ports with time without credits or timeouts when sending, and follow them to the device at the end. It's often the one nobody complains about."

**4. Why two fabrics, if one with double switches is cheaper?**
"Because one fabric shares its configuration. Double hardware protects against a broken device, but not against a wrong command. And that's the more frequent case."

**5. Would you still build Fibre Channel today?**
"For a large estate with critical databases and people who know it: yes. For something new and small I'd look at storage over Ethernet, with NVMe over TCP, on separate ports. What decides is who's going to run it at night, more than the speed."

**6. How do you replace a switch during operation?**
"First prove that every server has working paths over the other fabric, *all* of them. Then switch the ports off one by one and not all at once, exchange, restore the configuration, compare, switch on again. Then count paths, and wait at least one day before the other fabric."

**7. What do you monitor in a SAN?**
"The *increase* of errors for each port and not the total, time without credits, the use of the links between switches, the light level of the optical modules, and once a day the number of paths for each server. The last one finds the faults nobody has noticed yet."

::: gap Interview the copy of me
- ✏️ Which protocol did my platforms use: Fibre Channel, iSCSI, NFS?
- ✏️ Was there an incident of the kind "it's the SAN", and what was it in the end?
- ✏️ Who was responsible for zones, and how was a change checked?
:::

::: remember Two numbers, where it broke, who is silent
Compare **two numbers**. Look for the place **where it broke** and not where it's counted. In a congestion, look for the one who's **silent**.
:::

```flashcards
Database 12 ms, storage 0.6 ms: where do you look? | Between them: the server's queue, the path or the storage port.
What does crc g_eof mean? | The packet was damaged on exactly this link.
And crc err without g_eof? | It arrived already damaged. Search upstream.
What do you do before reading error counters? | Reset them and wait a few hours. Only the increase counts.
Why do broken packets appear on several Brocade switches? | They pass packets on before having read the end.
Who is often the culprit in a congestion? | A slow device that nobody has complained about.
20 servers × 16G over 2 × 32G links: ratio, and if one fails? | 5:1, then 10:1.
Why never change both fabrics on the same evening? | A mistake would take away all paths instead of half.
```

## References

- Dell, *Connectrix B-Series: how to interpret the Brocade porterrshow output*: [dell.com](https://www.dell.com/support/kbdoc/329161)
- NetApp, *What is the information given from a portErrShow output on a Brocade switch*: [kb.netapp.com](https://kb.netapp.com/on-prem/Switches/Brocade-KBs/What_is_the_information_given_from_a_portErrShow_output_on_a_Brocade_switch)
- IBM, *Troubleshooting CRC errors on a SAN*: [ibm.com](https://www.ibm.com/support/pages/troubleshooting-crc-errors-san)
- Broadcom, *SAN Design and Best Practices Guide*: [docs.broadcom.com](https://docs.broadcom.com/doc/53-1004781)
