---
title: AI platform deep dive 2: the LLM gateway, single sign-on and observability
group: cloud
summary: The control plane of an enterprise LLM platform. Why a gateway, a worked LiteLLM configuration (models, routing, fallbacks, virtual keys, budgets), Keycloak OIDC for users and groups, tracing with Langfuse, GPU and service metrics in Grafana, and the audit trail governance needs.
order: 6.2
tags: litellm, llm gateway, virtual keys, budgets, rate limits, fallback, routing, keycloak, oidc, sso, groups, langfuse, tracing, prometheus, grafana, dcgm, audit, open webui
links: ai-platform-architecture, vllm-internals-tuning, ai-platform-kubernetes, ai-use-cases-interview, observability-opentelemetry, ai-governance, llmops-evaluation, zero-trust-security, era-ai-platform
---

*Part 2 of the [[ai-platform-architecture|AI platform chapter]]. Previous: [[vllm-internals-tuning|vLLM internals]]. Next: [[ai-platform-kubernetes|deploying on Kubernetes]].*

The PoC stack I designed puts a **LiteLLM** gateway in front of **vLLM**, with **Keycloak** for single sign-on and **Langfuse** plus **Grafana** for observability ([[era-ai-platform]]). The inference server makes tokens; the gateway makes it an **enterprise service**: who may use which model, how much, and what happened.

```mermaid
flowchart LR
  U[User / IDE plugin / app] --> UI[Chat front end<br/>or API client]
  UI -- OIDC login --> KC[Keycloak<br/>realm, groups]
  UI -- API key / token --> GW[LiteLLM gateway]
  GW --> V1[vLLM: chat model]
  GW --> V2[vLLM: coder model]
  GW --> V3[vLLM: embeddings]
  GW -- traces --> LF[Langfuse]
  GW -- metrics --> PR[Prometheus] --> GF[Grafana]
  V1 & V2 & V3 -- /metrics --> PR
  DCGM[GPU DCGM exporter] --> PR
```

## 1. Why a gateway is non-negotiable

Without a gateway, every application talks to every model server directly, with its own credentials, no limits and no central log. The gateway gives:

| Capability | Why it matters |
|---|---|
| **One API** (OpenAI-compatible) for all models, local or cloud | Apps don't change when models do |
| **Virtual keys** per team or app, with allowed models | Least privilege; revoke one team without touching others |
| **Budgets and rate limits** | Fair sharing of scarce GPUs; cost control for cloud models |
| **Routing and fallbacks** | Load balancing across replicas; fall back to another model when one is down or overloaded |
| **Central logging and tracing** | Audit trail and debugging ([[ai-governance]]) |
| **Guardrail hooks** | PII masking, prompt-injection checks before requests reach models ([[llmops-evaluation]]) |

## 2. A worked LiteLLM configuration (teaching example)

```yaml
model_list:
  - model_name: qwen-chat                       # name clients request
    litellm_params:
      model: hosted_vllm/Qwen/Qwen2.5-32B-Instruct
      api_base: http://vllm-chat-a:8000/v1
  - model_name: qwen-chat                       # second replica, same name = load balanced
    litellm_params:
      model: hosted_vllm/Qwen/Qwen2.5-32B-Instruct
      api_base: http://vllm-chat-b:8000/v1
  - model_name: qwen-coder
    litellm_params:
      model: hosted_vllm/Qwen/Qwen2.5-Coder-32B-Instruct
      api_base: http://vllm-coder:8000/v1

router_settings:
  routing_strategy: least-busy                  # send to the replica with fewest in-flight requests
  num_retries: 2
  fallbacks: [{"qwen-coder": ["qwen-chat"]}]    # if the coder model fails, degrade to chat model

litellm_settings:
  success_callback: ["langfuse"]                # trace every call to Langfuse
  failure_callback: ["langfuse"]

general_settings:
  master_key: os.environ/LITELLM_MASTER_KEY     # admin key from a secret, never in the file
  database_url: os.environ/DATABASE_URL         # Postgres for keys, budgets, spend logs
```

Issuing a key for one team, limited to the coding model and a request rate:

```bash
curl -X POST http://litellm:4000/key/generate \
  -H "Authorization: Bearer $LITELLM_MASTER_KEY" -H "Content-Type: application/json" \
  -d '{"key_alias": "team-finance-apps", "models": ["qwen-coder"], "rpm_limit": 60, "max_budget": 100}'
```

