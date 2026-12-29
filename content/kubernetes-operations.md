---
title: Kubernetes deep dive 2: running a cluster without surprises
group: cloud
summary: The part after the tutorial. What the control plane needs to stay alive, updates three times a year and the order they demand, releases without lost requests, how a well-meant rule blocks a whole update, and a restore of the cluster's memory.
order: 4.2
tags: kubernetes, operations, etcd, quorum, backup, restore, upgrade, version skew, drain, poddisruptionbudget, graceful shutdown, prestop, sigterm, topology spread, stateful, storage class, monitoring, capacity, day 2
links: kubernetes, kubernetes-networking, kubernetes-security-questions, kubernetes-memory-internals, ai-platform-kubernetes, vsphere-design-operations, sre-bridge, itil-incident-problem-change, observability-opentelemetry, capacity-planning
---

*Part 2 of the [[kubernetes|Kubernetes chapter]]. Previous: [[kubernetes-networking|the network]]. Next: [[kubernetes-security-questions|security and interview questions]].*

Installing a cluster takes an afternoon. Then come the years. This page is typical practice for a cluster that you run yourself, for example on VMware. With a service such as AKS or GKE the provider runs the control plane, and sections 1 and 5 are mostly theirs. All the rest remains yours.

## 1. The memory of the cluster

Everything you have ever described to Kubernetes is in **etcd**, a small database. If it's gone, the containers go on running for a while, but nobody knows any more what they should be.

etcd keeps several copies, and a **majority** must agree to every change:

| Members | Majority | May fail |
|---|---|---|
| 1 | 1 | 0 |
| 3 | 2 | **1** |
| 4 | 3 | 1 |
| 5 | 3 | **2** |

Four members survive no more than three, and there is one more that can break. That's why the number is always odd. The Kubernetes documentation recommends [five in production](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/). Five allow you to repair one while another fails.

**Two data centres don't give you a majority.** With three members, one side has two. If that side fails, the rest can't decide anything. It is the same arithmetic as in [[rac-internals|Oracle RAC]] and Windows clusters: you need a third place, even a small one.

