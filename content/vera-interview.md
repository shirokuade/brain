---
title: VERA deep dive 4: defending the research in interviews and talks
group: research
summary: How to present VERA to different audiences. A 30-second, 2-minute and 10-minute version, a slide outline, the hard questions a reviewer or hiring manager asks with full answers, and how to connect the research to platform, AI infrastructure and PhD roles in European companies.
order: 2.4
tags: vera, interview, research pitch, elevator pitch, defence, talk, slides, hard questions, reviewer, phd, platform engineering, ai infrastructure, sustainability
links: vera-paper, kubernetes-memory-internals, vera-mdp-reward, vera-methods-results, reinforcement-learning-ppo, era-kth
---

*Part 4 of the [[vera-paper|VERA chapter]]. Previous: [[vera-methods-results|methods and results]].*

A published paper is a strong signal in a European job market that values evidence, but only if I can explain it at the right level for each listener. This page is the rehearsal script.

## 1. Three lengths

**30 seconds (recruiter, networking):**
"At KTH I built VERA, a reinforcement-learning agent that sizes memory for HPC jobs on Kubernetes every two seconds. On live Google Cloud runs it reclaimed about a third of wasted memory headroom with at most one out-of-memory failure, where Kubernetes' default autoscaler actually over-allocated and would have failed in 30 runs. It's on arXiv."

**2 minutes (hiring manager):** problem (static percentile autoscaling kills or wastes for spiky jobs) → idea (observe live telemetry, act in small bounded steps, punish OOMs hard) → method (3,353 real traces, trace-replay simulators, PPO, 96 variants, live evaluation against VPA) → result (31.6% vs −7.9%, ≤1 OOM vs 30 insufficient) → why it matters to them (cost, reliability, the same loop for GPU and KV-cache memory).

**10 minutes (technical panel or seminar):** use the slide outline below.

## 2. Slide outline (10 minutes)

| # | Slide | Key visual |
|---|---|---|
| 1 | Why memory sizing matters for HPC on Kubernetes | Cost of one OOM: lost run hours |
| 2 | How Kubernetes decides memory today | Requests / limits / VPA P90 + 15% ([[kubernetes-memory-internals]]) |
| 3 | Three memory archetypes | Steady, sawtooth, spike traces |
| 4 | VERA as an MDP | State → action → reward loop ([[vera-mdp-reward]]) |
| 5 | Reward design and the exploit we closed | Reward priority stack |
| 6 | Training pipeline | Collect → simulate → train → evaluate |
| 7 | Results | 31.6% vs −7.9%, OOM comparison |
| 8 | Limits and threats to validity | Honest table ([[vera-methods-results]]) |
| 9 | Path to production and next steps | Shadow mode, in-place resize, GPU memory |

## 3. Hard questions, with full answers

**"Isn't 96 variants against a default VPA an unfair comparison?"**
It's a fair challenge. The default is what most clusters run, so it is the practical baseline, but a tuned percentile-and-margin baseline would make the claim stronger, and it's the first thing I'd add. The structural point remains: any single retrospective percentile can't anticipate a two-second start-up spike, while an observation-driven policy can.

**"Why not just predict memory with a time-series model?"**
Prediction answers "what will usage be"; the decision is "what limit should I set, given that being wrong one way costs a whole run and the other way costs some waste". RL optimises that asymmetric, sequential trade-off directly through the reward. A forecaster would still need a decision rule on top.

**"How do you know it generalises?"**
Within the four archetypes, live evaluation on fresh runs shows it does. Beyond them I don't claim it: new workloads need either more traces or a fallback, which is why a production design keeps VPA or the operator limit as a safety net.

**"What happens when the agent makes a mistake?"**
The action design bounds the damage: at most 10% change per step, a hard floor and ceiling. In production I'd add automatic fallback after any OOM and shadow-mode rollout, the same change discipline I used for infrastructure ([[itil-incident-problem-change]]).

**"What did you personally do?"**
✏️ *Fill in precisely: problem framing, trace collection, simulator, reward design, training, live evaluation, writing.* Be concrete and credit co-authors.

**"What was the biggest surprise?"**
Reward hacking: the agent learned that an OOM could be net-profitable after collecting enough efficiency reward. It taught me that the reward is a specification, and specifications need the same adversarial review as security designs.

## 4. Connecting it to the job

| Role type | Angle |
|---|---|
| **Platform / SRE** | Right-sizing, cost, reliability, Kubernetes internals |
| **AI infrastructure** | GPU memory and KV-cache efficiency; the same control loop for LLM serving |
| **Cloud / FinOps** | Memory over-provisioning is direct cost; quantified savings |
| **Research / PhD** | Systems + ML, sim-to-real, sustainability of computing |
| **Energy and industrial companies** | Efficient compute supports climate targets and HPC simulation workloads |

::: tip Always end with the bridge
"The pattern I learned (observe, decide in bounded steps, guard against catastrophe, measure honestly) is how I'd approach your platform's [cost / reliability / AI serving] problem."
:::

```flashcards
VERA in 30 seconds: result? | About a third of wasted headroom reclaimed (31.6%) with ≤1 OOM; VPA over-allocated (−7.9%) and would have failed in 30 runs.
Answer to "unfair baseline"? | Default is the practical baseline; a tuned baseline is the first addition; a retrospective percentile still can't anticipate short spikes.
Why RL over forecasting? | The decision is asymmetric and sequential; RL optimises it through the reward.
How is damage bounded? | ≤10% change per step, hard floor/ceiling, fallback, shadow mode.
The surprise lesson? | Reward hacking: the reward is a specification that needs adversarial review.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026). *VERA.* [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Alley, M. (2013). *The Craft of Scientific Presentations*, 2nd ed. Springer. [doi:10.1007/978-1-4419-8279-7](https://doi.org/10.1007/978-1-4419-8279-7)
- Kubernetes blog (2025), *In-Place Pod Resize Graduates to Stable*: [kubernetes.io](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/)
