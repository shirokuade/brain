---
title: AI platform deep dive 5: use-case framework, platform evaluation and interview questions
group: cloud
summary: Five questions that sort ideas for AI, how to compare platforms fairly, a business case with numbers and its weak point, sorting service tickets as a worked example, and interview questions with answers.
order: 6.5
tags: ai use cases, classification framework, prioritisation, azure ai, aws bedrock, databricks, dataiku, build vs buy, tco, token cost, ticket classification, interview, ai platform, eu ai act
links: ticket-sorting-ai, ai-platform-architecture, vllm-internals-tuning, llm-gateway-observability, ai-platform-kubernetes, rag-deep-dive, era-ai-platform, ai-governance, enterprise-architecture, tender-rfp-evaluation
---

*Part 5 of the [[ai-platform-architecture|AI platform chapter]]. Previous: [[rag-deep-dive|answers from documents]]. See also: [[single-sign-on-keycloak|one sign-in for the whole platform]].*

From my CV: I **evaluated enterprise AI platforms** (Azure AI, AWS Bedrock, Databricks, Dataiku), **defined a framework to classify use cases**, and **applied Azure AI to sort incident tickets**. The framework below is a general one for learning, and not the document from my work.

::: gap Interview the copy of me
- Which approach did we use for ticket classification in Azure AI, and what accuracy or reassignment improvement did we see?
- Which criteria and weights did the platform evaluation use, and what was the recommendation?
- Which use cases made the first wave?
:::

## 1. Five questions for every idea

After the first presentation about AI, a company has 60 ideas. Five questions make a list of six:

| Question | Why |
|---|---|
| **Pattern:** what does it do? Write, find, sort, act, predict | Each needs another technology |
| **Data:** how confidential is it? | Decides where it may run |
| **Risk:** what happens if it is wrong, and who notices? | Decides on controls and legal duties |
| **Value:** who saves what, how often? | Decides if it is worth it |
| **Feasibility:** do we have the data, and can we say what is *right*? | Decides if it will ever end |

::: remember PDRVF: "Please Do Read Various Files"
**Pattern, Data, Risk, Value, Feasibility.** First classify, then choose tools. In reality it is often the other way round: somebody buys a tool and looks for a use.
:::

The last question removes most ideas. If two experts do not agree on the correct answer, you cannot test the system. Then the first project is to agree, and this has nothing to do with AI.

**Risk and the law.** Under the EU AI Act, systems for choosing job applicants or judging employees belong to the high-risk class. A chatbot must say that it is one. Classify early, since some ideas become expensive because of their duties and not because of technology ([[ai-governance]]).

## 2. Comparing platforms fairly

| | Strong when | Look carefully at |
|---|---|---|
| **Microsoft Foundry** (formerly Azure AI Foundry) | The company already uses Microsoft and Entra ID | Which region processes the data, costs with growth |
| **AWS Bedrock** | Many models through one interface, AWS in use | A second cloud to operate |
| **Databricks** | The data is already there | Price if you only need a chat |
| **Dataiku** | Analysts work without much code | Large numbers of requests |
| **Own servers** | Confidential data, steady high use | People who can operate it |

These are different kinds of product. A table with points from 1 to 5 hides this. Better: take **three real use cases** and let each platform solve them, with your data and your test questions. Two weeks of this teach more than two months of presentations. The rest follows the normal rules: weights before the offers, and price separate from quality ([[tender-rfp-evaluation]]).

Names and functions change every few months. Check the date of every comparison, including this one.

## 3. A business case, and its weak point

An invented example: sorting tickets.

```text
10,000 tickets a month, 20% go to the wrong team first   = 2,000
Each costs 30 minutes of work                            = 1,000 hours
The tool halves the errors                               =   500 hours saved
At 25 per hour                                           = 12,500 a month
Cost of the solution, operation included                 =  5,000 a month
```

A gain of 7,500 a month. Now the weak point: *do 500 hours disappear?* They are spread over 80 people, about 6 hours each. Nobody leaves, and no money comes back. The honest benefit is **speed**: 1,000 tickets each month reach the right team hours earlier. Say this yourself. The finance manager will find it anyway, and will then doubt all other numbers.

