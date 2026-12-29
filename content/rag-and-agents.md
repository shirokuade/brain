---
title: RAG, agents and MCP
group: cloud
summary: How retrieval grounds a language model in company documents, how agents use tools, what the Model Context Protocol standardises after its 2026 redesign, and how to choose the simplest design that works.
order: 7
tags: rag, retrieval augmented generation, embeddings, vector database, chunking, reranking, agents, langgraph, mcp, evaluation
links: langgraph-mcp-build, rag-deep-dive, ai-platform-architecture, llm-serving-vllm, ai-governance, era-ai-platform, multi-agent-systems
---

*This page is the overview. Deep dives follow: [[rag-deep-dive|answers from documents]] and [[langgraph-mcp-build|build an agent with LangGraph and MCP]].*

A language model knows what was in its training data. It does not know your maintenance manual, yesterday's ticket or who is allowed to read a contract. Three ideas close that gap: **retrieval** gives the model the right text, **tools** let it act, and a **protocol** connects both without a custom integration each time.

The reference stack I designed for the enterprise AI platform contains all three: RAG pipelines, LangGraph orchestration and MCP servers ([[ai-platform-architecture]]).

## Retrieval-augmented generation

Lewis et al. introduced RAG in 2020. The model receives relevant passages together with the question, and answers from them.

```mermaid
flowchart LR
  subgraph Prepare[Prepare, when documents change]
    D[Documents] --> C[Parse and split] --> E[Embed] --> VS[(Index with text,<br/>vectors, permissions)]
  end
  subgraph Answer[Answer, for each question]
    Q[Question and user] --> R[Search what this<br/>user may read] --> RR[Rerank] --> P[Prompt with passages] --> L[Model] --> A[Answer with sources]
  end
  VS --> R
```

This beats retraining for facts, because a changed document only needs to be indexed again, the answer can cite its source, and access can be checked for each question. Fine-tuning is better suited to teaching format, tone or a narrow skill.

### How big is the index? A worked estimate

Take 200,000 pages of about 500 tokens each, which is 100 million tokens. With chunks of 400 tokens that overlap by 50, each chunk adds 350 new tokens.

- Chunks: 100,000,000 ÷ 350 ≈ **286,000**
- One vector of 1,024 numbers at 4 bytes each: 4,096 bytes
- Raw vectors: 286,000 × 4,096 ≈ **1.2 GB**

Index structures, text and replicas add to that, but the lesson holds: storage is rarely the hard part. Parsing messy documents and carrying their permissions correctly are the hard parts.

### Where answers go wrong

| Symptom | First thing to check |
|---|---|
| Confident answer, wrong fact | Was the right passage retrieved at all? If not, the model never had a chance |
| Misses part numbers and codes | Add keyword search beside vector search |
| Right document, wrong section | Chunks that cut tables or headings apart |
| Right passage found but ignored | Too many passages in the prompt; rerank and send fewer |
| Shows something the user should not see | Permissions are applied after retrieval, or not at all |

::: remember Find it, rank it, may they see it?
Check those three before you blame the model. [[rag-deep-dive]] works through each one.
:::

## Agents: a model in a loop

An agent decides on a step, calls a tool, reads the result and decides again. **LangGraph** expresses the loop as a graph with stored state, so a run can branch, pause for a person and resume.

The loop is powerful, and errors compound in it. If each step succeeds 95% of the time and the steps are independent, a ten-step task succeeds 0.95¹⁰ ≈ **60%** of the time. At 99% per step it is about 90%. Short chains and checks between steps improve reliability more than clever prompting does.

Give an agent an allow-list of tools, the *user's* permissions instead of a powerful service account, a limit on steps and cost, and human approval for anything that cannot be undone. Several cooperating agents are covered in [[multi-agent-systems]].

## MCP: one connector instead of many

Without a standard, five assistants and ten systems could need fifty integrations. With the **Model Context Protocol** each side implements the protocol once, which is fifteen. Anthropic introduced it in November 2024, and it now belongs to the Agentic AI Foundation under the Linux Foundation.

```mermaid
flowchart LR
  H[Assistant<br/>MCP client] --> G[Gateway<br/>identity, policy, logs]
  G --> S1[Server: ticketing]
  G --> S2[Server: documents]
  G --> S3[Server: read-only SQL]
```

The specification dated **2026-07-28** changed the design in ways that infrastructure people will notice:

- **Stateless core.** The opening handshake and the session header are gone, so any server replica can answer any request behind an ordinary load balancer.
- **Routable headers.** The method and tool name are in HTTP headers, so a gateway can apply policy without parsing the body.
- **Tighter authorisation**, and a deprecation period of at least twelve months for older features, including the old HTTP+SSE transport.

MCP standardises the connection, not the trust. A malicious document or server can still carry instructions to the model, so treat tool results as untrusted input.

## Choosing the simplest design

1. Is the answer in the prompt already? Use a **plain call**.
2. Does it depend on company documents? Add **RAG**.
3. Are the steps known in advance? Write a **workflow** in ordinary code with model calls inside it.
4. Do the steps depend on what is found on the way? Only now use an **agent**.

Each level costs more to test than the one before.

```flashcards
What does RAG change: the model or the prompt? | The prompt. Retrieved passages are added; the model's weights stay the same.
Why combine vector and keyword search? | Vectors find meaning; keywords find exact tokens such as part numbers.
First check when a RAG answer is wrong? | Whether the right passage was retrieved.
Ten steps at 95% success each: overall success? | About 60%.
What does MCP standardise? | How AI applications connect to tools and data. It does not make those tools trustworthy.
Biggest change in the 2026-07-28 MCP specification? | A stateless core: no handshake or session header, so any replica can serve a request.
Workflow or agent? | Workflow when the steps are known in advance; agent when they depend on findings.
```

## References

- Lewis, P. et al. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks.* [arXiv:2005.11401](https://arxiv.org/abs/2005.11401)
- MCP blog, *The 2026-07-28 specification*: [blog.modelcontextprotocol.io](https://blog.modelcontextprotocol.io/posts/2026-07-28/)
- Anthropic (2024), *Introducing the Model Context Protocol*: [anthropic.com](https://www.anthropic.com/news/model-context-protocol)
- LangGraph documentation: [docs.langchain.com](https://docs.langchain.com/oss/python/langgraph/overview)
- Yao, S. et al. (2022). *ReAct: Synergizing Reasoning and Acting in Language Models.* [arXiv:2210.03629](https://arxiv.org/abs/2210.03629)