What etcd needs most is a disk that confirms small writes **quickly**. A busy shared storage system is a classic cause of clusters that are "sometimes strange". Leaders change, and the API answers slowly, while the processor sleeps. The etcd project wants 99% of these writes to take [less than 10 ms](https://etcd.io/docs/v3.7/faq/). Measure that before you suspect the network.

## 2. Updates: three times a year, in order

The project supports the **three newest** minor versions. In December 2026 these are 1.38, 1.37 and 1.36. Each receives corrections for about a year ([policy](https://kubernetes.io/releases/version-skew-policy/)). So anyone who doesn't update at least once a year is running without security corrections. Put it into the calendar as normal work, and not as a project.

The order is fixed, because an old part may talk to a newer API server but not the other way round:

```mermaid
flowchart LR
  A[API servers<br/>one by one] --> B[Controllers<br/>and scheduler] --> C[Nodes<br/>in groups] --> D[Add-ons<br/>network, DNS]
```

- API servers must **not skip** a version. From 1.35 to 1.38 means three steps.
- Nodes may be up to **three** versions older than the API server. So you can take the control plane through several steps and update the nodes once.
- But a node that is already three behind **blocks** the next step. "Later" has an end.

The nodes are the larger work. Take one out, renew it, put it back:

```bash
kubectl cordon node-07                                  # nothing new comes here
kubectl drain node-07 --ignore-daemonsets --delete-emptydir-data
# update or replace the machine
kubectl uncordon node-07
```

How long does it take? With 40 nodes, one at a time and 12 minutes each: **8 hours**. With four at a time it is 2 hours, but then you need free space for four nodes. This is a capacity question, and it must be answered when the hardware is ordered ([[capacity-planning]]).

**Before every update** look for interfaces that will disappear. Old versions of objects are removed according to a published [list](https://kubernetes.io/docs/reference/using-api/deprecation-guide/). The usual victim isn't your own application. It's a monitoring tool that somebody installed three years ago and nobody has touched since. Try the update in a test cluster **with the same add-ons**, or the test proves nothing.

## 3. A release without a lost request

You start a new version. For ten seconds users see errors, although new pods are ready. Why?

When a pod is to stop, two things happen **at the same time** ([documentation](https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/)):

```mermaid
sequenceDiagram
  participant C as Control plane
  participant K as Node
  participant N as Rules on all nodes
  participant P as Program
  par At the same time
    C->>K: Stop this pod
    K->>P: preStop, then TERM
  and
    C->>N: Take it off the list
  end
  Note over N,P: For a moment, requests still arrive<br/>at a program that is already closing
  K->>P: After 30 s: KILL
```

Nobody guarantees that the list is updated on every node before the program stops. So let the program wait for a moment:

```yaml
terminationGracePeriodSeconds: 60
containers:
- name: api
  lifecycle:
    preStop: { sleep: { seconds: 10 } }      # first let the rules catch up
  readinessProbe:
    httpGet: { path: /ready, port: 8080 }
```

And the program must do its part: on `TERM`, take no new work, finish what has begun, and leave. The time must fit: 10 seconds of waiting plus the longest request, for example 30, must be less than the 60 allowed.

A frequent mistake sits in the image. If the program is started through a shell script, the script is process number 1 and receives the signal, and the program never hears it. After 30 seconds comes the hard end. In the script, `exec ./api` as the last line solves it.

## 4. The budget that blocks everything

A **PodDisruptionBudget** says how many copies must stay while somebody works on the nodes. It is a contract between the application team and the platform team.

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata: { name: api, namespace: finance }
spec:
  minAvailable: 2
  selector: { matchLabels: { app: api } }
  unhealthyPodEvictionPolicy: AlwaysAllow
```

With three copies, one may be moved at a time. That's good. Now the application is reduced to **two** copies, to save money, and nobody thinks about the budget. Two must stay, and two are there. So none may ever move. `kubectl drain` waits, and waits, and the update of the whole cluster stops at two o'clock at night because of a small application.

- Allow at least one: `maxUnavailable: 1` is often the better way to say it, because it goes along when the number of copies changes.
- **One copy only?** Then no budget can help. Either the application accepts a short stop, or it needs two copies.
- `AlwaysAllow` permits the removal of pods that are broken anyway. By default they block the drain too, and that is one of the most annoying nights you can have.

What does the budget *not* protect from? From a failing machine, and from somebody who deletes the deployment ([documentation](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/)).

Also check **where** the copies are. Three copies on one node are one copy. Distribute them over nodes and zones:

```yaml
topologySpreadConstraints:
- maxSkew: 1
  topologyKey: topology.kubernetes.io/zone
  whenUnsatisfiable: ScheduleAnyway          # prefer, don't insist
  labelSelector: { matchLabels: { app: api } }
```

## 5. Restore, practised

There are two different backups, and you need both:

| | Contains | For |
|---|---|---|
| **etcd snapshot** | All objects of the cluster | "The control plane is lost" |
| **Backup of the applications** (for example Velero, or the storage system) | Objects *and data* of a namespace | "Somebody deleted the finance namespace" |

An etcd snapshot turns back the **whole** cluster. If you use it to recover one namespace, you also undo the day's work of everyone else. And it doesn't contain the files in the volumes.

```bash
ETCDCTL_API=3 etcdctl --endpoints=https://127.0.0.1:2379 \
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \
  --cert=/etc/kubernetes/pki/etcd/server.crt \
  --key=/etc/kubernetes/pki/etcd/server.key \
  snapshot save /backup/etcd-$(date +%F).db

# restore, with the API servers stopped
etcdutl snapshot restore /backup/etcd-2026-12-28.db \
  --bump-revision 1000000000 --mark-compacted --data-dir /var/lib/etcd-new
```

The two long options are easily left out. All controllers remember which change they saw last. After a restore the counter would suddenly be *lower*, and they would work with old knowledge. The options move the counter far ahead, so that everyone reads everything again. The etcd project [highly recommends](https://etcd.io/docs/v3.5/op-guide/recovery/) this for Kubernetes.

Treat the snapshot like a safe. Unless Secrets are encrypted in etcd, it contains **all the passwords** of the cluster ([[kubernetes-security-questions]]).

The alternative philosophy is worth a thought. If every object comes from Git, you don't restore a cluster, you *build a new one* and let it fill itself. That is often faster and cleaner. But only a rehearsal shows what was *not* in Git.

## 6. Data in the cluster

A volume often lives in **one zone**. A pod that needs it can only run there. If the zone fails, the pod waits as `Pending`, and the reason is in its events: *volume node affinity conflict*. Two consequences:

- Set `volumeBindingMode: WaitForFirstConsumer` in the storage class, so the volume is created where the pod lands, and not before.
- For a database, let the **database** replicate, with one copy per zone ([[sql-server-ha-performance]] shows the idea). Kubernetes restarts processes. It doesn't understand transactions.

And the honest question before that: must the database be in the cluster at all? If a team already runs Oracle or SQL Server well, with backup and people who know it, moving it wins little.

## 7. What to watch

| Signal | Why | Alarm, for example |
|---|---|---|
| Time for a confirmed write in etcd | The earliest sign of trouble | 99% slower than 10 ms for 10 minutes |
| Errors and duration of the API server | Everything depends on it | 1% errors |
| Pods that are `Pending` | No space, or a mistake | Longer than 10 minutes |
| Restarts | Memory, probes | More than 3 an hour |
| **Requested** against available memory | The scheduler counts requests | 80%, with one node missing |
| Certificates | The quiet end of many clusters | 30 days before |

The next to last line deserves attention. Can the cluster lose a node and still place everything? With five nodes of 64 GB, you may request 4 × 64 = **256 GB**, and not 320. The rest is the reserve, exactly as with admission control in [[vsphere-design-operations|vSphere]].

::: remember Majority, order, patience
A **majority** keeps the memory alive. Updates follow an **order**. And a program that leaves needs ten seconds of **patience**.
:::

```flashcards
How many etcd members may fail out of five? | Two.
Why not four members? | They survive only one failure, like three.
Supported minor versions? | The three newest, about a year of corrections each.
May API servers skip a minor version? | No.
How much older than the API server may a node's kubelet be? | Up to three minor versions.
Why do errors appear while a pod stops? | Removal from the list and the stop signal happen at the same time.
minAvailable 2 with 2 copies: what happens at a drain? | It blocks, because no pod may move.
Why use bump-revision in an etcd restore? | Controllers would otherwise trust knowledge from before the restore.
```

## References

- Kubernetes, *Version Skew Policy*: [kubernetes.io](https://kubernetes.io/releases/version-skew-policy/)
- Kubernetes, *Operating etcd clusters*: [kubernetes.io](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/)
- etcd, *Disaster recovery*: [etcd.io](https://etcd.io/docs/v3.5/op-guide/recovery/)
- Kubernetes, *Pod Termination*: [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/)
- Kubernetes, *Disruptions*: [kubernetes.io](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/)
- Kubernetes, *Deprecated API Migration Guide*: [kubernetes.io](https://kubernetes.io/docs/reference/using-api/deprecation-guide/)
