/* ==========================================================================
   SYNAPSE INC. — medicine cards and the company timeline
   Every medicine you bring to market becomes a collectible card with its own
   tablet design: shape, colour, imprint, score line. Cards are kept for good,
   across Paradigm Shifts, with each drug's lifetime record.
   The timeline (Records → Timeline) keeps every approval, failed trial,
   scandal, withdrawal and milestone in order.
   ========================================================================== */
"use strict";

/* ---------- pills ---------- */
function shadeHex(hex, amt) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
  const m = v => Math.round(v + (t - v) * p);
  return "#" + ((1 << 24) + (m(r) << 16) + (m(g) << 8) + m(b)).toString(16).slice(1);
}
let PILL_UID = 0;
const PILL_LABEL = { round: "Round", oval: "Oval", caplet: "Caplet", capsule: "Capsule", softgel: "Softgel", diamond: "Diamond", triangle: "Triangle", hexagon: "Hexagon" };
function pillShape(shape) {
  switch (shape) {
    case "round":    return { el: '<circle cx="60" cy="40" r="29"/>', score: "M33 40H87", cx: 60, cy: 40 };
    case "oval":     return { el: '<ellipse cx="60" cy="40" rx="42" ry="25"/>', score: "M20 40H100", cx: 60, cy: 40 };
    case "caplet":   return { el: '<rect x="14" y="21" width="92" height="38" rx="19"/>', score: "M60 22V58", cx: 60, cy: 40 };
    case "capsule":  return { el: '<rect x="10" y="23" width="100" height="34" rx="17"/>', cx: 60, cy: 40 };
    case "softgel":  return { el: '<ellipse cx="60" cy="40" rx="40" ry="23"/>', cx: 60, cy: 40 };
    case "diamond":  return { el: '<path d="M60 9Q64 9 67.5 12L101 35Q106 40 101 45L67.5 68Q64 71 60 71Q56 71 52.5 68L19 45Q14 40 19 35L52.5 12Q56 9 60 9Z"/>', score: "M24 40H96", cx: 60, cy: 40 };
    case "triangle": return { el: '<path d="M60 11Q65 11 68 16L99 62Q102 69 94 69H26Q18 69 21 62L52 16Q55 11 60 11Z"/>', cx: 60, cy: 50 };
    case "hexagon":  return { el: '<path d="M44 13H76Q80 13 82 16.5L97 37Q99 40 97 43L82 63.5Q80 67 76 67H44Q40 67 38 63.5L23 43Q21 40 23 37L38 16.5Q40 13 44 13Z"/>', score: "M24 40H96", cx: 60, cy: 40 };
  }
  return pillShape("round");
}
/* a tablet or capsule drawn as SVG, shaded like the real thing */
function pillSVG(p, cls) {
  const id = "pl" + (++PILL_UID), sh = pillShape(p.shape);
  const c1 = PILL_COLORS[p.c1] || PILL_COLORS.white, c2 = PILL_COLORS[p.c2] || PILL_COLORS.white;
  const grad = (gid, c) => `<linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shadeHex(c, .32)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shadeHex(c, -.28)}"/></linearGradient>`;
  let body;
  if (p.shape === "capsule") {
    body = `<clipPath id="${id}L"><rect x="0" y="0" width="57" height="80"/></clipPath><clipPath id="${id}R"><rect x="57" y="0" width="63" height="80"/></clipPath>
      <g clip-path="url(#${id}L)" fill="url(#${id}a)">${sh.el}</g><g clip-path="url(#${id}R)" fill="url(#${id}b)">${sh.el}</g>
      <path d="M57 24V56" stroke="${shadeHex(c1, -.45)}" stroke-opacity=".55" stroke-width="1.4"/><path d="M59 25V55" stroke="#fff" stroke-opacity=".3" stroke-width="1"/>`;
  } else body = `<g fill="url(#${id}a)"${p.shape === "softgel" ? ' fill-opacity=".9"' : ""}>${sh.el}</g>`;
  const edge = `<g fill="none" stroke="${shadeHex(c1, -.5)}" stroke-opacity=".45" stroke-width="1.2">${sh.el}</g>`;
  const gloss = `<g fill="url(#${id}h)">${sh.el}</g>`;
  const seam = p.shape === "softgel" ? `<path d="M22 40Q60 44 98 40" fill="none" stroke="${shadeHex(c1, -.35)}" stroke-opacity=".4" stroke-width="1"/>` : "";
  const canScore = !!sh.score && p.score;
  const score = canScore ? `<path d="${sh.score}" stroke="${shadeHex(c1, -.45)}" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/><path d="${sh.score}" transform="translate(0 1.3)" stroke="#fff" stroke-opacity=".38" stroke-width="1" stroke-linecap="round"/>` : "";
  let imp = "";
  const txt = String(p.imp || "").toUpperCase().slice(0, 6);
  if (txt) {
    const size = txt.length <= 3 ? 14 : txt.length <= 4 ? 12.5 : txt.length === 5 ? 11 : 9.5;
    let x = sh.cx, y = sh.cy + size * .36;
    if (canScore && sh.score.startsWith("M60")) { x = 60; y = sh.cy + size * .36; }
    else if (canScore) y = sh.cy - 7;
    if (p.shape === "capsule") { x = 34; }
    const fs = p.shape === "capsule" ? Math.min(size, 8.5) : size;
    const t = (dy, fill, op) => `<text x="${x}" y="${y + dy}" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-weight="700" font-size="${fs}" letter-spacing=".8" fill="${fill}" fill-opacity="${op}">${esc(txt)}</text>`;
    if (canScore && sh.score.startsWith("M60")) {
      /* on a caplet the score runs across, so split the imprint either side of it */
      const a = txt.slice(0, Math.ceil(txt.length / 2)), b = txt.slice(Math.ceil(txt.length / 2));
      const tt = (s, xx, dy, fill, op) => `<text x="${xx}" y="${y + dy}" text-anchor="middle" font-family="JetBrains Mono, ui-monospace, monospace" font-weight="700" font-size="${Math.min(size, 12)}" letter-spacing=".6" fill="${fill}" fill-opacity="${op}">${esc(s)}</text>`;
      imp = tt(a, 38, 1.1, "#fff", .4) + tt(a, 38, 0, shadeHex(c1, -.55), .62) + tt(b, 82, 1.1, "#fff", .4) + tt(b, 82, 0, shadeHex(c1, -.55), .62);
    } else if (p.shape === "capsule" || p.shape === "softgel") imp = t(0, "#1d1d22", .78);          /* printed ink */
    else imp = t(1.1, "#fff", .4) + t(0, shadeHex(c1, -.55), .62);                                   /* debossed */
  }
  return `<svg class="pillsvg ${cls || ""}" viewBox="0 0 120 80" aria-hidden="true"><defs>${grad(id + "a", c1)}${grad(id + "b", c2)}
    <radialGradient id="${id}h" cx=".36" cy=".26" r=".55"><stop offset="0" stop-color="#fff" stop-opacity="${p.shape === "softgel" ? .85 : .55}"/><stop offset=".55" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <filter id="${id}s" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>
    <ellipse cx="62" cy="${sh.cy + 30}" rx="40" ry="5" fill="#000" fill-opacity=".28" filter="url(#${id}s)"/>
    ${body}${gloss}${seam}${score}${imp}${edge}</svg>`;
}

