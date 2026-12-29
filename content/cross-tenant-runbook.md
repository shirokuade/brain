---
title: Cross-tenant deep dive: the runbook, from the first list to switching off the old
group: cloud
summary: Moving a platform with customers into another directory, step by step. Data that is there before the evening, names that can be prepared weeks ahead, the forty minutes that customers notice, what tends to go wrong, and seven interview questions.
order: 3.1
tags: azure, cross-tenant, migration runbook, custom domain, asuid, ttl, geo-replication, object replication, storage mover, app registration, consent, managed identity, pilot, rollback, downtime, interview questions, saas
links: cross-tenant-migration, azure-identity-governance, azure-app-service, azure-network-deep-dive, terraform-in-practice, dc-move-execution, sre-failing-safely, era-ai-platform, software-delivery-flow, stakeholder-management
---

*A deep dive that continues [[cross-tenant-migration|cross-tenant Azure migration]].*

I designed such a migration for a document platform with 51 resources ([[era-ai-platform]]). This page isn't that plan. It's a runbook as it could typically look, for an invented platform: a web application, a database of 400 GB, 6 TB of files, 14 customers. The [[cross-tenant-migration|overview]] explains why you would often *rebuild* in the new directory. That's what happens here.

## 1. What will customers notice?

Work backwards from this question. There are three things:

1. **A pause.** How long, and when?
2. **Sign-in.** Does an administrator at the customer have to agree to something?
3. **Addresses.** Do they have rules in their firewall with our IP addresses? Do they send data to a fixed name?

The first can be reduced by technology. The other two can only be reduced by **time**. A large customer needs four to eight weeks for a new consent and a changed firewall rule, because they have a process of their own. So the letter to the customers goes out *before* the first server is built.

## 2. Three speeds

```mermaid
flowchart LR
  subgraph W[Weeks before]
    A[Build from code] --> B[Files: copy,<br/>keep in step]
    B --> C[Database: copy<br/>that follows]
    C --> D[Names and<br/>certificates]
  end
  subgraph E[The evening]
    F[Stop writing] --> G[Switch over] --> H[Test]
  end
  subgraph N[Weeks after]
    I[Watch] --> J[Switch off]
  end
  W --> E --> N
```

The secret is in the left-hand box. What's done there takes weeks and disturbs nobody. In the evening, only whatever can't be done beforehand should be left.

## 3. Files: 6 TB before anyone notices

There are three ways of carrying blobs into another directory:

