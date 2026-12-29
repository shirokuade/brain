---
title: Kubernetes deep dive 3: security, sharing, and interview questions
group: cloud
summary: Why the right to start a pod is almost the right to everything, secrets that are not secret, three levels for what a container may do, how to share a cluster between teams, and nine interview questions with full answers.
order: 4.3
tags: kubernetes, security, rbac, secrets, encryption at rest, pod security standards, restricted, namespaces, multi-tenancy, resourcequota, service account, workload identity, admission, image, supply chain, interview questions
links: kubernetes, kubernetes-networking, kubernetes-operations, kubernetes-memory-internals, vera-paper, azure-identity-governance, zero-trust-security, ai-platform-kubernetes, azure-app-service, vera-interview
---

*Part 3 of the [[kubernetes|Kubernetes chapter]]. Previous: [[kubernetes-operations|running a cluster]].*

A new cluster trusts everybody inside it. That is comfortable for the tutorial and wrong for a company. This page shows the few settings that change the most, as typical practice. After that come questions as they are asked in interviews.

## 1. "They may only start pods"

A team asks for the right to create deployments in its namespace, and nothing more. It sounds harmless. What does it contain?

```mermaid
flowchart LR
  A[May create<br/>a pod] --> B[Mounts any secret<br/>of the namespace]
  A --> C[Uses any service<br/>account there]
  A --> D[Mounts the node's<br/>disk, if allowed]
  D --> E[Rules the node,<br/>and all pods on it]
```

