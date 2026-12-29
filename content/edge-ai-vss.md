---
title: Edge AI for video surveillance (TensorFlow)
group: cloud
summary: Running object-detection models next to the cameras to flag security breaches in real time, and the design trade-offs of edge inference.
order: 9
tags: edge ai, tensorflow, tflite, object detection, cctv, vss, rtsp, computer vision, inference
links: era-service-delivery, ai-platform-architecture, education-its, kubernetes
---

As IT Service Delivery Lead I owned the CCTV / video surveillance service and **designed an AI-based edge computing solution with TensorFlow for real-time security-breach detection** ([[era-service-delivery]]).

## Why at the edge?

Streaming every camera to a central data center costs bandwidth, adds latency and creates a privacy burden. Running inference **next to the cameras** sends only **events** (alert + short clip) to the centre.

```mermaid
flowchart LR
  CAM[IP cameras<br/>RTSP streams] --> EDGE[Edge device / small server<br/>frame sampling → model inference]
  EDGE --> RULE{Rules<br/>zone, time, class, confidence}
  RULE -->|event| VMS[Video management system<br/>+ security operators]
  RULE -->|no event| DROP[discard frames]
  VMS --> FB[Operator feedback<br/>true / false alarm] -.retraining.-> EDGE
```

## How such a system is typically built

- **Model**: a pre-trained object detector (e.g. SSD-MobileNet or EfficientDet from the TensorFlow model zoo), fine-tuned on site footage; converted to **TensorFlow Lite** or accelerated for the edge hardware.
- **Detection logic**: person or vehicle in a restricted zone, after-hours presence, line crossing, loitering.
- **Edge hardware**: CPU, small GPU (e.g. NVIDIA Jetson) or TPU accelerator, depending on cameras per device and frame rate.
- **Operations**: model versioning and rollout to many sites, health monitoring of devices, threshold tuning per site.

## The core trade-off

| Lower threshold | Higher threshold |
|---|---|
| Fewer missed intrusions (higher recall) | Fewer false alarms (higher precision) |
| More operator fatigue | Risk of missing real events |

Measure **precision and recall** on labelled footage, and tune per camera and zone.

::: remember Edge AI in one line
**Infer where the data is born; send events, not video.**
:::

::: gap Interview the copy of me
- What exactly did it detect, on which hardware, for how many cameras/sites?
- Was it a pilot or rolled out? Before/after effect on response time or incidents?
- How were privacy and data retention handled?
:::

```flashcards
Why edge inference for CCTV? | Less bandwidth, lower latency, less video leaving the site.
Typical model format for edge TensorFlow? | TensorFlow Lite (optionally quantised).
Precision vs recall here? | Precision = share of alerts that are real; recall = share of real events caught.
```

## References

- TensorFlow Lite / LiteRT documentation: [ai.google.dev/edge/litert](https://ai.google.dev/edge/litert)
- Howard, A. et al. (2017). *MobileNets: Efficient Convolutional Neural Networks for Mobile Vision Applications.* [arXiv:1704.04861](https://arxiv.org/abs/1704.04861)
- Shi, W. et al. (2016). *Edge Computing: Vision and Challenges.* IEEE Internet of Things Journal 3(5). [doi:10.1109/JIOT.2016.2579198](https://doi.org/10.1109/JIOT.2016.2579198)
