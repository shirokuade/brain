/* Dashboard: animated stats, career timeline, full knowledge graph, topic cards. */

const STATS = [
  [14, "years in enterprise IT", ""],
  [1200, "VMs on the platform I built", ""],
  [13.6, "ERP data-center migration", "$", "M"],
  [17, "hour DR test, RTO met", "", "h"],
  [87, "faster provisioning (self-service)", "", "%"],
  [31.6, "memory headroom reclaimed (VERA)", "", "%"],
];

const TIMELINE = [
  // [start, end, label, slug, group, row]
  [2008, 2012, "BSc Informatics · ITS", "education-its", "growth", 0],
  [2012, 2014, "Dimension Data (NTT): network & monitoring", "era-dimension-data", "career", 1],
  [2014, 2016, "Ops engineer: Windows, Linux, SQL", "era-infra-engineer", "infra", 0],
  [2016, 2018, "Non-ERP platform $6.7M", "project-nonerp-platform", "infra", 1],
  [2018, 2020, "ITSM $2.4M · vRealize · VDI", "project-itsm-private-cloud", "infra", 2],
  [2019, 2022, "SAP ERP DR + primary · $13.6M migration", "project-erp-migration", "erp", 0],
  [2022, 2023, "Cloud architect · BCP/DR · chargeback", "project-bcp-chargeback", "practice", 1],
  [2023, 2024, "Service Delivery Lead (ITIL)", "era-service-delivery", "practice", 2],
  [2024, 2026, "MSc KTH · VERA research", "era-kth", "research", 0],
  [2026, 2027.2, "Solution architect · AI platform", "era-ai-platform", "cloud", 1],
];