The Kubernetes documentation says it plainly: anyone who may create a pod in a namespace can [read every secret in it](https://kubernetes.io/docs/concepts/configuration/secret/). So the **namespace** is the smallest unit of trust. If two teams mustn't see each other's passwords, they need two namespaces, and no clever role can replace that.

Other rights that are larger than they look ([list](https://kubernetes.io/docs/concepts/security/rbac-good-practices/)):

| Right | In reality |
|---|---|
| `list` or `watch` on secrets | Reads the contents of all of them |
| `escalate`, `bind`, `impersonate` | Gives itself every other right |
| `nodes/proxy` | Commands in every pod of the node |
| Changing admission webhooks | Can read and change whatever is created |

Check yourself, and check the robots:

```bash
kubectl auth can-i --list -n finance --as=system:serviceaccount:finance:pipeline
kubectl get clusterrolebindings -o wide | grep cluster-admin
```

The second command is a good question for the first day in a new job. The list should fit on a hand.

## 2. Secrets are not secret

A *Secret* object is coded in base64. That's a spelling and not a lock:

```bash
kubectl get secret db -n finance -o jsonpath='{.data.password}' | base64 -d
```

By default they also lie **unencrypted** in etcd, and therefore in every backup of it. What helps, beginning with the most effective:

1. **Have none.** The pod's service account signs in to the cloud with a short-lived statement, like the pipeline in [[azure-identity-governance]].
2. **Keep them outside**, in a vault, and bring them in at the start.
3. **Encrypt them in etcd**, with a key that isn't on the same machine.
4. Never put them into Git, not even in base64. If it happened, change the password. Deleting the line doesn't help, because history remembers.

## 3. What a container may do

Kubernetes knows three levels:

| Level | Allows | For |
|---|---|---|
| `privileged` | Everything | Network and storage programs of the platform |
| `baseline` | The usual, without known ways out | Older applications |
| `restricted` | Only what is needed | **Everything new** |

You switch them on with labels on the namespace. The gentle way uses all three modes at once:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: finance
  labels:
    pod-security.kubernetes.io/enforce: baseline      # refuse the worst today
    pod-security.kubernetes.io/warn: restricted       # tell the developer
    pod-security.kubernetes.io/audit: restricted      # and write it down
```

One detail causes confusion. *Enforce* examines **pods**, not deployments ([documentation](https://kubernetes.io/docs/concepts/security/pod-security-admission/)). So the deployment is created without an error, and there are simply no pods. The reason is in the events of the ReplicaSet: `kubectl describe rs`.

What `restricted` wants from an application:

```yaml
securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  capabilities: { drop: ["ALL"] }
  seccompProfile: { type: RuntimeDefault }
```

The most frequent obstacle is an image that starts as root because it wants port 80. Let it listen on 8080. The service can still offer 80.

## 4. One cluster for many teams?

| | One shared cluster | One for each team |
|---|---|---|
| Cost | Low, good use of the machines | Higher; every cluster has a basic cost |
| Update | One date for all | Each on its own |
| A mistake hits | Everybody | One team |
| Separation | A strong agreement | A wall |

A frequent middle way is **three clusters** (production, test, platform experiments) with namespaces for teams, and a separate one only where a regulator or a very high risk demands it.

In a shared cluster each namespace gets four things from the first day: roles, a closed network ([[kubernetes-networking]]), a security level, and **limits**:

```yaml
apiVersion: v1
kind: ResourceQuota
metadata: { name: finance, namespace: finance }
spec:
  hard:
    requests.cpu: "20"
    requests.memory: 64Gi
    limits.memory: 96Gi
    persistentvolumeclaims: "20"
```

Without a quota, one team with a wrong number in a file (`replicas: 200` in place of `20`) takes the space of all. With it, they get an error message that they understand. The quota is also the base for a fair price ([[chargeback-finops]]).

## 5. Where does the image come from?

Whoever controls the image controls the program. Four rules that a small team can keep:

- Only from **your own registry**, enforced by a policy.
- Name the **fingerprint** (`@sha256:…`) or at least a fixed version, never `latest`. "Latest" means that two copies of the same application can be different.
- Search for known holes when building, **and again every week**. The image doesn't change, but the knowledge about it does.
- Small images. What isn't there needs no update.

A new hole is announced on a Friday. The question is then: *where do we run this?* If you can answer it within ten minutes, you are better prepared than most.

## Nine interview questions

**1. What happens when you type `kubectl apply`?**
The API server checks who I am, whether I may, and whether the object follows the rules, and writes it into etcd. That's all it does. Controllers notice the new wish and create pods. The scheduler gives each a node. The kubelet there starts the container. So a successful `apply` means "wish accepted", not "application runs".

**2. A pod is killed again and again with `OOMKilled`. What do you do?**
I first ask whether the limit is wrong or the program is. I look at the memory over days: does it rise to a level and stay, or rise for ever? In the first case I raise the limit with a reserve, in the second I look for a leak, and a higher limit only makes the time longer. Some programs see the memory of the node and not of the container, so I check their setting too. *My research at KTH was about exactly this:* recommending memory for jobs with sudden peaks, tested in shadow mode against the standard recommender ([[vera-paper]]).

**3. Request and limit: how do you set them?**
From measurement. Memory request near the high end of normal use, and the limit above it with a reserve, or equal for important things. CPU request from the usual need, and often no CPU limit. Then I look again after a month, because the first value is always a guess ([[kubernetes-memory-internals]]).

**4. Why is my new version not reachable, although the pods run?**
*Running* isn't *ready*. I look at the endpoint list. If it is empty, then either the readiness probe fails or the labels don't match. If it is filled, I check the port, and then the network policies.

**5. How do you update a cluster without downtime?**
Read the list of removed interfaces, try it in a test cluster with the same add-ons, take a snapshot. Then the API servers one by one, then controllers, then the nodes in groups. The applications need at least two copies, a budget that allows one to move, and a clean end. If one of these is missing, I find it *before* the night, by draining one node during the day ([[kubernetes-operations]]).

**6. When would you advise against Kubernetes?**
With few applications, a small team, or software that a supplier only supports on a virtual machine. It pays off through repetition. With three applications nothing repeats, and you have bought a platform that itself needs an update several times a year. [[azure-app-service|App Service]] would do it.

**7. How do you protect a cluster in the first week?**
Five things: who has `cluster-admin`; the API server not open to the internet; security levels as warnings; closed networks for the most sensitive namespace; and a list of the images with their origin. No new product in the first week.

**8. You come from VMware. What was hardest to unlearn?**
*A structure for the answer; use your own words:* the machine isn't a pet. In vSphere the platform protects the individual machine and restarts it with everything it knew. In Kubernetes the individual is replaced, and the design must allow that. What stays the same are the questions about capacity, failure domains and backup.

**9. Horizontal or vertical scaling?**
More copies, if requests are independent. A larger copy, if the work can't be divided, as with many databases and simulations. Not both on the same signal. And I ask what is slow *after* scaling, because ten more copies are useless if they all wait for the same database.

::: gap Interview the copy of me
- ✏️ What was the most difficult moment with the cluster in my KTH experiments, and how did I find the cause?
- ✏️ Which Kubernetes tasks have I done myself, and which do I know only from reading? (Interviewers ask, and the honest answer is a strong one.)
- ✏️ If I introduced it at work, which application would be the first, and why this one?
:::

::: remember Whoever may start, may read
The right to start a **pod** includes the **secrets** of the namespace. So separate teams by namespace, and give the namespace roles, a closed network, a level and a limit.
:::

```flashcards
What can somebody read who may create pods in a namespace? | Every secret in that namespace.
Is base64 a protection? | No, it is only a spelling.
Three pod security levels? | Privileged, baseline, restricted.
Why does a deployment exist but no pods, after enforcing a level? | Enforce checks pods only; look at the ReplicaSet's events.
Four things for every shared namespace? | Roles, closed network, security level, quota.
What does a successful kubectl apply prove? | That the wish was accepted, not that the application runs.
Why never use the tag latest? | Two copies of the same application may differ.
```

## References

- Kubernetes, *RBAC Good Practices*: [kubernetes.io](https://kubernetes.io/docs/concepts/security/rbac-good-practices/)
- Kubernetes, *Secrets*: [kubernetes.io](https://kubernetes.io/docs/concepts/configuration/secret/)
- Kubernetes, *Pod Security Admission*: [kubernetes.io](https://kubernetes.io/docs/concepts/security/pod-security-admission/)
- Kubernetes, *Pod Security Standards*: [kubernetes.io](https://kubernetes.io/docs/concepts/security/pod-security-standards/)