## 4. The same example, built

Here are the six steps in short. [[ticket-sorting-ai]] carries them out, with a program, its results and a limit calculated from the price of a mistake.

1. **Data.** Old tickets with the team that *solved* them, and not the first one. Remove teams that no longer exist.
2. **A simple beginning.** A classical text classifier is quick, cheap and runs anywhere. A language model with the list of teams and examples needs no training, and understands rare cases better. Test both. The simple one wins more often than its reputation suggests.
3. **Measure per team.** 85% correct in total can mean 95% for the password team and 10% for the network team, which has few but urgent tickets.
4. **First only suggest.** The person at the desk sees the suggestion. After a month, you know how often it is right.
5. **Then automatic, only when sure.** If the system is sure in 60% of cases and right in 97% of those, sort these automatically. A person does the rest.
6. **Watch.** A new service appears, and the system does not know it. The number of reassignments must be visible every week.

Tickets contain names, telephone numbers and sometimes passwords. Mask them first.

## 5. Interview questions, with answers

**"Build an AI platform for a company that cannot use the cloud."**
*Short:* begin with one use case and its data class, then five layers: sign-on, gateway, models, knowledge, observation. *Full:* open models with vLLM on own GPUs, sized by simultaneous conversations. A gateway with keys and limits. Search that respects permissions. A test set before the first release. I run a proof of concept with this pattern. *Trap:* beginning with the GPU model. *Next question:* what did you learn from it? ✏️ *Prepare one honest example.*

**"How do you know that it is good enough?"**
*Short:* the owner decides with a test set, before launch. *Full:* 100 real questions, a limit agreed in advance, separate for search and answer. Compare with *today's* quality: people also make mistakes, and usually nobody has measured how many. Then a pilot, and a rule for stopping. *Trap:* "users like it".

**"Make or buy?"**
*Short:* by confidentiality and volume, and both behind one gateway. *Full:* for small use, a cloud service is nearly always cheaper. Own servers need steady use, or a reason that is not money, such as control over data. *Next question:* where is the limit? Calculate it live: fixed costs divided by the price per million tokens ([[era-ai-platform]]).

**"How do you prevent the chatbot from revealing confidential documents?"**
*Short:* the search returns only what this person may open. *Full:* permissions in the index, tests with accounts that have few rights, no way to the internet for the model, and logs. *Trap:* "we wrote it into the prompt".

**"What is the hardest part?"**
*Short:* the people who own the content. *Full:* technology can be bought. Somebody must decide which of three contradicting policies is valid, and nobody has time for this. A platform needs content owners like any service ([[service-ownership-lifecycle]]).

**"You come from infrastructure. Why should you lead AI?"**
*Full:* most AI projects do not fail because of the model. They fail on data, permissions, operation, cost and missing owners. I have worked on these subjects for years, for systems on which a company depends. For training of models, I would bring in a specialist, and I say so. *Trap:* claiming to be a data scientist.

```flashcards
Five questions for an AI idea? | Pattern, data, risk, value, feasibility.
Which question removes most ideas? | Feasibility: can we say what the right answer is?
Fair way to compare AI platforms? | Three real use cases with your own data and test questions.
Weak point of "500 hours saved"? | Spread over 80 people, no money comes back. The real benefit is speed.
Which label is right for training a ticket sorter? | The team that solved the ticket, not the first team.
Safe order of introduction? | Suggest first, then automatic only when the system is sure.
```

## References

- European Union, *Regulation (EU) 2024/1689 (AI Act)*: [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg/2024/1689/oj)
- Microsoft, *What is Microsoft Foundry?*: [learn.microsoft.com](https://learn.microsoft.com/azure/foundry/what-is-foundry)
- AWS, *Amazon Bedrock documentation*: [docs.aws.amazon.com](https://docs.aws.amazon.com/bedrock/)
- NIST, *AI Risk Management Framework*: [nist.gov](https://www.nist.gov/itl/ai-risk-management-framework)
- Sculley, D. et al. (2015), *Hidden Technical Debt in Machine Learning Systems*, NeurIPS: [papers.nips.cc](https://papers.nips.cc/paper/5656-hidden-technical-debt-in-machine-learning-systems)
