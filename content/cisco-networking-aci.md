---
title: Networking: from Cisco CCNA to Cisco ACI
group: infra
summary: From CCNA fundamentals to a policy-driven data center fabric. How a packet travels, why spine-leaf replaced the old tree, how ACI contracts work, and what to check when two servers cannot talk.
order: 12
tags: cisco, ccna, aci, spine leaf, vxlan, apic, epg, contracts, sdn, vlan, ospf, bgp
links: aci-in-practice, era-dimension-data, education-its, project-erp-migration, project-bcp-chargeback, kubernetes, certifications
---

*This page is the overview. A deep dive follows: [[aci-in-practice|living with an ACI fabric]].*

Networking is where my career began, with Cisco support at Dimension Data and the **CCNA Routing & Switching** certificate in 2013 ([[era-dimension-data]]). It returned later as one layer of a larger design: the ERP data center migration used **Cisco ACI** alongside Oracle, Solaris, NetApp and Veritas ([[project-erp-migration]]).

::: gap Interview the copy of me
- Did we use ACI for both DC and DR sites, with Multi-Site or Multi-Pod?
- How was the cutover of the network handled during the ERP migration (IP re-addressing or stretched subnets)?
:::

## One packet, start to finish

An application server at 10.20.10.5 opens a connection to a database at 10.20.30.8.

1. **Same network?** With a /24 mask, 10.20.10.x and 10.20.30.x differ, so the server sends the packet to its default gateway.
2. **Who is the gateway?** ARP turns the gateway's IP address into a MAC address.
3. **Switching.** The switch looks up that MAC address and forwards within the VLAN.
4. **Routing.** The router picks the *most specific* matching route, replaces the MAC addresses and forwards the packet. The IP addresses stay the same.
5. **Filtering.** An access list or firewall allows or drops it.
6. **The way back.** The reply repeats all of this in the other direction, and a missing return route is a common fault.

| Protocol | Job | Fact worth keeping |
|---|---|---|
| Spanning Tree | Prevents loops between switches | Does so by blocking links you paid for |
| OSPF | Finds paths inside an organisation | Each router knows the whole map of its area |
| BGP | Exchanges routes between organisations, and inside large fabrics | Chooses by policy, not by speed |
| HSRP or VRRP | Two routers share one gateway address | Protects the first hop |

## Why the tree became a fabric

The older design was a tree with access, distribution and core layers. It suited traffic entering and leaving the building. Virtual machines and layered applications talk mostly to **each other**, and in a tree that traffic climbs up and down while Spanning Tree keeps half of the links idle.

```mermaid
flowchart TB
  S1[Spine 1] --- L1[Leaf 1]
  S1 --- L2[Leaf 2]
  S1 --- L3[Border leaf]
  S2[Spine 2] --- L1
  S2 --- L2
  S2 --- L3
  L1 --- A[Servers]
  L2 --- B[Servers and storage]
  L3 --- C[WAN and firewalls]
```

Every leaf connects to every spine. Servers on different leaves are always one spine apart, and all links carry traffic at once. More bandwidth means adding a spine; more ports means adding a leaf.

**Check the oversubscription.** A leaf with 48 ports of 25 Gbit/s can receive 1,200 Gbit/s from servers. Six uplinks of 100 Gbit/s carry 600. The ratio is **2:1**, which is comfortable for general servers. If one of two spines fails, half of the uplinks go with it and the ratio becomes 4:1. Backup and storage traffic notice that first.

**VXLAN** carries the old layer 2 networks across this routed fabric by wrapping frames in UDP. Its 24-bit identifier allows about 16 million segments, compared with 4,094 usable VLANs. The wrapping adds about 50 bytes, so links inside the fabric need a larger MTU.

## ACI: describe who may talk, not which port

In a traditional network, "the application may reach the database" becomes VLANs and access-list lines on many devices. ACI stores the intention once in a controller cluster, the **APIC**, which programs every switch.

| Object | Meaning |
|---|---|
| **Tenant** | Administrative container, for example "SAP" |
| **VRF** | A separate routing table |
| **Bridge domain** | A layer 2 domain, usually with a subnet and gateway |
| **Endpoint group (EPG)** | Servers that share a policy |
| **Contract** | Which EPG may use which service of another EPG |

