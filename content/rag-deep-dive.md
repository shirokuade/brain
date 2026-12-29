---
title: AI platform deep dive 4: building RAG that actually answers correctly
group: cloud
summary: Retrieval-augmented generation as an engineering discipline. The ingestion pipeline, chunking choices, embeddings and vector indexes (HNSW), hybrid search with BM25 and reciprocal rank fusion, re-ranking, permission-aware retrieval, evaluation with retrieval and answer metrics, and the common failure modes.
order: 6.4
tags: rag, retrieval augmented generation, chunking, embeddings, vector database, hnsw, pgvector, bm25, hybrid search, reciprocal rank fusion, reranker, cross-encoder, access control, evaluation, ragas, faithfulness, recall@k, hallucination
links: rag-and-agents, ai-platform-architecture, vllm-internals-tuning, llm-gateway-observability, ai-use-cases-interview, llmops-evaluation, ai-governance, multi-agent-systems
---

*Part 4 of the [[ai-platform-architecture|AI platform chapter]]. Overview of RAG and agents: [[rag-and-agents]].*

Business chatbots on an in-house platform usually need to answer from **company documents**: policies, procedures, contracts, technical manuals. **Retrieval-augmented generation (RAG)** retrieves the relevant passages and gives them to the model as context (Lewis et al., 2020). A demo takes an afternoon; a RAG system people trust takes engineering. This page is **typical practice**, with the reasoning behind each choice.

```mermaid
flowchart LR
  subgraph Ingest[Ingestion, offline]
    D[Documents<br/>PDF, Word, wiki] --> P[Parse + clean<br/>tables, headings] --> C[Chunk<br/>+ metadata, ACL] --> E[Embed] --> IX[(Vector index<br/>+ keyword index)]
  end
  subgraph Query[Query, online]
    Q[Question] --> QE[Embed / rewrite] --> R[Hybrid retrieve<br/>top 50] --> RR[Re-rank<br/>top 5] --> G[LLM answers<br/>with citations]
  end
  IX --> R
```

## 1. Ingestion: garbage in, hallucination out

Most RAG quality problems are **ingestion problems**:

- **Parsing**: PDFs lose structure; tables become word soup; scanned documents need OCR. Use a parser that keeps headings and tables, and check samples by eye.
- **Metadata**: keep title, section, date, owner, document version and **access-control list (ACL)** with every chunk. Metadata enables filtering ("only current policies") and citations.
- **Freshness**: a re-ingestion pipeline triggered by document changes; delete chunks of withdrawn documents, otherwise the bot quotes superseded policies.

## 2. Chunking: the size trade-off

| Chunk size | Good for | Risk |
|---|---|---|
| Small (100–300 tokens) | Precise retrieval of facts | Loses context; answer needs several chunks |
| Medium (300–800 tokens) | Most documents | The usual default |
| Large (1,000+ tokens) | Narrative documents | Dilutes the embedding; fewer chunks fit in context |

Practical patterns: split on **document structure** (headings, sections) rather than fixed character counts; add **overlap** (10–20%) so sentences aren't cut; prepend the **document title and section path** to each chunk so it makes sense alone.

## 3. Embeddings and vector indexes

An **embedding model** maps text to a vector so that similar meanings are close. The platform can serve an open embedding model with vLLM behind the same gateway ([[llm-gateway-observability]]), so documents never leave the company.

Vector search at scale uses **approximate nearest neighbour** indexes. The most common is **HNSW** (Hierarchical Navigable Small World graphs; Malkov and Yashunin, 2018): a layered graph searched greedily from coarse to fine. Trade-offs are set by parameters such as `M` (links per node, memory) and `ef_search` (search breadth, recall vs latency).

Store choice is less important than people think: **PostgreSQL with pgvector** is often enough and is easy for an infrastructure team to operate, back up and secure; dedicated vector databases (Qdrant, Milvus, Weaviate, OpenSearch) help at larger scale.

```sql
-- pgvector teaching example
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE chunks (id bigserial PRIMARY KEY, doc_id text, section text,
                     acl_groups text[], content text, embedding vector(1024));
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
-- top 50 by cosine distance, only chunks the user may see
SELECT id, content FROM chunks
WHERE acl_groups && ARRAY['finance','all-staff']
ORDER BY embedding <=> $1 LIMIT 50;
```

## 4. Hybrid search and re-ranking

