---
title: Edge AI deep dive 1: from the camera to a decision, designed on paper first
group: cloud
summary: One box for sixteen cameras. The time budget in milliseconds, why the video decoder is full before the AI chip is, choosing pixels before models, what the camera can do by itself, and what the box does when the line is down.
order: 9.1
tags: edge ai, computer vision, rtsp, onvif, litert, tensorflow lite, npu, gpu, decoder, latency budget, sizing, tracking, pixels, store and forward, offline, quantisation, mqtt
links: edge-ai-vss, edge-ai-operations, era-service-delivery, llm-serving-vllm, capacity-planning, segmentation-in-practice, object-storage-s3, ai-platform-architecture
---

*Part 1 of the deep dive on [[edge-ai-vss|edge AI for video]]. Next: [[edge-ai-operations|proving it, running it, and seven interview questions]].*

My part in such a system is described in the [[edge-ai-vss|overview]]. This page is a design exercise with an invented task and doesn't describe the system at my employer: **a warehouse with 16 cameras. Somebody should be told within five seconds if a person enters the yard at night.**

## 1. Begin at the end

The first question isn't which model. It's *what a person does with the alarm*. Five seconds, until what?

```text
Person enters the picture                                0.0 s
Tracked for one second, so that it isn't a moth          1.0 s
Processing in the box                                    0.3 s
Message to the control room                              0.2 s
Guard looks, understands, decides                        8   s
Guard speaks through the loudspeaker                     2   s
                                                   sum  11.5 s
```

The technology has a share of 1.5 seconds. Making the model twice as fast saves a tenth of a second. A picture with a frame around the person saves the guard several. **Design the alarm before the model**: a clip of six seconds, a sharp picture, the place in words ("Yard, gate 3"), and two buttons: *real* and *false*.

## 2. Pixels before models

No model finds what isn't in the picture. As a rough rule for planning, a person should be at least 40 to 60 pixels high for a detector, after the image has been made smaller for the model. That is where the trap is:

```text
Camera 1920 × 1080, person at the far fence:                 90 pixels high
Reduced to 640 × 360 for the model (factor 3):               30 pixels  → too small
Only the strip along the fence, 960 × 540, reduced to 640:   60 pixels  → enough
```

So before you buy a larger model, try these: cut out the part that matters, move the camera, use a longer lens, put up a lamp. **A lamp for €80 beats many weeks of training.**

Go to the site at night, when it rains. Take pictures from *each* camera and measure the smallest person that should count. This one evening decides about the project.

## 3. What fills up first?

```mermaid
flowchart LR
  C[16 cameras<br/>H.264/H.265] --> D[Decode] --> P[Reduce,<br/>cut out] --> N[Model] --> T[Track,<br/>rule] --> E[Event<br/>+ clip]
  C --> R[(Recorder<br/>30 days)]
```

Everyone looks at the AI chip. Calculate it:

```text
16 cameras × 5 pictures a second        = 80 pictures a second
8 ms for each one                       = 640 ms of work a second → 64% used
```

That works, with room for bad moments. But before the model there's something that hardly any data sheet mentions in large print: **the video has to be unpacked.** And a camera sends 25 pictures a second, even if you only want 5. Because each picture builds on the one before, you can't simply leave out four of five.

```text
Unpacking  16 × 25 = 400 full-HD pictures a second
```

With a built-in video decoder this is possible, on ordinary processor cores it's a heavy load. So the first question about any device is *how many streams it decodes*, and only the second one is how fast it calculates.

Three ways out if it's too much:

- **The second stream.** Most cameras deliver a small picture at the same time (such as 640 × 360 at 5 a second). Use this one for the model and the large one only for the recorder and the clip.
- **Look only when something moves.** Cheap, but rain and trees move as well.
- **Let the camera do it.** See the next section.

## 4. Where does the calculation take place?

| | In the camera | In a box on site | In the data centre |
|---|---|---|---|
| Good for | Simple things: person, vehicle, line crossed | Own models, several cameras together | Search in old recordings, training |
| Bandwidth | Only events | Only events | Everything |
| If the line fails | Continues | Continues | **Blind** |
| Weakness | The manufacturer decides what it can do | One more device in a dusty cupboard | Cost, privacy |

