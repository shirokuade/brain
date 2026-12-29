---
title: SAP ERP infrastructure: DR site, primary site and the $13.6M migration
group: career
summary: Designed the SAP ERP DR site (2019–20) and new primary site (2020–21) on Oracle SPARC/Solaris, NetApp, NetBackup and Cisco ACI, then migrated ERP and non-ERP to the new data center with minimal downtime.
order: 6
years: 2019–2022
tags: sap, erp, oracle, sparc, solaris, m12-2s, supercluster, netapp, netbackup, cisco aci, migration, cutover, dr
links: career-journey, project-itsm-private-cloud, project-bcp-chargeback, sap-infrastructure, oracle-sparc-solaris, oracle-supercluster, oracle-database-rac, oracle-data-guard, oracle-licensing, netapp-ontap, netbackup-backup, cisco-networking-aci, data-center-migration-playbook, bcp-dr-fundamentals, project-management-pmp, procurement-vendor-management
---

**My biggest project.** Pertamina's SAP ERP runs finance, procurement and supply chain for one of Indonesia's largest companies. Between 2019 and 2022 I was **project manager and technical lead** for its infrastructure: first a new disaster-recovery site, then a new primary site, then the migration of the ERP and non-ERP environments into the new data center.

```numbers
$13.6M | migration programme (IDR 220bn)
3 | phases: DR site → primary site → migration
~300 | engineers coordinated at go-live
2,000+ | users in go-live validation
minimal | downtime at cutover
```

## The three phases

```mermaid
timeline
  title SAP ERP infrastructure programme
  2019–2020 : Design & build the DR site : SPARC/Solaris, NetApp, NetBackup, Cisco ACI
  2020–2021 : Design & build the new primary site : sized to SAP performance & availability
  2021–2022 : Migrate ERP + non-ERP to the new DC : rehearsed cutover, go-live, hypercare
```

## The stack

```mermaid
flowchart TB
  subgraph APP[SAP application layer]
    SAPAPP[SAP NetWeaver ABAP/Java<br/>app servers · ASCS/ERS]
  end
  subgraph DB[Database layer]
    ORA[(Oracle Database<br/>RAC / single instance)]
  end
  subgraph COMP[Compute]
    SPARC[Oracle SPARC servers<br/>M12-2S · SuperCluster<br/>Solaris LDoms & zones]
  end
  subgraph STOR[Storage & protection]
    NA[(NetApp)] --- NBU[Veritas NetBackup]
  end
  NET[Cisco ACI fabric] --- COMP
  SAPAPP --> ORA --> SPARC --> NA
  ORA -. Data Guard / ADG .-> DR[(DR site standby)]
```

Deep dives: [[sap-infrastructure]] · [[oracle-sparc-solaris]] · [[oracle-supercluster]] · [[oracle-database-rac]] · [[oracle-data-guard]] · [[netapp-ontap]] · [[netbackup-backup]] · [[cisco-networking-aci]]

## What I did (from my CV)

- **Designed** the DR site and then the primary site, **sized to SAP performance and availability requirements**.
- Ran **vendor market assessments and proofs of concept**, and reported progress and risks to management.
- **Managed the $13.6M migration** of ERP and non-ERP environments to the new data center with **minimal downtime**, coordinating network, application and **SAP Basis** teams through cutover and go-live.
- Oversaw infrastructure for **Solaris-based virtual servers, mission-critical servers and high-performance storage**.
- Coordinated about **300 engineers and 2,000+ users** for the go-live event.

## Typical practice: how a minimal-downtime SAP migration is run
*How practitioners usually do it. Replace with what actually happened.*

```mermaid
flowchart LR
  D[1 Discover<br/>landscape, interfaces,<br/>batch, DNS, certs] --> B[2 Build target<br/>burn-in, baseline]
  B --> R[3 Replicate<br/>Data Guard / SnapMirror]
  R --> M[4 Mock cutovers<br/>time every step]
  M --> C[5 Cutover<br/>freeze → sync → switchover<br/>→ tech checks → business tests]
  C --> G{Go / No-go}
  G -->|Go| H[6 Hypercare]
  G -->|No-go| RB[Rollback to old DC]
```

1. **Discovery**: SAP landscape (DEV/QAS/PRD), interfaces (banks, tax, partners), batch jobs, hard-coded IPs, certificates.
2. **Build** the target and baseline performance against the old site.
3. **Replicate** data ahead of time so cutover only needs a final sync: Oracle **Data Guard** switchover is the standard minimal-downtime method for Oracle; storage replication is an alternative ([[oracle-data-guard]]).
4. **Rehearse**: at least one full mock cutover to produce a timed runbook and prove the downtime window.
5. **Cutover**: change freeze → final sync → role switch → start SAP → technical checks → **business validation by key users** → go/no-go.
6. **Rollback** stays possible until sign-off: the old primary becomes the standby.
7. **Hypercare**: extra support for the first weeks.

Full playbook: [[data-center-migration-playbook]]. SAP-specific runbook with transactions: [[sap-cutover-runbook]]. HA/DR design reasoning: [[sap-ha-dr]].

::: remember "Minimal downtime" = R-R-R
**Replicate early, Rehearse twice, keep Rollback ready.**
:::

::: story STAR: "Tell me about your most complex project"
**S:** Pertamina's SAP ERP needed new primary and DR infrastructure and a move to a new data center, without stopping finance and supply chain.
**T:** As PM and technical lead, design both sites and deliver the migration on budget with minimal downtime.
**A:** Sized SPARC/Solaris, NetApp, NetBackup and Cisco ACI to SAP requirements; ran market assessments and PoCs; built the DR site first so the migration had a safety net; rehearsed cutover with network, application and SAP Basis teams; ran go-live with about 300 engineers and 2,000+ users validating.
**R:** A $13.6M programme delivered with minimal downtime and a DR site in place from day one.
:::

::: gap Interview the copy of me: the details interviewers ask for
- Migration method: Data Guard switchover, storage replication, or backup/restore? Per system?
- Length of the downtime window and number of rehearsals.
- Biggest risk and what I did about it (COVID-era hardware lead times in 2020–21?).
- Which SPARC models where: M12-2S, SuperCluster, T-series? LDoms or zones for SAP app servers?
- Did right-sizing cut Oracle licence cost (earlier notes said ~50%)? See [[oracle-licensing]].
- What would I do differently?
:::

```flashcards
Why build the DR site before the new primary? | It gives a safety net: production is protected while the riskier primary build and migration happen.
Standard minimal-downtime method for moving an Oracle DB? | Data Guard: build a standby at the target, then switchover (role swap).
What is SAP Basis? | The SAP technical administration team/discipline: installs, transports, kernel, DB/OS interface.
What makes a cutover reversible? | Keep the old primary as standby; no destructive steps before go/no-go.
```

## References

- SAP Help Portal (SAP NetWeaver, installation and system copy guides): [help.sap.com](https://help.sap.com/docs/)
- Oracle Data Guard Concepts and Administration: [docs.oracle.com](https://docs.oracle.com/en/database/oracle/oracle-database/19/sbydb/index.html)
- Oracle MAA (Maximum Availability Architecture): [oracle.com/database/technologies/high-availability/maa.html](https://www.oracle.com/database/technologies/high-availability/maa.html)
