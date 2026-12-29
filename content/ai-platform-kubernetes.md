---
title: AI platform deep dive 3: running LLM inference on Kubernetes in production
group: cloud
summary: What is different when Kubernetes runs language models: starts that take minutes, updates without a spare GPU, scaling by queue, safe changes of models, isolation, and a checklist before calling it production.
order: 6.3
tags: kubernetes, vllm, gpu, nvidia gpu operator, deployment, readiness probe, model cache, pvc, autoscaling, hpa, keda, canary, model rollout, network policy, egress, model provenance, kserve, llm-d, production readiness
links: ai-platform-architecture, vllm-internals-tuning, llm-gateway-observability, ai-use-cases-interview, kubernetes, gpu-infrastructure, vera-paper, zero-trust-security, bcp-dr-fundamentals
---

*Part 3 of the [[ai-platform-architecture|AI platform chapter]]. Previous: [[llm-gateway-observability|gateway and observation]]. Next: [[rag-deep-dive|answers from documents]].*

My experience with Kubernetes comes from research on Google's service ([[vera-paper]]). This page combines it with public documentation about running models. It describes **typical practice**. It says nothing about how my employer's platform is installed.



## 1. Why a model is not a normal application

Kubernetes was made for small programs that start in seconds and can be replaced at any time. A model server breaks these assumptions:

| Assumption | Reality with a model |
|---|---|
| Starts in seconds | Loads 33 GB first |
| There is always space for one more | GPUs are counted and expensive |
| Load is visible in the CPU | The CPU is nearly idle |
| A new version behaves like the old one | A new model gives other answers |

Every section below answers one of these rows.

## 2. An example

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: vllm-chat }
spec:
  replicas: 2
  strategy:
    rollingUpdate: { maxSurge: 0, maxUnavailable: 1 }   # no spare GPU
  selector: { matchLabels: { app: vllm-chat } }
  template:
    metadata: { labels: { app: vllm-chat } }
    spec:
      terminationGracePeriodSeconds: 120                # finish open answers
      tolerations: [{ key: nvidia.com/gpu, operator: Exists }]
      containers:
      - name: vllm
        image: registry.example/vllm:<fixed version>
        args: ["--model", "/models/qwen3-32b-fp8", "--served-model-name", "chat-default"]
        resources: { limits: { nvidia.com/gpu: 1 } }
        startupProbe:
          httpGet: { path: /health, port: 8000 }
          periodSeconds: 10
          failureThreshold: 60                          # up to 10 minutes
        readinessProbe:
          httpGet: { path: /health, port: 8000 }
        volumeMounts: [{ name: models, mountPath: /models, readOnly: true }]
      volumes:
      - name: models
        persistentVolumeClaim: { claimName: model-store }
```

**The start.** 33 GB at 200 MB/s take **almost 3 minutes**, and at 2 GB/s 17 seconds. A *startup probe* tells Kubernetes to be patient. Without it, a liveness probe kills the server after a minute, it starts again, and is killed again. The status says `CrashLoopBackOff`, and nothing is broken.

**The update.** The normal behaviour is: start a new one first, then stop the old one. This needs a **free GPU**. If all are in use, the new pod waits forever as `Pending`, and the update hangs. `maxSurge: 0` stops one first. During this time you have one server of two, so the update belongs in a quiet hour.

**The model files** come from your own storage. If a server downloads them from the internet at each start, your recovery depends on someone else's website.

**The GPU nodes** carry a *taint*, so that ordinary programs do not take their memory and processors.

## 3. Scaling by queue

The processor shows 5% while people wait. Useful signals are `vllm:num_requests_waiting` and the use of the cache, delivered by Prometheus and a tool such as KEDA.

But think about time. An invented case: the queue grows at 09:00. Scaling reacts after 1 minute, the pod starts and loads for 4 minutes. Help comes at **09:05**, and until then people have gone. So:

- Scale **early**, at a small queue, and scale down late.
- If the peak comes every day at 09:00, scale by the *clock* at 08:45. This is not elegant, and it works.
- On your own hardware, there is no "more". Scaling only moves GPUs between models. Use *priorities*: the chat at daytime, evaluation runs at night.

**Distribution between servers.** A normal load balancer sends each question to any server. But the server which already has the beginning of the conversation in its cache answers faster. Newer projects such as **llm-d** and the *Inference Extension* of the Kubernetes Gateway API choose the server by cache and queue. With two servers you do not need them. With twenty, they are worth a test.

## 4. Changing a model

A new model is not an update. It is a new employee: probably better, and different.

```mermaid
flowchart LR
  E[Test set<br/>offline] --> N[New model beside<br/>the old one]
  N --> P[5% of requests<br/>or one team]
  P --> C{Better?}
  C -->|yes| A[Change the name<br/>in the gateway]
  C -->|no| O[Old model stays]
  A --> K[Keep the old one<br/>for two weeks]
