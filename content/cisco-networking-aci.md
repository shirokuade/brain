---
title: Networking: from Cisco CCNA to Cisco ACI
group: infra
summary: The network layer from my first job to the SAP data center: routing and switching basics, spine-leaf fabrics, and Cisco ACI's policy model.
order: 12
tags: cisco, ccna, aci, spine leaf, vxlan, apic, epg, contracts, sdn, vlan, ospf, bgp
links: era-dimension-data, education-its, project-erp-migration, project-bcp-chargeback, kubernetes, certifications
---

Networking is where I started ([[era-dimension-data|Cisco support at Dimension Data]], **CCNA Routing & Switching, 2013**) and it came back at scale when the SAP ERP data center was built on **Cisco ACI** ([[project-erp-migration]]).

## The fundamentals (CCNA level)

| Layer | Concepts |
|---|---|
| L2 switching | MAC learning, VLANs, 802.1Q trunks, Spanning Tree (STP) to prevent loops |
| L3 routing | Static routes, OSPF (link-state, inside an organisation), BGP (between networks/ASes), default gateways, HSRP/VRRP |
| Services | DHCP, DNS, NAT, ACLs |
| Troubleshooting | Bottom-up through the OSI model: cable → interface errors → VLAN → IP/route → ACL → application |

## Why data centers moved to spine-leaf

```mermaid
flowchart TB
  subgraph Spine
    S1[Spine 1] 
    S2[Spine 2]
  end
  subgraph Leaf
    L1[Leaf 1] 
    L2[Leaf 2] 
    L3[Leaf 3] 
    L4[Border leaf]
  end
  S1 --- L1 & L2 & L3 & L4
  S2 --- L1 & L2 & L3 & L4
  L1 --- SRV1[Servers]
  L2 --- SRV2[Servers]
  L3 --- SRV3[Storage]
  L4 --- WAN[Core / WAN / firewalls]
```

Every leaf connects to every spine, so **any server is two hops from any other**, bandwidth scales by adding spines, and there is no Spanning Tree blocking links (ECMP routing with a **VXLAN** overlay instead).

## Cisco ACI: networking as policy

ACI (Application Centric Infrastructure) is Cisco's SDN for spine-leaf fabrics, controlled by an **APIC** cluster.

| ACI object | Plain meaning |
|---|---|
| **Tenant** | Administrative/isolation container |
| **VRF** | A routing table (L3 isolation) |
| **Bridge domain** | An L2 flood domain with subnets |
| **EPG** (endpoint group) | A group of endpoints with the same policy, e.g. "SAP app servers" |
| **Contract** | Which EPGs may talk, on which ports. **Default deny between EPGs** |
| **APIC** | The controller cluster that pushes policy to all switches |

```mermaid
flowchart LR
  WEB[EPG: SAP Web Dispatcher] -- contract: HTTPS --> APP[EPG: SAP App servers]
  APP -- contract: Oracle listener 1521 --> DB[EPG: Oracle DB]
  APP -. no contract = blocked .-x BK[EPG: Backup network]
```

That model fits SAP well: tiers become EPGs and allowed flows become contracts, giving **micro-segmentation** by design.

::: remember ACI in one breath
**Tenant → VRF → Bridge domain → EPG, and contracts between EPGs. No contract, no traffic.**
:::

::: gap Interview the copy of me
- Did we use ACI for both DC and DR sites, with Multi-Site or Multi-Pod?
- How was the cutover of the network handled during the ERP migration (IP re-addressing or stretched subnets)?
:::

```flashcards
Why spine-leaf? | Predictable 2-hop latency, scale-out bandwidth, no STP-blocked links (ECMP).
ACI controller? | APIC (Application Policy Infrastructure Controller).
What is an EPG? | Endpoint group: endpoints sharing the same policy.
Traffic between EPGs without a contract? | Denied by default.
OSPF vs BGP? | OSPF: link-state IGP inside one organisation. BGP: path-vector protocol between autonomous systems.
```

## References

- Cisco ACI Fundamentals: [cisco.com](https://www.cisco.com/c/en/us/td/docs/dcn/aci/apic/all/aci-fundamentals.html)
- Al-Al-Fares, M., Loukissas, A., Vahdat, A. (2008). *A Scalable, Commodity Data Center Network Architecture.* SIGCOMM '08. [doi:10.1145/1402958.1402967](https://doi.org/10.1145/1402958.1402967)
- RFC 7348, *Virtual eXtensible Local Area Network (VXLAN)*: [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc7348)
