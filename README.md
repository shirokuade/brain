# My Brain

A personal career knowledge base: infrastructure (VMware, NetApp, HPE/Fujitsu, Windows, Linux, SQL Server), ERP platforms (SAP on Oracle SPARC/Solaris, Oracle Data Guard), cloud and AI platforms (Azure, Kubernetes, vLLM), and delivery practice (PMP, ITIL, procurement, service ownership).

**Live site:** https://shirokuade.github.io/brain/

## How it works

- `content/*.md`: one Markdown page per topic, with a front-matter block (`title`, `group`, `summary`, `years`, `order`, `tags`, `links`).
- Link pages with `[[slug]]` or `[[slug|label]]`. Links become edges on the knowledge map.
- Special blocks: ` ```mermaid ` diagrams, ` ```flashcards ` (`question | answer` per line), ` ```numbers ` (`value | label`), and callouts `::: remember|story|gap|evidence|tip Title … :::`.
- `python3 tools/build.py` regenerates `data/index.json` (pages, edges, search text) and warns about broken links and orphans. Run it after every edit.
- Static site, no build server: `index.html` (dashboard, timeline, map) and `page.html?p=slug` (article). Libraries vendored in assets/vendor: marked, mermaid, d3 (licences included).

Preview locally: `python3 -m http.server` and open http://localhost:8000.

## Honesty rule

"What I did" sections contain only facts from my CVs or confirmed by me. Sections marked **Typical practice** describe how the industry usually does the work and cite sources.
