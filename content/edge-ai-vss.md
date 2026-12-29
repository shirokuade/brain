---
title: Edge AI for video surveillance (TensorFlow)
group: cloud
summary: Putting a TensorFlow model next to the cameras: the bandwidth arithmetic that justifies it, how frames become an alarm, why 99% accuracy can still be useless, and the privacy rules that apply in Europe.
order: 9
tags: edge ai, tensorflow, tflite, object detection, cctv, vss, rtsp, computer vision, inference
links: edge-ai-design, edge-ai-operations, era-service-delivery, ai-platform-architecture, education-its, kubernetes
---

*This page is the overview. Two deep dives follow: [[edge-ai-design|from the camera to a decision]] and [[edge-ai-operations|proving it and running it]].*

As service delivery lead I was responsible for video surveillance and **designed an edge-computing solution with TensorFlow for detecting security breaches in real time** ([[era-service-delivery]]). The rest of this page explains how such systems work in general, with invented numbers.

## Why compute at the edge?

```text
200 cameras × 4 Mbit/s            = 800 Mbit/s, day and night
Stored centrally for 30 days      = 259 TB

Events only: 200 cameras × 20 clips × 5 MB = 20 GB a day
```

The film can stay on a recorder in the building. Only what matters travels. You also gain time, since the decision doesn't wait for a network, and privacy, because most video never leaves the site. The price is **operations**: 200 cameras in one server room is one system, while small computers in eleven buildings are eleven systems.

## From frame to alarm

```mermaid
flowchart LR
  C[Camera<br/>RTSP stream] --> S[Decode,<br/>take 5 frames<br/>a second]
  S --> D[Detect<br/>person, vehicle]
  D --> T[Track<br/>same person<br/>across frames]
  T --> R{Rule<br/>zone, time,<br/>duration}
  R -->|breach| A[Alarm<br/>with a short clip]
  R -->|normal| X[Discard]
  A --> F[Guard says<br/>true or false]
  F -.-> M[Better thresholds<br/>and training data]
```

The model only says "person, 87%". **A breach is a rule, not an object**: a person, in this area, after 22:00, for more than three seconds. Keeping rules outside the model has a practical benefit. The security team can change a zone without anybody training anything. Tracking matters for the same reason. Requiring the same person in several frames removes most of the single-frame mistakes made by rain, shadows and insects on the lens.

## The base-rate trap

A model is right 99% of the time. Is that good?

```text
200 cameras × 5 frames × 86,400 seconds = 86.4 million decisions a day
1% false                                = 864,000 false alarms a day
```

Real breaches might be two a day. Nobody will look at the third thousand of false alarms, and the system is switched off in a week. When the event is rare, **the false-alarm rate decides everything**. So agree on a number people can live with, for example five alarms per guard per shift, and tune backwards from it.

| Measure | Question | Who cares |
|---|---|---|
| **Precision** | Of the alarms, how many were real? | The guard |
| **Recall** | Of the breaches, how many did we catch? | The security manager |
| **Time to alarm** | Can someone still act? | Both |

Raising the threshold improves the first and harms the second. There is no best setting, only a choice, and the owner of the risk should make it.

## Making the model small

Edge devices have little memory, so models are **quantised**: weights stored in 8 bits instead of 32. Google's documentation gives about **4 times smaller and more than 3 times faster** for full-integer conversion, which also runs on Edge TPU accelerators ([LiteRT](https://developers.google.com/edge/litert/conversion/tensorflow/quantization/post_training_quantization)). TensorFlow Lite is called **LiteRT** today. Always measure accuracy again after quantising, with night images included. Small and distant objects suffer first.

## Running it for years

- **Version models like software**, roll out to one office first, and keep the previous version on the device.
- **Watch for silence.** A device that sends no alarms is either in a quiet building or dead. Send a heartbeat with frame rate and temperature.
- **Expect the world to move.** A new fence, a tree in leaf or a turned camera changes the picture. Check samples every month.

## Privacy isn't a footnote

In Europe, video of people is personal data. The data-protection board's [guidelines on video devices](https://www.edpb.europa.eu/system/files/2026-04/summary_edpb_guidelines_201903_video_devices_en.pdf) ask for a **specific purpose** ("property protection" is too vague, "preventing theft in the warehouse" isn't), a clear sign before the monitored area, and short storage, where a few days are often enough. **Recognising who someone is** is a different legal category from detecting *that someone is there*. A design that detects persons without identifying them avoids the hardest questions, so make that choice first and write it down ([[ai-governance]]).

::: remember Detect at the edge, decide by rule, send the event
And ask **how many false alarms per shift** before you ask about accuracy.
:::

::: gap Interview the copy of me
- What exactly did it detect, on which hardware, for how many cameras/sites?
- Was it a pilot or rolled out? Before/after effect on response time or incidents?
- How were privacy and data retention handled?
:::

```flashcards
Three reasons for edge inference? | Bandwidth, response time and privacy.
Why is 99% per-frame accuracy not enough? | Millions of decisions a day turn 1% into hundreds of thousands of false alarms.
Difference between a detection and a breach? | A breach is a rule about place, time and duration applied to detections.
Effect of full-integer quantisation? | About 4 times smaller and over 3 times faster.
Precision or recall: which one does a tired guard feel? | Precision.
TensorFlow Lite's new name? | LiteRT.
```

## References

- Google, *Post-training quantization* (LiteRT): [developers.google.com](https://developers.google.com/edge/litert/conversion/tensorflow/quantization/post_training_quantization)
- European Data Protection Board, *Guidelines 3/2019 on processing of personal data through video devices*: [edpb.europa.eu](https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-32019-processing-personal-data-through-video_en)
- Howard, A. et al. (2017). *MobileNets.* [arXiv:1704.04861](https://arxiv.org/abs/1704.04861)
- Axelsson, S. (2000). *The Base-Rate Fallacy and the Difficulty of Intrusion Detection.* ACM TISSEC 3(3): [doi.org/10.1145/357830.357849](https://doi.org/10.1145/357830.357849)
