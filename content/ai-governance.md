---
title: AI governance: EU AI Act, NIST AI RMF, ISO/IEC 42001
group: cloud
summary: Which AI rules apply in Europe and when, how to classify a use case, and how each obligation becomes a control on the platform. Dates follow the July 2026 amendment of the AI Act.
order: 8
tags: ai governance, eu ai act, nist ai rmf, iso 42001, responsible ai, risk, owasp llm top 10, data protection, gdpr
links: ai-intake-governance, ai-pilot-to-daily-work, ai-platform-architecture, rag-and-agents, era-ai-platform, itil4-service-management, enterprise-architecture
---

*This page is the overview. Two deep dives follow: [[ai-intake-governance|from an idea to a yes or no in ten days]] and [[ai-pilot-to-daily-work|from a pilot to daily work]].*

AI governance answers four questions about every AI system a company runs. What is it for? Who could it harm? Who is responsible for it? What evidence shows that it behaves? The laws and standards on this page are different ways of forcing those questions to be answered before something goes wrong.

I have worked on the front end of this problem. For the enterprise AI platform I defined a **use-case classification framework** and roadmap, and evaluated Azure AI, AWS Bedrock, Databricks and Dataiku ([[era-ai-platform]]). The mapping to European law below is study and typical practice, not something I have been audited on.

## Three references, three different jobs

| Reference | What it is | What it gives you |
|---|---|---|
| **EU AI Act**, Regulation (EU) 2024/1689 | Law, applied directly in every member state | Obligations that depend on risk and on your role |
| **NIST AI RMF 1.0**, with a generative AI profile (NIST AI 600-1) | Voluntary US framework | A way of working: Govern, Map, Measure, Manage |
| **ISO/IEC 42001:2023** | Certifiable management-system standard | Policies, roles, audits and continual improvement, in the same shape as ISO 27001 |

They stack rather than compete. The Act says what must be true, NIST helps a team find and measure the risks, and ISO 42001 gives an auditor something to certify. An ISO 42001 certificate is not proof of compliance with the Act.

::: remember "Good Maps Make Measuring Manageable"
**Govern** (who decides) → **Map** (context and risks) → **Measure** (test it) → **Manage** (act on the result). Govern surrounds the other three; it is not a first step that you finish.
:::

## The dates, after the 2026 amendment

The timetable that most articles quote is out of date. **Regulation (EU) 2026/1744**, the "digital omnibus" on AI, was published on 24 July 2026, entered into force on 27 July 2026, and moved the high-risk deadlines.

```mermaid
timeline
  title EU AI Act, as amended in July 2026
  Aug 2024 : Act enters into force
  Feb 2025 : Prohibited practices banned : AI literacy duty
  Aug 2025 : General-purpose model duties
  Aug 2026 : Transparency duties
  Dec 2026 : Marking of output from older generative systems : New image-abuse bans
  Dec 2027 : High-risk uses listed in Annex III
  Aug 2028 : High-risk AI inside regulated products
```

The delay covers the high-risk rules only. Transparency duties, such as telling people that they are talking to a machine, have applied since 2 August 2026. The literacy duty was softened: organisations must take measures that support sufficient AI literacy among staff.

## Classifying a use case

Risk belongs to the **use**, not to the model. The same language model can be minimal risk in one application and high risk in another.

```mermaid
flowchart TD
  A[New use case] --> B{Prohibited practice?}
  B -- yes --> X[Stop]
  B -- no --> C{Annex III area or<br/>safety part of a product?}
  C -- yes --> D[Treat as high risk<br/>legal review, full file]
  C -- no --> E{Talks to people or<br/>generates content?}
  E -- yes --> F[Transparency duties]
  E -- no --> G[Minimal risk<br/>register and monitor]
```

Four invented examples for an energy company show how the answers differ:

| Use case | Likely class | Reason |
|---|---|---|
| Chatbot that answers questions about HR policy | Transparency | It talks to people but decides nothing about them |
| Tool that ranks job applicants | High risk | Recruitment is listed in Annex III |
| AI used as a safety component in the operation of electricity supply | High risk | Critical infrastructure is listed in Annex III |
| Assistant that suggests code to developers | Minimal or transparency | No listed area, and a person reviews the output |

Your **role** matters as much. A *provider* develops a system or puts its name on it, and carries most of the duties. A *deployer* uses one, and has lighter duties such as following the instructions, assigning human oversight and keeping logs. A company that substantially modifies a high-risk system can become its provider.

## From obligation to platform control

Written policy fails when following it depends on memory. A platform can make the right behaviour the default ([[ai-platform-architecture]]).

| Need | Control | Evidence it leaves |
|---|---|---|
| Know what exists | Use-case register; no API key without an entry | Register linked to keys |
| Restrict access | Single sign-on, roles, document permissions at retrieval ([[rag-deep-dive]]) | Access logs |
| Be transparent | Notice in the interface, citations | Screenshot in the file |
| Trace a decision | Gateway logs and traces with a retention period | Trace for any answer |
| Show quality | Test set and release gate ([[llmops-evaluation]]) | Scores per version |
| Keep a person in charge | Approval step before any action with consequences | Approver and time |
| Protect personal data | Minimisation, legal basis, impact assessment where needed | The GDPR assessment |

Two of these pull against each other. Audit wants long logs, while GDPR wants personal data kept no longer than needed. Decide the retention period per log type, and write down why.

## Security has its own list

The **OWASP Top 10 for LLM Applications** was reissued in 2026. Prompt injection is still first and sensitive information disclosure second. **Excessive agency** climbed from sixth to third, which reflects how many systems now act rather than only answer. "System prompt leakage" was widened into *hidden context exposure*.

## Common misunderstandings

| Belief | Better |
|---|---|
| "The Act was postponed" | Only the high-risk rules were. Bans, model duties and transparency already apply |
| "We only use a vendor's model, so it is their problem" | Deployers have duties of their own |
| "We are outside the EU" | The Act can also reach providers and deployers elsewhere when the output is used in the EU |
| "On-premises means compliant" | It helps with data control. It says nothing about risk class, oversight or quality |

```flashcards
What does the AI Act classify: the model or the use? | The use. One model can serve minimal-risk and high-risk applications.
When do Annex III high-risk duties apply after the 2026 amendment? | 2 December 2027. AI in regulated products follows on 2 August 2028.
Which regulation moved the high-risk dates? | Regulation (EU) 2026/1744, in force 27 July 2026.
Provider or deployer: who carries more duties? | The provider, who develops the system or puts its name on it.
Four functions of the NIST AI RMF? | Govern, Map, Measure, Manage.
Which AI management standard can be certified? | ISO/IEC 42001:2023.
Which OWASP LLM risk rose from sixth to third in 2026? | Excessive agency.
```

## References

- Regulation (EU) 2024/1689 (AI Act): [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- White & Case (2026), *EU AI Omnibus enters into force, amending the AI Act*: [whitecase.com](https://www.whitecase.com/insight-alert/eu-ai-omnibus-enters-force-amending-ai-act)
- Legalithm (2026), *EU AI Act deadlines after the Digital Omnibus*: [legalithm.com](https://www.legalithm.com/en/blog/eu-ai-act-deadlines-after-digital-omnibus-2026)
- NIST AI Risk Management Framework 1.0: [doi:10.6028/NIST.AI.100-1](https://doi.org/10.6028/NIST.AI.100-1)
- ISO/IEC 42001:2023: [iso.org](https://www.iso.org/standard/81230.html)
- Cloud Security Alliance (2026), *The OWASP Top 10 for LLM Applications 2026: what changed*: [cloudsecurityalliance.org](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters)
