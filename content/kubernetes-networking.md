---
title: Kubernetes deep dive 1: from a click to a container
group: cloud
summary: The way of a request through a cluster, one station at a time. Why an address that belongs to nobody still answers, what replaces the retired ingress controller, how to close a network that starts wide open, and how to find the station where a request is lost.
order: 4.1
tags: kubernetes, networking, service, clusterip, endpointslice, kube-proxy, iptables, nftables, ipvs, cni, ingress, ingress-nginx, gateway api, httproute, networkpolicy, dns, coredns, ndots, troubleshooting, load balancer
links: kubernetes, kubernetes-operations, kubernetes-security-questions, azure-network-deep-dive, cisco-networking-aci, ai-platform-kubernetes, zero-trust-security, linux-rhel
---

*Part 1 of the [[kubernetes|Kubernetes chapter]]. Next: [[kubernetes-operations|running a cluster]].*

A network engineer who sees Kubernetes for the first time looks for the switch. There isn't one. There are Linux machines, each with its own small set of rules, and a program that keeps these rules equal everywhere. This page follows one request. It describes typical practice with version 1.38, the newest in December 2026.

```mermaid
flowchart LR
  U[Browser] --> LB[Load<br/>balancer]
  LB --> G[Gateway<br/>reads the web address]
  G --> S[Service<br/>a name and<br/>a fixed address]
  S --> P1[Pod 1<br/>10.20.1.7]
  S --> P2[Pod 2<br/>10.20.4.3]
```

## 1. The pod: an address for a short life

Every pod gets its own IP address, and every pod can reach every other one without translation. This is the basic rule of the network, and a **network plugin** (CNI) makes it true. The plugin decides whether packets are wrapped on their way, or whether the routers of the building learn the pod addresses.

The address dies with the pod. So nobody should ever write one down, neither in a configuration nor in a firewall rule.

A practical calculation, before the cluster is built. Each node usually gets a block of addresses, often a /24, for its pods:

```text
Pod network 10.20.0.0/16 = 256 blocks of /24  →  at most 256 nodes
Pod network 10.20.0.0/20 =  16 blocks of /24  →  at most  16 nodes
```

The second cluster is full with 16 nodes, although each has free memory. This is hard to change afterwards. And as always, the range must not collide with the office network ([[azure-network-deep-dive]]).

## 2. The service: an address that belongs to nobody

A **service** gives a group of pods one name and one address that stays. Try to `ping` it, and usually nothing answers. Is it broken? No. This address exists on no network card in the world. It exists only as a *rule*, on every node.

```mermaid
sequenceDiagram
  participant A as Pod A
  participant N as Rules on A's node
  participant B as Pod B2
  A->>N: To 10.96.40.10:80 (service)
  Note over N: Choose one of the<br/>ready pods at random
  N->>B: To 10.20.4.3:8080
  B-->>N: Answer
  N-->>A: Looks as if it came from 10.96.40.10
```

Two parts work together:

- The control plane keeps a list of the pods that match and are **ready**. The list is called *EndpointSlice*.
- **kube-proxy** on every node writes it as rules into the Linux kernel. Some network plugins do this themselves.

