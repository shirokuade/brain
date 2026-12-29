---
title: AI platform deep dive 2: the LLM gateway, single sign-on and observability
group: cloud
summary: The door to all models: a configuration explained line by line, people and programs with different identities, what a trace shows, the difficult question of storing prompts, and the attack of March 2026 as a lesson.
order: 6.2
tags: litellm, llm gateway, virtual keys, budgets, rate limits, fallback, routing, keycloak, oidc, sso, groups, langfuse, tracing, prometheus, grafana, dcgm, audit, open webui
links: ai-platform-architecture, vllm-internals-tuning, ai-platform-kubernetes, ai-use-cases-interview, observability-opentelemetry, ai-governance, llmops-evaluation, zero-trust-security, era-ai-platform
---

*Part 2 of the [[ai-platform-architecture|AI platform chapter]]. Previous: [[vllm-internals-tuning|inside vLLM]]. Next: [[ai-platform-kubernetes|inference on Kubernetes]].*

In the proof of concept that I run, a **LiteLLM** gateway stands before **vLLM**, **Keycloak** does the sign-on, and **Langfuse** and **Grafana** show what happens. This page explains the pattern with an example configuration.

::: gap Interview the copy of me
- How were teams onboarded: per-team keys, budgets, model allow-lists?
- What did we decide on prompt logging and retention?
- Which Grafana dashboards proved most useful in the PoC?
:::

## 1. A configuration, explained

```yaml
model_list:
  - model_name: chat-default                  # the name that applications use
    litellm_params:
      model: hosted_vllm/Qwen/Qwen3-32B-FP8
      api_base: http://vllm-a:8000/v1
  - model_name: chat-default                  # same name: load is shared
    litellm_params:
      model: hosted_vllm/Qwen/Qwen3-32B-FP8
      api_base: http://vllm-b:8000/v1
  - model_name: chat-small
    litellm_params:
      model: hosted_vllm/Qwen/Qwen3-8B
      api_base: http://vllm-c:8000/v1

litellm_settings:
  fallbacks: [{"chat-default": ["chat-small"]}]
  success_callback: ["langfuse"]
  failure_callback: ["langfuse"]

general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY
  database_url: os.environ/DATABASE_URL
```

Three decisions are hidden here:

- **Two entries with the same name** are two servers for one service. One can be updated while the other works.
- **The fallback** gives a weaker answer instead of none. This is right for chat. For a program that extracts amounts from invoices, a silent change to a weaker model is *dangerous*. There an error is better. Decide it per use.
- **Secrets come from the environment.** If a master key is ever in Git, it is no longer secret.

Then each team gets its own key:

```bash
curl -X POST http://gateway:4000/key/generate \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" -H "Content-Type: application/json" \
  -d '{"key_alias": "invoice-app", "models": ["chat-default"], "rpm_limit": 60, "duration": "180d"}'
```

A key with an expiry date and an owner. Keys without them collect like old service accounts, and nobody dares to delete them.

**Why limits?** Suppose that the servers manage 240 requests a minute. One script with a mistake can send 600. Without limits, everybody waits. With 60 per key, the script gets errors and the others notice nothing.

## 2. Two kinds of identity

::: remember People have names, programs have keys
**People** sign in with single sign-on, and lose access on the day when they leave. **Programs** use a key with an owner and an end date. Never give a person's key to a program.
:::

```mermaid
sequenceDiagram
  participant P as Person
  participant C as Chat page
  participant K as Keycloak
  participant G as Gateway
  P->>C: Open the page
  C->>K: Who is this?
  P->>K: Sign in, second factor
  K-->>C: Token with name and groups
  C->>G: Question, with the person's identity
  G->>G: Allowed? Within the limit?
```

Keycloak can use the existing directory as its source, so that nobody creates accounts twice. The **groups** in the token are the valuable part. They decide which models a person sees and which documents the search may use ([[rag-deep-dive]]).

