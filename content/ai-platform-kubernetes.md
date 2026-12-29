---
title: AI platform deep dive 3: running LLM inference on Kubernetes in production
group: cloud
summary: Taking an inference PoC to production. vLLM on Kubernetes with GPU scheduling, model caching and health probes, autoscaling on queue depth, rolling out new models safely, network isolation and model provenance, resilience and DR for AI services, and the production-readiness checklist.
order: 6.3
tags: kubernetes, vllm, gpu, nvidia gpu operator, deployment, readiness probe, model cache, pvc, autoscaling, hpa, keda, canary, model rollout, network policy, egress, model provenance, kserve, llm-d, production readiness
links: ai-platform-architecture, vllm-internals-tuning, llm-gateway-observability, ai-use-cases-interview, kubernetes, gpu-infrastructure, vera-paper, zero-trust-security, bcp-dr-fundamentals
---

*Part 3 of the [[ai-platform-architecture|AI platform chapter]]. Previous: [[llm-gateway-observability|gateway and observability]]. Next: [[ai-use-cases-interview|use-case framework and interview questions]].*

A proof of concept proves value; production proves reliability. This page describes **how practitioners typically run LLM inference on Kubernetes**, the natural home for the platform, and connects it to my Kubernetes research ([[vera-paper]]). It is labelled typical practice; the PoC's own deployment details stay internal.

## 1. vLLM as a Kubernetes Deployment (teaching example)

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: vllm-chat, namespace: ai-serving }
spec:
  replicas: 2
  selector: { matchLabels: { app: vllm-chat } }
  template:
    metadata: { labels: { app: vllm-chat } }
    spec:
      containers:
      - name: vllm
        image: vllm/vllm-openai:<pinned-version>
        args: ["--model", "/models/qwen-32b-instruct", "--served-model-name", "qwen-chat",
               "--tensor-parallel-size", "2", "--max-model-len", "32768"]
        ports: [{ containerPort: 8000 }]
        resources:
          limits: { nvidia.com/gpu: 2 }              # scheduled only on nodes with 2 free GPUs
        readinessProbe:
          httpGet: { path: /health, port: 8000 }
          initialDelaySeconds: 120                    # model load takes minutes
          periodSeconds: 10
        volumeMounts:
        - { name: models, mountPath: /models, readOnly: true }
        - { name: shm, mountPath: /dev/shm }          # tensor parallel needs shared memory
      volumes:
      - name: models
        persistentVolumeClaim: { claimName: model-store }   # pre-downloaded, approved weights
      - name: shm
        emptyDir: { medium: Memory, sizeLimit: 16Gi }
      nodeSelector: { nvidia.com/gpu.present: "true" }
      tolerations: [{ key: nvidia.com/gpu, operator: Exists, effect: NoSchedule }]
```

Design points behind the YAML:

- The **NVIDIA GPU Operator** provides drivers, the device plugin (so `nvidia.com/gpu` is schedulable) and DCGM metrics ([[gpu-infrastructure]]).
- **Taint GPU nodes** so ordinary pods never land on expensive hardware.
- **Readiness probes with long delays**: loading tens of gigabytes of weights takes minutes; a pod must not receive traffic before `/health` is OK.
- **Model weights from an internal store** (PVC or object storage), not downloaded from the internet at start-up: faster starts, reproducible versions, and no external dependency.

## 2. Scaling: the right signal

CPU-based autoscaling is useless for GPU inference. Practitioners scale on **queue depth** (`vllm:num_requests_waiting`) or **KV cache usage**, using the Horizontal Pod Autoscaler with custom metrics (Prometheus Adapter) or **KEDA**. Constraints:

- Each new replica needs free GPUs and minutes to load: **scale early**, and keep a minimum of two replicas for availability.
- GPU capacity is finite on-prem, so autoscaling redistributes a fixed pool between models rather than growing without limit; priority classes decide who wins.
- Newer projects (KServe, the vLLM production stack, llm-d) add model-aware routing such as sending requests to the replica that already holds the matching prefix in its KV cache.

## 3. Rolling out a new model safely

A model change is a **behaviour change**, not just a version bump:

1. Run the **evaluation suite** on the new model offline ([[llmops-evaluation]]).
2. Deploy it as a new Deployment with a new served name (`qwen-chat-v2`).
3. In the **gateway**, send a small share of traffic or selected pilot teams to it (canary), compare quality scores, latency and complaints.
4. Shift traffic gradually; keep the old model running until the new one is accepted; then retire it.

## 4. Security for an on-prem AI platform

| Control | Why |
|---|---|
| **NetworkPolicies**: only the gateway may reach model servers; model pods have **no internet egress** | Data can't leave; prevents bypassing the gateway |
| **Model provenance**: weights from approved sources, hashes recorded, scanned, stored internally | Supply-chain risk (tampered weights, unsafe serialisation formats) |
| **Secrets** in a vault, not in manifests | Gateway master key, database credentials |
| **RBAC** on namespaces | Only the platform team deploys models |
| **Image pinning and scanning** | Reproducible, patched serving images |

These follow the same zero-trust principles as the rest of the estate ([[zero-trust-security]]).

## 5. Resilience and DR for AI services

- **Replicas across nodes** (pod anti-affinity) so one GPU server failure doesn't stop a model.
- **Degradation path** in the gateway: fall back to a smaller model when the main one is down.
- **DR**: model weights and gateway configuration backed up and reproducible from Git (GitOps); the platform can be rebuilt at another site if GPU capacity exists there. Many organisations accept a longer RTO for AI assistants than for ERP: decide it in the BIA, not after an outage ([[bia-dr-strategy]]).

## 6. Production-readiness checklist (typical practice)

- [ ] SLOs defined (TTFT, tokens/s, availability) and dashboards live
- [ ] Capacity tested with realistic prompts; scale-out triggers set
- [ ] Gateway keys, budgets and model allow-lists per team
- [ ] Logging and retention approved by privacy/legal
- [ ] Evaluation suite and canary process for model changes
- [ ] Network isolation, no egress, provenance of weights
- [ ] Runbooks: GPU failure, model server crash loop, gateway outage, KV cache saturation
- [ ] On-call ownership and support model agreed

```flashcards
Kubernetes resource name for requesting GPUs? | nvidia.com/gpu.
Why long readiness probe delays for vLLM? | Loading model weights takes minutes.
Best autoscaling signal for LLM inference? | Queue depth (requests waiting) or KV cache usage, not CPU.
Why no internet egress for model pods? | Prevent data leaving and bypassing the gateway.
How to roll out a new model safely? | Offline evals, new deployment, canary via gateway, gradual shift, keep old model until accepted.
Why taint GPU nodes? | Keep ordinary pods off expensive GPU hardware.
```

## References

- vLLM documentation, *Deploying with Kubernetes* and production stack: [docs.vllm.ai](https://docs.vllm.ai/)
- NVIDIA, *GPU Operator documentation*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html)
- Kubernetes, *Schedule GPUs*: [kubernetes.io](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/)
- Kubernetes, *Horizontal Pod Autoscaling*: [kubernetes.io](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/)
- OWASP, *Top 10 for LLM Applications* (supply chain, model theft): [genai.owasp.org](https://genai.owasp.org/llm-top-10/)
