---
title: Windows deep dive 4: 120 Windows servers through one year
group: infra
summary: Patch Tuesday in three rings, an update without a restart, Secure Boot certificates that expired in 2026, the end of Windows Server 2016, service accounts nobody dares to touch, finding out why a server restarted, and seven interview questions.
order: 8.4
tags: windows server, patching, patch tuesday, hotpatch, azure arc, secure boot, windows server 2016, end of support, gmsa, service accounts, event log, upgrade, esu, interview questions
links: windows-server-ad, ad-internals, ad-operations-security, windows-clustering-hybrid-identity, automation-self-service, sql-server-internals, exchange-operations, problem-change-practice, service-owner-year, vsphere-design-operations, risk-in-numbers
---

*Part 4 of the [[windows-server-ad|Windows chapter]]. Previous: [[windows-clustering-hybrid-identity|clustering and hybrid identity]]. Next: [[exchange-operations|running Exchange]].*

Windows Server was part of the platforms I built and ran. This page describes a typical year with an invented estate of **120 servers**. The dates come from Microsoft's publications, as of December 2026.

## 1. The second Tuesday

On the second Tuesday of each month, Microsoft publishes its security updates. From this moment there's a race: attackers compare the old and the new file and see where the hole was. So "we'll patch next quarter" isn't caution. But "everything tonight" isn't either.

Three rings are the compromise:

| Ring | When | Which servers | What it finds |
|---|---|---|---|
| **1** | Day 1 to 2 | 6: one of each kind, none critical | Updates that don't start |
| **2** | Day 5 | 30: test systems and the *second* node of each pair | Problems with applications |
| **3** | Day 9 to 12 | 84: the rest | |

If a hole is already being used by attackers, the calendar shrinks: ring 1 in the morning, ring 2 in the evening, ring 3 the next night. Agree on this **beforehand**, with one sentence that the business has signed: "For actively exploited holes, we may restart servers within 48 hours, including during the week."

**A small number that says a lot:** the share of servers that had all updates on day 14. Not on average. Look at the *list of the missing ones*. It's always the same eight, and each has a story: "only Mr X may restart it".

### The restart is the work

Installing takes minutes. What costs time is the restart, and the sequence around it. For a pair behind a load balancer: take one out, patch it, **check the application and not only Windows**, put it back, then the other ([[automation-self-service]]).

Three classics after a restart:

- A service starts before the network or the database is ready, and gives up. "Delayed start" or a restart rule for the service helps.
- Somebody had started a program by hand, in their own session, two years ago. After the restart it's gone. That program needs to become a service.
- The server is up, but it restarted *before* the database server it depends on. Write down the order.

### Fewer restarts with hotpatching

