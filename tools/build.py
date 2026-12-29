#!/usr/bin/env python3
"""Build data/index.json from content/*.md.

Each page starts with a front-matter block:
    ---
    title: ...
    group: career|infra|erp|cloud|practice|research|growth
    summary: one line
    years: 2019–2022        (optional)
    order: 10               (optional, sort order inside the group)
    tags: a, b, c           (optional)
    links: slug-a, slug-b   (optional, explicit connections)
    ---
Connections also come from [[slug]] wiki links in the body.
Run:  python3 tools/build.py
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "content"
GROUPS = {"career", "infra", "erp", "cloud", "practice", "research", "growth"}


def parse(path):
    src = path.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n?", src, re.S)
    if not m:
        sys.exit(f"{path.name}: missing front matter")
    meta = {}
    for line in m.group(1).splitlines():
        kv = re.match(r"^(\w+):\s*(.*)$", line)
        if kv:
            meta[kv.group(1)] = kv.group(2).strip()
    body = src[m.end():]
    return meta, body


def main():
    pages, edges, problems = [], set(), []
    slugs = {p.stem for p in CONTENT.glob("*.md")}
    for path in sorted(CONTENT.glob("*.md")):
        slug = path.stem
        meta, body = parse(path)
        if meta.get("group") not in GROUPS:
            problems.append(f"{slug}: bad group {meta.get('group')!r}")
        links = [s.strip() for s in meta.get("links", "").split(",") if s.strip()]
        links += re.findall(r"\[\[([a-z0-9-]+)(?:\|[^\]]+)?\]\]", re.sub(r"`[^`]*`", "", body))
        for t in links:
            if t not in slugs:
                problems.append(f"{slug}: link to missing page {t!r}")
            elif t != slug:
                edges.add(tuple(sorted((slug, t))))
        # plain text for search (strip markup, keep it short)
        text = re.sub(r"```.*?```", " ", body, flags=re.S)
        text = re.sub(r"[#*_>`\[\]\(\)|:-]+", " ", text)
        text = re.sub(r"\s+", " ", text)[:4000]
        pages.append({
            "slug": slug,
            "title": meta.get("title", slug),
            "group": meta.get("group", "growth"),
            "summary": meta.get("summary", ""),
            "years": meta.get("years", ""),
            "order": float(meta.get("order", 99)),
            "tags": [t.strip() for t in meta.get("tags", "").split(",") if t.strip()],
            "words": len(body.split()),
            "text": text,
        })
    out = {"pages": pages, "edges": [{"source": a, "target": b} for a, b in sorted(edges)]}
    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "data" / "index.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    words = sum(p["words"] for p in pages)
    print(f"{len(pages)} pages, {len(edges)} connections, {words:,} words (~{words // 300} printed pages)")
    orphans = [p["slug"] for p in pages if not any(p["slug"] in e for e in edges)]
    if orphans:
        problems.append("orphans: " + ", ".join(orphans))
    for p in sorted(set(problems)):
        print("WARN", p)


if __name__ == "__main__":
    main()
