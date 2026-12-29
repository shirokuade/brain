---
title: LLMOps deep dive: a week in the life of an AI platform
group: cloud
summary: The work after the launch. A morning check in five numbers, whether version B is really better, a model exchange that broke a program nobody knew about, dividing the bill between teams, reading 50 answers every Friday, what to do when quality slips, and seven interview questions.
order: 13.1
tags: llmops, ai platform, operations, model upgrade, evaluation, sign test, showback, budgets, litellm, vllm metrics, quality drift, deprecation, service owner, interview questions
links: llmops-evaluation, llm-gateway-observability, ai-platform-kubernetes, vllm-internals-tuning, gpu-server-operations, ai-governance, ai-pilot-to-daily-work, chargeback-finops, service-ownership-lifecycle, otel-in-practice, era-ai-platform
---

*A deep dive that continues [[llmops-evaluation|LLMOps and evaluating AI systems]].*

In the proof of concept that I run, vLLM serves Qwen models behind a LiteLLM gateway, with Keycloak, Langfuse and Grafana ([[era-ai-platform]]). This page thinks one step further: what does a week look like when such a platform has become a service with users who rely on it? The figures and events are invented, and the practice is typical.

## Monday: five numbers before the first coffee

| Number | Where | Healthy | If not |
|---|---|---|---|
| Time to first token, slowest 5% | `vllm:time_to_first_token_seconds` | Under 2 s | Queue or long prompts |
| Requests waiting | `vllm:num_requests_waiting` | Near 0 | More load than capacity |
| Memory for conversations | `vllm:kv_cache_usage_perc` | Under 90% | Requests are interrupted and begin again |
| Errors per team | Gateway | Under 1% | Limit reached, or a program is broken |
| Answers with a thumb down | Traces | As last week | Read them **today** |

The first four are infrastructure. They'd look the same for any service. Only the fifth says something about whether the answers are any good, and it's the weakest, because perhaps one user in fifty clicks. That's why Friday exists.

## Tuesday: is version B better?

A new prompt is ready. On 200 test questions, A had 170 right answers and B has 180. Better? Don't compare the totals. Compare **question by question**:

| | B right | B wrong |
|---|---|---|
| **A right** | 168 | **2** |
| **A wrong** | **12** | 18 |

The 168 and the 18 say nothing about the difference. Only 14 questions count: B repairs 12 and breaks 2. If both versions were equally good, that would be like throwing a coin 14 times and getting 12 heads or more extreme. The chance for this is about **1.3%**. So B is very probably better.

Compare it with a second case: B repairs 9 and breaks 5. That's still four more right answers. But a coin does something like this in **42%** of cases. That's noise.

This *sign test* fits into one line:

```python
from math import comb
def coin(better, worse):
    n, k = better + worse, min(better, worse)
    return min(1, 2 * sum(comb(n, i) for i in range(k + 1)) / 2**n)
coin(12, 2)   # 0.013
coin(9, 5)    # 0.42
```

And then read the two that got worse. If one of them is "How do I report an accident?", B doesn't go live, whatever the total says. Some questions have a **veto**. Mark them in the test set.

## Wednesday: the model exchange

A better model has appeared. The gateway offers it under the same name `chat-default`, so nobody has to change anything. The test set improves from 85% to 89%. Released at 10:00.

At 10:40 the finance department calls: no invoices have been read since ten o'clock.

What happened? A small program had been using `chat-default` for months. It expected an answer in exactly this form: `{"amount": 1200}`. The new model answers more politely: *"Here is the result:"*, and then the same content. For people that's nicer. For the program it's an error.

At 10:46 the old model is back. It was still loaded, because the plan demanded it.

What changes afterwards:

- **Two kinds of names.** `chat-default` may improve at any time. `extract-2026-06` is fixed, and never changes. Programs get only the second kind.
- **Programs demand a schema.** The server can force an answer into a fixed form. "Please answer only in JSON" is a request and not a guarantee.
- **Each key has an owner and a purpose.** So before the next change you can write to everybody affected.
- **An end date for old models.** "`extract-2026-06` runs until 30 June 2027. The successor is available from March." Two models at once occupy double the memory, so this needs a date.

::: remember A model is an interface
Whoever changes a model changes **an interface that others have built on**. Give fixed names to programs, notice to people, and keep the way back warm.
:::

### The order of an exchange

```mermaid
flowchart TB
  A[1 Test set<br/>question by question] --> B[2 The real programs<br/>with their own tests]
  B --> C[3 In the shadow<br/>answers are only compared]
  C --> D[4 5% of the people<br/>for two days]
  D --> E[5 Everybody<br/>old model stays loaded]
  E --> F[6 After two weeks<br/>free the memory]
```

If there isn't enough GPU memory for both, step 5 becomes a switch at night with a tested way back. Say this openly in the plan. It's a different risk ([[ai-platform-kubernetes]]).

## Thursday: who pays?

The platform costs €9,000 a month: hardware over four years, electricity, licences and the time of two part-time people. Three teams use it. How should this be divided?

By number of requests would be unfair. A request with ten words isn't one with a 40-page contract. By tokens is better, and written tokens cost the machine more than read ones. Here a written token counts **four times**. This is a convention that you choose, and you should be able to explain it:

| Team | Read (million) | Written (million) | Points | Share | Costs |
|---|---|---|---|---|---|
| Customer service | 60 | 3 | 60 + 12 = 72 | 47% | €4,208 |
| Development | 10 | 12 | 10 + 48 = 58 | 38% | €3,390 |
| Legal | 20 | 1 | 20 + 4 = 24 | 16% | €1,403 |

