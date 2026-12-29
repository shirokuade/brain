---
title: Windows deep dive 5: running Exchange, from "my mail is gone" to the last server
group: infra
summary: Following one message from the sender to the mailbox, why a nearly full disk stops the mail, a failed backup that switches off a database four days later, updating a server without anybody noticing, why other companies reject your invoices, the end of Exchange 2016 and 2019, and seven interview questions.
order: 8.5
tags: exchange server, exchange se, dag, back pressure, transport queue, message tracking, log truncation, maintenance mode, spf, dkim, dmarc, hybrid, exchange online, end of support, interview questions
links: windows-server-ad, windows-clustering-hybrid-identity, windows-server-year, ad-internals, netbackup-operations, major-incident-practice, azure-identity-governance, security-incident-48-hours, service-level-negotiation, data-guard-design
---

*Part 5 of the [[windows-server-ad|Windows chapter]]. Previous: [[windows-server-year|120 Windows servers through one year]].*

Microsoft Exchange is one of my Windows skills. This page explains how such a service is typically run on its own servers, and what its future looks like. All cases are invented, and thresholds and commands come from Microsoft's documentation.

Mail is a curious service. Nobody praises it, everybody uses it, and when it's down for twenty minutes, the management board calls. For many people, mail *is* IT.

## 1. "My message didn't arrive"

This is the most frequent question, and it has a clear method: follow the message along its path and find the last place that has seen it.

```mermaid
flowchart LR
  A[Sender] --> B[Filter at<br/>the border]
  B --> C[Exchange<br/>transport]
  C --> D[Queue]
  D --> E[Mailbox]
  E --> F[Folder or rule<br/>of the user]
```

```powershell
# what happened to the message?
Get-TransportService | Get-MessageTrackingLog -Sender anna@partner.example `
  -Recipients budi@corp.example -Start (Get-Date).AddHours(-24) |
  Sort-Object Timestamp | Format-Table Timestamp, EventId, Source, ServerHostname

# is anything waiting?
Get-Queue | Where-Object MessageCount -gt 20 |
  Format-Table Identity, MessageCount, Status, LastError
```

| What the log shows | Meaning | Next step |
|---|---|---|
| Nothing at all | It never reached Exchange | Look in the filter. Or it was never sent |
| `RECEIVE`, but no `DELIVER` | It's waiting or was refused | Queue, with its `LastError` |
| `DELIVER` | It's **in the mailbox** | Rule, junk folder, telephone, or a second person with access |
| `FAIL` | Refused, with a reason | The reason is in the entry |

In more than half of the cases it says `DELIVER`. Then say so kindly, and with the time: "It was placed in your mailbox at 10:42. Let's look for a rule together." It's better than "everything is fine on our side".

## 2. Why a full disk stops the mail

One morning, no mail comes in from outside. Internally, everything seems to work. Exchange hasn't crashed. It's *protecting itself*. The function is called [back pressure](https://learn.microsoft.com/en-us/exchange/mail-flow/back-pressure): if memory or disk space becomes scarce, Exchange first refuses messages from outside, and at the next level also those from its own servers.

| Resource | Begins to refuse from | On a disk of 200 GB that means |
|---|---|---|
| Disk with the queue database | 96% used | Only 8 GB free |
| Disk with the queue's log files | 89% used | **22 GB free** |

The second line surprises people. 22 GB free doesn't look like an emergency, and no ordinary alarm at "95% full" would have reported it. So the alarm must be stricter than the product: at 80%.

You'll find the evidence in the application log, source *MSExchangeTransport*: event **15004** (pressure rising) and **15006** (messages refused because of disk space). The sender's server tries again for some time, usually for days, so nothing is lost yet. Free up space, and the messages arrive.

## 3. Four days after the failed backup

Exchange writes each change first to a log file and then to the database, just like Oracle or SQL Server ([[sql-server-internals]]). The log files are deleted when a **full backup has succeeded**. If the backup fails, they remain.

```text
Volume for log files                   500 GB, 60% used  →  200 GB free
Growth per day                                              42 GB
200 ÷ 42                                                 =  4.8 days
```

The backup fails on Thursday night. On Friday nobody notices, on the weekend nobody's there, and on Tuesday the volume is full. The database switches itself off, for 400 people at once. The incident says "Exchange down". The cause was a backup, five days old.

Two conclusions:

- **The failed backup is the incident**, not the full disk. It needs an alarm on the same night ([[problem-change-practice]]).
- In an emergency: extend the volume, or run a backup. **Never delete log files by hand.** Which of them the database still needs isn't visible from outside, and with a wrong guess the outage becomes a restore.

## 4. Updating a server without anybody noticing

In a [[windows-clustering-hybrid-identity|DAG]], each mailbox database exists several times. So one server can go while the others work. The [documented sequence](https://learn.microsoft.com/en-us/exchange/high-availability/manage-ha/manage-dags) makes sure that no message and no database stays behind:

```powershell
$s = "EX02"
# 1 accept no new messages, let the existing ones flow out
Set-ServerComponentState $s -Component HubTransport -State Draining -Requester Maintenance
Restart-Service MSExchangeTransport
# 2 move databases away, block them from coming back
CD $ExScripts
.\StartDagServerMaintenance.ps1 -ServerName $s -MoveComment Maintenance -PauseClusterNode
# 3 hand over what is still waiting
Redirect-Message -Server $s -Target EX01.corp.example
# 4 now it is out
Set-ServerComponentState $s -Component ServerWideOffline -State Inactive -Requester Maintenance
```

Run it *on the server itself*, then update, restart, and take the steps back in the reverse order with `StopDagServerMaintenance.ps1`.

**The step that's forgotten comes afterwards.** The server is running, all is green, but its databases are still on the neighbour. If the neighbour is patched next, it carries everything. So check before each further server:

```powershell
Get-MailboxDatabaseCopyStatus * |
  Format-Table Name, Status, CopyQueueLength, ReplayQueueLength
