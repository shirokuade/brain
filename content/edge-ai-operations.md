---
title: Edge AI deep dive 2: proving that it works, and running forty boxes
group: cloud
summary: Why a test with 30 staged break-ins proves less than you think, what happens to a model at a camera it has never seen, updating forty sites without driving to them, the rules in Sweden and the EU, and seven interview questions.
order: 9.2
tags: edge ai, evaluation, confidence interval, acceptance test, distribution shift, wilds, drift, fleet management, canary, rollback, shadow mode, gdpr, imy, camera surveillance, cyber resilience act, interview questions, computer vision
links: edge-ai-vss, edge-ai-design, ai-governance, ai-intake-governance, llmops-evaluation, sre-failing-safely, vera-methods-results, era-service-delivery, proof-of-concept, splunk-observability
---

*Part 2 of the deep dive on [[edge-ai-vss|edge AI for video]]. Previous: [[edge-ai-design|from the camera to a decision]].*

The demonstration works. It always does. This page is about the time after it, with typical practice and invented numbers.

## 1. Thirty staged break-ins

You walk through the yard 30 times at night. The system reports 27. "90% detected!" How sure is that?

```text
27 of 30   →  the true rate lies probably between 74% and 97%
30 of 30   →  it may still be only 88%
```

*(95% range, Wilson's method.)* So a perfect test with 30 attempts can't distinguish a system that misses nothing from one that misses every ninth. If the contract says "at least 95%", you need several hundred attempts, or a more honest contract.

And *who* walked? The same colleague, upright, at a normal pace, at 22:00? Somebody who really wants to get in crouches, runs, comes in the rain and wears dark clothes. Make a list and tick off combinations: **who × how × where × light × weather**. Ten well-chosen different attempts teach more than thirty equal ones.

False alarms are measured in another way: let it run quietly for **two weeks**, at all cameras, and count. In five hours of testing there's no fox, no storm and no delivery at 4 a.m.

## 2. The camera it has never seen

A model gets excellent marks on your test pictures. Then you install it at the next site, and it's poor. Has somebody made a mistake? Usually only this: the test pictures came from the *same cameras* as the training pictures. The model had learned the background too.

A well-known collection of research data shows how large the effect is. In photos from camera traps for wild animals, a model scored [**47 on pictures from known cameras and 31 on new ones**](https://arxiv.org/pdf/2012.07421) (macro F1, out of 100). The same animals and the same model, just a different place.

From this follow two rules:

1. **Divide by camera and not by picture.** Whole cameras must be kept out of training. Only they show what will happen at the next site.
2. **Each new site begins in shadow mode.** The model runs and records, but alarms nobody. After two weeks you look at the results, set thresholds and zones, and only then switch the alarm on. My master's thesis was tested in the same way ([[vera-methods-results]]).

## 3. Forty boxes

One box is a project. Forty are an operation. A calculation that's sobering:

```text
Each box works 99.5% of the time (about 44 hours of failure a year)
All forty at the same time:  0.995⁴⁰ = 82%
```

So on almost every fifth look, **something is broken somewhere**. That's normal. It must be visible, it mustn't disturb the others, and it must be repairable without a trip.

```mermaid
flowchart LR
  V[Signed version<br/>software, model,<br/>settings] --> A[2 test<br/>boxes<br/>3 days] --> B[5 sites<br/>1 week] --> C[All the<br/>others]
  A -->|worse| Z[Old version<br/>is still there]
  B -->|worse| Z
```

- **Three things have a version:** the software, the model *and the settings*. Most faults come from the third, because somebody moved a zone on site "just quickly".
- **Two places on the disk,** A and B. The new version goes into the free one. If the box doesn't report healthy within ten minutes of restarting, it goes back by itself. Otherwise somebody has to drive 400 km.
- **A spare box on the shelf,** that needs only a name, and a page with pictures so that the caretaker can exchange it.

## 4. What to look at every day

| Signal | Tells you |
|---|---|
| Last sign of life from each box | Alive? |
| Pictures per second *per camera* | One camera frozen among 16? |
| Brightness and sharpness | Spider web, dirt, turned camera, broken lamp |
| Detections per day, compared with the usual | Suddenly none: is something wrong? Suddenly many: what has changed? |
| Share of "false" that the guards press | The true quality, measured for free |
| Temperature | It'll be slower in summer |

The *absence* of alarms is the most dangerous state, because it looks like success. So send a **test alarm** once a week: somebody walks through the picture, on purpose. If no message comes, you've found a fault before a burglar did.

## 5. The feedback that nobody gives

The guards are supposed to press "real" or "false". After three weeks they no longer do. Why should they? Nothing ever happens as a result.

Show them that it does. *"You marked 41 false alarms at gate 3. It was the flag. We've changed the zone, now there are two a week."* This single message earns more training data than any instruction.

And be careful with the material: only what is marked by people *and* looked at again belongs in training. Otherwise the model learns the tired mistakes of a night shift.

## 6. What's allowed

This is an overview for a conversation with your lawyer, and not legal advice. The basics on privacy are in the [[edge-ai-vss|overview]].

**At work in Sweden.** The data-protection authority IMY demands [strong reasons for filming staff](https://www.imy.se/en/organisations/camera-surveillance/videosurveillance-of-employees/). Consent usually doesn't help, since nobody can say no freely to their employer. Checking performance isn't permitted, sound generally not either, and hidden cameras are prohibited. Milder means, such as locks and alarms, must be considered first. In some cases the union must be involved *before* the start ([[leading-difficult-conversations]]).

**Detecting or recognising?** "There's a person" and "That's Anna" are two worlds under the law. Stay in the first one, technically too: the box has no list of faces and no function for it ([[ai-governance]]).

**The device itself.** Under the EU's Cyber Resilience Act, manufacturers of connected products have had to [report exploited weaknesses](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting) since 11 September 2026: a warning within 24 hours, a full report within 72. Use it when buying: *"How will you inform us? For how many years will there be updates?"* If the answer is vague, so is the product.

## 7. When is it worth it?

```text
Night guard at one site, €35 × 10 h × 365                = €128,000 a year
Box, cameras' share, operation, per site                 =   €9,000 a year
One control room for ten sites, share per site           =  €45,000 a year
```

It looks like a clear case. But the guard also let the lorry in, noticed the smell of burning, and put out the light. Write down *everything* the present solution does before you replace it, and ask who'll do that in future. Often the better result isn't "without a guard", but "the guard is in the right place".

## Seven interview questions

**1. Why at the edge and not in the cloud?**
"Because of bandwidth, reaction time, privacy and independence from the line. But I'd check it each time: with three cameras and a good line, the cloud may be simpler. And if the camera can do it by itself, I don't need either."

**2. The system has 99% accuracy. Do we buy it?**
"I'd ask: 99% of *what*? I need two numbers: how many of the real cases it finds, and how many false alarms there are per site and night. Both measured at cameras that it didn't know from training."

**3. How do you size the hardware?**
"I count streams, not only calculations: unpacking the video often limits first. Then pictures per second times milliseconds per picture, with at least 30% room, measured on the warm device with all streams at once."

**4. At a new site, detection is much worse. What do you do?**
"Expect it, first of all, which is why every site begins in shadow mode. I look at the missed cases: too small, too dark, an unusual angle? Often it's the camera and not the model. If not, I collect pictures there and retrain, and check that the old sites haven't become worse."

**5. How do you update 40 devices safely?**
"Signed, in stages, with an automatic way back on the device. Two test boxes, then five sites, then the rest. And I treat settings like software, with versions."

**6. The security manager would like to recognise faces of former employees.**
"I understand the wish, but legally it's another category, with much higher requirements, and in many cases it's not permitted. I'd ask what's behind it. Usually it's the badge that wasn't blocked. That can be solved more cheaply."

**7. Tell me about your own project.**
"As service delivery lead I was responsible for video surveillance, and I designed an edge solution with TensorFlow for detecting security breaches in real time." *(Then only what's true: what it should detect, how far it came, what the most difficult thing was. If there are no measured results, say so, and say how you'd measure today.)*

::: gap Interview the copy of me
- ✏️ How did we test it, and with how many attempts?
- ✏️ Did it stay a trial, or did it run in daily operation? Until when?
- ✏️ How many false alarms were there a night, and what caused most of them?
- ✏️ Who looked after the devices when I'd moved on?
:::

::: remember New camera, shadow, stages, test walk
Test at a **new camera**. Start in **shadow** mode. Update in **stages**. And once a week, somebody takes a **test walk**.
:::

```flashcards
27 of 30 staged break-ins detected: where does the true rate probably lie? | Between about 74% and 97%.
How should pictures be divided into training and test? | By camera, not by picture.
How much did the model in the wildlife study lose at new cameras? | From 47 to 31 (macro F1).
Forty boxes at 99.5% each: how often do all work at once? | About 82% of the time.
Which three things need a version? | Software, model and settings.
Why is "no alarms" dangerous? | It looks like success but may mean that the system is dead.
Is consent a good legal basis for filming employees? | Usually not, because they can't refuse freely.
Since when must manufacturers in the EU report exploited weaknesses, and how fast? | Since 11 September 2026. A warning within 24 hours, a full report within 72.
```

## References

- Koh, P. W. et al. (2021). *WILDS: A Benchmark of in-the-Wild Distribution Shifts.* [arXiv:2012.07421](https://arxiv.org/pdf/2012.07421)
- IMY (Swedish Authority for Privacy Protection), *Video surveillance of employees*: [imy.se](https://www.imy.se/en/organisations/camera-surveillance/videosurveillance-of-employees/)
- European Commission, *Cyber Resilience Act: reporting obligations*: [digital-strategy.ec.europa.eu](https://digital-strategy.ec.europa.eu/en/policies/cra-reporting)
- European Data Protection Board, *Guidelines 3/2019 on processing of personal data through video devices*: [edpb.europa.eu](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-32019-processing-personal-data-through-video_en)