/* ---------- cards ---------- */
function liveCand(id) { return S.cands.find(c => c.id === id); }
function syncCard(k) {
  const c = liveCand(k.id); if (!c) return;
  const mid = st => c.est && c.est[st] ? Math.round((c.est[st][0] + c.est[st][1]) / 2) : k[st];
  k.eff = mid("eff"); k.safe = mid("safe"); k.abuse = mid("abuse"); k.sch = schedule(k.abuse);
  k.name = c.name || k.name; if (c.brand) k.brand = c.brand; k.er = !!c.er;
}
function cardState(k) {
  const c = liveCand(k.id);
  if (k.status === "withdrawn" || (c && c.stage === "withdrawn")) return { t: "Withdrawn", c: "bad" };
  if (!c) return { t: k.era < S.shifts ? "Retired · earlier era" : "Retired", c: "muted" };
  if (S.day > patentEnd(c)) return { t: "Off patent", c: "warn" };
  return { t: "On patent", c: "good" };
}
function cardTags(k) {
  const t = [];
  if (k.first) t.push("First-in-class");
  if (k.eff - COND[k.cond].bar >= 20) t.push("Breakthrough");
  if (k.origin === "repurpose") t.push("Repurposed");
  if (k.er) t.push("XR");
  return t;
}
function cardFlavour(k) {
  const cd = COND[k.cond], tg = TGT[k.target];
  if (k.first) return `The first ${tg.cls.split(" ").map(w => /^[A-Z0-9/-]{2,}$/.test(w) ? w : w.toLowerCase()).join(" ")} to reach patients.`;
  return ({ legendary: `A landmark in the treatment of ${cd.short.toLowerCase()}.`,
    epic: `Set a new standard of care for ${cd.short.toLowerCase()}.`,
    rare: `A real step forward for people living with ${cd.short.toLowerCase()}.`,
    uncommon: `A solid new option for ${cd.short.toLowerCase()}.`,
    common: "One more choice for patients and prescribers." })[k.grade];
}
const statRow = (l, v, inv) => `<div class="tc-st"><span>${l}</span><i><b style="width:${Math.max(3, Math.min(100, v))}%"${inv ? ' class="inv"' : ""}></b></i><em>${v}</em></div>`;
function cardHTML(k, o) {
  o = o || {};
  syncCard(k);
  const g = GRADES.find(x => x[0] === k.grade) || GRADES[4], cd = COND[k.cond], tg = TGT[k.target];
  const brand = o.brand != null ? o.brand : k.brand, pill = o.pill || k.pill;
  const era = ERAS[Math.min(k.era, ERAS.length - 1)].name.replace(/ Era$/, "");
  const tags = cardTags(k);
  return `<div class="tcard g-${k.grade}${o.big ? " big" : ""}"${o.click ? ` role="button" tabindex="0" data-act="card" data-arg="${k.id}"` : ""}>
    <div class="tc-in">
      <div class="tc-top"><span class="tc-no">#${String(k.no).padStart(3, "0")}</span><span class="tc-grade">${g[1]}</span></div>
      <div class="tc-name"><b>${esc(brand || k.name)}</b><span>${esc(k.name)}${k.er ? " XR" : ""}</span></div>
      <div class="tc-art">${pillSVG(pill)}${k.sch ? `<span class="sch tc-sch">C-${k.sch.slice(1)}</span>` : ""}${tags.length ? `<div class="tc-tags">${tags.map(t => `<span>${t}</span>`).join("")}</div>` : ""}</div>
      <div class="tc-type">${esc(tg.cls)} · ${esc(cd.short)}</div>
      <div class="tc-stats">${statRow("EFF", k.eff)}${statRow("SAFE", k.safe)}${statRow("ABUSE", k.abuse, true)}</div>
      <div class="tc-flav">${cardFlavour(k)}</div>
      <div class="tc-foot"><span>${esc(era)} · ${gameDate(k.day).slice(-4)}</span><span>${esc(k.code)}</span></div>
    </div><div class="tc-glare"></div></div>`;
}

