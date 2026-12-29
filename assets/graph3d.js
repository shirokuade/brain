/* 3D knowledge map (Obsidian-style graph view) using 3d-force-graph + three-spritetext.
   Hover = highlight neighbours, click = fly to node + info card, double-click / "Open" = go to page. */

function renderGraph3D(container, tipEl, legendEl) {
  if (!window.ForceGraph3D) return false;
  const deg = {};
  Brain.index.edges.forEach(e => { deg[e.source] = (deg[e.source] || 0) + 1; deg[e.target] = (deg[e.target] || 0) + 1; });
  const nodes = Brain.index.pages.map(p => ({ id: p.slug, title: p.title, group: p.group, summary: p.summary, deg: deg[p.slug] || 0 }));
  const links = Brain.index.edges.map(e => ({ source: e.source, target: e.target }));
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  links.forEach(l => {
    const a = byId[l.source], b = byId[l.target];
    (a.nb ||= new Set()).add(b.id); (b.nb ||= new Set()).add(a.id);
    (a.links ||= []).push(l); (b.links ||= []).push(l);
  });

  const hidden = new Set();
  let hoverNode = null, selected = null, rotating = true, lastClick = 0;
  const hl = new Set(), hlLinks = new Set();
  const dark = "#0f131a";

  const G = ForceGraph3D({ controlType: "orbit" })(container)
    .showNavInfo(false)
    .nodeRelSize(2.6)
    .backgroundColor(dark)
    .width(container.clientWidth).height(container.clientHeight)
    .graphData({ nodes, links })
    .nodeId("id")
    .nodeVal(n => 1.5 + n.deg * 0.9)
    .nodeColor(n => {
      if (hidden.has(n.group)) return "rgba(80,80,80,0.15)";
      if (hl.size && !hl.has(n.id)) return "rgba(120,130,150,0.25)";
      return GROUPS[n.group]?.hex || "#999";
    })
    .nodeOpacity(0.95)
    .nodeResolution(16)
    .nodeLabel(n => `<div style="background:#161b24;color:#e6e9ef;padding:6px 9px;border-radius:8px;font:12px Inter,sans-serif;max-width:260px">
        <b>${esc(n.title)}</b><br><span style="color:#9aa4b2">${esc(n.summary || "")}</span></div>`)
    .linkColor(l => hlLinks.has(l) ? GROUPS[(hoverNode || selected)?.group]?.hex || "#fff" : "rgba(160,170,190,0.22)")
    .linkWidth(l => hlLinks.has(l) ? 1.6 : 0.3)
    .linkDirectionalParticles(l => hlLinks.has(l) ? 3 : 0)
    .linkDirectionalParticleWidth(2.2)
    .linkDirectionalParticleSpeed(0.006)
    .nodeThreeObjectExtend(true)
    .nodeThreeObject(n => {
      if (!window.SpriteText) return null;
      const s = new SpriteText(n.title.length > 34 ? n.title.slice(0, 33) + "…" : n.title);
      s.color = "rgba(230,233,239,0.92)";
      s.textHeight = n.deg > 8 ? 4.2 : 3;
      s.fontFace = "Inter, system-ui, sans-serif";
      s.position.y = -(6 + Math.sqrt(1.5 + n.deg * 0.9) * 2.2);
      s.material.depthWrite = false;
      return s;
    })
    .onNodeHover(n => {
      container.style.cursor = n ? "pointer" : "grab";
      if (selected) return;
      setHighlight(n);
    })
    .onNodeClick(n => {
      const now = Date.now();
      if (selected === n && now - lastClick < 450) { location.href = Brain.url(n.id); return; }
      lastClick = now;
      selected = n;
      setHighlight(n);
      flyTo(n);
      showTip(n);
    })
    .onBackgroundClick(() => { selected = null; setHighlight(null); tipEl.style.display = "none"; });

  // clustering: pull each group towards its own point in space
  const groups = Object.keys(GROUPS);
  const anchor = g => {
    const i = groups.indexOf(g), a = (i / groups.length) * Math.PI * 2;
    return { x: Math.cos(a) * 90, y: Math.sin(a) * 60, z: (i % 2 ? 40 : -40) };
  };
  if (window.d3) {
    G.d3Force("x", d3.forceX(n => anchor(n.group).x).strength(0.05));
    G.d3Force("y", d3.forceY(n => anchor(n.group).y).strength(0.05));
  }
  G.d3Force("charge").strength(-90);
  G.d3Force("link").distance(42);

  function setHighlight(n) {
    hoverNode = n;
    hl.clear(); hlLinks.clear();
    if (n) { hl.add(n.id); (n.nb || []).forEach(id => hl.add(id)); (n.links || []).forEach(l => hlLinks.add(l)); }
    G.nodeColor(G.nodeColor()).linkColor(G.linkColor()).linkWidth(G.linkWidth()).linkDirectionalParticles(G.linkDirectionalParticles());
  }
  function flyTo(n) {
    rotating = false;
    const d = 110, r = 1 + d / Math.hypot(n.x || 1, n.y || 1, n.z || 1);
    G.cameraPosition({ x: n.x * r, y: n.y * r, z: n.z * r }, n, 1200);
  }
  function showTip(n) {
    const g = GROUPS[n.group];
    tipEl.style.display = "block";
    tipEl.innerHTML = `<div style="font-size:11px;font-weight:700;color:${g.hex}">${g.label.toUpperCase()}</div>
      <h4>${esc(n.title)}</h4><div style="color:var(--muted)">${esc(n.summary || "")}</div>
      <div style="margin:10px 0 4px"><a href="${Brain.url(n.id)}"><b>Open page →</b></a> · ${n.nb ? n.nb.size : 0} connections</div>
      <div style="font-size:12px;color:var(--muted)">${[...(n.nb || [])].slice(0, 8).map(id => `<a href="#" data-fly="${id}">${esc(byId[id].title)}</a>`).join(" · ")}</div>`;
    tipEl.querySelectorAll("[data-fly]").forEach(a => a.addEventListener("click", e => {
      e.preventDefault(); const m = byId[a.dataset.fly]; selected = m; setHighlight(m); flyTo(m); showTip(m);
    }));
  }

  // slow auto-rotation until the user interacts
  let angle = 0;
  const dist = 330;
  G.cameraPosition({ x: 0, y: 0, z: dist });
  const stop = () => { rotating = false; };
  container.addEventListener("pointerdown", stop);
  container.addEventListener("wheel", stop, { passive: true });
  (function spin() {
    if (rotating) {
      angle += 0.0016;
      G.cameraPosition({ x: dist * Math.sin(angle), z: dist * Math.cos(angle) });
    }
    requestAnimationFrame(spin);
  })();

  // legend toggles
  legendEl.innerHTML = Object.entries(GROUPS).map(([g, d]) => `<button data-g="${g}"><i style="background:${d.hex}"></i>${d.label}</button>`).join("");
  legendEl.querySelectorAll("button").forEach(b => b.addEventListener("click", () => {
    const g = b.dataset.g;
    hidden.has(g) ? hidden.delete(g) : hidden.add(g);
    b.classList.toggle("off");
    G.nodeColor(G.nodeColor());
  }));

  addEventListener("resize", () => G.width(container.clientWidth).height(container.clientHeight));
  return true;
}
