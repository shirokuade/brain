---
title: Windows deep dive 1: how Active Directory works inside
group: infra
summary: What happens inside Active Directory: how changes travel between controllers without going in circles, who wins a conflict, how a computer finds its nearest controller, and the logon with Kerberos in six steps.
order: 8.1
tags: active directory, ntds.dit, partitions, replication, usn, high watermark, up-to-dateness vector, kcc, sites, bridgehead, tombstone, dns srv, dc locator, kerberos, tgt, krbtgt, service ticket, spn, ntlm
links: windows-server-ad, ad-operations-security, windows-clustering-hybrid-identity, azure-architecture, zero-trust-security
---

*Part 1 of the [[windows-server-ad|Windows Server chapter]]. Next: [[ad-operations-security|running and securing AD]].*

I commissioned and ran infrastructure that included Active Directory, and attended Microsoft's workshops on **AD DS** and **AD troubleshooting** in 2015. The most useful lesson about AD is that nearly every problem belongs to one of three mechanisms: **finding** a controller, **copying** changes, and **proving** who you are.



## 1. What a controller stores

A domain controller holds a database (`NTDS.dit`) and a shared folder (**SYSVOL**) with policy files. The database has parts with different ranges:

| Part | Content | Copied to |
|---|---|---|
| **Schema** | Which types of object exist | Every controller in the forest |
| **Configuration** | Sites, services, structure | Every controller in the forest |
| **Domain** | Users, groups, computers | Every controller in the domain |
| **Application** | For example DNS zones | Selected controllers |

The database and SYSVOL are copied by **two different systems**. So a new policy may exist in the database and its files may still be missing. This explains some of the strangest Group Policy problems.

## 2. Copying without circles

Every controller accepts changes. How do they tell each other without sending the same change round and round?

Each controller has a counter, the **USN**. Every change it makes gets the next number. For each partner it remembers the last number it has seen. An example:

1. A user changes a phone number on **DC1**. It becomes DC1's change number 5001.
2. **DC2** asks DC1: "I know your changes up to 5000. What is new?" It receives 5001.
3. **DC3** receives the change from DC2.
4. DC3 now asks DC1 and adds: "I already have everything that *originated* at DC1 up to 5001." DC1 sends nothing.

The number of step 2 is called the *high-watermark*. The knowledge in step 4 is the *up-to-dateness vector*. It stops the circle.

**Two people change the same attribute at the same time.** The higher *version number* wins, then the later time, then the higher identifier of the controller. The other change is lost, without a message. Version comes before time. So a wrong clock alone does not decide the conflict, which many people believe.

**Two people create an object with the same name.** Both survive, and one is renamed with `CNF:` in its name. If you find such objects, there was once a replication problem.

### Speed

Inside a **site** (well-connected networks), changes travel within about 15 seconds per step. Between sites, the default is once every **180 minutes**.

An invented example: with three sites in a row, A to B to C, each link using the default, a change in A can need up to **6 hours** to reach C. An administrator resets a password in A, and the user in C cannot log in. Set the interval to 15 minutes, the smallest value of the schedule, or enable change notification between sites with good networks.

Account lockouts and password changes get special treatment: the **PDC emulator** is told at once, and other controllers ask it before they reject a password.

### The danger of old copies

A deleted object stays for a time as a marker, so that the deletion can travel. The time is **180 days** in newer forests, and 60 in some old ones. If a controller was away for longer, it never learns about the deletion, and brings the deleted account back. So: do not reconnect it. Remove it and build a new one.

For the same reason, an old snapshot of a virtual controller was once a catastrophe: the counter went back, and partners ignored its new changes. Since Windows Server 2012 the controller detects this through an identifier from the hypervisor. It is a safety net and no backup method.

## 3. Finding the nearest controller

```mermaid
sequenceDiagram
  participant C as Computer
  participant D as DNS
  participant A as Any controller
  participant N as Nearest controller
  C->>D: Who serves this domain?
  D-->>C: List of controllers
  C->>A: Hello, my address is 10.20.1.7
  A-->>C: You belong to site Jakarta
  C->>D: Who serves site Jakarta?
  D-->>C: Nearest controllers
  C->>N: Log on here
```

The knowledge "10.20.1.7 belongs to Jakarta" comes from a list of **subnets** which administrators maintain. If a new network is missing there, computers choose any controller, perhaps on another continent. Users say "logon takes three minutes", and nobody thinks of the directory. Every new network needs an entry in this list. Put it in the network team's procedure.

## 4. Logging on with Kerberos

Imagine a festival. At the entrance you show your passport once and get a wristband. For each stage, you show the wristband and get a ticket for that stage. The guard at the stage checks only the ticket.

1. The user types a password. The computer proves to the controller that it knows it, without sending it.
2. The controller gives a **TGT** (the wristband), sealed with the key of an account called `krbtgt`.
3. The user opens a file share. The computer shows the TGT and asks for a ticket for `cifs/fs01`.
4. The controller finds the account with this **service name (SPN)**, and seals a ticket with *its* key.
5. The computer shows the ticket to the file server.
6. The server opens it with its own key. It does not need to ask the controller.

Each step explains a typical fault:

| Fault | Step | Reason |
|---|---|---|
| Clock wrong by more than 5 minutes | 1, 5 | Tickets carry a time |
| "Cannot generate SSPI context" | 4 | The service name is missing or registered twice |
| Works with the IP address or not at all with an alias | 3, 4 | No SPN for this name, so Windows tries the older NTLM |
| New group membership does not work | 2 | Groups are written into the wristband. Log off and on |
| An old storage system fails after an update | 4 | It knows only RC4, which controllers do not use by default since 2026 |
| An attacker has the `krbtgt` key | 2 | Can make wristbands for anybody ([[ad-operations-security]]) |

::: remember Find, copy, prove
**Find:** DNS and sites. **Copy:** replication. **Prove:** time, service names, keys. Decide which of the three is broken before you open any tool.
:::

```flashcards
Which two systems copy AD data? | AD replication for the database, and DFSR for SYSVOL.
What stops a change from circulating forever? | The up-to-dateness vector: what I already have from each origin.
What decides a conflict first: version or time? | Version, then time, then the controller's identifier.
Default replication interval between sites? | 180 minutes; the minimum is 15.
Why not reconnect a controller after 200 days? | It never learned about deletions and brings old objects back.
Users of a new office log on slowly. First suspicion? | The subnet is not assigned to a site.
Why does a new group membership need a new logon? | Groups are written into the ticket at logon.
```

## References

- Microsoft, *Active Directory replication concepts*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/replication/active-directory-replication-concepts)
- Microsoft, *How the AD replication model works* (conflicts, USN): [learn.microsoft.com](https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2003/cc755994(v=ws.10))
- Microsoft, *Locating domain controllers*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/dc-locator)
- Microsoft, *Virtualized domain controller architecture*: [learn.microsoft.com](https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/virtualized-domain-controller-architecture)
- RFC 4120, *The Kerberos Network Authentication Service*: [rfc-editor.org](https://www.rfc-editor.org/rfc/rfc4120)
