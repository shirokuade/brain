---
title: RAC deep dive 4: interview questions with full answers
group: erp
summary: Ten questions an interviewer might ask a senior infrastructure lead or architect about Oracle RAC and Exadata, with full model answers and the traps behind them.
order: 4.4
tags: rac, interview, questions, answers, cache fusion, split brain, node eviction, scan, services, exadata, smart scan, ha, dr
links: oracle-database-rac, rac-internals, rac-operations, rac-design-performance, exadata-smart-scan, data-guard-interview
---

*Part 4 of the [[oracle-database-rac|RAC chapter]]. Previous: [[rac-design-performance|design and performance]].*

### 1. "What problem does RAC solve, and what doesn't it solve?"

**Answer.** RAC lets several servers run one database at the same time, so a server or instance failure doesn't take the database down, and patching can be done node by node. It does **not** protect the data itself: storage failure, corruption or site loss need backups and Data Guard. That's why Oracle's MAA Gold tier combines RAC locally with Data Guard remotely.

**Trap:** saying "RAC is our DR".

### 2. "Explain Cache Fusion."

**Answer.** Each instance has its own buffer cache. When one instance needs a block another instance holds, the Global Cache Service ships the block across the private interconnect instead of forcing a write and re-read from disk. Each block has a master instance that tracks who holds it; a transfer is 2-way when the master holds it and 3-way when it has to forward the request. The interconnect effectively becomes part of the memory system, which is why it needs low latency and redundancy.

### 3. "What happens when the interconnect fails between two nodes?"

**Answer.** Both nodes stop receiving network heartbeats. After the CSS misscount (30 seconds by default on Linux) Clusterware has to decide which side survives so they can't both write to the database. The side with access to the majority of voting files survives (ties go to the lowest node number); the other node is evicted: Clusterware tries to restart its own stack without a reboot and reboots the node if it can't guarantee I/O has stopped. Applications on the evicted node reconnect to survivors via the VIP failover, FAN and services.

### 4. "Why are there three SCAN IPs, and what do node VIPs do?"

**Answer.** SCAN gives clients a single name for the whole cluster; three IPs in DNS round-robin spread the listener load and keep SCAN available if a node fails. SCAN listeners redirect connections to the local listener of the best node for the requested service. Node VIPs exist so that when a node dies, its address moves to another node and immediately refuses connections, so clients fail over in seconds instead of hanging on a TCP timeout.

### 5. "A RAC database got slower after we added a third node. Why?"

**Answer.** Most likely global cache contention: the workload is now spread over more instances that update the same blocks, so more blocks travel over the interconnect, and waits like `gc buffer busy` and 3-way transfers grow. Typical culprits are sequence-based primary keys with small caches, hot small tables and workloads not separated by service. I'd check AWR for gc waits and segment statistics, then use services to keep each workload on one instance and fix the hot objects. I'd also verify the interconnect wasn't saturated or misconfigured by the change.

### 6. "How do you patch a RAC cluster without downtime?"

**Answer.** Relocate services off node 1, let sessions drain, run `opatchauto` on node 1 to patch the Grid and database homes, verify, then repeat for each node. Run `datapatch` once at the end. Out-of-place patching (switching to a pre-patched home) shortens per-node downtime and simplifies rollback. With Data Guard, patch the standby first. Not every patch is rolling-installable; the patch README says so.

### 7. "When would you not use RAC?"

**Answer.** When the cost isn't justified by the RTO, when the application doesn't scale across instances and the business expects it to, or when the real risk is site loss rather than server loss. For many databases, a single instance with Clusterware or VMware restart (minutes of RTO) plus Data Guard is cheaper and simpler. RAC One Node is a middle ground for planned-maintenance availability.

### 8. "What is Exadata Smart Scan and why does it matter?"

**Answer.** On Exadata, the storage servers understand SQL. For eligible full scans, the database sends the predicate and column list to the storage cells, which filter rows and return only the needed columns. Much less data crosses the network to the database servers, so large scans and reports run dramatically faster. Storage indexes let cells skip regions that can't match, and Hybrid Columnar Compression shrinks data further. It helps analytics and batch most; OLTP gains more from flash and fast networking. See [[exadata-smart-scan]].

### 9. "How do you investigate a node eviction?"

**Answer.** Take the exact timestamp and collect logs from **all** nodes (TFA does this). Read the Clusterware alert log and the ocssd trace to see whether it was a missed network heartbeat, a voting-disk I/O problem or an unresponsive node. Then go to the layer it points at: switch and NIC logs for the interconnect, multipath and array events for storage, OSWatcher data for memory or CPU starvation. Close it as a problem record with a root cause, not just a restarted node.

### 10. "Tell me about RAC in your environment."

**Answer structure (STAR):** ✏️ which databases ran RAC (SAP? ITSM?), how many nodes, on which platform; a situation such as a patch, an eviction or a performance issue; what you decided or coordinated; the measurable result.

## References

- Oracle, *Real Application Clusters Administration and Deployment Guide 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/racad/index.html)
- Oracle, *Clusterware Administration and Deployment Guide 19c*: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/cwadd/index.html)
- Oracle, *Exadata System Software documentation*: [docs.oracle.com](https://docs.oracle.com/en/engineered-systems/exadata-database-machine/)
