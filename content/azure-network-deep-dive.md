---
title: Azure deep dive 1: the network, packet by packet
group: cloud
summary: Azure networking for someone who has run a real data centre: an address plan with arithmetic, how a route is chosen, the one-way firewall fault that everybody meets once, private names from the office, how servers now reach the internet, and a method for "it doesn't connect".
order: 1.1
tags: azure, virtual network, vnet, subnet, nsg, network security group, udr, route table, peering, hub and spoke, virtual wan, azure firewall, private endpoint, private dns, dns resolver, nat gateway, default outbound access, flow logs, asymmetric routing, expressroute, vpn
links: azure-architecture, azure-identity-governance, azure-recovery, azure-cost-design-questions, azure-app-service, cisco-networking-aci, zero-trust-security, terraform-iac
---

*Part 1 of the [[azure-architecture|Azure chapter]]. Next: [[azure-identity-governance|identity and rules]].*

In a data centre the network is *there*: cables, switches, a person who knows them. In Azure it is a set of decisions that a machine makes for each packet. There is no cable to follow, but there is something better. Every decision can be looked up. This page is typical practice, checked against Microsoft's documentation. The company in the examples is invented.

## 1. Start with a table of addresses

This is the one decision that you can't comfortably change later. Three rules:

1. **No overlap**, with the office, with other Azure networks, or with a partner you may connect to one day.
2. **Five addresses in every subnet belong to Azure**, the first four and the last. A /24 has 256 addresses and 251 usable ones.
3. **Some services want a subnet of their own**, with an exact name and size:

| Subnet | At least | Usable |
|---|---|---|
| `AzureFirewallSubnet` | /26 | 59 |
| `AzureBastionSubnet` | /26 | 59 |
| `GatewaySubnet` | /27 | 27 |

An example. The office uses 10.0.0.0/12, so Azure gets 10.64.0.0/12 and each region a /16:

```text
10.64.0.0/16    Sweden Central
  10.64.0.0/22    hub       (firewall, gateway, Bastion, DNS)
  10.64.8.0/22    finance, production
  10.64.12.0/22   finance, test
  …               61 more /22 networks are free
10.65.0.0/16    second region, same pattern
```

Why the same pattern? Because at three in the morning, `10.65.8.x` then means "finance, production, in the other region" without a lookup.

## 2. Hub and spokes: who can reach whom?

```mermaid
flowchart TB
  ON[Office] <-->|VPN or<br/>ExpressRoute| GW
  subgraph HUB[Hub]
    GW[Gateway]
    FW[Firewall]
    DNS[DNS resolver]
  end
  FW <-->|peering| A[Spoke A<br/>finance]
  FW <-->|peering| B[Spoke B<br/>procurement]
  A -.->|no direct way| B
```

Peering connects two networks, and **only those two**. Spoke A knows the hub, and the hub knows Spoke B. A still can't reach B. Microsoft's word is *non-transitive*, and it surprises everyone who expects a router in the middle.

You put one there yourself. A **route table** on the subnets of each spoke says: *everything goes to the firewall*, `0.0.0.0/0 → 10.64.0.4`. The firewall then decides whether A may speak to B, and writes it down.

You can also connect A and B directly. That is faster and saves the charge for the detour. It also **goes around the firewall**. Do it on purpose, for a few heavy connections, and note why.