```mermaid
flowchart LR
  W[EPG: web dispatcher] -- contract HTTPS --> A[EPG: SAP application]
  A -- contract TCP 1521 --> D[EPG: Oracle database]
  W -. no contract, dropped .-> D
```

Between two EPGs, traffic is **denied until a contract allows it**. One side *provides* the contract and the other *consumes* it. Inside the same EPG, traffic is allowed by default, which surprises people who expect complete isolation. Intra-EPG isolation or an intra-EPG contract closes that gap.

::: remember Tenant, VRF, Bridge domain, EPG, Contract
**"The Very Big Elephant Crosses."** From the largest container down to the permission.
:::

If the controller fails, the fabric keeps forwarding traffic, because the switches already hold the policy. You lose the ability to change things, not the network.

### Two data centers

| | Multi-Pod | Multi-Site |
|---|---|---|
| Controllers | One APIC cluster for all pods | One per site, with an orchestrator above |
| Round-trip limit | 50 ms between pods | Much looser between sites |
| A bad change can reach | Every pod | One site, if you roll out in stages |
| Suits | Two nearby halls acting as one | Independent sites, disaster recovery |

For disaster recovery the separate change domain is the important row. A mistake in one shared configuration takes down both sites at once, which is exactly what the second site was meant to prevent.

## Moving existing servers into ACI

A common first step is **network-centric**: one VLAN becomes one bridge domain and one EPG, with open contracts. Nothing changes for the servers. Afterwards the team observes real flows and tightens towards an **application-centric** design. Teams that try to write perfect contracts on migration night usually discover undocumented flows in production.

## When two servers cannot talk

| Step | Question |
|---|---|
| 1 | Is the link up, with no rising error counters? |
| 2 | Has the switch or fabric learned the endpoint, in the right VLAN or EPG? |
| 3 | Can each server reach its own gateway? |
| 4 | Is there a route in both directions? |
| 5 | Is there a contract with the right port and the right provider side? |
| 6 | Is the application listening, and is the host firewall open? |

One quick test separates two worlds. *Connection refused* means that the packet arrived and nothing was listening, or something actively rejected it. A *timeout* means that something dropped it silently, or there was no path back.

```flashcards
What changes at each router hop: IP or MAC addresses? | The MAC addresses. The IP addresses stay the same unless NAT is used.
Which route wins when several match? | The most specific one, with the longest prefix.
Leaf with 48 × 25G down and 6 × 100G up: oversubscription? | 1,200 to 600, so 2:1.
Why VXLAN? | About 16 million segments instead of 4,094 VLANs, carried over a routed fabric.
Traffic between two EPGs with no contract? | Dropped. Inside one EPG it is allowed by default.
What happens when the APIC cluster fails? | Traffic keeps flowing; configuration changes stop.
Multi-Pod or Multi-Site for DR? | Multi-Site, because each site is a separate change domain.
Refused or timeout? | Refused: the packet arrived and was rejected. Timeout: dropped, or no return path.
```

## References

- Cisco, *ACI Contract Guide*: [cisco.com](https://www.cisco.com/c/en/us/solutions/collateral/data-center-virtualization/application-centric-infrastructure/white-paper-c11-743951.html)
- Cisco, *ACI Multi-Site Architecture*: [cisco.com](https://www.cisco.com/c/en/us/solutions/collateral/data-center-virtualization/application-centric-infrastructure/white-paper-c11-739609.html)
- Cisco, *ACI Design Guide*: [cisco.com](https://www.cisco.com/c/en/us/td/docs/dcn/whitepapers/cisco-application-centric-infrastructure-design-guide.html)
- Al-Fares, M., Loukissas, A., Vahdat, A. (2008). *A Scalable, Commodity Data Center Network Architecture.* SIGCOMM. [doi:10.1145/1402958.1402967](https://doi.org/10.1145/1402958.1402967)
- RFC 7348, *Virtual eXtensible Local Area Network*: [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7348)