Many newer cameras recognise people and vehicles by themselves. If that's enough, *don't build anything*. The interesting work is then the rule and the alarm. An own model is worth it if the thing is special ("person without a helmet beside the running crane").

So that you aren't bound to one manufacturer, look for the common language, **ONVIF**. Its profiles say what a device can do: *T* for video, *M* for the results of analysis. The old **Profile S is being retired** because its way of signing in [no longer fits today's security](https://www.onvif.org/?p=8621). Since mid-2026 no new products can be declared conformant to it. Existing systems keep working, but a tender in 2027 shouldn't ask for S.

## 5. The model: small, borrowed, retrained

Nobody starts from zero. A finished detector knows "person" from millions of pictures. You add a few hundred or thousand from *your* cameras and train the last part. What counts isn't the number, it's the variety: night, rain, snow, high-visibility vests, umbrellas, a person carrying a large box, **and many pictures with nobody in them** that still look suspicious.

Then it's made small and moved to the runtime of the device. For TensorFlow that was TensorFlow Lite, today [**LiteRT**](https://developers.googleblog.com/litert-the-universal-framework-for-on-device-ai/). According to Google, old `.tflite` files still run, models from PyTorch and JAX can be converted too, and since January 2026 there's one common interface for GPU and AI chips. The advertised factor, "up to 100 times faster than the CPU" on such chips, is a best case. Measure on *your* device, warm, after an hour, with all 16 streams. A box without a fan in a cupboard at 45 °C slows down to protect itself.

## 6. When the line is down

An edge system that needs the centre isn't one. Go through it on paper:

| What fails | What should happen |
|---|---|
| Line to the centre | Events are stored with their time. A local alarm (siren, light) still works. Afterwards they're sent, *marked as late* |
| One camera | An alarm of its own within a minute. "No person seen" and "no picture seen" must never look the same |
| The box | The recorder continues. The guard knows that this site is now without automatic detection |
| The clock | Times wrong: worthless as evidence. A time source on site |
| Power for ten seconds | Everything starts again without a person |

How large must the store be? 20 events a day at 5 MB for 14 days are 1.4 GB. It's nothing. So there's no excuse for losing events.

## 7. It hangs on a wall

A server room has a door. This box is behind a warehouse, and whoever steals it has the pictures too.

- Disk encrypted, unused ports closed, no standard password.
- Cameras in a network of their own that reaches *only* the box ([[segmentation-in-practice]]). A camera is a small computer on the outside of your building, with a network cable leading inside.
- The box calls the centre, never the other way round. So no open port is needed on site.
- Signed updates, and no shared password for all sites.

::: gap Interview the copy of me
- ✏️ What had to be detected, and what did a person do with the alarm?
- ✏️ Where did the calculation run: camera, box or server? Why?
- ✏️ Which framework version and which model did we begin with?
- ✏️ What happened when the line failed?
:::

::: remember Alarm, pixels, decoder, model
Design in this order: the **alarm**, the **pixels**, the **decoder**, and only then the **model**.
:::

```flashcards
What do you design first in a video alarm system? | What the person does with the alarm.
A person is 90 pixels high at 1920 wide. How many at 640? | 30, which is probably too few.
What's often full before the AI chip? | The video decoder.
Why can't you just decode 5 of 25 pictures? | Most pictures build on the previous ones.
Cheapest remedy for too much decoding? | Use the camera's second, small stream for the model.
Which ONVIF profile is being retired? | S. T is the successor for video, M is for analysis results.
What must never look the same in monitoring? | "No person seen" and "no picture seen".
In which direction is the connection set up? | From the box to the centre.
```

## References

- Google (January 2026), *LiteRT: The Universal Framework for On-Device AI*: [developers.googleblog.com](https://developers.googleblog.com/litert-the-universal-framework-for-on-device-ai/)
- ONVIF (October 2025), *ONVIF to End Support for Profile S; Recommends Profile T as Replacement*: [onvif.org](https://www.onvif.org/?p=8621)
- Howard, A. et al. (2017). *MobileNets.* [arXiv:1704.04861](https://arxiv.org/abs/1704.04861)