**Virtual WAN** is the variant where Microsoft runs the middle and the routing. Their guide suggests the ordinary hub for fewer than about 30 branch connections, and Virtual WAN above that or with many regions ([guide](https://learn.microsoft.com/en-us/azure/networking/design-guide/hub-spoke)).

## 3. How a route is chosen

Two questions, in this order ([documentation](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-udr-overview)):

1. **Which entry is the most precise?** 10.64.8.0/22 wins over 10.64.0.0/16, and that wins over 0.0.0.0/0.
2. **If two are equally precise, who wrote it?** Your own route first, then one learnt from the office through BGP, then Azure's built-in one.

Now the trap. You set `0.0.0.0/0 → firewall`, and the traffic between two peered networks goes on *around* the firewall. Is Azure ignoring you? No. The peering created an entry for 10.64.8.0/22, which is more precise than yours. If you want that traffic inspected, you must write a route for exactly that range.

There is one exception to "most precise wins". The built-in routes for the network itself, for peerings and for service endpoints are preferred even over a *more precise* route that the office announces. The office can't pull traffic out of your network by accident.

::: story The one-way firewall (an invented case that happens in reality)
A new spoke is ready. Its route table sends everything to the firewall. Users in the office try to open the application and get a timeout. The firewall log shows nothing being refused.

The request came from the office through the gateway, and the gateway knows the spoke by its peering. So it delivered the packet **directly**. The server answered, and its route table sent the answer **to the firewall**. The firewall saw an answer to a question it had never heard, and dropped it.

The cure is a route table on the `GatewaySubnet` as well: *spoke ranges → firewall*. Then both directions take the same way. But write only the ranges there. A route for `0.0.0.0/0` on that subnet can stop a VPN gateway from working.
:::

The general rule is older than the cloud: **a firewall that remembers connections must see both directions.**

## 4. The small filters: network security groups

An NSG is a list of rules with numbers, and the lowest number is read first. It can sit on the subnet, on the network card, or on both:

- Coming **in**: subnet first, then card.
- Going **out**: card first, then subnet.

Both must allow it. Microsoft advises choosing **one place, not both** ([documentation](https://learn.microsoft.com/en-us/azure/virtual-network/network-security-group-how-it-works)), and the subnet is the easier one to keep an overview of.

By default, machines in the same subnet may talk to each other. For an attacker this is the way from one server to the next ([[zero-trust-security]]). A rule that refuses traffic inside the subnet, with exceptions for what is really needed, closes it.

| | NSG | Azure Firewall |
|---|---|---|
| Decides by | Address, port, service | Also by name (`*.ubuntu.com`) and, in the higher tier, by content |
| Where | At each subnet | One place in the hub |
| Good for | "The database accepts only the application" | "What may leave the company?" |

They complete each other, and neither replaces the other.

## 5. Private names, also from the office

The overview mentions the typical fault: the private endpoint exists, but the name still points to the public address. In a larger company, three things must fit together ([design guide](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/azure-best-practices/private-link-and-dns-integration-at-scale)):

```mermaid
sequenceDiagram
  participant PC as PC in the office
  participant D as Office DNS
  participant R as Resolver in the hub
  participant Z as Private zone in the hub
  PC->>D: mydb.database.windows.net?
  D->>R: Forwarded, because of a rule
  R->>Z: Ask Azure's DNS
  Z-->>R: 10.64.8.20
  R-->>PC: 10.64.8.20, a private address
```

1. **The private zones live once, in the hub**, and belong to the platform team.
2. **The office DNS forwards** the public names of those services to the resolver in the hub. Azure's own DNS address, 168.63.129.16, can't be asked from outside Azure, which is why the resolver is needed.
3. **A policy writes the entries.** When a team creates a private endpoint, Azure Policy adds the name in the central zone. A second policy forbids teams from creating their own `privatelink` zones.

Without the third point, ten teams create ten zones with the same name. Each is right in its own network and wrong in the others.

## 6. How do servers reach the internet?

For years, a virtual machine without any preparation could simply reach the internet, through an address that belonged to Microsoft and could change. This is ending. With API versions released **after 31 March 2026**, subnets in new networks are **private by default**. Existing networks keep the old behaviour until you change it ([documentation](https://learn.microsoft.com/en-us/azure/virtual-network/ip-services/default-outbound-access)).

You now choose a way deliberately:

| Way | Choose it when |
|---|---|
| **NAT gateway** | You need a simple exit with a fixed address |
| **Firewall in the hub** | Somebody must control *where to* |
| Load balancer with outbound rules | One is already there |
| Public address on the machine | Almost never |

What does it break? Windows Update and Windows activation, for example, no longer work in such a subnet without a way out. And a template that worked for three years may suddenly build servers that can't download anything, only because somebody moved to a newer API version. If a build fails at "install packages", look here.

## 7. "It doesn't connect"

Follow the packet, and don't guess:

| Step | Question | Tool |
|---|---|---|
| 1 | Does the name give the right address? | `nslookup` *from the machine that has the problem* |
| 2 | Which way does the packet take? | *Next hop* in Network Watcher; effective routes of the card |
| 3 | Is a rule refusing it? | *IP flow verify*; effective security rules |
| 4 | Does it come back the same way? | Firewall log: request without answer, or answer without request |
| 5 | Is anybody listening? | `ss -ltnp` on the server; its own firewall |

```bash
az network watcher show-next-hop -g rg-finance --vm app01 \
   --source-ip 10.64.8.10 --dest-ip 10.0.5.20
az network nic show-effective-route-table -g rg-finance -n app01-nic -o table
az network nic list-effective-nsg -g rg-finance -n app01-nic
```

*Effective* is the important word. What counts is the sum of all rules and routes on this card, not the one that you have open in the browser.

For the history, record **virtual network flow logs**. The older NSG flow logs can no longer be created, and they end on [30 September 2027](https://learn.microsoft.com/en-us/azure/network-watcher/nsg-flow-logs-overview).

::: remember Name, way, rule, return
Four questions for every connection fault: is the **name** right, which **way** does it take, which **rule** decides, and does the **return** take the same way?
:::

```flashcards
Usable addresses in a /24 subnet in Azure? | 251: Azure keeps five.
Can two spokes talk through the hub by peering alone? | No, peering is not transitive. Routes and a firewall, or direct peering, are needed.
How is a route chosen? | The most precise prefix; if equal: own route, then BGP, then system.
Why does peered traffic ignore your 0.0.0.0/0 route? | The peering's route is more precise.
Timeout, and the firewall refuses nothing: likely cause? | The two directions take different ways.
Order of NSGs for incoming traffic? | Subnet first, then network card.
What changed for new networks after 31 March 2026? | With newer API versions, subnets have no automatic internet access.
Who should create DNS entries for private endpoints? | A policy, in one central zone in the hub.
```

## References

- Microsoft, *Hub-and-spoke network topology*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/networking/design-guide/hub-spoke)
- Microsoft, *Azure virtual networks and subnets* (sizes and reserved addresses): [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/networking/design-guide/vnets-subnets)
- Microsoft, *Virtual network traffic routing*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/virtual-network/virtual-networks-udr-overview)
- Microsoft, *Private Link and DNS integration at scale*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/azure-best-practices/private-link-and-dns-integration-at-scale)
- Microsoft, *Default outbound access*: [learn.microsoft.com](https://learn.microsoft.com/en-us/azure/virtual-network/ip-services/default-outbound-access)