With Windows Server 2025, updates can be put into the running system. A restart is then only needed in the *baseline* months of **January, April, July and October**, so four times instead of twelve. For servers outside Azure this needs a connection to Azure Arc. Microsoft announced a price of [US$1.50 per core and month](https://www.microsoft.com/en-us/windows-server/blog/2025/04/24/tired-of-all-the-restarts-get-hotpatching-for-windows-server/) in 2025. In May 2026 it wrote about simplified access, so ask for the current terms.

```text
Server with 16 cores:   16 × 1.50 × 12   =  US$288 a year
saves 8 restarts        →  US$36 for each restart avoided
```

Whether that's cheap depends on the restart. For a server behind a load balancer it's money for nothing. For the one server that needs three people and a Sunday each time, it's a bargain. The company's own applications still have to be restarted for *their* updates.

## 2. The certificates nobody had on the list

*Secure Boot* checks when a server starts whether the start program is genuine. The certificates for this are in the server's firmware. They date from 2011, and [expired from June 2026](https://techcommunity.microsoft.com/t5/windows-server-news-and-best/windows-server-secure-boot-playbook-for-certificates-expiring-in/ba-p/4495789).

The servers continue to start. But without the new certificates from 2023 they can no longer receive protection for this early phase of the start. And unlike ordinary PCs, **Windows Server doesn't get the new ones by itself**. Somebody has to trigger it. Check each server:

```powershell
Confirm-SecureBootUEFI                       # True: Secure Boot is on
Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\SecureBoot\Servicing' |
  Select-Object UEFICA2023Status, UEFICA2023Error      # the goal is "updated"
```

The order matters: **first the manufacturer's firmware, then the certificates**, a few servers at the beginning. The system log tells you how it went: event **1808** means done, **1801** not applied yet, **1800** a restart is missing. For virtual machines it's the version of the virtual hardware that counts, so include the virtualisation team.

It's a good example of a kind of work that no monitoring announces. The date was known for years. It wasn't in anyone's calendar, because it didn't belong to anyone.

## 3. Two weeks left for Windows Server 2016

Extended support for Windows Server 2016 [ends on 12 January 2027](https://www.microsoft.com/en-us/windows-server/blog/2026/02/25/planning-ahead-for-windows-server-2016-end-of-support/). In our estate, 34 of 120 servers still run it. Not every one needs the same answer:

```mermaid
flowchart TB
  A{Is the server<br/>still needed?} -->|no| X[Switch off]
  A -->|yes| B{Does the application run<br/>on Windows 2022 or 2025?}
  B -->|yes| C{Is it easy to<br/>install again?}
  C -->|yes| D[New server,<br/>move, delete the old]
  C -->|no| E[Upgrade in place,<br/>with a snapshot]
  B -->|no| F[Paid updates, isolate,<br/>end date with a signature]
```

In the example: 34 servers → 7 are switched off, 15 get a new machine, 8 are upgraded in place, 4 receive paid updates (*Extended Security Updates*, through Azure Arc). Those four are the actual result of the exercise: **the list of applications that hold the company back.**

**New or in place?** A new server is cleaner and leaves the old one as a way back. An upgrade in place is quicker and keeps everything, including ten years of rubbish. For domain controllers the answer is always: new, because it's easy and clean ([[ad-operations-security]]). For a cluster, node by node.

A new server with the **same name and address** saves changes in 40 configurations. It does mean that both can't be online at the same time, so practise the exchange once.

## 4. Service accounts nobody dares to touch

In the directory there's an account `svc_app`. Its password is from 2017, never expires, and is known to at least four former colleagues. It's an administrator on 23 servers, "to be on the safe side". Attackers look for exactly this.

The way out of it, step by step:

1. **Find where it's used.** On the domain controllers, the successful logons (event 4624) show from which computers the account signs in. Collect them for a full month, because of the month end.
2. **Give each application its own account.** One account for ten applications can never be changed.
3. **Remove rights.** Start with "administrator", and see what really fails.
4. **Use managed accounts** (*gMSA*). Windows changes their password by itself, every 30 days by default, and no human knows it:

```powershell
New-ADServiceAccount -Name gmsa-invoice -DNSHostName gmsa-invoice.corp.example `
  -PrincipalsAllowedToRetrieveManagedPassword "APP-Invoice-Servers" `
  -KerberosEncryptionType AES256
Install-ADServiceAccount gmsa-invoice        # on the server
Test-ADServiceAccount gmsa-invoice           # True
```

Not every application can work with it. For the others, the rule is: a long random password in the vault, changed once a year, on a date in the calendar. The first change is frightening. The second is routine.

## 5. "Why did the server restart?"

The question comes on Monday morning. The answer is in the system log, if you know four numbers:

| Event | Meaning |
|---|---|
| **1074** | Somebody or something requested the restart. The name and reason are there |
| **6008** | The last shutdown was unexpected |
| **41** (Kernel-Power) | Started without being shut down cleanly. Power, crash, or a hard reset |
| **1001** (BugCheck) | Blue screen, with an error code. There's a memory image |

```powershell
Get-WinEvent -FilterHashtable @{LogName='System'; Id=1074,6008,41,1001} -MaxEvents 20 |
  Select-Object TimeCreated, Id, ProviderName, Message | Format-List
```

An example of how to read it: only 41 and 6008, no 1074, no blue screen, and *five other virtual machines* with the same minute. Then it wasn't Windows. It was the host underneath. **Look for the same minute on the neighbours** before you examine a server for hours.

### Slow, but nothing is at 100%

Four figures in this order usually lead to the cause:

- **Memory:** *committed* close to the limit. Then the server writes to disk what doesn't fit, and everything becomes slow.
- **Disk:** average time per access. Under 5 ms is fine, over 20 ms is felt everywhere.
- **Processor:** queue length, and in a virtual machine also CPU Ready on the host ([[vdi-daily-operation]]).
- **Network:** retransmitted packets.

And the first question, before every figure: **since when?** Then compare this Tuesday with last Tuesday.

## 6. The year on one page

| Month | What |
|---|---|
| **Monthly** | Updates in three rings. List of the missing ones on day 14 |
| January, April, July, October | Restart of *all* servers, including the ones with hotpatching |
| February | Service accounts: who used them, who has too many rights? |
| May | Practise: restore one server completely from backup, with a clock |
| June | Certificates and licences: what expires in the next 12 months? |
| September | Which versions lose support in the next two years? **In time for the budget** |
| November | Freeze before the year end. Only security |
| December | Clean up: servers without a logon, old snapshots, forgotten rules |

::: remember Rings, restart, reason, retirement
Updates go in **rings**. The real work is the **restart**. For each surprise, find the **reason** in the log. And each version needs a date of **retirement** before you install it.
:::

## 7. Interview questions

**"How do you organise patching?"**
"In three rings within about twelve days, with an agreed fast lane for holes that are already being used. After each restart I check the application and not only the server. On day 14 I look at the servers that are missing."

**"A server can't be restarted because the application is too important."**
"Then it's too important to run on one server. Until there's a second one, we agree on a fixed window each month. A server that nobody dares to restart will one day restart by itself."

**"How do you handle Windows Server 2016 now?"**
"Sort: what can go, what gets a new server, what is upgraded in place, and what needs paid updates. The last group gets isolation, an end date and a signature from the business."

**"In-place upgrade or new installation?"**
"New, if the application can be installed again easily, because then the old server is my way back. In place if the installation is no longer documented, with a snapshot and a test on a copy."

**"How do you deal with old service accounts?"**
"First observe where they're used, over a month end. Then one account per application, fewer rights, and managed accounts where possible. I change passwords on a planned date and not after an incident."

**"A server restarted at night. How do you find the reason?"**
"With events 1074, 6008, 41 and 1001. And I check whether neighbours restarted in the same minute. Then it's the host, the power or the storage."

**"What is worth automating first?"**
"The updates with their checks before and after, and the monthly renewal of the server template. Both happen every month, and both are dangerous when they're forgotten."

::: gap Interview the copy of me
- ✏️ How many Windows servers were there, and how did we patch them?
- ✏️ Which server could we never restart, and why?
- ✏️ Which service account caused trouble when its password changed?
- ✏️ What was the strangest reason for a restart?
:::

```flashcards
When does Microsoft publish its monthly security updates? | On the second Tuesday of the month.
Which figure shows the state of patching best? | The list of servers without all updates on day 14.
In which months does hotpatching still need a restart? | January, April, July and October.
Do Windows Servers receive the new Secure Boot certificates by themselves? | No, somebody has to start it, after the firmware update.
When does extended support for Windows Server 2016 end? | 12 January 2027.
What is special about a gMSA? | Windows changes the password itself and no human knows it.
Event 1074 versus 6008? | 1074: a requested restart with a name. 6008: an unexpected shutdown.
First check after an unexplained restart? | Whether neighbouring servers restarted in the same minute.
```

## References

- Microsoft (February 2026), *Planning ahead for Windows Server 2016 end of support*: [microsoft.com](https://www.microsoft.com/en-us/windows-server/blog/2026/02/25/planning-ahead-for-windows-server-2016-end-of-support/)
- Microsoft (April 2025), *Get hotpatching for Windows Server*: [microsoft.com](https://www.microsoft.com/en-us/windows-server/blog/2025/04/24/tired-of-all-the-restarts-get-hotpatching-for-windows-server/)
- Microsoft, *Windows Server Secure Boot playbook for certificates expiring in 2026*: [techcommunity.microsoft.com](https://techcommunity.microsoft.com/t5/windows-server-news-and-best/windows-server-secure-boot-playbook-for-certificates-expiring-in/ba-p/4495789)
- Microsoft, *Troubleshoot Secure Boot certificate updates on Windows Server*: [learn.microsoft.com](https://learn.microsoft.com/en-us/troubleshoot/windows-server/windows-security/troubleshoot-windows-server-secure-boot-certificate-update-issues)
