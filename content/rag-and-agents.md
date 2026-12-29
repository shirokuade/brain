---
title: RAG, agents and MCP
group: cloud
summary: How retrieval-augmented generation grounds answers in company documents, how agents use tools, and why the Model Context Protocol matters.
order: 7
tags: rag, retrieval augmented generation, embeddings, vector database, chunking, reranking, agents, langgraph, mcp, evaluation
links: rag-deep-dive, ai-platform-architecture, llm-serving-vllm, ai-governance, era-ai-platform, multi-agent-systems
---

The reference stack I designed includes **RAG pipelines, LangGraph orchestration and MCP servers** ([[ai-platform-architecture]]). These are the pieces that make a generic model useful on company knowledge.

## RAG in one picture

```mermaid
flowchart LR
  subgraph Ingest[Offline: ingestion]
    D[Documents<br/>SharePoint, PDFs, policies] --> C[Parse & chunk] --> E[Embed] --> VS[(Vector store<br/>+ metadata, ACLs)]
  end
  subgraph Query[Online: answering]
    Q[User question] --> QE[Embed question] --> R[Retrieve top-k<br/>+ keyword hybrid] --> RR[Rerank] --> P[Prompt = question + passages] --> LLM[LLM] --> A[Answer with citations]
  end
  VS --> R
```

**RAG** was introduced by Lewis et al. (2020): instead of relying on what the model memorised, retrieve relevant passages at query time and put them in the prompt. Benefits: fresher knowledge, citations, and **access control** (only retrieve what the user may see).

## Quality levers (typical practice)

| Lever | Why it matters |
|---|---|
| **Chunking** (size, overlap, structure-aware) | Bad chunks = irrelevant retrieval |
| **Hybrid search** (vector + keyword/BM25) | Catches exact terms like part numbers |
| **Reranking** | A cross-encoder reorders candidates for precision |
| **Metadata & ACL filters** | Security trimming per user; filter by date, department |
| **Evaluation set** (ground-truth Q&A) | Measure retrieval hit rate, faithfulness, answer relevance before and after changes |

::: remember RAG failures: "Wrong chunk, wrong rank, wrong right"
Bad **chunking**, bad **ranking**, or retrieving documents the user has **no right** to see. Test all three.
:::

## Agents and tools

An **agent** is an LLM in a loop: decide → call a tool → observe → decide again. **LangGraph** models that loop as a graph with state, letting you build supervisor/router patterns (one orchestrator routes to specialised agents) with explicit control. Agents need guardrails: tool allow-lists, human approval for actions, step limits and full tracing.

## MCP: the Model Context Protocol

**MCP** is an open protocol introduced by Anthropic in November 2024 for connecting AI applications to tools and data sources through a standard client–server interface (*"USB-C for AI tools"*). An enterprise can expose internal systems (ticketing, document stores, databases) once as MCP servers, and any compliant assistant can use them, with authentication and auditing at the server.

```mermaid
flowchart LR
  H[AI app / assistant<br/>MCP client] <--> S1[MCP server: ticketing]
  H <--> S2[MCP server: document store]
  H <--> S3[MCP server: SQL read-only]
```

```flashcards
What does RAG add to an LLM? | Retrieved passages at query time: fresher, citable, access-controlled answers.
Why hybrid search? | Vectors miss exact tokens (IDs, codes); keyword search catches them.
What is reranking? | A second, more precise model reorders retrieved candidates.
What is MCP? | Open protocol (Anthropic, Nov 2024) connecting AI apps to tools/data via MCP servers.
Agent loop? | Decide → act with a tool → observe → repeat, with guardrails.
```

## References

- Lewis, P. et al. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks.* NeurIPS 2020. [arXiv:2005.11401](https://arxiv.org/abs/2005.11401)
- Model Context Protocol specification and docs: [modelcontextprotocol.io](https://modelcontextprotocol.io/)
- Anthropic, *Introducing the Model Context Protocol* (Nov 2024): [anthropic.com/news](https://www.anthropic.com/news/model-context-protocol)
- LangGraph documentation: [langchain-ai.github.io/langgraph](https://langchain-ai.github.io/langgraph/)
- Es, S. et al. (2023). *RAGAS: Automated Evaluation of Retrieval Augmented Generation.* [arXiv:2309.15217](https://arxiv.org/abs/2309.15217)