function animateCount(el, to, pre, suf) {
  const dec = String(to).includes(".") ? 1 : 0;
  const t0 = performance.now(), dur = 1400;
  const step = t => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = pre + (to * e).toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderStats() {
  const box = document.getElementById("stats");
  box.innerHTML = STATS.map(([n, l]) => `<div class="stat"><b data-n="${n}">0</b><span>${l}</span></div>`).join("");
  box.querySelectorAll("b").forEach((b, i) => animateCount(b, STATS[i][0], STATS[i][2] || "", STATS[i][3] || ""));
}

function renderTimeline() {
  const el = document.getElementById("timeline");
  const y0 = 2008, y1 = 2027.5;
  const x = y => ((y - y0) / (y1 - y0)) * 100;
  let html = `<div class="tl-axis"></div>`;
  for (let y = 2008; y <= 2027; y++) html += `<div class="tl-year" style="left:${x(y)}%">${y}</div>`;
  TIMELINE.forEach(([s, e, label, slug, g, row], i) => {
    html += `<a class="tl-bar" href="${Brain.url(slug)}" title="${esc(label)}"
      style="left:${x(s)}%;width:calc(${x(e) - x(s)}% - 3px);top:${8 + row * 34}px;background:${GROUPS[g].hex};animation-delay:${i * 0.12}s">${esc(label)}</a>`;
  });
  html += `<div class="tl-note" style="left:${x(2014)}%">Pertamina (2014 → today, with study leave 2024–26)</div>`;
  el.innerHTML = html;
}

function renderGraph() {
  const svg = d3.select("#graph");
  const box = document.getElementById("graph").getBoundingClientRect();
  const w = box.width, h = box.height;
  const pages = Brain.index.pages;
  const deg = {};
  Brain.index.edges.forEach(e => { deg[e.source] = (deg[e.source] || 0) + 1; deg[e.target] = (deg[e.target] || 0) + 1; });
  const nodes = pages.map(p => ({ id: p.slug, title: p.title, group: p.group, summary: p.summary, r: 5 + Math.sqrt(deg[p.slug] || 1) * 2.4 }));
  const links = Brain.index.edges.map(e => ({ ...e }));
  const hidden = new Set();

  const zoomG = svg.append("g");
  svg.call(d3.zoom().scaleExtent([0.3, 3]).on("zoom", ev => zoomG.attr("transform", ev.transform)));

  // gentle clustering by group
  const groups = Object.keys(GROUPS);
  const angle = g => (groups.indexOf(g) / groups.length) * Math.PI * 2;
  const R = Math.min(w, h) * 0.28;

  const sim = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id(d => d.id).distance(70).strength(0.25))
    .force("charge", d3.forceManyBody().strength(-170))
    .force("x", d3.forceX(d => w / 2 + Math.cos(angle(d.group)) * R).strength(0.07))
    .force("y", d3.forceY(d => h / 2 + Math.sin(angle(d.group)) * R).strength(0.07))
    .force("collide", d3.forceCollide(d => d.r + 3));

  const link = zoomG.append("g").selectAll("line").data(links).join("line")
    .attr("stroke", "#9aa4b2").attr("stroke-opacity", 0.28).attr("stroke-width", 1);
  const node = zoomG.append("g").selectAll("g").data(nodes).join("g").style("cursor", "pointer")
    .call(d3.drag()
      .on("start", (ev, d) => { if (!ev.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
      .on("drag", (ev, d) => { d.fx = ev.x; d.fy = ev.y; })
      .on("end", (ev, d) => { if (!ev.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }));
  node.append("circle").attr("r", d => d.r).attr("fill", d => GROUPS[d.group]?.hex || "#888").attr("stroke", "#fff").attr("stroke-width", 1.5);
  node.append("text").attr("class", "node-label").attr("x", d => d.r + 3).attr("y", 4)
    .text(d => d.title.length > 30 ? d.title.slice(0, 29) + "…" : d.title)
    .style("display", d => d.r > 9 ? null : "none");

  const tip = document.getElementById("tip");
  const nb = id => new Set(links.filter(l => l.source.id === id || l.target.id === id).flatMap(l => [l.source.id, l.target.id]));
  node.on("mouseenter", (_, d) => {
    const s = nb(d.id);
    node.style("opacity", n => s.has(n.id) || n.id === d.id ? 1 : 0.15);
    node.select("text").style("display", n => s.has(n.id) || n.id === d.id || n.r > 9 ? null : "none");
    link.attr("stroke-opacity", l => l.source.id === d.id || l.target.id === d.id ? 0.9 : 0.05)
        .attr("stroke", l => l.source.id === d.id || l.target.id === d.id ? GROUPS[d.group].hex : "#9aa4b2");
    tip.style.display = "block";
    tip.innerHTML = `<div style="font-size:11px;font-weight:700;color:${GROUPS[d.group].hex}">${GROUPS[d.group].label.toUpperCase()}</div>
      <h4>${esc(d.title)}</h4><div style="color:var(--muted)">${esc(d.summary || "")}</div>
      <div style="margin-top:8px"><a href="${Brain.url(d.id)}">Open page →</a> · ${s.size - 1} connections</div>`;
  }).on("mouseleave", () => {
    node.style("opacity", n => hidden.has(n.group) ? 0.05 : 1);
    node.select("text").style("display", n => n.r > 9 ? null : "none");
    link.attr("stroke-opacity", 0.28).attr("stroke", "#9aa4b2");
  }).on("click", (ev, d) => { if (ev.detail === 2 || matchMedia("(max-width:820px)").matches) location.href = Brain.url(d.id); })
    .on("dblclick", (_, d) => location.href = Brain.url(d.id));

  sim.on("tick", () => {
    link.attr("x1", d => d.source.x).attr("y1", d => d.source.y).attr("x2", d => d.target.x).attr("y2", d => d.target.y);
    node.attr("transform", d => `translate(${d.x},${d.y})`);
  });

  const legend = document.getElementById("legend");
  legend.innerHTML = Object.entries(GROUPS).map(([g, d]) => `<button data-g="${g}"><i style="background:${d.hex}"></i>${d.label}</button>`).join("");
  legend.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const g = b.dataset.g;
    hidden.has(g) ? hidden.delete(g) : hidden.add(g);
    b.classList.toggle("off");
    node.style("opacity", n => hidden.has(n.group) ? 0.05 : 1);
  }));
}

function setupMap() {
  const panel = document.getElementById("graphPanel"), g3 = document.getElementById("graph3d"), g2 = document.getElementById("graph");
  const tip = document.getElementById("tip"), legend = document.getElementById("legend");
  const b3 = document.getElementById("m3d"), b2 = document.getElementById("m2d");
  let did2d = false, did3d = false;
  const webgl = (() => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } })();
  function show(mode) {
    tip.style.display = "none";
    b3.classList.toggle("on", mode === "3d"); b2.classList.toggle("on", mode === "2d");
    g3.style.display = mode === "3d" ? "block" : "none"; g2.style.display = mode === "2d" ? "block" : "none";
    panel.classList.toggle("dark", mode === "3d");
    document.getElementById("hint").textContent = mode === "3d"
      ? "Drag to rotate · scroll to zoom · click a node to fly to it · double-click to open the page"
      : "Bigger node = more connections · hover to highlight neighbours · double-click to open";
    if (mode === "3d" && !did3d) { did3d = renderGraph3D(g3, tip, legend); if (!did3d) return show("2d"); }
    if (mode === "2d" && !did2d) { renderGraph(); did2d = true; }
  }
  b3.addEventListener("click", () => show("3d"));
  b2.addEventListener("click", () => show("2d"));
  document.getElementById("mfs").addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen(); else panel.requestFullscreen?.();
  });
  if (!webgl) return show("2d");
  // wait (briefly) for the label module so nodes get text sprites
  if (window.SpriteText) show("3d");
  else {
    let done = false;
    const go = () => { if (!done) { done = true; show("3d"); } };
    addEventListener("spritetext-ready", go, { once: true });
    setTimeout(go, 2500);
  }
}

function renderGroups() {
  const box = document.getElementById("groups");
  const by = {};
  Brain.index.pages.forEach(p => (by[p.group] ||= []).push(p));
  box.innerHTML = Object.entries(GROUPS).map(([g, d]) => {
    const ps = (by[g] || []).sort((a, b) => (a.order || 99) - (b.order || 99));
    if (!ps.length) return "";
    return `<h2 class="section" style="color:${d.hex}">${d.label} · ${ps.length}</h2>
      <div class="cards">${ps.map(p => `<a class="card reveal" style="--c:${d.hex}" href="${Brain.url(p.slug)}">
        <div class="meta">${esc(p.years || d.label)}</div><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p></a>`).join("")}</div>`;
  }).join("");
}

function reveal() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.08 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));
}

async function renderDashboard() {
  topbar("map");
  await Brain.load();
  renderStats();
  renderTimeline();
  setupMap();
  renderGroups();
  reveal();
}