Begin by **showing** the figures and not charging them. In the first month, someone will be surprised. Perhaps customer service sends the entire manual with every question. If only the five suitable passages go along, the 60 million may become 15.

**A budget as a brake.** In LiteLLM, a team can receive a [monthly budget](https://docs.litellm.ai/docs/proxy/team_budgets.md). If it's used up, **every** request of this team fails until the next month or until somebody raises it. For experiments that's right. For customer service on the 27th of the month, it's an outage that you've built yourself. So: a hard limit for experiments, and only a warning at 80% for services. For your own GPUs, you have to enter a price per token in the configuration first, or all requests cost zero and the budget never takes effect.

## Friday: read fifty answers

This hour is the most important one of the week, and the first one that gets cancelled.

Take 50 traces: 20 at random, 15 with a thumb down, 15 of the longest or slowest. Two people read them, one from the platform and one **from the subject area**. For each answer, one word from a short list:

> good · incomplete · wrong · invented · should have refused · question unclear

After four weeks you have 200 judgements, and a picture that no dashboard shows. An example:

| Reason | Share | What follows |
|---|---|---|
| Good | 71% | |
| Incomplete, because the passage wasn't found | 14% | Improve the search, not the prompt |
| Question unclear | 8% | The page should ask back |
| Wrong or invented | 5% | Into the test set, all of them |
| Should have refused | 2% | Talk to security today |

Before looking at personal texts, clarify whether you may ([[llm-gateway-observability]]). An alternative is reading only those that users have released by clicking "send feedback".

## When quality slips and nothing has changed

"It used to be better." Sometimes it's a feeling. Sometimes it's true, even though nobody touched the model. Check in this order:

1. **Did something change after all?** Model version, prompt, search index, a library. All of it should be recorded with every trace.
2. **Are the questions different?** In January, everybody asks about tax. The test set is from June and knows nothing about it.
3. **Are the documents old?** The travel policy changed in October. The assistant quotes the old one, politely and with a source.
4. **Is the platform overloaded,** and does the gateway silently use the weaker substitute model?

Number 4 is the meanest. The service is "available", the answers come quickly, and they're worse. So let the substitute model leave a trace that somebody sees, and raise an alarm if its share is over 1%.

A small protection against all four: run **30 fixed questions every night** and draw the result as a line. If it falls on the 14th, you know where to look.

To see which of the four it was for *one* answer, you need the whole path of the request ([[otel-in-practice]]).

## The calendar beyond the week

| Rhythm | Task |
|---|---|
| Monthly | Security updates for gateway and server. Keys without use for 60 days are removed |
| Quarterly | Renew the test set: add 20 new real questions, remove 20 that everybody gets right. Restore the platform once from backup |
| Twice a year | Is there a better or smaller model? Is our own platform still cheaper than renting? |
| Yearly | Review each use: is it still needed, is its risk class still right ([[ai-governance]])? |

The question "is it still needed?" is a healthy one. A platform that never switches anything off has forgotten its users.

## Interview questions

**"How do you operate an LLM service differently from a normal one?"**
"The same basics: availability, speed, capacity, updates. In addition I measure whether the answers are right, with a test set before each change, 30 questions every night, and people who read real answers once a week."

**"A new model is 4 points better on your tests. Do you release it?"**
"I compare question by question: how many repaired, how many broken, and which. Then the programs that depend on it, a small group of users, and the old model stays ready."

**"How do you prevent a model change from breaking applications?"**
"Programs use a fixed name with an end date, and request a fixed schema. Only the chat for people uses a name that moves."

**"How would you distribute the cost?"**
"By tokens, with written ones weighted more. At first only as information. The numbers alone usually lead to shorter prompts."

**"Users say that the answers have become worse."**
"I believe them and look: did something change, are the questions new, are the documents outdated, is the substitute model answering? The nightly test tells me since when."

**"Who has to be in the team?"**
"Someone for the platform, someone for quality and data, and a person from each subject area for an hour a week. Without the third, we'd optimise answers whose correctness we can't judge."

**"When would you switch the platform off?"**
"If a rented service is cheaper at our volume, and the data may go there. I calculate this twice a year, honestly, including the working time."

::: gap Interview the copy of me
- ✏️ What do I look at first in the morning, and what have I stopped looking at?
- ✏️ Which model exchange have I done, and what broke?
- ✏️ Who reads answers, and how often?
- ✏️ What does the proof of concept cost a month, including my own time?
:::

```flashcards
B repairs 12 questions and breaks 2: how likely is that by chance? | About 1.3%, so B is very probably better.
B repairs 9 and breaks 5? | About 42% by chance, so it is noise.
Which test questions have a veto? | Those where a wrong answer is not acceptable, whatever the total says.
Why do programs need a fixed model name? | A better model may answer in another form and break them.
What happens when a LiteLLM team budget is used up? | Every request of the team fails until the reset or until the budget is raised.
What must be configured for budgets on your own GPUs? | A price per token, or every request costs zero.
Which silent fault makes answers worse while the service is available? | The gateway uses a weaker substitute model.
What is the Friday hour for? | Two people read 50 real answers and give each a reason.
```

## References

- vLLM, *Production metrics*: [docs.vllm.ai](https://docs.vllm.ai/en/latest/usage/metrics.html)
- LiteLLM, *Team budgets*: [docs.litellm.ai](https://docs.litellm.ai/docs/proxy/team_budgets.md)
- Zheng, L. et al. (2023). *Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena*: [arXiv:2306.05685](https://arxiv.org/abs/2306.05685)
- Langfuse, *Documentation*: [langfuse.com](https://langfuse.com/docs)