```

The place of the change is the **gateway** and not Kubernetes. Then the way back takes seconds and not minutes. During the test you need GPUs for both. Plan this reserve, or you will test in the evening and hope.

## 5. Isolation

| Control | Against what |
|---|---|
| Only the gateway may reach the model servers | Programs that go around limits and logs |
| Model servers have **no way to the internet** | Data that leaves, manipulated packages that "call home" |
| Models only from an own store, with checksums, in the *safetensors* format | Older formats can execute code when loading |
| Fixed versions of images | See the attack in [[llm-gateway-observability]] |
| Separate namespaces with rights | Everybody installs models |

Test the second line: open a shell in the pod and try to reach an outside address. A rule that nobody has tested is an intention ([[zero-trust-security]]).

## 6. Failure and recovery

- Two copies on **different nodes**, enforced with an anti-affinity rule.
- If the large model is away, the gateway offers a smaller one, *where this is acceptable*.
- Configuration in Git, models and the database of the gateway in the backup. The search index can be calculated again, but how many days does this take? Measure it once.
- GPUs at the second site are expensive. For an assistant, "available again in two days, until then a cloud model for harmless data" may be a good answer. The business decides this in the impact analysis, and not the platform team after the failure ([[bia-dr-strategy]]).

::: remember Slow to start, scarce, silent, different
Models **start slowly** (startup probe), GPUs are **scarce** (no surge), the CPU is **silent** (scale by queue), and answers are **different** (test before changing).
:::

## 7. Is it production?

- [ ] Somebody has the duty to react, and users know the support hours
- [ ] Targets for availability and first token, visible to all
- [ ] One node switched off during working hours, and nobody noticed
- [ ] Load test with real lengths
- [ ] Limits and end dates on all keys
- [ ] Decision on stored texts, signed
- [ ] Test set runs before each change
- [ ] Restored once from Git and backup on empty machines

If the second and the last are missing, it is a pilot, however many people use it. This is no shame, but say so.

```flashcards
Why does a model server need a startup probe? | Loading takes minutes, and otherwise it is killed and restarted forever.
Why maxSurge: 0? | A rolling update otherwise needs a free GPU and hangs as Pending.
Which signals scale inference? | Waiting requests and cache use, not CPU.
Why is scaling at 09:00 too late for a peak at 09:00? | Reaction and loading take minutes. Scale by the clock.
Where should a change of model happen? | In the gateway, so that the way back takes seconds.
Why the safetensors format? | Older formats can execute code when loading.
```

## References

- Kubernetes, *Schedule GPUs*: [kubernetes.io](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/)
- Kubernetes, *Liveness, readiness and startup probes*: [kubernetes.io](https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/)
- Kubernetes blog (2025), *Introducing Gateway API Inference Extension*: [kubernetes.io](https://kubernetes.io/blog/2025/06/05/introducing-gateway-api-inference-extension/)
- Red Hat (2026), *How llm-d routes model inference traffic*: [developers.redhat.com](https://developers.redhat.com/articles/2026/08/13/how-llm-d-routes-model-inference-traffic-amazon-eks)
- NVIDIA, *GPU Operator*: [docs.nvidia.com](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/index.html)
- OWASP, *Top 10 for LLM applications*: [genai.owasp.org](https://genai.owasp.org/llm-top-10/)
