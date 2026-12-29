---
title: How to use this brain
group: growth
summary: The map of the map. A reading path, the page template, and the honesty rules.
order: 1
tags: start, guide, legend
links: interview-the-copy-of-me, career-journey
---

This is my personal knowledge base. It has two jobs: **keep my knowledge fresh** on systems I built over the years, and **explain them clearly** to anyone who works with the same technology. Every page connects to others, so you can start anywhere and follow the thread.

## Reading path

```mermaid
flowchart LR
  B([Technical screen]) --> C[[Career era page]] --> T[[Technology deep dive]] --> Q[[Flashcards + likely questions]]
```

- **Technical screening:** open the era page (e.g. [[project-erp-migration]]), then follow its links to the technology pages (e.g. [[oracle-data-guard]]) and flip the flashcards.

## How each page is built

| Block | What it gives you |
|---|---|
| **Summary line** | The one sentence to say if you only have one sentence |
| **Diagram** | The picture to draw on a whiteboard |
| **What I did** | Only facts from my CV or confirmed by me |
| **Typical practice** | How practitioners usually do this work. Clearly labelled, *not* a claim about my project |
| **Interview the copy of me** (red box) | Questions I still need to answer with real detail. All of them are gathered in [[interview-the-copy-of-me]] |
| **Remember it** (green box) | A mnemonic or hook |
| **Flashcards** | Tap to flip. Self-test before interviews |
| **References** | Official docs, standards and peer-reviewed papers |

::: remember The honesty rule
**Evidence first.** A number is only "mine" if it is on my CV or I confirmed it. Everything else is labelled *typical practice* and cites a source.
:::

## Colour legend

The colours on the [knowledge map](index.html#map) match the groups in the side menu: orange = career journey, teal = non-ERP infrastructure, red = ERP & Oracle, blue = cloud & AI, purple = delivery & management, pink = research, green = growth & interviews.

## Adding knowledge

Pages are Markdown files in `content/`. Add a file, link other pages with double square brackets around their file name, then run `python3 tools/build.py` to rebuild the map. See the repository README.

## References

- Dunlosky, J. et al. (2013). *Improving students' learning with effective learning techniques.* Psychological Science in the Public Interest 14(1). Practice testing and spaced practice rated the most effective techniques. [doi:10.1177/1529100612453266](https://doi.org/10.1177/1529100612453266)
- Roediger, H. L., & Karpicke, J. D. (2006). *Test-enhanced learning.* Psychological Science 17(3). [doi:10.1111/j.1467-9280.2006.01693.x](https://doi.org/10.1111/j.1467-9280.2006.01693.x)