| Way | Good for | Note |
|---|---|---|
| **AzCopy** | Simple, full control | You start it yourself, several times |
| **[Storage Mover](https://learn.microsoft.com/en-us/azure/storage-mover/azure-cross-tenant-blob-migration)** | Large quantities without a machine of your own | Both sides must allow it. Archived files must be brought back first |
| **[Object replication](https://learn.microsoft.com/en-us/azure/storage/blobs/object-replication-overview)** | Keeps itself in step | Needs versioning on both sides. For accounts created since December 2023, copying across directories is switched **off** by default |

With the third, the evening is short, since only the last seconds are missing. But look at two details. By default only *new* files are copied, and older ones only if you say so. And afterwards the switch that allows it across directories has to be set back.

Check with numbers and not by feeling: number of files, sum of the sizes, and for a random sample of 200 the checksum.

## 4. The database: 2.3 hours or two minutes

The simple way is to export and import. At 50 MB a second:

```text
400 GB ÷ 50 MB/s  =  2.3 hours out  +  at least as long in   →  5 hours standstill
```

The better way is a **copy that follows** (*active geo-replication*). The new server receives every change, for days. In the evening it's made the main one within a minute or two. Microsoft's [documentation](https://learn.microsoft.com/en-us/azure/azure-sql/database/active-geo-replication-overview?view=azuresql) permits this across directories, with conditions that you have to know *beforehand*:

- It has to be set up with **SQL logins** and T-SQL commands. Sign-in with Entra doesn't work here.
- If a server is set to "Entra only", that needs to be changed for the time of the move. It's a security decision, so with an approval and an end date.
- Setting it up through a private endpoint doesn't work. The public access has to be open for a moment, limited to one address, and closed again.

And afterwards: users in the database that came from the *old* directory are empty shells. Create the new ones by script, and test this script on the copy.

## 5. Names: prepare them without anybody noticing

The most frequent fear is: "We can only bind the name when it already points to us, and by then the customers will see an error." It's not so. For App Service there's a [documented way](https://learn.microsoft.com/en-us/azure/app-service/manage-custom-dns-migrate-domain):

1. **Weeks before:** place a TXT record `asuid.www` with the identifier of the new application. It proves ownership and changes nothing for visitors.
2. **Bind the name to the new application.** It's now waiting there, while everybody still arrives at the old one.
3. **Certificate:** Microsoft's free one can only be issued *after* the name has moved. For a few minutes this would mean a warning in the browser. So bring your **own certificate** and install it beforehand.
4. **Two days before:** reduce the lifetime of the DNS record from 3,600 to 300 seconds. The old value must have expired everywhere before the evening.
5. **On the evening:** change the record.

Even so, some computers will continue to go to the old address for hours. So the old application doesn't say goodbye. It shows a page, "We've moved, please reload", or passes requests on.

## 6. The evening

| Time | Step | Who | Way back |
|---|---|---|---|
| 20:00 | Announcement on the status page, last backup checked | A | |
| 20:10 | Old application to "read only" | A | Switch back |
| 20:15 | Last changes to files and database have arrived? Compare counts | B | |
| 20:22 | Make the new database the main one | B | Old one is unchanged. **Until here, going back costs nothing** |
| 20:28 | Start the new application, 14 customer tests by script | C | |
| 20:38 | Change the names | A | Change back, 5 minutes |
| 20:50 | Two people from the business test by hand | D | |
| 21:00 | **Decision.** Open for writing | Lead | **From here on, new data is in the new place** |

The last line is the real border. As soon as a customer has saved something in the new system, going back means losing data or carrying it over. So before 21:00 be strict, and afterwards repair *forwards*.

Not all 14 on the same evening. First your own test customer, then a friendly small one, then groups. The first real one teaches more than all the rehearsals.

## 7. What tends to go wrong

- **The night job.** Everything works on the evening. At 02:00 a scheduled export runs with the old account, and at 08:00 a report is missing. *List everything that has a timetable.*
- **E-mail.** The new system sends from new servers, and the customers' filters throw it away. Prepare SPF and DKIM, and test with a real recipient.
- **Two that write.** Somebody forgot to stop the old background process. Now both are working on the queue, and invoices go out twice. *Really switch it off, and don't only leave the web page.*
- **Quotas.** The new subscription may have fewer processors of the desired type. Ask weeks ahead.
- **Monitoring** still looks at the old one and is green ([[dc-move-execution]]).

## 8. The old one must go

After four weeks: set the old application to "off", but don't delete it. After eight, delete. Except for the **backups**, which stay until their retention period has ended. Before deleting, look at one last list: who has still been accessing the old addresses in the last 30 days? The access logs know it. Then delete DNS records that point into nothing, because somebody else could take over the freed name.

## Seven interview questions

**1. How would you move a SaaS platform into another Azure tenant?**
"I'd build it anew from code, bring the data over early and keep it in step, prepare names and certificates, and use the evening only for switching over. The customers in groups. And the letter to them goes out first, because their consent takes the longest."

**2. How long is the downtime?**
"I'd plan 60 minutes without writing, with reading possible for most of the time. It doesn't depend on the amount of data, since that's already there. It depends on tests. I'd rather announce 90 and need 50."

**3. What's the most dangerous moment?**
"When we open for writing. Before that, going back is free. So the decision is made there, by one person, based on a list. It isn't made in passing."

**4. How do you deal with secrets and identities?**
"I list every connection: who signs in, with what. Then I use the move to replace passwords by managed identities, as far as it goes. Secrets aren't copied, they're created anew. The old ones become invalid when the old system is switched off."

**5. How do you check that no data is missing?**
"Three levels: numbers and sums for each table and container, checksums for a sample, and a business test for each customer: create a document with *their* template and compare it with the one from yesterday."

**6. A customer can't sign in on Monday morning.**
"First: only them, or everyone? If only them, it's nearly always the missing consent of their administrator or a rule in their firewall. I have the contact person and the instructions ready, because the pilot will have shown us that this happens."

**7. Tell me about your cross-tenant project.**
"I designed the migration of a document-generation platform with 51 resources: network, compute, data, storage, application, edge, with backup, downtime planning and validation after the cutover." *(Then: which way was chosen, what was carried out and what stayed a design. Say this difference yourself, before somebody asks.)*

::: gap Interview the copy of me
- ✏️ Was the design carried out? If so: how long was the real pause?
- ✏️ Which way did I choose for the database, and why?
- ✏️ Which of the five faults in section 7 happened to us?
:::

::: remember Letter, copy, name, border
The **letter** first. The **copy** runs for weeks. The **name** is prepared. And everyone knows the **border** after which there's no way back.
:::

```flashcards
What takes the longest in a move with customers? | Their consents and firewall rules, so inform them first.
How do you avoid hours of standstill for a large database? | With a copy that follows (geo-replication), promoted on the evening.
Condition for geo-replication into another directory? | Set it up with SQL logins and T-SQL, not with Entra sign-in.
What does the TXT record asuid do? | It proves ownership, so the name can be bound before the DNS change.
Why bring your own certificate? | The free managed one can only be issued after the name has moved.
Why lower the TTL two days before? | So that the old, long value has expired everywhere by the evening.
When does the free way back end? | When customers may write in the new system.
Is object replication across directories allowed by default? | Not for storage accounts created since 15 December 2023.
```

## References

- Microsoft, *Migrate an active domain to Azure App Service*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/app-service/manage-custom-dns-migrate-domain)
- Microsoft, *Active geo-replication* (Azure SQL Database): [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/azure-sql/database/active-geo-replication-overview?view=azuresql)
- Microsoft, *Object replication for block blobs*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/storage/blobs/object-replication-overview)
- Microsoft, *Cross-tenant blob migration with Azure Storage Mover*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/storage-mover/azure-cross-tenant-blob-migration)
