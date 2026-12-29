---
title: VERA deep dive 4: defending the research in interviews and talks
group: research
summary: Explaining the research in 30 seconds, 2 minutes or 10 minutes, nine slides, and the questions that a careful listener will ask, with honest answers.
order: 2.4
tags: vera, interview, research pitch, elevator pitch, defence, talk, slides, hard questions, reviewer, phd, platform engineering, ai infrastructure, sustainability
links: vera-paper, kubernetes-memory-internals, vera-mdp-reward, vera-methods-results, reinforcement-learning-ppo, era-kth
---

*Part 4 of the [[vera-paper|VERA chapter]]. Previous: [[vera-methods-results|method and results]].*

A paper is written for reviewers. Most listeners are something else: a manager, an engineer, a professor from another field. This page has a version for each.

## 1. Three lengths

**30 seconds, for everybody:**

> "When you start a large calculation in the cloud, you must guess how much memory it needs. Guess too low, and it crashes. Guess too high, and you pay for nothing. At KTH I built a system that watches the calculation and keeps adjusting the recommendation. In tests beside 100 real runs, it reclaimed about a third of the unused memory. Its limit was too low once. The standard tool's would have been too low 30 times."

**2 minutes, for an engineer.** Add three things: *why* the standard fails (it looks at history, and a first run has none), *how* the agent learned (from thousands of recorded runs, so that crashes cost nothing), and the **limit** of the test (recommendations were recorded and not applied).

**10 minutes, for specialists:** the slides below.

::: remember Problem, picture, number, limit
In every length: one **problem** that people feel, one **picture**, one **number**, one **limit** that you name yourself. The last one creates more trust than the third.
:::

## 2. Nine slides

| | Slide | Show |
|---|---|---|
| 1 | A job crashed after six hours | One curve with one red line |
| 2 | Kubernetes looks back | 90th percentile + 15% ([[kubernetes-memory-internals]]) |
| 3 | Four shapes | Four small curves |
| 4 | Watch, decide, small step | The loop |
| 5 | Points, and the loophole | "A crash was a good investment" ([[vera-mdp-reward]]) |
| 6 | Learning from recordings | 4,790 runs, 96 agents |
| 7 | Results by job type | The table, and not only the average |
| 8 | What we did **not** show | Shadow mode, standard VPA, four jobs ([[vera-methods-results]]) |
| 9 | Next | Applying limits, forecast, memory of GPUs |

Slide 5 is the one that people remember. Give it time.

## 3. Difficult questions, with answers

**"Did it really run in production?"**
*Short:* it ran live beside real jobs on a real cluster, but its limits were not applied. *Full:* both recommenders wrote down their limits for the same runs, and we checked if they would have been enough. This makes the comparison fair, and it leaves one question open: how jobs react to a tighter limit. In-place resize is stable since Kubernetes 1.35, so the experiment is now possible. *Trap:* saying "it saved 31% in production". It would be wrong, and the paper says so.

**"Is a standard VPA a fair opponent?"**
*Short:* it is what most people use, but it is not the strongest opponent. *Full:* it was made for services that repeat, and these are single runs. That is the argument of the paper. A tuned VPA and a simple rule, such as "current use plus 30%", are the comparisons that I would add first. *Next question:* what would you expect? The simple rule should do well with steady growth, and badly with sudden jumps after a quiet phase.

**"Why not simply predict the memory?"**
*Short:* a prediction says what will happen. We need a decision about what to do. *Full:* mistakes in both directions have very different prices, and each decision influences the next. Rewards can express this. *Honest addition:* for slow growth, a forecast would help, and combining both is named as future work.

**"Does it work for other jobs?"**
*Short:* I do not know, and I would not claim it. *Full:* it worked for four shapes, and least well where memory grows slowly, because it cannot know where the growth ends. For an unknown shape, a production system should keep the original limit.

**"One failure of 100. Would you accept this for my job?"**
*Full:* depends on the job. For one that can be repeated in ten minutes, yes. For one that runs three days without saving, no: use the stricter version, which had no failure in 100 runs and reclaims 19% instead of 32%. That this can be *chosen* is a strength.

**"What did you do yourself?"**
✏️ *Prepare four sentences: the idea, the recordings, the simulator and rewards, the tests and the writing. Name what the co-authors contributed.*

**"What surprised you?"**
✏️ *Choose your own example.* A strong candidate from the paper: without a rule that ends the game, a crash could be the best strategy, because an agent follows the points and not the intention.

**"Why did you do this after ten years in infrastructure?"**
✏️ *Prepare in your own words.* A fact that helps: sizing was part of the job for years, with rules such as "peak plus 30%" ([[capacity-planning]]).

## 4. The bridge to a job

| Role | What to stress |
|---|---|
| Platform or reliability engineer | Requests and limits, cost of reserves, careful introduction in steps |
| AI infrastructure | Memory for conversations is a similar problem ([[vllm-internals-tuning]]) |
| Architect or manager | Asking what an average hides, choosing between safe and thrifty |
| Research | Method, simulator, limits, open questions |

```flashcards
Four parts of every version of the talk? | Problem, picture, number, and a limit that you name yourself.
Correct answer to "did it run in production"? | Live beside real jobs, in shadow mode. Limits were not applied.
Why decide instead of only predicting? | Mistakes have different prices, and decisions influence each other.
Where did it generalise least well? | Slow growth, because it cannot know where the growth ends.
Which version for jobs that must not fail? | The stricter one: no failure in 100 runs, 19% reclaimed.
```

## References

- Pramono, A., Ren, J., Peng, I. (2026), *VERA*: [arXiv:2609.19936](https://arxiv.org/abs/2609.19936)
- Kubernetes blog (2025), *In-place pod resize graduates to stable*: [kubernetes.io](https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/)
- Alley, M. (2013), *The Craft of Scientific Presentations*: [doi.org](https://doi.org/10.1007/978-1-4419-8279-7)