Pure vector search misses **exact terms**: part numbers, contract IDs, acronyms. Keyword search (**BM25**; Robertson and Zaragoza, 2009) catches them. **Hybrid search** runs both and merges the lists, typically with **reciprocal rank fusion (RRF)** (Cormack et al., 2009):

```text
RRF score(d) = Σ over result lists  1 / (k + rank of d in that list)     (k ≈ 60)
```

Then a **cross-encoder re-ranker** reads the question and each candidate together and scores relevance properly, keeping the best 3–8 chunks for the prompt. Retrieve wide (recall), re-rank narrow (precision).

## 5. Permission-aware retrieval: the security requirement

A chatbot must **never reveal a document the user couldn't open**. Filter by the user's groups (from Keycloak/OIDC tokens) **in the retrieval query**, before anything reaches the model, as in the SQL above. Filtering after generation is too late, and asking the model to "not mention confidential things" is not a control. This is a frequent finding in RAG security reviews and is part of the OWASP LLM risk list (sensitive information disclosure).

## 6. Generation: prompt for grounded answers

The prompt tells the model to answer **only from the provided context**, to **cite** the chunk sources, and to say "I don't know" when the context doesn't contain the answer. Showing citations to users builds trust and makes errors visible.

## 7. Evaluation: measure retrieval and answers separately

| Layer | Metric | Question it answers |
|---|---|---|
| Retrieval | **Recall@k**, MRR | Did the right chunk appear in the top k? |
| Answer | **Faithfulness / groundedness** | Is every claim supported by the retrieved context? |
| Answer | **Answer relevance / correctness** | Does it answer the question, matching a reference answer? |
| Product | Thumbs up/down, escalations | Do users trust it? |

Build a **golden set** of 50–200 real questions with known answers and source documents, written with the business owners. Run it on every change (chunking, embedding model, LLM, prompt). Frameworks such as **RAGAS** (Es et al., 2023) automate LLM-as-judge metrics; spot-check the judge by hand ([[llmops-evaluation]]).

## 8. Failure modes

| Symptom | Likely cause | Fix |
|---|---|---|
| Confident wrong answer | Right chunk not retrieved | Check recall@k; hybrid search; better chunking |
| "I don't know" when the answer exists | Parsing lost the table/section | Fix parser; inspect stored chunk |
| Quotes an old policy | Stale index | Delete-on-withdraw; filter by status/date |
| Leaks restricted info | No ACL filter in retrieval | Filter by user groups in the query |
| Slow answers | Too many/large chunks; long prefill | Fewer, re-ranked chunks; prefix caching ([[vllm-internals-tuning]]) |

```flashcards
Where do most RAG quality problems come from? | Ingestion: parsing, chunking, metadata, freshness.
Why hybrid search? | Vectors catch meaning, BM25 catches exact terms like IDs and acronyms.
What is reciprocal rank fusion? | Merging ranked lists by summing 1/(k + rank) per document.
Role of a re-ranker? | Cross-encoder rescoring of candidates for precision; retrieve wide, re-rank narrow.
Where must access control be enforced in RAG? | In the retrieval query, filtered by the user's groups, before the model sees anything.
Retrieval metric? | Recall@k (and MRR).
Answer metric for hallucination? | Faithfulness / groundedness to the retrieved context.
Common vector index algorithm? | HNSW.
```

## References

- Lewis, P. et al. (2020). *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks.* NeurIPS 2020. [arXiv:2005.11401](https://arxiv.org/abs/2005.11401)
- Malkov, Y. A., Yashunin, D. A. (2018). *Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs.* IEEE TPAMI. [arXiv:1603.09320](https://arxiv.org/abs/1603.09320)
- Robertson, S., Zaragoza, H. (2009). *The Probabilistic Relevance Framework: BM25 and Beyond.* Foundations and Trends in IR. [doi:10.1561/1500000019](https://doi.org/10.1561/1500000019)
- Cormack, G. V., Clarke, C. L. A., Büttcher, S. (2009). *Reciprocal Rank Fusion outperforms Condorcet and individual rank learning methods.* SIGIR '09. [doi:10.1145/1571941.1572114](https://doi.org/10.1145/1571941.1572114)
- Es, S. et al. (2023). *RAGAS: Automated Evaluation of Retrieval Augmented Generation.* [arXiv:2309.15217](https://arxiv.org/abs/2309.15217)
- pgvector: [github.com/pgvector/pgvector](https://github.com/pgvector/pgvector)
- OWASP, *Top 10 for LLM Applications*: [genai.owasp.org](https://genai.owasp.org/llm-top-10/)
