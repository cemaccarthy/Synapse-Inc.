/* ==========================================================================
   SYNAPSE INC. — interface
   Pages are rendered as HTML once and then kept live with small bindings
   (text and attribute updaters), re-rendering only when their structure
   changes. Every button, switch and row makes a sound.
   ========================================================================== */
"use strict";

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- preferences (this device) ---------- */
const PREF_KEY = "synapse.prefs";
const PREF_DEF = { theme: "midnight", crt: true, font: "plex", scale: 1, reduce: false, grid: true, corners: true,
  sound: true, vol: 0.8, mix: true, clickSounds: true, ambience: true, ambVol: 0.6, music: true, musicVol: 0.4, notation: "standard", toasts: true, buyN: 1, confirm: true, autoResolve: false, autoOpenInc: true };
let PREFS = (() => { try { return Object.assign({}, PREF_DEF, JSON.parse(localStorage.getItem(PREF_KEY) || "{}")); } catch (e) { return { ...PREF_DEF }; } })();
function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(PREFS)); } catch (e) {} }
function applyPrefs() {
  const h = document.documentElement;
  if (!THEMES.some(t => t.id === PREFS.theme)) PREFS.theme = "midnight";
  h.dataset.theme = PREFS.theme;
  h.classList.toggle("no-crt", !PREFS.crt);
  h.classList.toggle("reduce", !!PREFS.reduce);
  h.classList.toggle("no-grid", !PREFS.grid);
  h.classList.toggle("plain", !PREFS.corners);
  h.classList.remove("font-system", "font-grotesk", "font-mono");
  if (PREFS.font !== "plex") h.classList.add("font-" + PREFS.font);
  h.style.setProperty("--scale", PREFS.scale);
  AUDIO.on = !!PREFS.sound; AUDIO.mix = !!PREFS.mix; setVolume(PREFS.vol); setAudioSession();
  NOTATION = PREFS.notation;
  if (typeof ambSync === "function") { ambSync(); ambLevel(); }
  const bg = getComputedStyle(h).getPropertyValue("--bg").trim();
  const m = $("metaTheme"); if (m && bg) m.setAttribute("content", bg);
}

/* ---------- bindings ---------- */
class Binder {
  constructor(p) { this.p = p; this.fns = []; this.items = []; }
  reset() { this.fns = []; this.items = []; }
  t(fn, cls) { const i = this.fns.push(fn) - 1; return `<span${cls ? ` class="${cls}"` : ""} data-${this.p}t="${i}"></span>`; }
  a(fn) { const i = this.fns.push(fn) - 1; return ` data-${this.p}a="${i}"`; }
  attach(root) {
    this.items = [];
    root.querySelectorAll(`[data-${this.p}t],[data-${this.p}a]`).forEach(el => {
      const t = el.getAttribute(`data-${this.p}t`), a = el.getAttribute(`data-${this.p}a`);
      this.items.push({ el, fn: this.fns[+(t != null ? t : a)], text: t != null });
    });
    this.run();
  }
  run() {
    for (const it of this.items) {
      try {
        if (it.text) { const v = String(it.fn()); if (it.el._v !== v) { it.el._v = v; it.el.textContent = v; } }
        else it.fn(it.el);
      } catch (e) { }
    }
  }
}
const CB = new Binder("c"), PB = new Binder("p");