A frequent gap: the chat page calls the gateway with *one* key for all users. Then the log knows that "the chat page" asked 40,000 questions, and nothing more. Pass the user's identity with each request.

## 3. Three views

| View | Tool | Typical question |
|---|---|---|
| **Traces** | Langfuse | Why was *this* answer wrong? |
| **Service** | Metrics of vLLM and gateway in Grafana | Is it fast enough for everybody? |
| **Hardware** | NVIDIA's exporter in Grafana | Is a GPU failing or too hot? |

A trace of a question with search looks like this (invented):

```text
question → answer            6.4 s   total
  search                     0.3 s   5 passages
  sort passages              0.2 s
  waiting in the queue       2.9 s   ← here
  reading the prompt         0.8 s   4,200 tokens
  writing the answer         2.2 s   110 tokens
```

"The AI is slow" becomes "45% of the time is waiting in the queue". That is a question of capacity, and no other prompt will improve it.

**Four panels for the beginning:** time to first token per model, queue and cache, requests and tokens per team, errors by kind. The third panel also answers the question of who really uses the platform.

## 4. May we store what people write?

Full traces help with finding mistakes. But people write surprising things into a chat: salaries, illnesses, complaints about a manager, passwords. After three months, the trace database is one of the most sensitive systems in the company.

Decide this **before** the first user, together with those responsible for privacy and security:

| Question | A reasonable start |
|---|---|
| Is the text stored? | Yes in the pilot, with a clear notice on the page |
| How long? | 30 days, then only numbers |
| Who can read it? | A few named people, and their access is logged |
| Is personal data masked? | Known patterns before storing. It will not find everything |
| Where? | In the same place as the platform. An own platform that sends its traces to a foreign cloud has missed its purpose |

In many European countries, employee representatives must be heard, because such logs can be used to watch people. Ask early ([[ai-governance]]).

## 5. The gateway is a target

On **24 March 2026**, somebody published manipulated versions of LiteLLM, **1.82.7 and 1.82.8**, on the Python package index. They stole environment variables, SSH keys, cloud credentials and database passwords. They were available for about 40 minutes. According to the project, the official container image was not affected, because it uses fixed versions.

It is a perfect lesson, since a gateway holds the keys to everything:

1. **Fixed versions** and never "the newest". An automatic build during those 40 minutes was enough.
2. **Own copies** of images and packages, taken over after a check.
3. **No free access to the internet** from the gateway. Stolen keys must get out somehow.
4. **A list of all secrets** on this machine, and practice in replacing them within an hour.

**Availability.** Every request passes the gateway. Run at least two copies with a shared database and Redis for common limits. Check what happens if the database is away, because key checks and cost records depend on it. And monitor from outside, since a gateway that stands still cannot report itself.

```flashcards
What do two entries with the same model_name mean? | Two servers share the load of one service.
When is a fallback to a weaker model wrong? | When a program relies on the result, such as extracting amounts.
What should every key have? | An owner, allowed models, a limit and an end date.
What is lost if the chat page uses one key for all? | Knowing who asked, so no limits and no trace per person.
Why is a trace database sensitive? | People write private and confidential things into a chat.
Lesson of LiteLLM 1.82.7 and 1.82.8? | Fix versions, use own copies, block outgoing traffic, be able to replace all secrets.
```

## References

- LiteLLM, *Fallbacks and reliability*: [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/reliability)
- LiteLLM, *Best practices for production*: [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/prod)
- LiteLLM (2026), *Security update: suspected supply chain incident*: [docs.litellm.ai](https://docs.litellm.ai/blog/security-update-march-2026)
- Keycloak, *Documentation*: [keycloak.org](https://www.keycloak.org/documentation)
- Langfuse, *Documentation*: [langfuse.com](https://langfuse.com/docs)
- OpenID Foundation, *OpenID Connect Core*: [openid.net](https://openid.net/specs/openid-connect-core-1_0.html)