/* ---------- the Collection page ---------- */
UI.cfil = "all"; UI.csort = "new";
PAGE_R.collection = {
  sig: () => [UI.cfil, UI.csort, CARD_VER, Object.keys(S.cards).length, S.shifts].join("|"),
  render() {
    const all = Object.values(S.cards);
    let h = pageHead("COL-08 · Collection", "Medicine cards", "One card for every medicine you bring to market, kept for good, across Paradigm Shifts. Tap a card for its full record, or to redesign its tablet.",
      seg("cfil", [["all", "All"], ["live", "On market"], ["past", "Retired"]], UI.cfil));
    if (!all.length) {
      return h + `<div class="cardgrid"><div class="tcard ghost"><div class="tc-in"><div class="tc-art">${pillSVG({ shape: "caplet", c1: "grey", c2: "grey", imp: "?", score: false })}</div>
        <p class="desc" style="text-align:center">No cards yet. Your first approved medicine will appear here, and you'll get to name it and design its tablet.</p></div></div></div>`;
    }
    const covered = new Set(all.map(k => k.cond));
    const byGrade = g => all.filter(k => k.grade === g).length;
    h += `<div class="panel colsum"><div class="row" style="gap:6px 14px">
      <div class="kpi-s"><b>${all.length}</b><span>cards</span></div>
      <div class="kpi-s"><b>${covered.size}<small> / ${CONDITIONS.length}</small></b><span>conditions</span></div>
      <div class="kpi-s"><b>${all.filter(k => k.first).length}</b><span>first-in-class</span></div>
      <span class="spacer"></span>
      ${GRADES.map(g => `<span class="gchip g-${g[0]}"><i></i>${g[1]} <b>${byGrade(g[0])}</b></span>`).join("")}</div>
      <details class="condlist"><summary class="small acc">Condition checklist</summary><div class="condgrid">${CONDITIONS.map(c => `<span class="${covered.has(c.id) ? "on" : ""}">${covered.has(c.id) ? ICON.check.replace("<svg", '<svg style="width:12px;height:12px"') : "<i></i>"}${esc(c.short)}</span>`).join("")}</div></details></div>`;
    let list = all.filter(k => UI.cfil === "all" ? true : UI.cfil === "live" ? (liveCand(k.id) && cardState(k).c !== "bad") : !(liveCand(k.id) && cardState(k).c !== "bad"));
    const gi = k => GRADES.findIndex(g => g[0] === k.grade);
    const sorts = { new: (a, b) => b.no - a.no, old: (a, b) => a.no - b.no, grade: (a, b) => gi(a) - gi(b) || b.no - a.no, rev: (a, b) => b.rev - a.rev, out: (a, b) => b.out - a.out };
    list.sort(sorts[UI.csort] || sorts.new);
    h += `<div class="row" style="margin:12px 0 10px"><span class="small muted">${list.length} shown</span><span class="spacer"></span>
      <select class="sel" data-chg="csort">${[["new", "Newest first"], ["old", "Oldest first"], ["grade", "Grade"], ["rev", "Lifetime revenue"], ["out", "Patient outcomes"]].map(o => `<option value="${o[0]}" ${UI.csort === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select></div>`;
    h += list.length ? `<div class="cardgrid">${list.map(k => cardHTML(k, { click: true })).join("")}</div>` : `<div class="panel"><p class="desc">No cards here yet.</p></div>`;
    return h;
  }
};

/* ---------- a card's full record ---------- */
function openCard(id) {
  const k = S.cards[id]; if (!k) return;
  const cd = COND[k.cond], tg = TGT[k.target], st = cardState(k), g = GRADES.find(x => x[0] === k.grade);
  const kv = (a, b) => `<div class="kv"><span>${a}</span><span>${b}</span></div>`;
  openModal(`<div class="mcode">Card #${String(k.no).padStart(3, "0")} · ${esc(k.code)}</div>
    <div class="carddet">${cardHTML(k, { big: true })}
      <div class="carddet-info"><h2 style="margin-bottom:2px">${esc(k.brand || k.name)}</h2><div class="small muted mono" style="margin-bottom:10px">${esc(k.name)}${k.er ? " XR" : ""}</div>
        ${kv("Status", `<span class="${st.c}">${st.t}</span>`)}
        ${kv("Approved", `${gameDate(k.day)} · ${ERAS[Math.min(k.era, ERAS.length - 1)].name}`)}
        ${kv("Treats", esc(cd.name))}
        ${kv("Mechanism", esc(tg.name))}
        ${kv("Class", esc(tg.cls))}
        ${kv("Schedule", k.sch ? `C-${k.sch.slice(1)}` : "Not controlled")}
        ${kv("Grade", `${g[1]}`)}
        ${kv("Lifetime revenue", fmt$(k.rev))}
        ${kv("Patient outcomes", fmtN(k.out))}
        ${kv("Peak market share", (k.peak * 100).toFixed(1) + "%")}
        <p class="tiny muted" style="margin-top:8px">Grade comes from efficacy over the standard of care (${cd.bar}), safety and abuse risk at approval.</p>
      </div></div>
    <div class="row end" style="margin-top:12px"><button class="btn ghost" data-act="modal-close">Close</button><button class="btn pri" data-act="card-design" data-arg="${k.id}">Brand &amp; tablet design</button></div>`, true);
}

/* ---------- naming a new medicine and designing its tablet ---------- */
let DESIGN = null;
function openBrand(c, first) { if (!S.cards[c.id]) mintCard(c, S); openDesign(c.id, first); }
function openDesign(id, first) {
  const k = S.cards[id]; if (!k) return;
  syncCard(k);
  const c = liveCand(id), cd = COND[k.cond];
  DESIGN = { id, first: !!first, pill: Object.assign({}, k.pill) };
  const p = DESIGN.pill, brand = k.brand || genBrand();
  openModal(`<div class="mcode">${first ? "Approved" : "Design"} · ${esc(k.code)}</div>
    <h2>${first ? "Name and design your new medicine" : "Brand &amp; tablet design"}</h2>
    <p class="desc" style="margin:6px 0 12px">${first ? `<b>${esc(k.name)}</b> has been approved for ${esc(cd.name)}. ` : ""}Choose the brand name it's sold under and design the tablet. The brand appears in brackets after the generic name, for example <span class="mono">${esc(k.name)} (${esc(brand)})</span>.</p>
    <div class="design">
      <div class="design-prev" id="designPrev">${cardHTML(k, { brand, pill: p })}</div>
      <div class="design-ctl">
        <label class="fl" for="brandIn">Brand name</label>
        <div class="row" style="flex-wrap:nowrap"><input class="inp" id="brandIn" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(brand)}"><button class="btn sm ghost" data-act="brand-sug" style="flex:none">Suggest</button></div>
        <div class="tiny bad" id="brandErr" style="min-height:1.1em;margin-top:3px"></div>
        <label class="fl">Shape</label>
        <div class="pchips">${PILL_SHAPES.map(s => `<button class="pchip ${p.shape === s ? "on" : ""}" data-act="pshape" data-arg="${s}" title="${PILL_LABEL[s]}"><span class="pc-svg"></span><span>${PILL_LABEL[s]}</span></button>`).join("")}</div>
        <label class="fl" id="c1Label">${p.shape === "capsule" ? "Cap colour" : "Colour"}</label>
        <div class="swatches">${Object.keys(PILL_COLORS).map(n => `<button class="swatch ${p.c1 === n ? "on" : ""}" data-act="pcol" data-arg="${n}" title="${n}" style="--sw:${PILL_COLORS[n]}"></button>`).join("")}</div>
        <div id="c2Row"${p.shape === "capsule" ? "" : " hidden"}><label class="fl">Body colour</label>
        <div class="swatches">${Object.keys(PILL_COLORS).map(n => `<button class="swatch s2 ${p.c2 === n ? "on" : ""}" data-act="pcol2" data-arg="${n}" title="${n}" style="--sw:${PILL_COLORS[n]}"></button>`).join("")}</div></div>
        <label class="fl" for="impIn">Imprint</label>
        <input class="inp mono" id="impIn" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(p.imp || "")}" style="text-transform:uppercase;max-width:160px">
        <div class="setrow" id="scoreRow"${["round", "oval", "caplet", "diamond", "hexagon"].includes(p.shape) ? "" : " hidden"}><span class="sl">Score line<small>A groove for splitting the tablet in half.</small></span>${sw('data-act="pscore"', p.score)}</div>
        <button class="btn sm ghost" data-act="prandom" style="margin-top:8px">Surprise me</button>
      </div>
    </div>
    <div class="row end" style="margin-top:14px">${first ? "" : '<button class="btn ghost" data-act="modal-close">Cancel</button>'}<button class="btn pri" data-act="brand-save">${first ? "Launch" : "Save"}</button></div>`,
    true, () => {
      /* closed without saving: a new medicine still launches, with the suggested name and design */
      const d = DESIGN; DESIGN = null; if (!d || !S) return;
      const c = liveCand(d.id);
      if (c && c.brandPending) { c.brandPending = false; logMsg(`${c.name} launched under the brand name ${c.brand}.`, "great"); CARD_VER++; renderPage(true); }
    });
  designRefresh();
  setTimeout(() => { const i = $("brandIn"); if (i && first) { i.focus(); i.select(); } }, 60);
}
function designRefresh() {
  if (!DESIGN) return;
  const k = S.cards[DESIGN.id], p = DESIGN.pill;
  const bi = $("brandIn"), ii = $("impIn");
  if (ii) { const v = ii.value.toUpperCase().replace(/[^A-Z0-9 -]/g, "").slice(0, 6); if (v !== ii.value) ii.value = v; p.imp = v.trim(); }
  const prev = $("designPrev"); if (prev && k) prev.innerHTML = cardHTML(k, { brand: bi ? cleanBrand(bi.value) || k.name : k.brand, pill: p });
  document.querySelectorAll(".pchip").forEach(b => { b.classList.toggle("on", b.dataset.arg === p.shape); b.querySelector(".pc-svg").innerHTML = pillSVG({ shape: b.dataset.arg, c1: p.c1, c2: p.c2, imp: "", score: false }, "mini"); });
  document.querySelectorAll(".swatch:not(.s2)").forEach(b => b.classList.toggle("on", b.dataset.arg === p.c1));
  document.querySelectorAll(".swatch.s2").forEach(b => b.classList.toggle("on", b.dataset.arg === p.c2));
  const c2 = $("c2Row"); if (c2) c2.hidden = p.shape !== "capsule";
  const l1 = $("c1Label"); if (l1) l1.textContent = p.shape === "capsule" ? "Cap colour" : "Colour";
  const sr = $("scoreRow"); if (sr) sr.hidden = !["round", "oval", "caplet", "diamond", "hexagon"].includes(p.shape);
}
document.addEventListener("input", ev => { if (DESIGN && (ev.target.id === "brandIn" || ev.target.id === "impIn")) designRefresh(); });

const CARD_ACT = {
  card(el, a) { openCard(a); },
  "card-design"(el, a) { closeModal(); openDesign(a, false); },
  brand(el, a) { const c = liveCand(a); if (c) openBrand(c, false); },
  cfil(el, a) { UI.cfil = a; renderPage(true); },
  tlf(el, a) { UI.tlf = a; UI.tlN = 150; renderPage(true); },
  tlmore() { UI.tlN += 150; renderPage(true); },
  pshape(el, a) { if (!DESIGN) return; DESIGN.pill.shape = a; designRefresh(); sfx("tick"); },
  pcol(el, a) { if (!DESIGN) return; DESIGN.pill.c1 = a; designRefresh(); sfx("tick"); },
  pcol2(el, a) { if (!DESIGN) return; DESIGN.pill.c2 = a; designRefresh(); sfx("tick"); },
  pscore(el) { if (!DESIGN) return; DESIGN.pill.score = el.checked; designRefresh(); sfx("toggle"); },
  prandom() {
    if (!DESIGN) return; const k = S.cards[DESIGN.id], bi = $("brandIn");
    const r = randomPill({ code: k.code, brand: bi ? bi.value : k.brand, name: k.name });
    Object.assign(DESIGN.pill, r); const ii = $("impIn"); if (ii) ii.value = r.imp;
    const sc = document.querySelector('[data-act="pscore"]'); if (sc) sc.checked = r.score;
    designRefresh(); sfx("bottle");
  },
  "brand-sug"() { const i = $("brandIn"); if (i) { i.value = genBrand(); i.focus(); } designRefresh(); sfx("tick"); },
  "brand-save"() {
    if (!DESIGN) return;
    const k = S.cards[DESIGN.id], c = liveCand(DESIGN.id), i = $("brandIn"); if (!k || !i) return;
    const v = cleanBrand(i.value), err = $("brandErr");
    if (!v) { sfx("error"); i.focus(); err.textContent = "Type a brand name, or tap Suggest."; return; }
    const clash = Object.values(S.cards).some(x => x !== k && (x.brand || "").toLowerCase() === v.toLowerCase() && liveCand(x.id) && liveCand(x.id).stage === "market");
    if (clash) { sfx("error"); err.textContent = "You already sell a medicine under that name."; return; }
    const first = !!(c && c.brandPending), old = k.brand;
    k.brand = v; k.pill = Object.assign({}, DESIGN.pill);
    if (c) { c.brand = v; c.brandPending = false; }
    if (first) logMsg(`${k.name} launched under the brand name ${v}.`, "great");
    else if (old !== v) logMsg(`${k.name} rebranded from ${old || "—"} to ${v}.`, "");
    CARD_VER++;
    DESIGN = null; sfx(first ? "approve" : "pen"); closeModal(); renderPage(true);
  }
};

/* cards tilt toward the pointer, with a glare that follows it */
document.addEventListener("pointermove", ev => {
  if (ev.pointerType !== "mouse" || document.documentElement.classList.contains("reduce")) return;
  const c = ev.target.closest && ev.target.closest(".tcard:not(.ghost)"); if (!c) return;
  const r = c.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
  c.style.setProperty("--rx", ((.5 - y) * 12).toFixed(2) + "deg"); c.style.setProperty("--ry", ((x - .5) * 14).toFixed(2) + "deg");
  c.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); c.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  c.classList.add("tilt");
});
document.addEventListener("pointerout", ev => {
  const c = ev.target.closest && ev.target.closest(".tcard"); if (!c || (ev.relatedTarget && c.contains(ev.relatedTarget))) return;
  c.classList.remove("tilt"); c.style.removeProperty("--rx"); c.style.removeProperty("--ry");
});
document.addEventListener("keydown", ev => { if ((ev.key === "Enter" || ev.key === " ") && ev.target.classList && ev.target.classList.contains("tcard") && ev.target.dataset.act === "card") { ev.preventDefault(); openCard(ev.target.dataset.arg); } });

/* ---------- timeline ---------- */
UI.tlf = "all"; UI.tlN = 150;
const TL_KIND = {
  approve: { l: "Approvals", ic: '<path d="M5 12.5l4.2 4.2L19 7"/>' },
  fail: { l: "Failed trials", ic: '<path d="M7 7l10 10M17 7L7 17"/>' },
  scandal: { l: "Scandals", ic: '<path d="M12 4.5L21 19.5H3z"/><path d="M12 10v4M12 17h.01"/>' },
  recall: { l: "Withdrawals", ic: '<path d="M12 5v12M7 12l5 5 5-5"/><path d="M5 20h14"/>' },
  tier: { l: "Milestones", ic: '<path d="M12 19V6M6.5 11.5L12 6l5.5 5.5"/>' },
  shift: { l: "Milestones", ic: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>' }
};
function timelineHTML() {
  const H = S.history;
  const n = k => H.filter(h => h.k === k).length;
  let h = `<div class="tlsum">${[["approve", "approvals"], ["fail", "failed trials"], ["scandal", "scandals"], ["recall", "withdrawals"]].map(([k, l]) => `<div class="kpi-s k-${k}"><b>${n(k)}</b><span>${l}</span></div>`).join("")}</div>`;
  h += `<div style="margin:10px 0 12px">${seg("tlf", [["all", "All"], ["approve", "Approvals"], ["fail", "Failures"], ["scandal", "Scandals"], ["recall", "Withdrawals"], ["mile", "Milestones"]], UI.tlf)}</div>`;
  const list = H.filter(x => UI.tlf === "all" || x.k === UI.tlf || (UI.tlf === "mile" && (x.k === "tier" || x.k === "shift"))).slice().reverse();
  if (!list.length) return h + `<div class="panel"><p class="desc">Nothing here yet. Approvals, failed trials, scandals, withdrawals and milestones are recorded here as they happen.</p></div>`;
  let out = "", era = null, year = null;
  for (const x of list.slice(0, UI.tlN)) {
    if (x.e !== era) { era = x.e; year = null; out += `<div class="tl-era">${ERAS[Math.min(x.e, ERAS.length - 1)].name}</div>`; }
    const gd = gameDate(x.d), y = gd.slice(-4);
    if (y !== year) { year = y; out += `<div class="tl-year">${y}</div>`; }
    const k = x.id && S.cards[x.id];
    let title = x.n;
    if (x.k === "approve" && k && k.brand && !title.includes("(")) title = title.replace(/ approved$/, ` (${k.brand}) approved`);
    const ic = TL_KIND[x.k] || TL_KIND.tier;
    out += `<div class="tl-item k-${x.k}${x.k === "approve" && k ? " link" : ""}"${x.k === "approve" && k ? ` data-act="card" data-arg="${x.id}" role="button" tabindex="0"` : ""}>
      <span class="tl-date">${gd.slice(0, 6)}</span><span class="tl-dot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ic.ic}</svg></span>
      <div class="tl-body"><b>${esc(title)}</b>${x.x ? `<span>${esc(x.x)}</span>` : ""}</div>${x.k === "approve" && k ? `<span class="tl-pill">${pillSVG(k.pill, "mini")}</span>` : ""}</div>`;
  }
  h += `<div class="panel timeline">${out}</div>`;
  if (list.length > UI.tlN) h += `<div class="row" style="justify-content:center;margin-top:10px"><button class="btn" data-act="tlmore">Show older (${list.length - UI.tlN} more)</button></div>`;
  return h;
}