If you see a cluster configured for the **IPVS** mode, plan a change. It has been deprecated since version 1.35 and will be removed ([announcement](https://kubernetes.io/blog/2026/11/16/ipvs-removal/)). The successor is **nftables**, stable since 1.33. The default in 1.38 is still *iptables*, and the project says that a later version will change this to nftables.

**A trap: long connections.** The choice is made once *per connection*, not per request. A client with one HTTP/2 or gRPC connection sends everything to the same pod, for hours. You scale from two pods to ten, and eight stay idle. The cure is a layer that understands requests (a gateway, a service mesh), or clients that open their connection anew from time to time.

## 3. The entrance: Ingress is not what it was

For years, traffic from outside came through an *Ingress* object, and in very many clusters through the controller **ingress-nginx**. That project ended in **March 2026**. There are no more releases and no more security corrections. The Kubernetes committees estimated that [about half of all environments](https://www.kubernetes.io/blog/2026/01/29/ingress-nginx-statement/) used it.

The dangerous part is that nothing happened. Existing installations go on working, and nobody notices until the first hole. So look today:

```bash
kubectl get pods --all-namespaces --selector app.kubernetes.io/name=ingress-nginx
```

If you find something, plan a project and not an evening. In the committees' words, none of the alternatives is a direct drop-in replacement. The many small annotations (`rewrite-target`, body size, timeouts) are the actual work.

The direction for new things is the **Gateway API**. Its best idea is about people:

| Object | Belongs to | Says |
|---|---|---|
| `GatewayClass` | The provider | Which product does the work |
| `Gateway` | The platform team | Entrance, port, certificate, who may use it |
| `HTTPRoute` | The application team | Which path goes to which service |

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: invoices, namespace: finance }
spec:
  parentRefs: [{ name: public, namespace: platform }]
  hostnames: ["invoices.example.com"]
  rules:
  - matches: [{ path: { type: PathPrefix, value: /api } }]
    backendRefs:
    - { name: api-v1, port: 80, weight: 95 }
    - { name: api-v2, port: 80, weight: 5 }     # 5% try the new version
```

The finance team can send 5% of its users to the new version without asking for a change of the certificate or the entrance. What used to be a ticket is now a line, and the platform still keeps the door.

## 4. Names

Inside the cluster, services have names: `api` in the same namespace, `api.finance` from another, and in full `api.finance.svc.cluster.local`.

There is a small cost that you will see in the DNS server's figures. For a name with fewer than five dots, Linux in the pod first tries the cluster's own endings. A call to `api.example.com` therefore asks for `api.example.com.finance.svc.cluster.local` first, then for two or more others, and only then for the real one. With thousands of calls a second it matters. A **dot at the end**, `api.example.com.`, says "this is complete", and only one question remains.

## 5. A network that starts wide open

Without any rule, every pod may talk to every other. The test environment of the canteen application can reach the payroll database. **Network policies** change this, and they have four properties that must be known ([documentation](https://kubernetes.io/docs/concepts/services-networking/network-policies/)):

1. **The plugin must support them.** If it doesn't, the object is accepted and has *no effect*. There is no warning. So test with a connection that should fail.
2. **The first policy changes the mode.** A pod without one is open. As soon as *any* policy selects it, only what is explicitly allowed gets through, in that direction.
3. **They only allow.** There is no "deny" line, and the order doesn't matter. Several policies add up.
4. **Both ends must agree.** The sender's rule for *out* and the receiver's rule for *in*.

A good beginning for every namespace: close everything, then open what is needed.

```yaml
kind: NetworkPolicy
apiVersion: networking.k8s.io/v1
metadata: { name: close-all, namespace: finance }
spec:
  podSelector: {}                      # every pod here
  policyTypes: [Ingress, Egress]
---
kind: NetworkPolicy
apiVersion: networking.k8s.io/v1
metadata: { name: api-may-reach-db-and-dns, namespace: finance }
spec:
  podSelector: { matchLabels: { app: api } }
  policyTypes: [Egress]
  egress:
  - to: [{ podSelector: { matchLabels: { app: db } } }]
    ports: [{ port: 5432 }]
  - to: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kube-system } } }]
    ports: [{ port: 53, protocol: UDP }, { port: 53, protocol: TCP }]
```

The last lines are the ones that everybody forgets. After `close-all`, the **DNS** is closed as well. Every application then reports "host not found", and the search begins at the wrong end. And with point 4, the database needs a matching rule for *in*. It isn't shown here.

## 6. Where was the request lost?

Go from the inside to the outside. Then the first station that fails is the guilty one:

| | Question | Command |
|---|---|---|
| 1 | Does the program answer inside its pod? | `kubectl exec deploy/api -- wget -qO- localhost:8080/health` |
| 2 | Does the service know any pods? | `kubectl get endpointslices -l kubernetes.io/service-name=api` |
| 3 | Does the service answer from another pod? | `kubectl run t --rm -it --image=busybox -- wget -qO- http://api.finance` |
| 4 | Is the route accepted by the gateway? | `kubectl describe httproute invoices -n finance` |
| 5 | Does the outside name point to the right place? | `nslookup invoices.example.com` |

**Station 2 finds most faults.** An empty list means either that the labels of service and pods don't match (`app: api` against `app: api-v1`), or that no pod is ready. And if the list is filled but nothing answers, look at the port. `port` is what the service offers, and `targetPort` is where the program really listens.

If stations 1 and 2 are fine and 3 hangs without an answer, think of a network policy. A *refused* connection comes back at once, and a *dropped* one lets you wait.

::: remember Pod, list, rule, door
The **pod** has a short life. The **list** knows which are ready. The **rule** on every node does the distribution. The **door** reads the web address.
:::

```flashcards
Why does a service address not answer a ping? | It exists only as a rule on the nodes, not on a network card.
What fills the EndpointSlice? | Pods that match the labels and are ready.
Why are eight of ten pods idle with gRPC? | The choice is made per connection, and one connection carries everything.
Status of ingress-nginx? | Retired in March 2026, no more security corrections.
Which kube-proxy mode is deprecated since 1.35? | IPVS. nftables is the successor.
What happens to a network policy if the plugin does not support it? | It has no effect, and there is no warning.
What is usually forgotten after closing all outgoing traffic? | DNS on port 53.
A /20 pod network with a /24 per node: how many nodes? | 16.
```

## References

- Kubernetes, *Virtual IPs and Service Proxies*: [kubernetes.io](https://kubernetes.io/docs/reference/networking/virtual-ips/)
- Kubernetes (2026), *Scheduling the removal of the kube-proxy IPVS backend*: [kubernetes.io](https://kubernetes.io/blog/2026/11/16/ipvs-removal/)
- Kubernetes (2026), *Ingress NGINX: Statement from the Steering and Security Response Committees*: [kubernetes.io](https://www.kubernetes.io/blog/2026/01/29/ingress-nginx-statement/)
- Kubernetes, *Network Policies*: [kubernetes.io](https://kubernetes.io/docs/concepts/services-networking/network-policies/)
- Gateway API, *Roles and Personas*: [gateway-api.sigs.k8s.io](https://gateway-api.sigs.k8s.io/docs/concepts/roles-and-personas/)
