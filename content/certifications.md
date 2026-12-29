---
title: Certifications, 2013 → 2026
group: growth
summary: Seven credentials from 2013 to 2026, what each one does and does not prove, which are current, how each renewal works, and which others fit beside them.
order: 4
tags: certifications, pmp, itil, az-305, az-104, vmware, ceh, ccna, netbackup, credentials, training
links: zero-trust-security, windows-server-ad, vdi-horizon, sap-infrastructure, stakeholder-management, project-management-pmp, itil4-service-management, azure-architecture, vmware-vsphere, cisco-networking-aci, netbackup-backup
---

A certificate proves one narrow thing: on a certain day, someone passed a defined test. It does not prove that they can run a cutover at three in the morning. Its real use is as a **shared vocabulary** and as an honest date stamp. This page keeps both parts visible, including the credentials that have lapsed.

```mermaid
timeline
  title Credentials, taken from the certificates themselves
  2013 : Cisco CCNA Routing and Switching
  2018 : Certified Ethical Hacker
  2019 : VMware vSphere 6.7 Foundations exam
  2025 : PMP : ITIL 4 Foundation
  2026 : Azure Administrator Associate : Azure Solutions Architect Expert
```

The order follows the work. It starts with networks, moves through virtualisation and security, and ends with projects, services and cloud ([[career-journey]]).

## Current credentials

| Earned | Credential | Valid until | What it shows | What it does not show |
|---|---|---|---|---|
| Mar 2026 | **Azure Solutions Architect Expert** (AZ-305) | Mar 2027, renewable | Choosing identity, data, continuity and infrastructure designs | That a design survived production |
| Feb 2026 | **Azure Administrator Associate** (AZ-104) | Feb 2027, renewable | Operating identity, storage, compute and networks in Azure | Large-scale automation |
| Sep 2025 | **ITIL 4 Foundation** | Renew by Sep 2028 | The service-management vocabulary | Running the processes |
| Aug 2025 | **PMP** | Aug 2028, 60 development units | Documented project leadership experience and a demanding exam | Knowledge of a particular technology |

The last column has a reply elsewhere on this site. The designs are in [[azure-architecture]] and [[cross-tenant-migration]], the processes in [[era-service-delivery]], and the projects in [[project-erp-migration]].

## Earlier credentials

| Earned | Credential | Status | Still useful for |
|---|---|---|---|
| Oct 2019 | VMware vSphere 6.7 **Foundations exam** (2V0-01.19) | An exam, not a full certification | Vocabulary behind [[vmware-vsphere]] |
| Dec 2018 | **Certified Ethical Hacker**, EC-Council | Renewal was due Dec 2021 | Thinking like an attacker ([[zero-trust-security]]) |
| Aug 2013 | **CCNA Routing & Switching** | Lapsed Aug 2016 | The fundamentals in [[cisco-networking-aci]], which have hardly changed |

Networking fundamentals age slowly. Product knowledge ages fast. That is why a lapsed CCNA still says something, while a vSphere 6.7 exam mainly dates the experience.

Credential numbers are not published here. Each issuer offers a way to verify a certificate on request.

## Training behind the work

| Year | Course | Used in |
|---|---|---|
| 2022 | Veritas NetBackup 9.1: Administration | [[netbackup-backup]] |
| 2021 | Senior Management Development Program | [[stakeholder-management]] |
| 2018 | VMware vSphere: Fast Track | [[vmware-vsphere]] |
| 2018 | VMware Horizon 7: Install, Configure, Manage | [[vdi-horizon]] |
| 2016 | SAP NetWeaver AS: Implementation and Operation | [[sap-infrastructure]] |
| 2015 | Windows Server 2012 Active Directory, and AD troubleshooting | [[windows-server-ad]] |

## How renewal works

```mermaid
flowchart LR
  A[Azure<br/>every year] --> A1[Free online assessment<br/>in the last 6 months]
  P[PMP<br/>every 3 years] --> P1[60 development units<br/>and a fee]
  I[ITIL<br/>every 3 years] --> I1[Pass any Version 5 exam,<br/>or 20 CPD points a year]
```

- **Azure.** The assessment is short, unproctored and open book, and it may be repeated until it is passed. Passing adds a year to the *existing* expiry date, so renewing early costs nothing. After expiry the full exam is required again. The two certificates renew separately. For AZ-104 and AZ-305 the window is already open.
- **PMP.** The exam changed on 9 July 2026. That does not affect certificates earned before, and the renewal rules are the same for everyone ([[project-management-pmp]]).
- **ITIL.** PeopleCert plans to withdraw the ITIL 4 modules on 31 December 2027. A one-day bridge leads to Version 5 Foundation and renews the older certificate at the same time ([[itil4-service-management]]).

::: remember One, three, three
**Azure: 1 year. PMP: 3 years. ITIL: 3 years.** Only the Azure renewal is free, and only it must be done every year.
:::

## Credentials that fit beside these

| Field | Credential | What it would add |
|---|---|---|
| Kubernetes | **CKA** | A practical exam on a live cluster, not multiple choice |
| Infrastructure as code | HashiCorp Terraform Associate | Shared vocabulary for [[terraform-iac]] |
| AI on Azure | AI-103 (application and agent developer) or AI-300 (MLOps engineer) | AI-103 replaced AI-102, which retired on 30 June 2026 |
| Architecture | TOGAF Foundation | The language of architecture boards ([[enterprise-architecture]]) |
| Second cloud | AWS Solutions Architect Associate | A comparison point for Azure habits |

Choose by asking what the next year of work needs, not by which badge is missing. A practical exam teaches more than a multiple-choice one, and a small project that others can read often says more than either.

```flashcards
Which credentials are current at the end of 2026? | AZ-305, AZ-104, PMP and ITIL 4 Foundation.
When does an Azure certification expire? | One year after it was earned; the free assessment opens six months before.
Does early Azure renewal lose time? | No. The new year is added to the existing expiry date.
If AZ-104 expires, does AZ-305 go with it? | No. Each is renewed separately.
What does PMP renewal need? | 60 professional development units in three years.
How can an ITIL 4 certificate be renewed? | Pass any ITIL Version 5 exam, collect 20 CPD points a year for three years, or sit the same exam again.
Was the 2019 VMware credential a certification? | No, it was the vSphere 6.7 Foundations exam.
```

## References

- Microsoft Learn, *Renew your Microsoft Certification* and its FAQ: [learn.microsoft.com](https://learn.microsoft.com/en-us/credentials/certifications/renew-your-microsoft-certification)
- Microsoft Learn, *Exam and assessment lab retirement*: [learn.microsoft.com](https://learn.microsoft.com/en-us/credentials/retired-certification-exams)
- Pearson VUE, *Microsoft Certifications are evolving*: [pearsonvue.com](https://www.pearsonvue.com/us/en/microsoft/updates.html)
- PMI, *PMP certification*: [pmi.org](https://www.pmi.org/certifications/project-management-pmp)
- PeopleCert, *ITIL frequently asked questions*: [peoplecert.org](https://peoplecert.org/help-and-support/faq-itil)
- Linux Foundation, *CKA*: [training.linuxfoundation.org](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/)
