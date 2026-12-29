---
title: LLMOps and evaluating AI systems
group: cloud
summary: How to run a language-model application like any other production service. Test sets, how many questions you really need, judges that can be trusted, release gates, guardrails and cost.
order: 13
tags: llmops, mlops, evaluation, ragas, llm as judge, guardrails, prompt versioning, model registry, langfuse, cost, red teaming
links: ai-platform-operations, rag-and-agents, llm-serving-vllm, ai-governance, ai-platform-architecture, observability-opentelemetry, gpu-infrastructure, era-ai-platform
---

*This page is the overview. A deep dive follows: [[ai-platform-operations|a week in the life of an AI platform]].*

Ordinary software fails loudly. A language-model application fails politely: the service is up, latency is fine, and the answer is wrong. Monitoring built for servers will not notice. **LLMOps** adds the missing part, which is a repeatable way to measure whether the answers are good.

The proof of concept I run uses vLLM to serve Qwen models, LiteLLM as the gateway, Keycloak for sign-on, and Langfuse with Grafana for observability ([[era-ai-platform]]). Those tools collect the traces that evaluation needs. The evaluation practice below is typical practice and research, not a description of our results.

## The loop

```mermaid
flowchart LR
  D[Define the task and<br/>what good means] --> B[Build]
  B --> E[Score on the test set]
  E --> G{Better than the<br/>current version?}
  G -- no --> B
  G -- yes --> R[Release to a few users]
  R --> M[Watch traces,<br/>feedback and cost]
  M -->|failures become<br/>new test questions| E
```

The arrow from monitoring back to the test set matters most. Every real failure becomes a question that no later version may fail unnoticed.

## Building a test set

Start with 50 real questions, not invented ones. Users misspell, omit context and ask things that the system should refuse. Include:

- common questions, in proportion to real use
- hard ones, such as answers spread over two documents
- questions with **no answer** in the documents, where the right reply is "I don't know"
- questions that this user is not permitted to have answered

### How many questions are enough?

Suppose 85% of 200 answers are correct. The standard error is √(0.85 × 0.15 ÷ 200) ≈ 2.5 points, so the 95% interval is about **±5 points**. A new prompt that scores 87% has not been shown to be better. With 1,000 questions the interval shrinks to about ±2.2 points.

You can learn more from a small set by comparing versions **question by question**. If version B fixes 12 questions and breaks 2, that is stronger evidence than two averages. Read the 2.

## What to measure

| Layer | Question | Method |
|---|---|---|
| Format | Is it valid JSON? Did it call the right tool? | Ordinary assertions |
| Retrieval | Was the right passage found? | Recall against known passages |
| Faithfulness | Does the text support every claim? | Judge model or person |
| Usefulness | Does it answer the question? | Judge model or person |
| Refusal | Does it decline when it should? | Labelled cases |
| Service | Time to first token, cost per answer | Traces ([[llm-gateway-observability]]) |

Measure retrieval and generation **separately**. If retrieval finds the right passage 70% of the time, no prompt can lift correct, grounded answers much above 70%.

### Can a model judge a model?

Zheng et al. (2023) found that a strong judge agreed with human preference about as often as people agree with each other, over 80% of the time in their setting. They also documented biases: judges favour the first answer shown, longer answers, and answers from their own model family. So:

1. Have people label about 100 answers, and check how often the judge agrees with them.
2. Ask for a narrow verdict ("is each claim supported by the passage?") instead of a score from 1 to 10.
3. When comparing two answers, swap their order and judge again.
4. Repeat the check whenever the judge model changes.

::: remember No score, no release
Any change to the prompt, model, retriever, chunking or embedding model runs the whole test set. The "harmless" changes are the ones nobody tests.
:::

## Versions and releases

An answer depends on the prompt, the model and its quantisation, the sampling settings, the embedding model, the index and the tool definitions. Record all of them on every trace. Otherwise you cannot explain why Tuesday's answer differs from Monday's.

A new embedding model is the change that surprises people: old and new vectors are not comparable, so the entire index must be rebuilt beside the old one and then switched.

Roll out in steps. In **shadow** mode the new version answers silently and is scored. A **canary** serves perhaps 5% of users. Then everyone gets it, with the previous version ready to return.

## Guardrails

Guardrails are layers, not a filter that you buy. Check the input (personal data, known injection patterns), limit what the model can reach (permissions, tool allow-list), check the output (schema, support in the sources), and keep a person in front of consequences. Assume that prompt injection will sometimes succeed, and design so that a fooled model cannot do much. Before launch, test against the OWASP list in [[ai-governance]].

## Cost

Cost per answer is tokens in × price + tokens out × price. As an invented example, 6,000 input tokens at $1 per million and 400 output tokens at $4 per million come to $0.006 + $0.0016 = **$0.0076**. The retrieved text is almost 80% of the bill, so sending five good passages in place of fifteen saves more than a shorter answer. On your own GPUs the price is capacity rather than tokens, but the reasoning is the same ([[gpu-infrastructure]]).

```flashcards
Why is uptime not enough for an LLM service? | It can be available and fast while the answers are wrong.
200 questions, 85% correct: what is the 95% margin? | About ±5 percentage points, so a 2-point gain is not evidence.
Which question types are most often missing from test sets? | Questions with no answer in the documents, and ones the user may not have answered.
Three known biases of judge models? | They favour the first position, longer answers and their own model family.
Why measure retrieval separately? | If the right passage is not found, no prompt can fix the answer.
What must happen when the embedding model changes? | The whole index is rebuilt, because old and new vectors are not comparable.
What is shadow mode? | The new version answers silently beside the old one and is scored, but users do not see it.
```

## References

- Zheng, L. et al. (2023). *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena.* [arXiv:2306.05685](https://arxiv.org/abs/2306.05685)
- Es, S. et al. (2023). *RAGAS: Automated Evaluation of Retrieval Augmented Generation.* [arXiv:2309.15217](https://arxiv.org/abs/2309.15217)
- Langfuse documentation: [langfuse.com](https://langfuse.com/docs)
- NIST AI 600-1, *Generative AI Profile* (2024): [nist.gov](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence)
- Cloud Security Alliance (2026), *OWASP Top 10 for LLM Applications 2026*: [cloudsecurityalliance.org](https://cloudsecurityalliance.org/blog/2026/10/21/the-owasp-top-10-for-llm-applications-2026-what-changed-and-why-it-matters)