For local models "budget" is a proxy for GPU share; for cloud models it is real money. The gateway's spend logs feed chargeback the same way infrastructure did ([[chargeback-finops]]).

## 3. Identity: Keycloak and OIDC

**Keycloak** is an open-source identity provider speaking **OpenID Connect (OIDC)** and SAML. In a typical setup:

1. A **realm** for the platform, federated to the corporate directory (LDAP/AD or Entra ID) so users log in with their company identity.
2. An **OIDC client** for each front end (chat UI, admin portals), with allowed redirect URIs.
3. **Groups or roles** (for example `ai-users`, `ai-developers`, `ai-admins`) carried in the token and mapped to what each user can do: which models, whether chat history is kept, admin rights.
4. Applications calling the API use **virtual keys** from the gateway, tied to a team and owner.

::: remember Two identities, one audit trail
**People** authenticate with SSO (OIDC from Keycloak); **applications** authenticate with gateway keys. Both end up in the same trace store, so every request can be traced to a person or a system.
:::

## 4. Observability: three views

| View | Tool | Questions it answers |
|---|---|---|
| **Traces** | **Langfuse** | What prompt, what response, which model, how many tokens, how long, which user/key; evaluation scores per trace |
| **Service metrics** | vLLM and gateway `/metrics` → **Prometheus → Grafana** | TTFT, tokens/s, queue depth, KV cache usage, error rates per model |
| **GPU metrics** | **NVIDIA DCGM exporter** → Prometheus → Grafana | GPU utilisation, memory, temperature, power, XID errors |

Dashboards practitioners build first:

1. **Per-model SLO panel**: TTFT p95, tokens/s per user, error rate, against targets ([[sla-slo-kpi]]).
2. **Capacity panel**: queue depth and KV cache usage over time, the triggers for adding replicas.
3. **Usage panel**: requests and tokens by team/key, for chargeback and adoption reporting.
4. **GPU health panel**: utilisation and errors per GPU.

## 5. Privacy and governance settings to decide early

- **Prompt and response logging**: full text helps debugging and evaluation, but prompts may contain personal or confidential data. Decide retention, access and masking with legal/privacy before go-live.
- **Data residency**: an on-prem platform's main promise is that company data stays in-house; make sure traces, logs and vector stores stay in-house too.
- **Model access policy**: which models may process which data classifications.
- These map to the EU AI Act's record-keeping and transparency expectations and ISO/IEC 42001 controls ([[ai-governance]]).

::: gap Interview the copy of me
- How were teams onboarded: per-team keys, budgets, model allow-lists?
- What did we decide on prompt logging and retention?
- Which Grafana dashboards proved most useful in the PoC?
:::

```flashcards
Why put a gateway in front of vLLM? | One API, keys per team, budgets/limits, routing/fallbacks, central logging.
LiteLLM prefix for a self-hosted vLLM model? | hosted_vllm/.
What does a LiteLLM virtual key carry? | Allowed models, rate limits, budget, owner/alias.
Which protocol does Keycloak use for SSO here? | OpenID Connect (OIDC).
Tool for per-request LLM traces? | Langfuse.
Exporter for GPU metrics? | NVIDIA DCGM exporter.
Key privacy decision for LLM logging? | Whether and how long to store prompt/response text, and who can see it.
```

## References

- LiteLLM documentation (proxy configuration, virtual keys, routing, callbacks): [docs.litellm.ai](https://docs.litellm.ai/docs/simple_proxy)
- LiteLLM, *vLLM provider* (`hosted_vllm/` prefix): [docs.litellm.ai](https://docs.litellm.ai/docs/providers/vllm)
- Keycloak documentation (realms, OIDC clients, identity brokering): [keycloak.org](https://www.keycloak.org/documentation)
- Langfuse documentation (tracing, LiteLLM integration, evaluations): [langfuse.com](https://langfuse.com/docs)
- vLLM documentation (metrics): [docs.vllm.ai](https://docs.vllm.ai/)
- OpenID Foundation, *OpenID Connect Core 1.0*: [openid.net](https://openid.net/specs/openid-connect-core-1_0.html)