/* ---------- icons ---------- */
const I = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" ${extra || ""}>${d}</svg>`;
const ICON = {
  cards: I('<rect x="3.5" y="6" width="11" height="15" rx="2" transform="rotate(-8 9 13.5)"/><rect x="9.5" y="3" width="11" height="15" rx="2"/><path d="M13 9.5h4.5M13 12.5h3"/>'),
  power: I('<path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/>'),
  grid: I('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  flask: I('<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21.5h11.6a2 2 0 0 0 1.7-3L14 9V3"/><path d="M7.5 14h9"/>'),
  atom: I('<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/>'),
  target: I('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>'),
  pipeline: I('<path d="M3 6h5M3 12h9M3 18h13"/><circle cx="10.5" cy="6" r="1.8"/><circle cx="14.5" cy="12" r="1.8"/><circle cx="18.5" cy="18" r="1.8"/>'),
  chart: I('<path d="M3 20h18"/><path d="M5 16l4-5 4 3 6-8"/><path d="M15 6h4v4"/>'),
  pill: I('<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.8 8.9l4.4 6.2" />'),
  book: I('<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v16H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M4 20.5A1.5 1.5 0 0 0 5.5 22H20"/><path d="M8 7h8M8 11h6"/>'),
  shield: I('<path d="M12 2.5l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10v-6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  building: I('<path d="M4 21V5l8-3v19"/><path d="M12 8h8v13"/><path d="M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2M2 21h20"/>'),
  star: I('<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/>'),
  trophy: I('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'),
  gear: I('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  pause: I('<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>'),
  pipette: I('<path d="M14.5 3.5l6 6M16 5l-9.5 9.5-1 4 4-1L19 8"/><path d="M5.5 18.5L3 21"/>'),
  coins: I('<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.6-2.4-2.9-5.5-3"/>'),
  beaker: I('<path d="M5 3h14M7 3v16a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V3"/><path d="M7 11h10"/>'),
  alert: I('<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>'),
  lock: I('<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>'),
  check: I('<path d="M4 12.5l5 5L20 6.5"/>'),
  cloud: I('<path d="M7 18h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.6 1.6A3.3 3.3 0 0 0 7 18z"/>'),
  help: I('<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.8-2.5 2.3-2.5 3.9M12 17.5h.01"/>'),
  play: I('<path d="M7 4.5v15l12-7.5z"/>'),
  brainline: I('<path d="M9 4.5a3 3 0 0 0-5 2.3A3.2 3.2 0 0 0 3 12a3.2 3.2 0 0 0 2 5.6 3 3 0 0 0 5 1.6V5.6A2 2 0 0 0 9 4.5z"/><path d="M15 4.5a3 3 0 0 1 5 2.3 3.2 3.2 0 0 1 1 5.2 3.2 3.2 0 0 1-2 5.6 3 3 0 0 1-5 1.6V5.6a2 2 0 0 1 1-1.1z"/>')
};
const LOGO = (cls) => `<svg class="${cls || "logo"}" viewBox="0 0 512 512" aria-hidden="true">
  <defs><linearGradient id="lgB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--cyan)"/><stop offset=".55" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent2)"/></linearGradient></defs>
  <g fill="none" stroke="url(#lgB)" stroke-linecap="round" stroke-linejoin="round">
  <path stroke-width="20" d="M150 300C110 290 95 250 110 215C100 170 135 130 180 130C195 100 240 90 270 105C300 85 350 95 365 125C410 125 435 165 425 200C450 225 445 275 410 290C405 325 370 345 335 335C315 360 270 365 250 345C225 360 185 350 175 325C160 325 150 315 150 300Z"/>
  <g stroke-width="13"><path d="M180 132C192 168 168 196 200 216"/><path d="M270 107C258 140 292 160 276 190C262 214 292 234 272 262"/><path d="M363 128C340 150 362 180 336 202"/>
  <path d="M112 216C140 222 150 246 180 246C208 246 220 272 248 270"/><path d="M423 202C396 206 390 236 362 240C334 245 330 278 302 284"/><path d="M200 286C240 268 292 274 334 258"/>
  <path d="M176 324C196 304 222 308 238 294"/><path d="M335 335C356 352 392 344 402 318"/></g>
  <path stroke-width="17" d="M292 350C296 380 300 400 312 424"/>
  <path class="pulse" stroke-width="10" stroke="var(--text)" d="M112 216C140 222 150 246 180 246C208 246 220 272 248 270C262 214 292 234 272 262"/></g>
  <g fill="var(--text)"><circle class="syn" cx="200" cy="216" r="13"/><circle class="syn" cx="276" cy="190" r="13"/><circle class="syn" cx="336" cy="202" r="13"/><circle class="syn" cx="248" cy="270" r="13"/><circle class="syn" cx="302" cy="284" r="13"/></g></svg>`;

/* ---------- small renderers ---------- */
function costChips(B, fn) {
  const c = fn() || {};
  return `<div class="cost">${Object.keys(c).map(r => `<span class="cc c-${RESOURCES[r] ? RESOURCES[r].color : "accent"}"${B.a(el => {
    const v = (fn() || {})[r] || 0; el.classList.toggle("short", (S.res[r] || 0) < v - 1e-9);
    const over = RESOURCES[r] && RESOURCES[r].cap && v > capOf(r);
    const b = el.lastChild, s = fmtRes(r, v) + (over ? " · over storage" : ""); if (b._v !== s) { b._v = s; b.textContent = s; el.title = over ? "More than you can store: expand storage in Facilities" : ""; } })}><i></i><b></b></span>`).join("")}</div>`;
}
function affordBtn(B, fn, extraTest) { return B.a(el => el.classList.toggle("na", !canAfford(fn() || {}) || (extraTest ? !extraTest() : false))); }
function sw(attrs, on, cls) { return `<label class="switch ${cls || ""}"><input type="checkbox" ${attrs} ${on ? "checked" : ""}><i></i></label>`; }
function seg(name, opts, cur) { return `<div class="seg" role="tablist">${opts.map(o => `<button type="button" role="tab" class="${o[0] === cur ? "on" : ""}" data-act="${name}" data-arg="${o[0]}">${o[1]}</button>`).join("")}</div>`; }
function pageHead(code, title, sub, right) { return `<div class="page-h"><div><div class="code">${code}</div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${right ? `<div class="row">${right}</div>` : ""}</div>`; }
function sect(t) { return `<div class="sect"><h2>${t}</h2></div>`; }
function rateStr(r) { const v = RATES[r] || 0; return (v < 0 ? "−" : "+") + (r === "funding" ? "$" : "") + fmtN(Math.abs(v)) + "/s"; }
function statBar(c, stat, bench) {
  const col = stat === "eff" ? "var(--green)" : stat === "safe" ? "var(--cyan)" : "var(--orange)";
  const nm = stat === "eff" ? "Efficacy" : stat === "safe" ? "Safety" : "Misuse";
  return `<div class="stat"><span class="sn">${nm}</span><div class="sbar"><div class="ticks"></div><div class="rg" style="background:${col}"${PB.a(el => {
      const [lo, hi] = c.est[stat]; el.style.left = lo + "%"; el.style.width = Math.max(2, hi - lo) + "%"; })}></div>${bench != null ? `<div class="bm" style="left:${bench}%" title="Standard of care"></div>` : ""}</div>
    <span class="sv">${PB.t(() => { const [lo, hi] = c.est[stat]; return lo === hi ? String(lo) : lo + "–" + hi; })}</span></div>`;
}
function track(c) {
  const order = ["pc", "p1", "p2", "p3", "review", "market"], cur = c.stage === "lead" ? -1 : order.indexOf(c.stage);
  return `<div class="track" title="Preclinical → Phase I → II → III → Review → Market">${order.map((s, i) => `<i class="${i < cur || (i === cur && !c.running) ? "done" : i === cur && c.running ? "now" : ""}"></i>`).join("")}</div>`;
}

/* ---------- toasts, floats, modal ---------- */
function toast(title, text, kind) {
  if (!PREFS.toasts) return;
  const box = $("toasts"); if (!box) return;
  const t = document.createElement("div"); t.className = "toast " + (kind || "");
  t.innerHTML = `<b>${esc(title)}</b>${esc(text)}`;
  box.prepend(t);
  while (box.children.length > 4) box.lastChild.remove();
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 260); }, 4200);
}
function floatText(x, y, text) {
  const f = document.createElement("div"); f.className = "float"; f.textContent = text;
  f.style.left = (x - 20) + "px"; f.style.top = (y - 20) + "px";
  document.body.appendChild(f); setTimeout(() => f.remove(), 900);
}
let MODAL_CB = null;
function openModal(html, wide, onClose) {
  const m = $("modal"); m.innerHTML = `<div class="mbox ${wide ? "wide" : ""}" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; MODAL_CB = onClose || null;
  sfx("open");
}
function closeModal() { const m = $("modal"); if (m.hidden) return; m.hidden = true; m.innerHTML = ""; const cb = MODAL_CB; MODAL_CB = null; if (cb) cb(); }
function confirmBox(title, text, ok, danger) {
  return new Promise(res => {
    openModal(`<div class="mcode">Confirm</div><h2>${esc(title)}</h2><p class="desc" style="margin:8px 0 16px">${text}</p>
      <div class="row end"><button class="btn" data-act="modal-no">Cancel</button><button class="btn ${danger ? "dng" : "pri"}" data-act="modal-yes">${esc(ok || "OK")}</button></div>`, false, () => res(false));
    ACT["modal-yes"] = () => { MODAL_CB = null; closeModal(); res(true); };
    ACT["modal-no"] = () => closeModal();
  });
}

/* ---------- navigation ---------- */
const UI = { page: "command", fac: "funding", rtab: "prog", showDone: false, pfilter: "active", scrT: null, scrC: null, ftab: "meds", rectab: "ach", stab: "appearance", gfilter: "all", ctab: "acq" };
const PAGES = [
  { id: "command",    name: "Command",     icon: "grid",     grp: "Lab",         ok: () => true },
  { id: "facilities", name: "Facilities",  icon: "flask",    grp: "Lab",         ok: () => true },
  { id: "research",   name: "R&D",         icon: "atom",     grp: "Lab",         ok: () => true },
  { id: "discovery",  name: "Discovery",   icon: "target",   grp: "Development", ok: () => S.tier >= 2, lock: "T2" },
  { id: "pipeline",   name: "Pipeline",    icon: "pipeline", grp: "Development", ok: () => S.tier >= 2, lock: "T2", badge: () => S.cands.filter(c => !c.running && c.stage !== "lead" && NEXT[c.stage] && NEXT[c.stage] !== "market" && !["failed","terminated","withdrawn","market"].includes(c.stage)).length },
  { id: "market",     name: "Market",      icon: "chart",    grp: "Commercial",  ok: () => S.tier >= 4, lock: "T4" },
  { id: "generics",   name: "Generics",    icon: "pill",     grp: "Commercial",  ok: () => S.tier >= 4, lock: "T4" },
  { id: "collection", name: "Collection",  icon: "cards",    grp: "Commercial",  ok: () => S.tier >= 4 || Object.keys(S.cards).length > 0, lock: "T4" },
  { id: "corporate",  name: "Corporate",   icon: "building", grp: "Commercial",  ok: () => S.tier >= 5, lock: "T5" },
  { id: "operations", name: "Operations",  icon: "shield",   grp: "Company",     ok: () => S.tier >= 3, lock: "T3", badge: () => S.events.length },
  { id: "legacy",     name: "Legacy",      icon: "star",     grp: "Company",     ok: () => S.tier >= 6 || S.shifts > 0 || S.legacy > 0, lock: "T6" },
  { id: "records",    name: "Records",     icon: "trophy",   grp: "Company",     ok: () => true },
  { id: "formulary",  name: "Formulary",   icon: "book",     grp: "Reference",   ok: () => true },
  { id: "settings",   name: "Settings",    icon: "gear",     grp: "Reference",   ok: () => true }
];
function navSig() { return PAGES.map(p => p.ok() ? 1 : 0).join("") + UI.page; }
let NAV_SIG = "";
function renderNav() {
  NAV_SIG = navSig();
  let html = "", grp = "";
  for (const p of PAGES) {
    if (p.grp !== grp) { grp = p.grp; html += `<div class="nav-h">${grp}</div>`; }
    const ok = p.ok();
    html += `<button class="nav-i ${UI.page === p.id ? "on" : ""} ${ok ? "" : "locked"}" data-act="nav" data-arg="${p.id}" ${ok ? "" : 'aria-disabled="true"'}>${ICON[p.icon]}<span>${p.name}</span>${!ok ? `<span class="tag">${p.lock}</span>` : p.badge ? `<span class="badge" data-cb="${p.id}" hidden></span>` : ""}</button>`;
  }
  html += `<div class="nav-foot">SYNAPSE INC. · DDC v1.0<br>${CB.t(() => ERAS[Math.min(S.shifts, ERAS.length - 1)].name)}</div>`;
  $("nav").innerHTML = html;
  CB_NAV = [...$("nav").querySelectorAll("[data-cb]")].map(el => ({ el, p: PAGES.find(x => x.id === el.dataset.cb) }));
}
let CB_NAV = [];
function go(page) {
  const p = PAGES.find(x => x.id === page); if (!p || !p.ok()) { sfx("error"); return; }
  UI.page = page; renderChrome(); renderPage(true); $("main").scrollTop = 0; sfx("page");
}

/* ---------- chrome: top bar + resource strip ---------- */
function renderChrome() {
  CB.reset();
  $("topbar").innerHTML = `<div class="brand">${LOGO("logo")}<div><b class="glowtxt">SYNAPSE INC.</b><small>Discovery &amp; Development Console</small></div></div>
    <div class="top-mid">
      <span class="pill"><span class="led"></span>${CB.t(() => "T" + S.tier + " · " + TIERS[S.tier - 1].short)}</span>
      <span class="pill">${CB.t(() => gameDate(S.day))}</span>
      <span class="pill opt">REP <b>${CB.t(() => Math.round(S.reputation))}</b></span>
      <span class="pill opt">OUTCOMES <b>${CB.t(() => fmtN(S.outcomes))}</b></span>
    </div>
    <div class="top-right">
      <span class="pill" data-act="nav" data-arg="settings" data-stab="github" style="cursor:pointer"><span class="led"${CB.a(el => { el.className = "led " + syncLabel().c; })}></span>${CB.t(() => syncLabel().t)}</span>
      <button class="ibtn" data-act="help" title="How to play">${ICON.help}</button>
      <button class="ibtn" data-act="pause" title="Pause (start menu)">${ICON.pause}</button>
    </div>`;
  renderResbar();
  renderNav();
  CB.attach(document.body.querySelector("#app"));
}
let RES_SIG = "";
function visibleRes() { return RES_ORDER.filter(r => (r === "power" ? has("t_power") : r === "neural" ? has("t_connectome") : RESOURCES[r].tier <= S.tier)); }
function renderResbar() {
  RES_SIG = visibleRes().join();
  $("resbar").innerHTML = visibleRes().map(r => {
    const R = RESOURCES[r];
    if (r === "power") return `<div class="rchip c-orange" data-act="fac" data-arg="power"><div class="rn"><i></i>Lab power</div>
      <div class="rv">${CB.t(() => fmtN(LAST_ECON.powerDemand) + " / " + fmtN(LAST_ECON.powerSupply) + " kW")}</div>
      <div class="rr">${CB.t(() => LAST_ECON.powerEff < 1 ? "overloaded · " + Math.round(LAST_ECON.powerEff * 100) + "% speed" : "used / capacity · " + fmtN(LAST_ECON.powerSupply - LAST_ECON.powerDemand) + " spare")}</div>
      <div class="fill"${CB.a(el => { el.style.width = Math.min(100, LAST_ECON.powerSupply ? LAST_ECON.powerDemand / LAST_ECON.powerSupply * 100 : 0) + "%"; el.style.background = LAST_ECON.powerEff < 1 ? "var(--red)" : ""; })}></div></div>`;
    return `<div class="rchip c-${R.color}"${CB.a(el => el.classList.toggle("full", R.cap && S.res[r] >= capOf(r) * 0.999))} data-act="fac" data-arg="${r}"><div class="rn"><i></i>${R.name}</div>
      <div class="rv">${CB.t(() => fmtRes(r, S.res[r]) + (R.cap ? " / " + fmtN(capOf(r)) : ""))}</div>
      <div class="rr"${CB.a(el => { const v = RATES[r] || 0, h = `<span class="${v < -1e-9 ? "neg" : v > 1e-9 ? "pos" : ""}">${esc(rateStr(r))}</span>`; if (el._h !== h) { el._h = h; el.innerHTML = h; } })}></div>
      ${R.cap ? `<div class="fill"${CB.a(el => { el.style.width = Math.min(100, S.res[r] / capOf(r) * 100) + "%"; })}></div>` : ""}</div>`;
  }).join("");
}

/* ---------- pages ---------- */
let PAGE_SIG = "";
const PAGE_R = {};
function renderPage(force) {
  const P = PAGE_R[UI.page]; if (!P) return;
  const sig = UI.page + "|" + (P.sig ? P.sig() : "");
  if (!force && sig === PAGE_SIG) return;
  PAGE_SIG = sig;
  const main = $("main"), st = main.scrollTop;
  PB.reset();
  main.innerHTML = P.render();
  PB.attach(main);
  if (P.after) P.after(main);
  if (!force) main.scrollTop = st;
}
function liveTick() {
  if (!S) return;
  if (navSig() !== NAV_SIG || visibleRes().join() !== RES_SIG) renderChrome();
  CB.run();
  for (const n of CB_NAV) { const v = n.p.badge ? n.p.badge() : 0; n.el.hidden = !v; if (v && n.el._v !== v) { n.el._v = v; n.el.textContent = v; } }
  renderPage(false);
  PB.run();
  const ib = $("incBar"), ev = S.events.length;
  ib.hidden = !ev || !$("modal").hidden || UI.page === "operations";
  if (ev) { const t = `${ev} incident${ev > 1 ? "s" : ""} need${ev === 1 ? "s" : ""} a decision`; if (ib._t !== t) { ib._t = t; ib.querySelector("span").textContent = t; } }
}

/* ===== Command ===== */
function objective() {
  const nextTech = TECHS.find(t => t.unlocksTier === S.tier + 1);
  if (!S.b.chemist && S.tier === 1) return { t: "Hire your first Bench Chemist", d: "Open Facilities → Research Data. Chemists turn reagents into research data while you work.", p: 0 };
  if (!S.b.grantwriter && S.tier === 1) return { t: "Hire a Grant Writer", d: "Facilities → Funding. Steady money for the garage.", p: 0 };
  if (!S.b.supplier && S.tier === 1) return { t: "Sign a Supplier Contract", d: "Chemists consume reagents. Keep them supplied.", p: 0 };
  if (has("t_power") && !(S.b.grid || S.b.diesel || S.b.solar)) return { t: "Build a Grid Connection", d: "Facilities → Lab Power. Instruments such as synthesisers and screening robots need power to run.", p: 0 };
  if (LAST_ECON.powerEff < 0.999) return { t: "Add more power", d: `Your instruments need ${fmtN(LAST_ECON.powerDemand)} kW but you only have ${fmtN(LAST_ECON.powerSupply)} kW, so everything that uses power runs slower. Build generators in Facilities → Lab Power.`, p: LAST_ECON.powerEff };
  if (S.tier === 2 && !Object.keys(S.techs).some(k => k.startsWith("tg_"))) return { t: "Unlock your first receptor target", d: "R&D → Targets. SERT inhibition is the cheapest place to start.", p: 0 };
  if (S.tier === 2 && !S.cands.length && !S.screens.length) return { t: "Run a screening campaign", d: "Discovery → choose a target and a condition. Hits become drug candidates.", p: 0 };
  if (S.tier === 2 && !S.cands.some(c => c.patentDay != null)) return { t: "Start preclinical studies", d: "Pipeline → start Preclinical on your best lead. It needs API compound, so build a Compound Synthesiser.", p: 0 };
  if (S.tier === 3 && !S.b.clinic) return { t: "Open a Community Clinic", d: "R&D → Clinical Operations, then Facilities → Trial Participants. Trials need volunteers.", p: 0 };
  if (S.tier >= 4 && !marketed().length && !S.cands.some(c => c.stage === "review" || c.stage === "p3")) return { t: "Get your first drug approved", d: "Take a candidate through Phase I, II and III, then file for regulatory review.", p: 0 };
  if (nextTech && !S.techs[nextTech.id]) {
    const miss = nextTech.req.filter(r => !has(r)).map(r => TECH[r].name);
    const over = Object.keys(nextTech.cost).find(r => RESOURCES[r].cap && nextTech.cost[r] > capOf(r));
    if (over && !miss.length) return { t: `Expand ${RESOURCES[over].name.toLowerCase()} storage`, d: `“${nextTech.name}” needs ${fmtRes(over, nextTech.cost[over])} but you can only store ${fmtN(capOf(over))}. Facilities → ${RESOURCES[over].name} → Expand storage.`, p: capOf(over) / nextTech.cost[over] };
    const keys = Object.keys(nextTech.cost); const p = keys.reduce((a, r) => a + Math.min(1, (S.res[r] || 0) / nextTech.cost[r]), 0) / keys.length;
    return { t: `Research “${nextTech.name}”`, d: (miss.length ? `First: ${miss.join(", ")}. ` : "") + nextTech.desc, p };
  }
  if (S.tier === 6) return { t: canShift() ? "Declare a Paradigm Shift" : "Reach the Paradigm Shift threshold", d: `Patient outcomes this run: ${fmtN(S.outcomes)} of ${fmtN(shiftNeed())}. ${has("t_paradigm") ? "" : "Research the Paradigm Shift Programme."}`, p: Math.min(1, S.outcomes / shiftNeed()) };
  return { t: "Grow", d: "Expand facilities, fill your pipeline and reach more patients.", p: 0 };
}
PAGE_R.command = {
  sig: () => [S.tier, S.events.map(e => e.id).join(), objective().t, S.log.length ? S.log[0].t : 0].join("|"),
  render() {
    const era = ERAS[Math.min(S.shifts, ERAS.length - 1)], ob = objective();
    let h = pageHead("CMD-00 · Command centre", "Synapse Inc.", `${TIERS[S.tier - 1].name}: ${TIERS[S.tier - 1].desc} <span class="mono acc">· ${era.name}</span>`);
    h += `<div class="grid g2">
      <div class="panel"><div class="ph"><span class="lbl">Bench · manual work</span></div><div class="bench">
        ${ACTIONS.map(a => `<button class="act" data-act="click" data-arg="${a.id}">${a.id === "assay" ? ICON.pipette : a.id === "pitch" ? ICON.coins : ICON.beaker}<b>${a.label}</b>
          <span class="g">${PB.t(() => "+" + fmtRes(a.res, clickPreview(a)))}${Object.keys(a.cost).length ? " · uses " + Object.keys(a.cost).map(r => fmtRes(r, a.cost[r])).join(", ") : ""}</span></button>`).join("")}
      </div></div>
      <div class="panel raised"><div class="ph"><span class="lbl">Current objective</span></div><h3 style="font-size:1.05rem;margin-bottom:6px">${esc(ob.t)}</h3><p class="desc">${esc(ob.d)}</p>
        <div class="prog big" style="margin-top:12px"><i${PB.a(el => { el.style.width = Math.round(objective().p * 100) + "%"; })}></i></div></div>
    </div>`;
    h += sect("Telemetry");
    h += `<div class="grid g4">
      <div class="panel kpi"><div class="ph"><span class="lbl">Funding</span></div><div class="big">${PB.t(() => fmt$(S.res.funding))}</div><div class="sub">${PB.t(() => rateStr("funding"))}${S.tier >= 4 ? " · sales " + PB.t(() => fmt$(LAST_ECON.rev) + "/s") : ""}</div></div>
      <div class="panel kpi"><div class="ph"><span class="lbl">Research data</span></div><div class="big">${PB.t(() => fmtN(S.res.data))}</div><div class="sub">${PB.t(() => rateStr("data"))}</div></div>
      <div class="panel kpi"><div class="ph"><span class="lbl">Reputation</span></div>${gauge(() => S.reputation)}<div class="sub" style="text-align:center">target ${PB.t(() => Math.round(repTarget()))}</div></div>
      <div class="panel kpi"><div class="ph"><span class="lbl">Patient outcomes</span></div><div class="big">${PB.t(() => fmtN(S.outcomes))}</div><div class="sub">${PB.t(() => "+" + fmtN(LAST_ECON.out) + "/s · lifetime " + fmtN(S.outcomesTotal))}</div></div>
      ${S.tier >= 2 ? `<div class="panel kpi"><div class="ph"><span class="lbl">Pipeline</span></div><div class="big">${PB.t(() => S.cands.filter(c => ["lead","pc","p1","p2","p3","review"].includes(c.stage)).length)}</div><div class="sub">${PB.t(() => `${S.cands.filter(c => c.stage === "lead").length} leads · ${activeTrials()}/${trialSlots()} trials · ${S.screens.length} screening`)}</div></div>` : ""}
      ${S.tier >= 4 ? `<div class="panel kpi"><div class="ph"><span class="lbl">Marketed</span></div><div class="big">${PB.t(() => marketed().length + Object.keys(S.generics).length)}</div><div class="sub">${PB.t(() => marketed().length + " novel · " + Object.keys(S.generics).length + " generic")}</div></div>` : ""}
    </div>`;
    if (S.events.length) h += sect("Incidents") + `<div class="grid g2">${S.events.map(e => incidentCard(e)).join("")}</div>`;
    h += sect("Lab notebook") + `<div class="panel">${logHTML(12)}<div class="row end" style="margin-top:8px"><button class="btn sm ghost" data-act="nav" data-arg="records" data-rtab="log">Full notebook →</button></div></div>`;
    return h;
  }
};
function clickPreview(a) {
  let g = a.base * leg("l_click") * globalMult();
  if (a.id === "assay" && has("t_assays")) g *= 3;
  if (a.id === "pitch" && has("t_pitchdeck")) g *= 1.5;
  return g + Math.max(0, RATES[a.res] || 0) * 0.04;
}
function gauge(fn) {
  return `<div class="gauge" style="margin:0 auto"><svg viewBox="0 0 120 68"><path d="M10 62A50 50 0 0 1 110 62" fill="none" stroke="var(--border)" stroke-width="9" stroke-linecap="round"/>
    <path d="M10 62A50 50 0 0 1 110 62" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="157.1"${PB.a(el => { const v = clamp(fn(), 0, 100); el.setAttribute("stroke-dashoffset", 157.1 * (1 - v / 100)); el.setAttribute("stroke", v >= 60 ? "var(--green)" : v >= 30 ? "var(--yellow)" : "var(--red)"); })}/></svg>
    <div class="v">${PB.t(() => Math.round(fn()))}</div></div>`;
}
function logHTML(n) {
  return `<div class="log">${S.log.slice(0, n).map(l => `<div class="${l.k}"><span>${gameDate(l.d)}</span><span>${esc(l.m)}</span></div>`).join("") || '<div><span></span><span class="muted">Nothing yet.</span></div>'}</div>`;
}
function incidentCard(e) {
  const c = e.cand && S.cands.find(x => x.id === e.cand);
  return `<div class="panel incident"><div class="ph">${ICON.alert.replace("<svg", '<svg style="width:18px;height:18px;color:var(--yellow)"')}<span class="lbl">Incident · ${gameDate(e.day)}</span></div>
    <p style="margin-bottom:10px">${esc(eventText(e))}</p>
    <div class="grid" style="gap:6px">${eventChoices(e).map(ch => `<button class="choice ${ch.bad ? "bad" : ""} ${ch.safe ? "safe" : ""}" data-act="resolve" data-arg="${e.id}" data-k="${ch.k}"><b>${esc(ch.t)}</b><span>${esc(ch.d)}</span></button>`).join("")}</div></div>`;
}

/* ===== Facilities ===== */
function facResList() { return visibleRes(); }
PAGE_R.facilities = {
  sig: () => [UI.fac, PREFS.buyN, facResList().join(), BUILDINGS.filter(b => b.res === UI.fac && bUnlocked(b)).map(b => b.id + (S.off[b.id] ? "x" : "")).join(), has("t_storage")].join("|"),
  render() {
    if (!facResList().includes(UI.fac)) UI.fac = "funding";
    const r = UI.fac, R = RESOURCES[r];
    let h = pageHead("FAC-01 · Facilities", "Facilities", "Build production lines for each resource. Each one costs more than the last. Switch lines offline to save power or inputs.",
      seg("buyn", [[1, "×1"], [10, "×10"], [25, "×25"], ["max", "Max"]], PREFS.buyN));
    h += `<div style="margin-bottom:12px;overflow-x:auto">${seg("fac", facResList().map(x => [x, RESOURCES[x].name]), r)}</div>`;
    /* resource header */
    h += `<div class="panel raised" style="margin-bottom:12px"><div class="row" style="align-items:flex-start;gap:20px">
      <div style="flex:1;min-width:220px"><div class="ph"><span class="lbl c-${R.color}">■</span><h3>${R.name}</h3></div><p class="desc">${R.desc}</p></div>
      <div style="min-width:200px">${r === "power" ? `
        <div class="kv"><span>Supply</span><span>${PB.t(() => fmtN(LAST_ECON.powerSupply) + " kW")}</span></div>
        <div class="kv"><span>Demand</span><span>${PB.t(() => fmtN(LAST_ECON.powerDemand) + " kW")}</span></div>
        <div class="kv"><span>Instrument speed</span><span>${PB.t(() => Math.round(LAST_ECON.powerEff * 100) + "%")}</span></div>` : `
        <div class="kv"><span>Stock</span><span>${PB.t(() => fmtRes(r, S.res[r]) + (R.cap ? " / " + fmtN(capOf(r)) : ""))}</span></div>
        <div class="kv"><span>Net rate</span><span>${PB.t(() => rateStr(r))}</span></div>
        ${R.cap ? `<div class="kv"><span>Full in</span><span>${PB.t(() => { const v = RATES[r] || 0; return S.res[r] >= capOf(r) * .999 ? "full" : v > 0 ? fmtTime((capOf(r) - S.res[r]) / v) : "—"; })}</span></div>` : ""}`}
      </div>
      ${R.cap ? `<div style="min-width:220px"><div class="lbl tiny muted mono" style="margin-bottom:6px">STORAGE LEVEL ${PB.t(() => S.stor[r] || 0)}</div>
        ${has("t_storage") ? `${costChips(PB, () => storageCost(r))}<button class="btn sm pri" style="margin-top:8px" data-act="storage" data-arg="${r}"${affordBtn(PB, () => storageCost(r))}>Expand storage ×2</button>` : `<span class="desc">Research <b>Inventory Management</b> to expand storage.</span>`}</div>` : ""}
    </div></div>`;
    const list = BUILDINGS.filter(b => b.res === r);
    const unl = list.filter(bUnlocked), next = list.find(b => !bUnlocked(b));
    h += `<div class="grid g3">${unl.map(b => facCard(b)).join("")}
      ${next ? `<div class="panel" style="opacity:.55"><div class="ph">${ICON.lock.replace("<svg", '<svg style="width:16px;height:16px"')}<span class="lbl">Locked</span></div><div class="nm" style="font-weight:600">${next.name}</div><p class="desc" style="margin-top:4px">${next.desc}</p><p class="desc" style="margin-top:8px">Requires research: <b>${TECH[next.req] ? TECH[next.req].name : "?"}</b>${TECH[next.req] && TECH[next.req].tier > S.tier ? ` (Tier ${TECH[next.req].tier})` : ""}</p></div>` : ""}
    </div>`;
    return h;
  }
};
function buyN() { return PREFS.buyN; }
function facCost(b) { const n = buyN() === "max" ? Math.max(1, maxAfford(b)) : buyN(); return bCost(b, n); }
function facCard(b) {
  const prodR = Object.keys(b.prod)[0], perEach = () => b.prod[prodR] * (prodR === "power" ? prodMult("power", b) : prodMult(prodR, b));
  const unit = r => r === "funding" ? "$" : "";
  return `<div class="panel fac ${S.off[b.id] ? "off" : ""}">
    <div class="top"><div style="min-width:0"><div class="nm">${b.name}</div><div class="desc">${b.desc}</div></div>
      <div class="own">${PB.t(() => S.b[b.id] || 0)}<small>OWNED</small></div></div>
    <div class="io"><span class="good">${PB.t(() => "+" + unit(prodR) + fmtN(perEach()) + (prodR === "power" ? " kW" : "/s") + " each")}</span>
      ${Object.keys(b.use).map(r => `<span class="bad">−${unit(r)}${fmtN(b.use[r])} ${RESOURCES[r].name.toLowerCase()}/s</span>`).join("")}
      ${b.kw ? `<span class="warn">⚡ ${fmtN(b.kw)} kW</span>` : ""}</div>
    <div class="io muted">${PB.t(() => { const n = S.b[b.id] || 0; if (!n) return "Not built yet"; const e = S.off[b.id] ? 0 : (LAST_ECON.eff && LAST_ECON.eff[b.id] != null ? LAST_ECON.eff[b.id] : 1);
      return "Line total: +" + unit(prodR) + fmtN(perEach() * n * (prodR === "power" ? (S.off[b.id] ? 0 : 1) : e)) + (prodR === "power" ? " kW" : "/s") + (prodR !== "power" && e < 0.999 && !S.off[b.id] ? " · running at " + Math.round(e * 100) + "%" : ""); })}</div>
    ${costChips(PB, () => facCost(b))}
    <div class="foot"><button class="btn pri sm" data-act="buy" data-arg="${b.id}"${affordBtn(PB, () => facCost(b))}>${PB.t(() => "Build " + (buyN() === "max" ? "×" + Math.max(1, maxAfford(b)) : "×" + buyN()))}</button>
      <span class="spacer"></span>
      <span class="tiny muted mono">ONLINE</span>${sw(`data-act="online" data-arg="${b.id}"`, !S.off[b.id], "sm")}
      <button class="btn sm ghost" data-act="sell" data-arg="${b.id}" title="Decommission one (no refund)">−1</button></div>
  </div>`;
}

/* ===== R&D ===== */
PAGE_R.research = {
  sig: () => [UI.rtab, UI.showDone, S.tier, Object.keys(S.techs).length].join("|"),
  render() {
    let h = pageHead("RND-02 · Research & development", "R&D", "Spend research data on programmes that unlock facilities, receptor targets and new tiers. Continuous research never ends.",
      seg("rtab", [["prog", "Programmes"], ["targets", "Targets"], ["cont", "Continuous"]], UI.rtab));
    if (UI.rtab !== "cont") h += `<div class="setrow" style="border:none;padding:0 0 8px"><span class="sl small muted">Show completed research</span>${sw('data-act="showdone"', UI.showDone, "sm")}</div>`;
    if (UI.rtab === "prog" || UI.rtab === "targets") {
      for (let t = 1; t <= S.tier; t++) {
        const list = TECHS.filter(x => x.tier === t && (UI.rtab === "targets" ? x.target : !x.target) && (UI.showDone || !S.techs[x.id]));
        if (!list.length) continue;
        h += sect(`Tier ${t} · ${TIERS[t - 1].name}`) + `<div class="grid g3">${list.map(techCard).join("")}</div>`;
      }
      if (S.tier < 6) h += `<div class="panel" style="margin-top:16px;opacity:.6"><div class="ph">${ICON.lock.replace("<svg", '<svg style="width:16px;height:16px"')}<span class="lbl">Tier ${S.tier + 1} · ${TIERS[S.tier].name}</span></div><p class="desc">${TIERS[S.tier].desc}</p></div>`;
    } else {
      h += `<div class="grid g3">${REPEATABLES.filter(r => r.tier <= S.tier).map(r => `<div class="panel fac"><div class="top"><div><div class="nm">${r.name}</div><div class="desc">${r.desc}</div></div><div class="own">${PB.t(() => lv(r.id))}<small>LEVEL</small></div></div>
        <div class="io good">${PB.t(() => "Current: ×" + fmtN(r.res === "speed" ? 1 / Math.pow(r.eff, lv(r.id)) : Math.pow(r.eff, lv(r.id))) + (r.res === "speed" ? " speed" : ""))}</div>
        ${costChips(PB, () => repCost(r))}<div class="foot"><button class="btn pri sm" data-act="repeat" data-arg="${r.id}"${affordBtn(PB, () => repCost(r))}>Research level ${PB.t(() => lv(r.id) + 1)}</button></div></div>`).join("")}</div>`;
      const locked = REPEATABLES.filter(r => r.tier > S.tier);
      if (locked.length) h += `<p class="desc" style="margin-top:12px">${locked.length} more continuous programmes unlock at higher tiers.</p>`;
    }
    return h;
  }
};
function techCard(t) {
  const done = !!S.techs[t.id], vis = techVisible(t), tg = t.target ? TGT[t.target] : null;
  return `<div class="panel fac" ${done ? 'style="opacity:.6"' : ""}>
    <div class="top"><div class="tt"><div class="nm">${t.name}</div>${tg ? `<div class="mono tiny acc">${tg.cls}</div>` : ""}${t.unlocksTier ? `<div class="tierbadge"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h7M6 3l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Unlocks Tier ${t.unlocksTier}<span>${TIERS[t.unlocksTier - 1].name}</span></div>` : ""}</div></div>
    <div class="desc">${t.desc}</div>
    ${tg ? `<div class="io"><span class="good">eff ~${tg.eff}</span><span class="acc">safety ~${tg.safe}</span><span class="warn">misuse ~${tg.abuse}</span><span class="muted">onset ${tg.onset < 1 ? "days" : tg.onset + " wk"}</span></div>
      <div class="desc tiny">For: ${tg.conds.map(c => COND[c].short).join(", ")}</div>` : ""}
    ${done ? `<div class="row good small">${ICON.check.replace("<svg", '<svg style="width:16px;height:16px"')} Complete</div>` :
      !vis ? `<div class="desc">Requires: <b>${t.req.filter(r => !has(r)).map(r => TECH[r].name).join(", ")}</b></div>${costChips(PB, () => t.cost)}` :
      `${costChips(PB, () => t.cost)}<div class="foot"><button class="btn pri sm" data-act="tech" data-arg="${t.id}"${affordBtn(PB, () => t.cost)}>Research</button></div>`}
  </div>`;
}

/* ===== Discovery ===== */
function unlockedTargets() { return TARGETS.filter(t => has("tg_" + t.id)); }
function targetConds(t) { return t.conds.filter(c => COND[c].tier <= S.tier); }
PAGE_R.discovery = {
  sig: () => [UI.scrT, UI.scrC, unlockedTargets().length, S.screens.length, S.tier, S.auto.screen, screenSlots()].join("|"),
  render() {
    const tl = unlockedTargets();
    if (!tl.find(t => t.id === UI.scrT)) UI.scrT = tl.length ? tl[0].id : null;
    const tg = UI.scrT && TGT[UI.scrT];
    if (tg && !targetConds(tg).includes(UI.scrC)) UI.scrC = targetConds(tg)[0];
    let h = pageHead("DSC-03 · Discovery", "Discovery", "Screen compound libraries against a receptor target for a condition. Each hit becomes a candidate with hidden efficacy, safety and misuse potential.");
    if (!tl.length) return h + `<div class="panel"><p class="desc">No receptor targets unlocked yet. Open <b>R&amp;D → Targets</b> and research one (SERT inhibition is cheapest).</p><div class="row" style="margin-top:10px"><button class="btn pri" data-act="nav" data-arg="research" data-rt="targets">Go to targets</button></div></div>`;
    h += `<div class="grid g2"><div class="panel raised"><div class="ph"><span class="lbl">Screening console</span><span class="sp"></span><span class="pill">LINES <b>${PB.t(() => S.screens.length + " / " + screenSlots())}</b></span></div>
      <div class="grid" style="gap:10px">
        <label class="small muted">Receptor target<select class="sel" style="width:100%;margin-top:4px" data-chg="scrT">${tl.map(t => `<option value="${t.id}" ${t.id === UI.scrT ? "selected" : ""}>${t.name} (${t.cls})</option>`).join("")}</select></label>
        <label class="small muted">Condition<select class="sel" style="width:100%;margin-top:4px" data-chg="scrC">${targetConds(tg).map(c => `<option value="${c}" ${c === UI.scrC ? "selected" : ""}>${COND[c].name}</option>`).join("")}</select></label>
        <p class="desc">${tg.desc}</p>
        ${UI.scrC ? `<p class="desc"><b>${COND[UI.scrC].name}:</b> ${COND[UI.scrC].note} Standard-of-care efficacy benchmark <span class="mono acc">${COND[UI.scrC].bar}</span>.</p>` : ""}
        ${costChips(PB, screenCost)}
        <div class="row"><button class="btn pri" data-act="screen"${affordBtn(PB, screenCost, () => S.screens.length < screenSlots())}>${ICON.target.replace("<svg", '<svg style="width:16px;height:16px"')} Start campaign · ${PB.t(() => fmtTime(screenDays()))}</button>
          <span class="spacer"></span><span class="small muted">Auto-repeat</span>${sw('data-act="autoscreen"', S.auto.screen && S.auto.screenTarget === UI.scrT && S.auto.screenCond === UI.scrC)}</div>
      </div></div>
      <div class="panel"><div class="ph"><span class="lbl">Active campaigns</span></div>
        ${S.screens.length ? S.screens.map(sc => `<div style="margin-bottom:12px"><div class="row small"><b>${TGT[sc.target].cls}</b><span class="muted">→ ${COND[sc.cond].short}</span><span class="spacer"></span><span class="mono muted">${PB.t(() => fmtTime((1 - sc.prog) * sc.dur))}</span></div>
          <div class="prog run" style="margin-top:6px"><i${PB.a(el => { el.style.width = Math.min(100, sc.prog * 100) + "%"; })}></i></div></div>`).join("") : '<p class="desc">No campaigns running. Each plate run screens about 100,000 compounds.</p>'}
        <div class="hr"></div>
        <div class="kv"><span>Campaigns run (this era)</span><span>${PB.t(() => S.runStats.screened)}</span></div>
        <div class="kv"><span>Leads in library</span><span>${PB.t(() => S.cands.filter(c => c.stage === "lead").length)}</span></div>
        <div class="row" style="margin-top:8px"><button class="btn sm" data-act="nav" data-arg="pipeline" data-pf="leads">Open lead library →</button></div>
      </div></div>`;
    h += sect("Target library") + `<div class="grid g3">${tl.map(t => `<div class="panel"><div class="nm" style="font-weight:600">${t.name}</div><div class="mono tiny acc" style="margin-bottom:6px">${t.cls}</div>
      <div class="io mono tiny" style="display:flex;gap:10px;flex-wrap:wrap"><span class="good">eff ~${t.eff}</span><span class="acc">safety ~${t.safe}</span><span class="warn">misuse ~${t.abuse}</span><span class="muted">±${t.sd}</span></div>
      <p class="desc tiny" style="margin-top:6px">${t.conds.map(c => COND[c].tier <= S.tier ? COND[c].short : `<span style="opacity:.5">${COND[c].short}</span>`).join(" · ")}</p></div>`).join("")}</div>`;
    return h;
  }
};

/* ===== Pipeline ===== */
const ACTIVE_ST = ["pc", "p1", "p2", "p3", "review"];
function pFilter(c) {
  switch (UI.pfilter) {
    case "active": return ACTIVE_ST.includes(c.stage);
    case "leads": return c.stage === "lead";
    case "market": return c.stage === "market";
    case "archive": return ["failed", "terminated", "withdrawn"].includes(c.stage);
  }
}
PAGE_R.pipeline = {
  sig: () => [UI.pfilter, S.tier, has("t_leadopt"), S.cands.filter(pFilter).map(c => c.id + c.stage + (c.running ? 1 : 0) + c.opt + (c.auto ? 1 : 0)).join(",")].join("|"),
  render() {
    const cnt = f => S.cands.filter(c => f === "active" ? ACTIVE_ST.includes(c.stage) : f === "leads" ? c.stage === "lead" : f === "market" ? c.stage === "market" : ["failed","terminated","withdrawn"].includes(c.stage)).length;
    let h = pageHead("PPL-04 · Clinical pipeline", "Pipeline", "Each stage reveals more about a candidate's true profile. Push ahead, optimise, or cut your losses. Failure is common: that's drug development.",
      `<span class="pill">TRIAL SLOTS <b>${PB.t(() => activeTrials() + " / " + trialSlots())}</b></span>`);
    h += `<div style="margin-bottom:12px">${seg("pf", [["active", `Active <span class="n">${cnt("active")}</span>`], ["leads", `Leads <span class="n">${cnt("leads")}</span>`], ["market", `Marketed <span class="n">${cnt("market")}</span>`], ["archive", `Archive <span class="n">${cnt("archive")}</span>`]], UI.pfilter)}</div>`;
    let list = S.cands.filter(pFilter);
    if (UI.pfilter === "leads") list.sort((a, b) => quality(estMid(b,"eff"), estMid(b,"safe"), estMid(b,"abuse"), b.target) - quality(estMid(a,"eff"), estMid(a,"safe"), estMid(a,"abuse"), a.target));
    if (UI.pfilter === "active") list.sort((a, b) => ACTIVE_ST.indexOf(b.stage) - ACTIVE_ST.indexOf(a.stage));
    if (!list.length) h += `<div class="panel"><p class="desc">${UI.pfilter === "leads" ? "No leads yet. Run screening campaigns in Discovery." : UI.pfilter === "active" ? "Nothing in development. Start Preclinical on a lead from the Leads tab." : UI.pfilter === "market" ? "No marketed drugs yet." : "The archive is empty."}</p></div>`;
    else if (UI.pfilter === "archive") {
      h += `<div class="row end" style="margin-bottom:8px"><button class="btn sm" data-act="cleararchive">Clear archive</button></div><div class="panel tblwrap"><table class="tbl"><tr><th>Code</th><th>Target</th><th>Condition</th><th>Outcome</th><th class="n">Eff</th><th class="n">Safety</th></tr>
        ${list.map(c => `<tr><td class="mono">${esc(drugLabel(c))}</td><td>${TGT[c.target].cls}</td><td>${COND[c.cond].short}</td><td><span class="stage ${c.stage}">${STAGE_NAME[c.stage]}${c.failedAt ? " · " + STAGE_NAME[c.failedAt] : ""}</span></td><td class="n">${c.est.eff.join("–")}</td><td class="n">${c.est.safe.join("–")}</td></tr>`).join("")}</table></div>`;
    } else h += `<div class="grid g2">${list.slice(0, 60).map(candCard).join("")}</div>${list.length > 60 ? `<p class="desc" style="margin-top:8px">Showing the best 60 of ${list.length}.</p>` : ""}`;
    return h;
  }
};
function candCard(c) {
  const cd = COND[c.cond], tg = TGT[c.target], nx = NEXT[c.stage], open = !["failed","terminated","withdrawn","market"].includes(c.stage);
  const sch = schedule(estMid(c, "abuse"));
  let h = `<div class="panel cand"><div class="hd"><span class="code">${esc(c.code)}</span>${c.name ? `<span class="nm">${esc(c.name)}${c.brand ? ` <span class="bname">(${esc(c.brand)})</span>` : ""}</span>` : ""}<span class="spacer"></span>
    ${sch ? `<span class="sch" title="Projected US controlled-substance schedule">C-${sch.slice(1)}</span>` : ""}<span class="stage ${c.stage}">${c.running ? STAGE_NAME[c.stage] : c.stage === "lead" ? "Lead" : c.stage === "market" ? "Marketed" : STAGE_NAME[c.stage] + " ✓"}</span></div>
    <div class="small"><span class="acc">${tg.cls}</span> <span class="muted">· ${tg.name} · for</span> <b>${cd.name}</b>${c.origin === "repurpose" ? ' <span class="muted">· repurposed</span>' : c.origin === "acq" ? ' <span class="muted">· acquired</span>' : ""}</div>
    ${track(c)}
    <div>${statBar(c, "eff", cd.bar)}${statBar(c, "safe")}${statBar(c, "abuse")}</div>`;
  if (c.stage === "market") {
    h += `<div class="kv"><span>Revenue</span><span>${PB.t(() => fmt$((LAST_ECON.drugs[c.id] || {}).rev || 0) + "/s")}</span></div>
      <div class="kv"><span>Patent</span><span>${PB.t(() => patentLeft(c))}</span></div>`;
  } else if (c.running) {
    h += `<div><div class="row small"><b>${STAGE_NAME[c.stage]}</b><span class="muted">est. success ${Math.round(estOdds(c, c.stage) * 100)}%</span><span class="spacer"></span><span class="mono muted">${PB.t(() => fmtTime((1 - c.prog) * c.dur))}</span></div>
      <div class="prog run" style="margin-top:6px"><i${PB.a(el => { el.style.width = Math.min(100, c.prog * 100) + "%"; })}></i></div></div>`;
  } else if (open && nx && nx !== "market") {
    const ok = canStart(c);
    h += `<div class="panel raised" style="padding:10px"><div class="row small"><b>Next: ${STAGE_NAME[nx]}</b><span class="odds ${estOdds(c, nx) >= .6 ? "good" : estOdds(c, nx) >= .35 ? "warn" : "bad"}">est. success ${Math.round(estOdds(c, nx) * 100)}%</span><span class="spacer"></span><span class="mono muted tiny">${fmtTime(stageDays(c, nx))}</span></div>
      <div style="margin:8px 0">${costChips(PB, () => stageCost(c, nx))}</div>
      <div class="row"><button class="btn pri sm" data-act="start" data-arg="${c.id}"${PB.a(el => { const v = canStart(c); el.classList.toggle("na", !v.ok); el.title = v.why || ""; })}>Start ${STAGE_NAME[nx]}</button>
      <span class="tiny muted">${PB.t(() => { const v = canStart(c); return v.ok ? "" : v.why; })}</span></div></div>`;
  }
  if (open) {
    h += `<div class="row">`;
    if (has("t_leadopt") && (c.stage === "lead" || (c.stage === "pc" && !c.running)) && c.opt < 5) {
      h += `<span class="tiny muted mono">OPTIMISE ${c.opt}/5</span>
        <button class="btn sm" data-act="opt" data-arg="${c.id}" data-k="eff"${affordBtn(PB, () => optCost(c))}>Potency +</button>
        <button class="btn sm" data-act="opt" data-arg="${c.id}" data-k="safe"${affordBtn(PB, () => optCost(c))}>Safety +</button>
        <button class="btn sm" data-act="opt" data-arg="${c.id}" data-k="abuse"${affordBtn(PB, () => optCost(c))}>Misuse −</button>
        <span class="tiny muted">${PB.t(() => fmtN(optCost(c).data) + " RD each")}</span>`;
    }
    h += `<span class="spacer"></span><span class="tiny muted mono">AUTO-ADVANCE</span>${sw(`data-act="auto" data-arg="${c.id}"`, c.auto, "sm")}
      <button class="btn sm ghost dng" data-act="terminate" data-arg="${c.id}">Discontinue</button></div>`;
  }
  return h + `</div>`;
}
function patentLeft(c) {
  const end = patentEnd(c), left = end - S.day;
  return left > 0 ? fmtYears(left) + " left" + (c.er ? " (XR)" : "") : "expired · generic competition";
}

/* ===== Market ===== */
PAGE_R.market = {
  sig: () => [S.tier, marketed().map(c => c.id + (c.er ? 1 : 0) + (c.brand || "")).join(), Object.keys(S.regions).join(), has("t_lifecycle"), has("t_canada")].join("|"),
  render() {
    let h = pageHead("MKT-05 · Commercial", "Market", "Approved drugs earn revenue and improve patients' lives until their patents expire. Then generic competition takes most of the market, so keep the pipeline full.");
    h += `<div class="grid g4">
      <div class="panel kpi"><div class="ph"><span class="lbl">Sales revenue</span></div><div class="big">${PB.t(() => fmt$(LAST_ECON.rev) + "/s")}</div><div class="sub">${PB.t(() => "×" + revMult().toFixed(2) + " revenue multiplier")}</div></div>
      <div class="panel kpi"><div class="ph"><span class="lbl">Patient outcomes</span></div><div class="big">${PB.t(() => "+" + fmtN(LAST_ECON.out) + "/s")}</div><div class="sub">${PB.t(() => "×" + outMult().toFixed(2) + " outcome multiplier")}</div></div>
      <div class="panel kpi"><div class="ph"><span class="lbl">API supply</span></div><div class="big"${PB.a(el => el.classList.toggle("bad", LAST_ECON.supply < .999))}>${PB.t(() => Math.round(LAST_ECON.supply * 100) + "%")}</div><div class="sub">${PB.t(() => LAST_ECON.supply < .999 ? "Short of API: build compound plants" : "All demand met")}</div></div>
      <div class="panel kpi"><div class="ph"><span class="lbl">Reach</span></div><div class="big">${PB.t(() => "×" + regionsMult(false).toFixed(2))}</div><div class="sub">${PB.t(() => Object.keys(S.regions).length + " of " + REGIONS.length + " regions")}</div></div></div>`;
    const ms = marketed();
    h += sect("Marketed drugs");
    if (!ms.length) h += `<div class="panel"><p class="desc">No approved drugs yet. Candidates that pass regulatory review appear here.</p></div>`;
    else h += `<div class="panel tblwrap"><table class="tbl"><tr><th>Drug</th><th>Condition</th><th class="n">Share</th><th class="n">Revenue</th><th class="n">Outcomes</th><th>Patent</th><th></th></tr>
      ${ms.map(c => `<tr><td><div class="mono" style="white-space:nowrap"><b>${esc(c.name)}</b>${c.er ? " XR" : ""}${c.brand ? ` <span class="bname">(${esc(c.brand)}${c.er ? " XR" : ""})</span>` : ""}</div><div class="tiny muted">${esc(c.code)} · ${TGT[c.target].cls}${schedule(c.tr.abuse) ? ` · <span class="warn">C-${schedule(c.tr.abuse).slice(1)}</span>` : ""}</div></td>
        <td>${COND[c.cond].short}</td><td class="n">${PB.t(() => ((LAST_ECON.drugs[c.id] || {}).share * 100 || 0).toFixed(1) + "%")}</td>
        <td class="n">${PB.t(() => fmt$((LAST_ECON.drugs[c.id] || {}).rev * LAST_ECON.supply || 0) + "/s")}</td><td class="n">${PB.t(() => fmtN((LAST_ECON.drugs[c.id] || {}).out * LAST_ECON.supply || 0) + "/s")}</td>
        <td style="min-width:130px"><div class="tiny mono">${PB.t(() => patentLeft(c))}</div><div class="prog" style="margin-top:4px"><i${PB.a(el => { const tot = patentEnd(c) - c.patentDay; el.style.width = Math.max(0, Math.min(100, (patentEnd(c) - S.day) / tot * 100)) + "%"; el.style.background = S.day > patentEnd(c) ? "var(--red)" : ""; })}></i></div></td>
        <td><div class="row" style="flex-wrap:nowrap">${has("t_lifecycle") && !c.er ? `<button class="btn sm" data-act="xr" data-arg="${c.id}" title="Extended-release reformulation: +5 years"${affordBtn(PB, () => erCost(c))}>XR ${PB.t(() => fmt$(erCost(c).funding))}</button>` : ""}<button class="btn sm ghost" data-act="brand" data-arg="${c.id}" title="Brand name and tablet design">Brand &amp; tablet</button><button class="btn sm ghost dng" data-act="withdraw" data-arg="${c.id}">Withdraw</button></div></td></tr>`).join("")}</table></div>`;
    h += sect("Regions") + `<div class="grid g3">${REGIONS.filter(r => r.tier <= S.tier).map(r => `<div class="panel fac">
      <div class="top"><div><div class="nm">${r.name}</div><div class="desc">${r.desc}</div></div>${S.regions[r.id] ? `<span class="stage market" style="margin-left:auto">Active</span>` : ""}</div>
      <div class="io"><span class="acc">×${r.mult} market</span>${r.lmic ? '<span class="warn">lower-income</span>' : ""}</div>
      ${S.regions[r.id] ? "" : r.id === "canada" && !has("t_canada") ? `<div class="desc">Requires <b>Cross-border Filing</b>.</div>` :
        `${costChips(PB, () => ({ funding: r.cost }))}<div class="foot"><button class="btn pri sm" data-act="region" data-arg="${r.id}"${affordBtn(PB, () => ({ funding: r.cost }))}>Enter market</button></div>`}</div>`).join("")}</div>`;
    return h;
  }
};

/* ===== Generics ===== */
PAGE_R.generics = {
  sig: () => [has("t_generics"), has("t_controlled"), UI.gfilter, Object.keys(S.generics).join()].join("|"),
  render() {
    let h = pageHead("GEN-06 · Generics division", "Generics", "License off-patent medicines from the formulary and manufacture them. Steady revenue and patient outcomes, and they need API. Controlled substances (Schedule II–V) need compliance research.");
    if (!has("t_generics")) return h + `<div class="panel"><p class="desc">Research <b>Generics Division</b> (Tier 4) to start.</p></div>`;
    h += `<div class="row" style="margin-bottom:12px">${seg("gf", [["all", "Available"], ["owned", "Licensed"], ["ctrl", "Controlled"]], UI.gfilter)}<span class="spacer"></span>
      <input class="inp" style="max-width:260px" placeholder="Search medicines…" data-filter="#genTbl"></div>`;
    let list = FORMULARY.filter(m => m.gen && !m.investigational);
    if (UI.gfilter === "owned") list = list.filter(m => S.generics[m.id]);
    if (UI.gfilter === "ctrl") list = list.filter(m => m.sch);
    h += `<div class="panel tblwrap"><table class="tbl" id="genTbl"><tr><th>Medicine</th><th>Class</th><th>Sched.</th><th class="n">Demand</th><th class="n">Level</th><th class="n">Revenue</th><th>Action</th></tr>
      ${list.map(m => { const ok = genericUnlocked(m), own = S.generics[m.id];
        return `<tr data-s="${esc((m.name + " " + m.cls + " " + m.uses).toLowerCase())}"><td><b>${m.name}</b><div class="tiny muted">${esc(m.uses)}</div></td><td class="small">${m.cls}</td>
        <td>${m.sch ? `<span class="sch">C-${m.sch.slice(1)}</span>` : '<span class="muted">—</span>'}</td><td class="n">${"●".repeat(m.d)}<span class="muted">${"○".repeat(5 - m.d)}</span></td>
        <td class="n">${own ? PB.t(() => S.generics[m.id] || 0) : "—"}</td><td class="n">${own ? PB.t(() => fmt$((LAST_ECON.gens[m.id] || {}).rev || 0) + "/s") : "—"}</td>
        <td style="min-width:170px">${!ok ? `<span class="tiny muted">${ICON.lock.replace("<svg", '<svg style="width:13px;height:13px;display:inline;vertical-align:-2px"')} Controlled-substance compliance</span>` :
          own ? `${costChips(PB, () => genUpCost(m))}<button class="btn sm" style="margin-top:4px" data-act="genup" data-arg="${m.id}"${affordBtn(PB, () => genUpCost(m))}>Expand line</button>` :
          `${costChips(PB, () => genLicenseCost(m))}<button class="btn pri sm" style="margin-top:4px" data-act="genlic" data-arg="${m.id}"${affordBtn(PB, () => genLicenseCost(m))}>License</button>`}</td></tr>`; }).join("")}</table></div>`;
    return h;
  }
};

/* ===== Corporate ===== */
PAGE_R.corporate = {
  sig: () => [UI.ctab, S.acq.map(a => a.id).join(), has("t_acquisitions"), has("t_repurpose"), repurposeAvail().length, Object.keys(S.generics).length].join("|"),
  render() {
    let h = pageHead("CRP-07 · Corporate development", "Corporate", "Acquire smaller labs with promising programmes, and give known medicines a second life for new indications.", seg("ctab", [["acq", "Acquisitions"], ["rep", "Repurposing"]], UI.ctab));
    if (UI.ctab === "acq") {
      if (!has("t_acquisitions")) return h + `<div class="panel"><p class="desc">Research <b>Corporate Development</b> (Tier 5).</p></div>`;
      h += `<p class="desc" style="margin-bottom:10px">New offers arrive every 180 days. Next refresh in ${PB.t(() => fmtTime(Math.max(0, 180 - (S.day - S.acqDay))))}.</p>
        <div class="grid g3">${S.acq.map(a => `<div class="panel fac"><div class="nm">${a.name}</div><div class="desc">${TGT[a.target].cls} programme for <b>${COND[a.cond].name}</b>, ready for <b>${STAGE_NAME[a.stage]}</b>.${a.bonus ? ` Strong chemistry (+${a.bonus}).` : ""}</div>
          ${costChips(PB, () => ({ funding: a.price }))}<div class="foot"><button class="btn pri sm" data-act="acq" data-arg="${a.id}"${affordBtn(PB, () => ({ funding: a.price }))}>Acquire</button></div></div>`).join("") || '<p class="desc">No offers right now.</p>'}</div>`;
    } else {
      if (!has("t_repurpose")) return h + `<div class="panel"><p class="desc">Research <b>Drug Repurposing</b> (Tier 5). You also need the medicine licensed in your generics division.</p></div>`;
      h += `<p class="desc" style="margin-bottom:10px">A repurposing programme starts at Phase II with known safety. New-use exclusivity lasts 7 years. Each needs the medicine licensed in Generics (psilocybin excepted).</p>
        <div class="panel tblwrap"><table class="tbl"><tr><th>Medicine</th><th>New indication</th><th>Story</th><th></th></tr>
        ${REPURPOSE.map(r => { const avail = repurposeAvail().includes(r), started = S.cands.some(c => c.med === r.med && c.cond === r.cond && !["failed","terminated"].includes(c.stage));
          return `<tr><td><b>${MED[r.med].name}</b></td><td>${COND[r.cond].name}</td><td class="small muted">${r.note}</td><td style="min-width:160px">${started ? '<span class="stage market">In programme</span>' :
            COND[r.cond].tier > S.tier ? '<span class="muted small">Later tier</span>' : !avail ? '<span class="muted small">License it first</span>' :
            `${costChips(PB, repurposeCost)}<button class="btn pri sm" style="margin-top:4px" data-act="repurpose" data-arg="${r.med}" data-k="${r.cond}"${affordBtn(PB, repurposeCost)}>Start programme</button>`}</td></tr>`; }).join("")}</table></div>`;
    }
    return h;
  }
};

/* ===== Operations ===== */
PAGE_R.operations = {
  sig: () => [S.events.map(e => e.id).join(), Object.keys(S.techs).length, POLICIES.map(p => S.policies[p.id] ? 1 : 0).join(""), PREFS.autoResolve].join("|"),
  render() {
    let h = pageHead("OPS-08 · Operations & ethics", "Operations", "Your conduct sets your reputation, and reputation drives recruitment, approval odds, grants and sales. Cutting corners pays now and costs later. Patient outcomes are what build a lasting legacy.");
    h += `<div class="grid g3">
      <div class="panel"><div class="ph"><span class="lbl">Reputation</span></div>${gauge(() => S.reputation)}
        <div class="kv"><span>Target from conduct</span><span>${PB.t(() => Math.round(repTarget()))}</span></div>
        <div class="kv"><span>Recruitment</span><span>${PB.t(() => "×" + (0.4 + S.reputation / 80).toFixed(2))}</span></div>
        <div class="kv"><span>Sales</span><span>${PB.t(() => "×" + (0.85 + S.reputation / 300).toFixed(2))}</span></div>
        <div class="kv"><span>Grants</span><span>${PB.t(() => "×" + (0.3 + S.reputation / 50).toFixed(2))}</span></div></div>
      <div class="panel"><div class="ph"><span class="lbl">Risk register</span></div>
        <div class="kv"><span>Post-market event rate</span><span>${PB.t(() => "×" + ((S.policies.fasttrack ? 1.5 : 1) * (S.policies.skipext ? 2.5 : 1)).toFixed(2))}</span></div>
        <div class="kv"><span>Scandal hazard</span><span>${PB.t(() => { let x = 0; if (S.policies.aggressive) x += .35; if (S.policies.pricehike) x += .45; if (S.policies.fasttrack) x += .2; if (S.policies.skipext) x += .3; return x ? (x * (S.policies.dsmb ? .5 : 1)).toFixed(2) + " / yr" : "none"; })}</span></div>
        <div class="kv"><span>Event severity</span><span>${PB.t(() => S.policies.dsmb ? "halved (DSMB)" : "normal")}</span></div>
        <div class="kv"><span>Scandals (all time)</span><span>${PB.t(() => S.stats.scandals)}</span></div>
        <div class="hr"></div>
        <div class="setrow" style="padding:4px 0;border:none"><span class="sl small">Auto-resolve incidents<small>After 30 days, take the cautious option.</small></span>${sw('data-act="pref" data-arg="autoResolve"', PREFS.autoResolve, "sm")}</div>
        <div class="setrow" style="padding:4px 0;border:none"><span class="sl small">Open incidents as they arrive</span>${sw('data-act="pref" data-arg="autoOpenInc"', PREFS.autoOpenInc, "sm")}</div></div>
      <div class="panel"><div class="ph"><span class="lbl">Conduct summary</span></div>
        <div class="kv"><span>Good-practice policies</span><span>${POLICIES.filter(p => p.good && S.policies[p.id]).length} / ${POLICIES.filter(p => p.good).length}</span></div>
        <div class="kv"><span>Corner-cutting policies</span><span class="${POLICIES.some(p => !p.good && S.policies[p.id]) ? "bad" : ""}">${POLICIES.filter(p => !p.good && S.policies[p.id]).length} / ${POLICIES.filter(p => !p.good).length}</span></div>
        <p class="desc" style="margin-top:8px">Patient outcomes are the score that becomes Scientific Legacy. The ethical path is slower at first and stronger over a long game.</p></div></div>`;
    if (S.events.length) h += sect("Incidents awaiting a decision") + `<div class="grid g2">${S.events.map(incidentCard).join("")}</div>`;
    const groups = [...new Set(POLICIES.map(p => p.group))];
    for (const g of groups) {
      h += sect(g) + `<div class="panel">${POLICIES.filter(p => p.group === g).map(p => `<div class="setrow"><span class="sl"><b>${p.name}</b> <span class="mono tiny ${p.rep >= 0 ? "good" : "bad"}">${p.rep >= 0 ? "+" : ""}${p.rep} rep</span><small>${p.desc}</small>
        ${!has(p.req) ? `<small>${ICON.lock.replace("<svg", '<svg style="width:12px;height:12px;display:inline;vertical-align:-1px"')} Requires ${TECH[p.req].name}</small>` : ""}</span>
        ${has(p.req) ? sw(`data-act="policy" data-arg="${p.id}"`, S.policies[p.id], p.good ? "" : "bad") : ""}</div>`).join("")}</div>`;
    }
    return h;
  }
};

/* ===== Legacy ===== */
PAGE_R.legacy = {
  sig: () => [S.shifts, has("t_paradigm"), Object.values(S.legacyUp).join()].join("|"),
  render() {
    const era = ERAS[Math.min(S.shifts, ERAS.length - 1)], next = ERAS[Math.min(S.shifts + 1, ERAS.length - 1)];
    let h = pageHead("LGC-09 · Scientific legacy", "Legacy", "A Paradigm Shift ends the run once your patient outcomes reach the threshold. Your company starts again in a new era of psychiatry, carrying Scientific Legacy that makes every later run stronger.");
    h += `<div class="grid g2"><div class="panel raised"><div class="ph"><span class="lbl">Paradigm shift</span><span class="sp"></span><span class="pill">ERA <b>${era.name}</b></span></div>
      <div class="kv"><span>Patient outcomes this run</span><span>${PB.t(() => fmtN(S.outcomes))}</span></div>
      <div class="kv"><span>Threshold</span><span>${PB.t(() => fmtN(shiftNeed()))}</span></div>
      <div class="prog big" style="margin:8px 0"><i${PB.a(el => { el.style.width = Math.min(100, S.outcomes / shiftNeed() * 100) + "%"; })}></i></div>
      <div class="kv"><span>Legacy you would gain</span><span class="acc">${PB.t(() => "+" + legacyGain())}</span></div>
      <div class="kv"><span>Next era</span><span>${next.name}</span></div><p class="desc tiny" style="margin:4px 0 10px">${next.bonus}</p>
      ${has("t_paradigm") ? `<button class="btn pri lg" style="width:100%" data-act="shift"${PB.a(el => el.classList.toggle("na", !canShift()))}>Declare a Paradigm Shift</button>` : `<p class="desc">Research <b>Paradigm Shift Programme</b> (Tier 6) first.</p>`}</div>
      <div class="panel"><div class="ph"><span class="lbl">Scientific legacy</span></div><div class="kpi"><div class="big acc">${PB.t(() => fmtN(S.legacy, 0))}</div><div class="sub">${PB.t(() => "earned in total: " + fmtN(S.legacyEarned, 0) + " · shifts: " + S.shifts)}</div></div>
        <div class="hr"></div><div class="kv"><span>Era production bonus</span><span>${PB.t(() => "×" + fmtN(eraMult()))}</span></div>
        <div class="kv"><span>Achievement bonus</span><span>${PB.t(() => "+" + achCount() + "%")}</span></div>
        <p class="desc tiny" style="margin-top:8px">Kept: legacy, upgrades, achievements, statistics and lifetime outcomes. Reset: resources, facilities, research (except tiers kept by Published Methods), pipeline, market and generics.</p></div></div>`;
    h += sect("Legacy upgrades") + `<div class="grid g3">${LEGACY.map(l => { const lvv = S.legacyUp[l.id] || 0, maxed = l.max && lvv >= l.max;
      return `<div class="panel fac"><div class="top"><div><div class="nm">${l.name}</div><div class="desc">${l.desc}</div></div><div class="own">${lvv}<small>${l.max ? "/ " + l.max : "LEVEL"}</small></div></div>
      ${maxed ? '<span class="good small">Maximum</span>' : `<div class="foot"><span class="cc"><b>${legCost(l)} legacy</b></span><button class="btn pri sm" data-act="legup" data-arg="${l.id}"${PB.a(el => el.classList.toggle("na", S.legacy < legCost(l)))}>Upgrade</button></div>`}</div>`; }).join("")}</div>`;
    h += sect("Eras of psychiatry") + `<div class="panel">${ERAS.map((e, i) => `<div class="kv"><span>${i <= S.shifts ? "●" : "○"} ${e.name}</span><span class="${i <= S.shifts ? "acc" : "muted"}" style="font-family:var(--ui)">${e.bonus}</span></div>`).join("")}</div>`;
    return h;
  }
};

/* ===== Records ===== */
PAGE_R.records = {
  sig: () => [UI.rectab, Object.keys(S.ach).length, UI.rectab === "log" ? S.log.length && S.log[0].t : 0, UI.rectab === "tl" ? [S.history.length, UI.tlf, UI.tlN, CARD_VER].join() : 0].join("|"),
  render() {
    let h = pageHead("REC-10 · Records", "Records", "", seg("rectab", [["ach", "Achievements"], ["stats", "Statistics"], ["tl", "Timeline"], ["log", "Lab notebook"]], UI.rectab));
    if (UI.rectab === "ach") {
      h += `<p class="desc" style="margin-bottom:10px">${achCount()} of ${ACH.length} unlocked. Each gives +1% to all production.</p><div class="grid g3">${ACH.map(a => `<div class="ach ${S.ach[a.id] ? "on" : ""}"><div class="ico">${S.ach[a.id] ? ICON.trophy.replace("<svg", '<svg style="width:17px;height:17px"') : ICON.lock.replace("<svg", '<svg style="width:15px;height:15px"')}</div><div><b>${a.name}</b><span>${a.desc}</span></div></div>`).join("")}</div>`;
    } else if (UI.rectab === "stats") {
      const st = S.stats;
      const row = (k, fn) => `<div class="kv"><span>${k}</span><span>${PB.t(fn)}</span></div>`;
      h += `<div class="grid g2"><div class="panel"><div class="ph"><span class="lbl">Company</span></div>
        ${row("Founded", () => new Date(S.created).toLocaleDateString())}${row("Time played", () => fmtTime(S.playTime))}${row("This run", () => fmtTime(S.runTime))}
        ${row("Game date", () => gameDate(S.day))}${row("Era", () => ERAS[Math.min(S.shifts, ERAS.length - 1)].name)}${row("Paradigm shifts", () => S.shifts)}
        ${row("Facilities", () => totalBuildings())}${row("Manual actions", () => fmtN(st.clicks, 0))}</div>
        <div class="panel"><div class="ph"><span class="lbl">Development</span></div>
        ${row("Screening campaigns", () => fmtN(st.screened, 0))}${row("Drugs approved", () => st.approved)}${row("Trials failed", () => st.failed)}${row("Conditions served", () => Object.keys(st.condsServed).length + " / " + CONDITIONS.length)}
        ${row("Recalls", () => st.recalls)}${row("Scandals", () => st.scandals)}${row("Highest reputation", () => Math.round(st.maxRep || 0))}${row("Lifetime outcomes", () => fmtN(S.outcomesTotal))}</div>
        <div class="panel"><div class="ph"><span class="lbl">Produced (all time)</span></div>${RES_ORDER.filter(r => r !== "power").map(r => row(RESOURCES[r].name, () => fmtRes(r, st.produced[r] || 0))).join("")}</div></div>`;
    } else if (UI.rectab === "tl") h += timelineHTML();
    else h += `<div class="panel">${logHTML(250)}</div>`;
    return h;
  }
};

/* ===== Formulary ===== */
PAGE_R.formulary = {
  sig: () => UI.ftab,
  render() {
    let h = pageHead("REF-11 · Reference", "Formulary", "Real psychiatric medications, the conditions they treat, and the receptor targets behind them. General reference for the game, not medical advice.", seg("ftab", [["meds", "Medications"], ["conds", "Conditions"], ["targets", "Targets"]], UI.ftab));
    h += `<div class="row" style="margin-bottom:10px"><input class="inp" style="max-width:320px" placeholder="Search…" data-filter="#refTbl"><span class="spacer"></span><span class="tiny muted mono">US DEA SCHEDULES · C-II HIGHEST CONTROL</span></div>`;
    if (UI.ftab === "meds") {
      h += `<div class="panel tblwrap"><table class="tbl" id="refTbl"><tr><th>Medicine</th><th>Class</th><th>Mechanism</th><th>Main uses</th><th>Sched.</th><th>Generic</th></tr>
        ${FORMULARY.map(m => `<tr data-s="${esc((m.name + " " + m.cls + " " + m.mech + " " + m.uses).toLowerCase())}"><td><b>${m.name}</b>${S.generics && S.generics[m.id] ? '<div class="tiny good">In your portfolio</div>' : ""}</td><td class="small">${m.cls}</td><td class="small muted">${m.mech}</td><td class="small">${m.uses}</td>
          <td>${m.sch ? `<span class="sch">C-${m.sch.slice(1)}</span>` : '<span class="muted">—</span>'}</td><td class="small">${m.investigational ? '<span class="warn">Investigational</span>' : m.gen ? "Yes" : '<span class="muted">Brand only</span>'}</td></tr>`).join("")}</table></div>`;
    } else if (UI.ftab === "conds") {
      h += `<div class="panel tblwrap"><table class="tbl" id="refTbl"><tr><th>Condition</th><th>About</th><th>Common treatments</th><th class="n">Benchmark</th><th>Tier</th></tr>
        ${CONDITIONS.map(c => `<tr data-s="${esc((c.name + " " + c.note + " " + c.soc.join(" ")).toLowerCase())}"><td><b>${c.name}</b></td><td class="small muted">${c.note}</td><td class="small">${c.soc.map(id => MED[id] ? MED[id].name : id).join(", ")}</td><td class="n">${c.bar}</td><td class="mono">T${c.tier}</td></tr>`).join("")}</table></div>
        <p class="desc tiny" style="margin-top:8px">Benchmark: efficacy of the current standard of care. A candidate needs to beat it to win Phase II/III and market share. Lower benchmarks mean higher unmet need.</p>`;
    } else {
      h += `<div class="panel tblwrap"><table class="tbl" id="refTbl"><tr><th>Target</th><th>Class</th><th>About</th><th>Conditions</th></tr>
        ${TARGETS.map(t => `<tr data-s="${esc((t.name + " " + t.cls + " " + t.desc).toLowerCase())}"><td><b>${t.name}</b></td><td class="small">${t.cls}</td><td class="small muted">${t.desc}</td><td class="small">${t.conds.map(c => COND[c].short).join(", ")}</td></tr>`).join("")}</table></div>`;
    }
    return h;
  }
};

/* ===== Settings ===== */
PAGE_R.settings = {
  sig: () => [UI.stab, PREFS.theme, ghLinked(), GH.cfg.owner + GH.cfg.repo].join("|"),
  render() {
    let h = pageHead("SYS-12 · System", "Settings", "", "");
    h += `<div class="stabs">${seg("stab", [["appearance", "Appearance"], ["sound", "Sound"], ["game", "Game"], ["github", "GitHub"], ["about", "About"]], UI.stab)}</div>`;
    const row = (label, sub, ctl) => `<div class="setrow"><span class="sl">${label}${sub ? `<small>${sub}</small>` : ""}</span>${ctl}</div>`;
    const pref = (k) => sw(`data-act="pref" data-arg="${k}"`, PREFS[k]);
    if (UI.stab === "appearance") {
      const grp = (g, title) => `<div class="sect"><h2>${title}</h2></div><div class="theme-grid">${THEMES.filter(t => t.group === g).map(t => `<button class="theme-card ${PREFS.theme === t.id ? "on" : ""}" data-act="theme" data-arg="${t.id}"><span class="dots">${t.dots.map(c => `<i style="background:${c}"></i>`).join("")}</span><span class="tn">${t.name}</span></button>`).join("")}</div>`;
      h += grp("dark", `Dark themes · ${THEMES.filter(t => t.group === "dark").length}`) + grp("crt", "Terminal (CRT) themes") + grp("light", `Light themes · ${THEMES.filter(t => t.group === "light").length}`);
      h += sect("Display") + `<div class="panel">
        ${row("CRT effects", "Scanlines and phosphor glow on the terminal themes.", pref("crt"))}
        ${row("Lab grid background", "", pref("grid"))}
        ${row("Instrument corner marks", "Bracket marks on panel corners.", pref("corners"))}
        ${row("Reduce motion", "", pref("reduce"))}
        ${row("Interface font", "", `<select class="sel" data-chg="font">${[["plex", "IBM Plex (default)"], ["system", "System"], ["grotesk", "Space Grotesk"], ["mono", "All monospace"]].map(o => `<option value="${o[0]}" ${PREFS.font === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>`)}
        ${row("Interface size", "", seg("scale", [[0.9, "S"], [1, "M"], [1.1, "L"], [1.2, "XL"]], PREFS.scale))}</div>`;
    } else if (UI.stab === "sound") {
      h += `<div class="panel">
        ${row("Sound effects", "Real-object sounds: pipettes, glassware, lab timers, rubber stamps, service bells.", pref("sound"))}
        ${row("Play alongside other audio", "Keeps a video or music that's already playing going, with the game's sounds on top. On iPhone and iPad this follows the ring/silent switch.", pref("mix"))}
        ${row("Button and switch sounds", "", pref("clickSounds"))}
        ${row("Effects volume", "", `<input type="range" min="0" max="1" step="0.05" value="${PREFS.vol}" data-chg="vol" style="width:160px">`)}
        ${row("Music", "Tracks added on this device plus any in the repository's music folder, shuffled: every track plays before any repeats. Only plays while you're playing.", pref("music"))}
        ${row("Music volume", "", `<input type="range" min="0" max="1" step="0.05" value="${PREFS.musicVol}" data-chg="musicVol" style="width:160px">`)}
        ${row("Music player", "", `<div class="row" style="flex-wrap:nowrap;justify-content:flex-end"><span class="small mono" style="text-align:right">${PB.t(() => musicNow())}</span><button class="btn sm" data-act="musicskip" title="Next track">Skip</button><button class="btn sm ghost" data-act="musicrefresh" title="Look for newly uploaded tracks">Refresh</button></div>`)}
        ${row("Music on this device", "Add audio files from this device (on iPad: from the Files app; open a zip there first to unpack it). They're kept on this device only, never uploaded, and join the shuffle.",
          `<div class="row" style="flex-wrap:nowrap;justify-content:flex-end"><span class="small mono">${PB.t(() => devLabel())}</span><label class="btn sm pri filebtn">Add tracks<input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav" multiple data-chg="musicfiles"></label><button class="btn sm ghost dng" data-act="musicclear">Remove all</button></div>`)}
        ${row("Lightbulb hum", "The faint hum of the lab's lights. Only plays while you're playing.", pref("ambience"))}
        ${row("Hum level", "", `<input type="range" min="0" max="1" step="0.05" value="${PREFS.ambVol}" data-chg="ambVol" style="width:160px">`)}
        ${row("Test", "", `<div class="row">${["pipette","buy","research","approve","alert","shift"].map(k => `<button class="btn sm" data-act="testsfx" data-arg="${k}">${k}</button>`).join("")}</div>`)}</div>`;
    } else if (UI.stab === "game") {
      h += `<div class="panel">
        ${row("Number notation", "", seg("notation", [["standard", "1.5M"], ["scientific", "1.5e6"], ["engineering", "1.5e6 (eng.)"]], PREFS.notation))}
        ${row("Notifications", "Pop-ups for approvals, incidents and achievements.", pref("toasts"))}
        ${row("Confirm big decisions", "Discontinuing, withdrawing and Paradigm Shifts ask first.", pref("confirm"))}
        ${row("Auto-resolve incidents", "After 30 days, take the cautious option.", pref("autoResolve"))}
        ${row("Open incidents as they arrive", "", pref("autoOpenInc"))}
        </div>
        ${sect("Danger zone")}<div class="panel">${row("Start a new company", "Deletes this game and starts over in the garage. The next save to GitHub overwrites the save file (its history stays in the repository's commits).", `<button class="btn dng" data-act="reset">Start over…</button>`)}</div>`;
    } else if (UI.stab === "github") {
      h += githubForm(false);
    } else {
      h += `<div class="panel help"><div class="row" style="gap:14px;align-items:center">${LOGO("logo").replace('class="logo"', 'style="width:64px;height:64px"')}<div><h3>Synapse Inc.</h3><p class="mono tiny">Discovery &amp; Development Console · v1.0</p></div></div>
        <p>An idle management game about growing a small research lab into a global psychiatric medicine company, inspired by the structure of <i>Space Company</i>. Novel compounds are fictional (SX-014…). Real medications appear in the formulary, as market comparators and in the generics division; their descriptions are general information, not medical advice.</p>
        <p>Mental illness is common, serious and treatable. If you or someone you know is struggling, please reach out to a doctor or a local crisis line.</p>
        <p>Time only passes while the game is open on screen: there's no offline progress. Every time you come back, the start menu greets you.</p></div>`;
    }
    return h;
  }
};
function githubForm(inMenu) {
  const c = GH.cfg;
  return `<div class="panel help">
    ${ghLinked() ? `<div class="row" style="margin-bottom:10px"><span class="led ${syncLabel().c}"></span><b class="mono">${esc(c.owner)}/${esc(c.repo)}</b><span class="muted mono small">${esc(c.branch || "")} · ${esc(c.path)}</span></div>` : `<p style="margin-top:0">Synapse Inc. saves your game to a GitHub repository you own, as <code>${esc(c.path)}</code>. Every save is a commit, so you can play on several devices and keep the full history.</p>`}
    <div class="grid" style="gap:10px;margin-top:8px">
      <label class="small muted">Repository (owner/name or URL)<input class="inp" id="ghRepo" value="${esc(c.owner && c.repo ? c.owner + "/" + c.repo : "")}" placeholder="your-name/synapse-saves" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      <label class="small muted">Access key (fine-grained token)<input class="inp" id="ghToken" type="password" placeholder="${c.token ? "leave empty to keep the saved key" : "github_pat_…"}" autocomplete="off"></label>
      <div class="grid g2" style="gap:10px"><label class="small muted">Branch (optional)<input class="inp" id="ghBranch" value="${esc(c.branch)}" placeholder="default branch"></label>
      <label class="small muted">Save file<input class="inp" id="ghPath" value="${esc(c.path)}"></label></div>
      <div class="row"><button class="btn pri" data-act="ghlink" data-arg="${inMenu ? "menu" : ""}">${ghLinked() ? "Update link" : "Link repository"}</button>
        ${ghLinked() && !inMenu ? `<button class="btn" data-act="ghsave">${ICON.cloud.replace("<svg", '<svg style="width:16px;height:16px"')} Save now</button><button class="btn ghost dng" data-act="ghunlink">Unlink</button>` : ""}
        <span class="small" id="ghMsg"></span></div>
    </div>
    ${!inMenu ? `<div class="hr"></div><div class="setrow"><span class="sl">Save to GitHub every<small>Also saves whenever you leave the game. A copy is always kept on this device.</small></span>${seg("ghevery", [[60, "1 min"], [120, "2 min"], [300, "5 min"], [900, "15 min"]], c.every)}</div>
      <div class="kv"><span>Last saved to GitHub</span><span>${GH.lastSync ? new Date(GH.lastSync).toLocaleString() : "—"}</span></div>` : ""}
    <details style="margin-top:12px"><summary class="small acc" style="cursor:pointer">How to set it up (2 minutes)</summary><ol>
      <li>On github.com, create a <b>private</b> repository for your saves, e.g. <code>synapse-saves</code>. Use a separate repository from the game's code, so saves don't rebuild the website.</li>
      <li>Open <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token</b>.</li>
      <li>Under <b>Repository access</b> choose <b>Only select repositories</b> and pick your saves repository.</li>
      <li>Under <b>Permissions → Repository permissions</b> set <b>Contents</b> to <b>Read and write</b>.</li>
      <li>Generate it, copy the key (it starts with <code>github_pat_</code>) and paste it above.</li></ol>
      <p>The key is stored only on this device and can only reach the repository you chose. You can revoke it on GitHub at any time.</p></details></div>`;
}

/* ===== How to play ===== */
function helpHTML() {
  return `<div class="mcode">Briefing</div><h2>How to run Synapse Inc.</h2><div class="help">
    <p>You're building a psychiatric medicine company, from a garage lab to a global institution. The aim is to help as many people as possible: <b>patient outcomes</b> are your score and the source of Scientific Legacy.</p>
    <ol><li><b>Facilities</b>: build production lines for funding, research data, reagents, power, API compound, trial participants and, eventually, neural maps. Costs rise with each one. Some lines need power or consume inputs.</li>
    <li><b>R&amp;D</b>: research programmes unlock new lines and tiers. Unlock <b>receptor targets</b> to screen compounds.</li>
    <li><b>Discovery</b>: screening campaigns create candidates with hidden <span class="good">efficacy</span>, <span class="acc">safety</span> and <span class="warn">misuse potential</span>.</li>
    <li><b>Pipeline</b>: Preclinical → Phase I → II → III → Regulatory review. Each stage reveals more of the truth and might fail. Optimise leads, set auto-advance, or discontinue weak ones.</li>
    <li><b>Market</b>: approved drugs earn revenue and outcomes until their patent expires (about 20 game years, roughly 2 hours of play). Keep inventing. When a drug is approved you name it and design its tablet.</li>
    <li><b>Collection</b>: every approved medicine becomes a card, graded Common to Legendary, kept for good across eras. <b>Records → Timeline</b> lists every approval, failed trial, scandal and withdrawal.</li>
    <li><b>Operations</b>: your policies set reputation. Corner-cutting pays now and leads to scandals, lawsuits and recalls later.</li>
    <li><b>Legacy</b>: at Tier 6, declare a Paradigm Shift to start a new era with permanent bonuses. The game is built to be played for months.</li></ol>
    <p>One real second is one game day. Time only passes while the game is open: leaving takes you back to the start menu, and nothing runs while you're away.</p>
    <div class="row end" style="margin-top:12px"><button class="btn pri" data-act="modal-close">Got it</button></div></div>`;
}
