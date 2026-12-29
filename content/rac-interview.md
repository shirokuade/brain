---
title: RAC deep dive 4: interview questions with full answers
group: erp
summary: Ten questions about Oracle RAC and Exadata, answered the way an infrastructure lead should answer them: short first, then the mechanism, then the limit. With a clear line between what I built and what I have studied.
order: 4.4
tags: rac, interview, questions, answers, cache fusion, split brain, node eviction, scan, services, exadata, smart scan, ha, dr
links: oracle-database-rac, rac-internals, rac-operations, rac-design-performance, exadata-smart-scan, data-guard-interview
---

*Part 4 of the [[oracle-database-rac|RAC chapter]]. Previous: [[rac-design-performance|design and performance]].*

Speak your answer before you read on. ✏️ marks a personal detail to add.

### 1. "What does RAC solve?"

**Short.** The loss or the maintenance of a *server*. It does not solve the loss of the data.

**Full.** Several instances open one database on shared storage. If one server fails, the others continue in seconds, and patches can be installed node by node. Storage failure, deletion and loss of the site need Data Guard and backups.

**Trap:** "RAC is our disaster recovery."

### 2. "Explain Cache Fusion to someone who isn't a DBA."

Two clerks work on the same files. When one needs a page that the other has on the desk, it is passed over directly, without going back to the archive. A register shows who has which page. That is fast, but slower than having it on your own desk. So organise the work in such a way that pages rarely have to change desks.

### 3. "The private network fails. What happens?"

**Short.** After 30 seconds, one side is expelled so that the database remains whole.

**Full.** Both sides can still reach the voting files, so Clusterware follows a list. The larger group wins. If they are equal, it considers access to storage and the public network, then what you marked as critical, then the workload. The lowest node number comes only at the end. Many people know only the last rule, which was the only one in older versions ([[rac-internals]]).

### 4. "Why three SCAN addresses, and what is the VIP for?"

SCAN is one name for the whole cluster. Three addresses keep it available and spread the work, independent of the number of nodes. The VIP of a dead node moves to a living one, only to refuse connections quickly. Without it, clients would wait for a network timeout.

### 5. "We added a third node, and it became slower."

**Short.** The nodes probably work on the same blocks, which now travel more.

**Full.** I look in the AWR report for `gc` events and for the objects behind them. Typical causes are an index that grows at one end, a sequence with a small cache and mixed workloads. The first step costs nothing: put each workload on its own node by a service. Then repair the few hot objects. I also check that the new node has the same network settings as the others.

### 6. "How do you patch without downtime?"

Move services away from the first node, wait for the sessions to finish, patch, check, and continue with the next. At the end, run `datapatch` once. I prefer to prepare a new software home in advance and only switch in the window. Three conditions: the patch must be marked as rolling, the remaining nodes must carry the load, and applications must reconnect properly. If they don't, "without downtime" is only true for the database.

### 7. "When would you advise against RAC?"

**Short.** When minutes are acceptable, when the application is not suited, or when nobody can operate it.

**Full.** I calculate what one saved minute costs. If the company needs a second site anyway, Data Guard with automatic failover may be enough. Also, Standard Edition 2 no longer includes RAC since 19c, so the step to Enterprise Edition is part of the price ([[rac-design-performance]]).

### 8. "What is Smart Scan on Exadata?"

The storage servers understand part of the query. They filter rows and columns, and send back only what is needed. Large reports profit very much. Single-row access profits from flash and the fast network instead ([[exadata-smart-scan]]).

### 9. "How do you investigate an expelled node?"

I take the exact time, collect the logs of all nodes, and read the *survivors* first. They say what they stopped hearing: network, voting files, or everything. Then I follow that trail to the switch, the array or the operating system. A server that swaps memory can be expelled although network and storage are healthy. The case is closed with a cause and a correction, not with "it is running again" ([[rac-operations]]).

### 10. "What is your own experience with Oracle?"

**A truthful frame.** "I designed and delivered the infrastructure for an SAP ERP on Oracle: a recovery site and a new primary site, with SPARC servers, storage, backup and network. I also managed the move of the BMC ITSM system to an Oracle database. My role was project manager and technical lead for infrastructure. I worked beside database administrators, and I can discuss design, risk and cost with them. I would not claim to be a full-time DBA."

✏️ Add which databases ran on RAC, the number of nodes, and one decision that you influenced.

This last sentence, saying what you are *not*, makes the rest more believable ([[project-erp-migration]]).

::: remember Failure, minute, price
For each cluster question, name the **failure**, the acceptable **minutes** and the **price**. This turns a technical answer into an architect's answer.
:::

```flashcards
One sentence: what does RAC protect? | The service against loss or maintenance of a server, not the data.
How long until a silent node is expelled on Linux by default? | 30 seconds.
First free measure against block ping-pong? | Separate workloads by service.
Condition for patching without interruption, besides a rolling patch? | Remaining capacity and applications that reconnect.
Which edition lost RAC in 19c? | Standard Edition 2.
Whose logs come first after an expulsion? | The survivors'.
```

## References

- Oracle, *RAC Administration and Deployment Guide*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Split-brain resolution*: [oracle.com](https://oracle.com/docs/tech/database/headache-free-sb-resolution.pdf)
- Oracle, *Exadata documentation*: [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