```

`CopyQueueLength` is what this copy still has to fetch. Microsoft's checks for moving data regard fewer than 10 as healthy. It's the same rule as with every kind of redundancy: **wait for the copies, not for the lamp** ([[engineered-system-lifecycle]]).

### How many copies?

Microsoft's [recommended architecture](https://learn.microsoft.com/en-us/exchange/plan-and-deploy/deployment-ref/preferred-architecture) has four copies of each database, two in each of two data centres. The fourth one is **seven days behind** on purpose. It's a protection against damage that all others would copy at once. But it isn't a backup, and it isn't meant for restoring a single deleted message. For that, there's the retention of deleted items.

Small companies often have two servers and a witness. That's fine too, as long as everyone knows: during the update, there's only one.

## 5. Why do others reject our invoices?

The finance department reports: customers with Gmail addresses no longer receive invoices. The server is fine. What's missing is the **proof that we are who we say we are**.

| Record in the DNS | Says | Picture |
|---|---|---|
| **SPF** | These servers may send for us | List of authorised couriers |
| **DKIM** | This message is signed and unchanged | Seal on the envelope |
| **DMARC** | If both are missing, do this, and report to us | Instruction to the doorman |

[Google](https://support.google.com/a/answer/14229414) requires SPF, DKIM and DMARC from everyone who sends around 5,000 messages or more a day to private Gmail addresses, and has refused more messages that don't comply since November 2025. The messages from the *whole* main domain are counted together. So the newsletter from marketing and the invoices from finance share **one** reputation. If more than 0.3% of recipients report it as spam, the invoices suffer too.

The work isn't the DNS entry. It's the question: **who sends in our name at all?** The ticket system, the payroll provider, the printer on the third floor, a marketing tool that nobody in IT knows. So go slowly:

1. DMARC with `p=none`. Nothing is refused, but you receive reports.
2. Read the reports for four to eight weeks. Each unknown sender is a conversation.
3. `p=quarantine`, first for a part, then for all.
4. `p=reject`. From now on nobody else can send in your exact name.

Whoever begins with step 4 stops their own payslips.

## 6. The end of the old versions

Exchange 2016 and 2019 lost support on **14 October 2025**. Microsoft then sold security updates for two more periods. The second one [ended on 31 October 2026](https://www.io4tech.com/en/blog/exchange-server-2016-2019-esu-end-october-2026), and Microsoft has said that there won't be a third. So since November there have been **no more corrections, at any price**, for a server that typically can be reached from the internet. Of all the old systems in a data centre, this is the one to deal with first.

| Way | Fits if… | Watch out |
|---|---|---|
| **Exchange Online** | Mail is allowed in the cloud | Printers, applications and archives that send through the old server |
| **Exchange Server SE** | Data must stay, or isolated networks | A subscription, or licences with Software Assurance. Regular updates are a condition |
| **Both, hybrid** | The move takes months, or some mailboxes have to stay | Two worlds to operate, one identity |

**The path to SE.** The first version of *Subscription Edition* from July 2025 has the same program code as the last update of Exchange 2019. So 2019 (CU14 or CU15) can be upgraded in place. From 2016, new servers are installed and the mailboxes moved.

And there's a deadline that has nothing to do with support. A coming update of SE will refuse to install as long as an old server is still registered in the organisation. According to [CodeTwo's continuously updated overview](https://www.codetwo.com/admins-blog/exchange-server-subscription-edition/), that will be CU3, planned for 2027. It had been announced for CU2 before. The dates have moved several times, so check them with Microsoft. What doesn't change: **the old server must be properly uninstalled and not only switched off.**

### The last server

Many have moved all mailboxes to the cloud and still keep one Exchange server, "for administration". It's the most dangerous one in the building: unimportant enough to be forgotten, and connected to the directory with extensive rights. Decide deliberately: patch it like all others, or remove it by the documented route. Not the third option.

::: remember Path, space, copy, name, end
Follow the **path** of the message. Watch the **space** before the product does. Wait for the **copies**. Prove your **name** to others. And know the **end** of your version.
:::

## 7. Interview questions

**"A user says that a message is missing. How do you proceed?"**
"I look in the message tracking log for the last place that saw it. If it was delivered, I look for rules and other devices together with the user. If it's waiting, the queue has the reason."

**"No mail is coming in from outside, but Exchange is running."**
"I check disk space and events 15004 and 15006, because Exchange refuses messages when resources are scarce. Then the border: filter, certificate, firewall. The senders keep trying, so there's time to repair it calmly."

**"The volume with the log files is nearly full."**
"I extend it or start a backup, and I look for the reason why the backup didn't run. I don't delete log files by hand."

**"How do you patch Exchange without an outage?"**
"One server at a time: drain, move the databases, update, bring it back, wait for the copies, and distribute the databases again. Only then the next one."

**"Exchange Online or our own servers?"**
"For most companies online, because updates and availability are the provider's work. Our own servers if data may not leave or a network is isolated. Then the price includes monthly updates and people who can do it."

**"What do you do before switching on DMARC?"**
"Find out who sends in our name. I begin with reports only, for some weeks. The technical part takes an hour, the search for unknown senders takes months."

**"We still have an Exchange 2016 server. How urgent is it?"**
"Very. There are no more corrections. This week I'd make sure that it can't be reached directly from the internet, and then plan the way: move the mailboxes, redirect the devices that send through it, uninstall it properly."

::: gap Interview the copy of me
- ✏️ Which Exchange version did I look after, and with how many mailboxes?
- ✏️ What was the longest mail outage, and what was the cause?
- ✏️ Which device sent mail through the server without anybody knowing?
:::

```flashcards
A user misses a message and the log says DELIVER: where do you look? | In the mailbox: rules, junk folder, other devices, other people with access.
What is back pressure? | Exchange refuses messages, first from outside, when disk space or memory is scarce.
From what level does a disk with queue log files cause trouble? | From 89% used, so the alarm should be at 80%.
Why does a failed backup fill the log volume? | Log files are only deleted after a successful full backup.
What must you never do with a full log volume? | Delete log files by hand.
What must be checked before patching the next DAG server? | That copy and replay queues are short and the copies are healthy.
SPF, DKIM, DMARC in one picture each? | List of couriers, seal on the envelope, instruction to the doorman.
Until when were paid updates available for Exchange 2016 and 2019? | Until 31 October 2026.
```

## References

- Microsoft, *Understanding back pressure*: [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/mail-flow/back-pressure)
- Microsoft, *Manage database availability groups* (maintenance): [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/high-availability/manage-ha/manage-dags)
- Microsoft, *Manage mailbox database copies*: [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/high-availability/manage-ha/manage-database-copies)
- Microsoft, *Exchange Server preferred architecture*: [learn.microsoft.com](https://learn.microsoft.com/en-us/exchange/plan-and-deploy/deployment-ref/preferred-architecture)
- Google, *Email sender guidelines FAQ*: [support.google.com](https://support.google.com/a/answer/14229414)
- CodeTwo, *Exchange Server Subscription Edition* (dates, licences): [codetwo.com](https://www.codetwo.com/admins-blog/exchange-server-subscription-edition/)
- io4tech, *Exchange 2016 and 2019 after extended security updates*: [io4tech.com](https://www.io4tech.com/en/blog/exchange-server-2016-2019-esu-end-october-2026)
