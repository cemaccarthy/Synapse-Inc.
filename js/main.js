/* ==========================================================================
   SYNAPSE INC. — main
   Boot, the start menu, the game loop, saving and input.
   The start menu appears every time the app is opened or returned to, even
   after leaving for a second. While it's up (or while the app is in the
   background) the game is paused: nothing is simulated while you're away.
   ========================================================================== */
"use strict";

const GUEST_KEY = "synapse.guest";
const SPEED = (() => { const m = location.search.match(/[?&]speed=(\d+)/); return m ? Math.min(2000, Math.max(1, +m[1])) : 1; })();
let RUNNING = false, LAST = 0, ACC_LOCAL = 0, ACC_GH = 0, LEFT = false, EV_SEEN = 0;
const MENU = { busy: false, msg: "", quit: null };
const isGuest = () => localStorage.getItem(GUEST_KEY) === "1";

/* engine hooks */
sfxEvt = k => sfx(k);
notify = (t, x) => toast(t, x);
updateSyncChip = () => { if (RUNNING) CB.run(); };
const syncLabelBase = syncLabel;
function syncLabelGuest() { return ghLinked() ? syncLabelBase() : { t: "device only", c: "warn" }; }

/* ---------- the start menu ---------- */
function showMenu() {
  RUNNING = false;
  closeModal();
  renderMenu();
  $("menu").hidden = false;
  $("app").setAttribute("aria-hidden", "true");
}
function renderMenu() {
  const local = loadLocal(), linked = ghLinked(), have = !!(S || (local && local.state));
  const sum = S ? saveSummary() : local && local.summary || "";
  const when = local && local.savedAt ? new Date(local.savedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "";
  let card = "";
  if (have) card = `<div class="menu-card"><div class="ph"><span class="led ${linked ? (GH.error ? "error" : "") : "warn"}"></span><span class="lbl">${linked ? "Linked: " + esc(GH.cfg.owner + "/" + GH.cfg.repo) : "Saved on this device only"}</span></div>
      ${S ? `<div class="kv"><span>Era</span><span>${ERAS[Math.min(S.shifts, ERAS.length - 1)].name}</span></div>
      <div class="kv"><span>Stage</span><span>Tier ${S.tier} · ${TIERS[S.tier - 1].name}</span></div>
      <div class="kv"><span>Game date</span><span>${gameDate(S.day)}</span></div>
      <div class="kv"><span>Funding</span><span>${fmt$(S.res.funding)}</span></div>
      <div class="kv"><span>Patient outcomes</span><span>${fmtN(S.outcomesTotal)}</span></div>` : `<p class="desc small">${esc(sum)}</p>`}
      ${when ? `<div class="kv"><span>Last saved</span><span>${when}</span></div>` : ""}</div>`;
  else if (linked) card = `<div class="menu-card"><div class="ph"><span class="led"></span><span class="lbl">Linked: ${esc(GH.cfg.owner + "/" + GH.cfg.repo)}</span></div><p class="desc small">No company yet. Start one and it will be saved to your repository.</p></div>`;
  let btns;
  if (MENU.busy) btns = `<div class="row" style="justify-content:center"><div class="spin"></div><span class="small muted">${esc(MENU.msg || "Syncing with GitHub…")}</span></div>`;
  else if (linked || isGuest() || have) btns = `<button class="btn pri lg" data-act="menu-continue">${ICON.play.replace("<svg", '<svg style="width:18px;height:18px"')} ${have ? "Continue" : "Found Synapse Inc."}</button>
      ${have ? `<button class="btn lg" data-act="menu-quit">${ICON.power.replace("<svg", '<svg style="width:18px;height:18px"')} Save &amp; quit</button>` : ""}
      ${!linked ? `<button class="btn lg" data-act="menu-link">${ICON.cloud.replace("<svg", '<svg style="width:18px;height:18px"')} Link GitHub repository</button>` : ""}`;
  else btns = `<button class="btn pri lg" data-act="menu-link">${ICON.cloud.replace("<svg", '<svg style="width:18px;height:18px"')} Link GitHub repository</button>
      <button class="btn ghost" data-act="menu-guest">Try it first without GitHub</button>`;
  if (MENU.quit) { $("menu").innerHTML = quitScreen(); return; }
  $("menu").innerHTML = `<div class="menu-in">
    ${LOGO("menu-logo")}
    <div><div class="menu-title glowtxt">SYNAPSE INC.</div></div>
    <div class="menu-sub">Psychiatric Drug Development Console</div>
    ${card}
    <div class="menu-btns">${btns}
      <div class="row" style="justify-content:center"><button class="btn sm ghost" data-act="menu-themes">Themes</button><button class="btn sm ghost" data-act="help">How to play</button>${linked ? `<button class="btn sm ghost" data-act="menu-link">GitHub</button>` : ""}</div></div>
    ${MENU.err ? `<p class="small bad">${esc(MENU.err)}</p>` : ""}
    <div class="menu-foot">PAUSED · time only passes while you play<br>Sound mixes with other audio · ${AUDIO.mix ? "on" : "off"}</div></div>`;
}
/* ---------- save & quit ----------
   Browsers (and iOS especially) don't let a web page close itself unless a script opened it,
   so after saving we try window.close() and, if we're still here, show a "safe to close" screen. */
function isStandalone() { return navigator.standalone === true || matchMedia("(display-mode: standalone)").matches; }
function isIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
function quitScreen() {
  const q = MENU.quit;
  const how = isIOS()
    ? (isStandalone() ? "Swipe up from the bottom edge and pause, then swipe Synapse Inc. up and off the screen." : "Close this Safari tab, or swipe up from the bottom edge to go home.")
    : (isStandalone() ? "Close this window." : "Close this tab.");
  const body = q.state === "saving"
    ? `<div class="row" style="justify-content:center"><div class="spin"></div><span class="small muted">${esc(q.msg)}</span></div>`
    : `<div class="menu-card"><div class="ph"><span class="led ${q.ok ? "" : "warn"}"></span><span class="lbl">${q.ok ? "Saved" : "Saved on this device"}</span></div>
        <p class="desc small">${esc(q.msg)}</p></div>
       <p class="small">You can close Synapse Inc. now.<br><span class="muted">${how}</span></p>
       <div class="menu-btns"><button class="btn ghost" data-act="menu-unquit">Back to menu</button></div>`;
  return `<div class="menu-in">${LOGO("menu-logo")}<div><div class="menu-title glowtxt">SYNAPSE INC.</div></div>
    <div class="menu-sub">${q.state === "saving" ? "Shutting down" : "Shut down"}</div>${body}
    <div class="menu-foot">Nothing happens while the game is closed. Everything picks up exactly where you left it.</div></div>`;
}
async function saveAndQuit() {
  ensureAudio();
  MENU.quit = { state: "saving", msg: "Saving…" }; renderMenu();
  RUNNING = false;
  let ok = true, msg;
  if (S) saveLocal();
  if (ghLinked() && S) {
    MENU.quit.msg = "Uploading to GitHub…"; renderMenu();
    for (let i = 0; i < 100 && GH.syncing; i++) await new Promise(r => setTimeout(r, 100));
    ok = await ghSave("save & quit");
    msg = ok ? `Your company is saved to ${GH.cfg.owner}/${GH.cfg.repo}.` : "Couldn't reach GitHub, so it's saved on this device. It will upload next time you open the game.";
  } else msg = ghLinked() ? `Your company is saved to ${GH.cfg.owner}/${GH.cfg.repo}.` : "Your company is saved on this device. Link a GitHub repository to back it up.";
  MENU.quit = { state: "done", ok: ok && ghLinked(), msg };
  sfx(ok ? "save" : "alert");
  renderMenu();
  setTimeout(() => { try { window.close(); } catch (e) {} }, 400);
}
async function continueGame() {
  ensureAudio();
  MENU.err = "";
  if (ghLinked()) {
    MENU.busy = true; MENU.msg = "Checking GitHub for a newer save…"; renderMenu();
    try {
      const remote = await ghLoad(), lm = localMeta();
      if (remote && remote.state && (!S || (remote.savedAt || 0) > (lm.savedAt || 0) + 500)) {
        S = normalise(remote.state); saveLocal(); GH.dirty = false;
        if (lm.savedAt) toast("Loaded from GitHub", `Newer save from ${remote.device || "another device"}.`);
      } else if (lm.savedAt && !lm.pushed) GH.dirty = true;
      GH.error = ""; GH.online = true;
    } catch (e) { GH.online = !e.net; GH.error = e.net ? "" : e.message; if (!e.net) MENU.err = e.message; }
    MENU.busy = false;
  }
  if (!S) { newGame(); saveLocal(); if (ghLinked()) ghSave("new company"); }
  else if (ghLinked() && GH.dirty) ghSave("sync from " + deviceName());
  startPlaying();
}
function startPlaying() {
  $("menu").hidden = true; $("app").removeAttribute("aria-hidden");
  LEFT = false;
  renderChrome(); renderPage(true);
  RUNNING = true; LAST = performance.now(); EV_SEEN = S.eventsSeen;
  sfx("centrifuge");
  if (S.events.length && PREFS.autoOpenInc) openIncident(S.events[0]);
}
/* leaving the app (even for a second): stop the clock, save, and show the start menu for the return */
function leave(reason) {
  if (LEFT) return;
  LEFT = true;
  const was = RUNNING;
  RUNNING = false;
  if (S && was) { saveLocal(); if (ghLinked()) ghSave("left the game", true); }
  showMenu();
}

/* ---------- loop ---------- */
function loop() {
  if (!RUNNING || !S) return;
  const now = performance.now();
  let real = (now - LAST) / 1000; LAST = now;
  if (real > 1) real = 1;          /* never catch up: time away is not simulated */
  if (real <= 0) return;
  let dt = real * SPEED;
  const steps = Math.max(1, Math.ceil(dt / 1));
  for (let i = 0; i < steps; i++) tick(dt / steps);
  if (PREFS.autoResolve) autoResolve();
  if ($("modal").hidden) { const bp = S.cands.find(c => c.brandPending && c.stage === "market"); if (bp) openBrand(bp, true); }
  if (S.eventsSeen > EV_SEEN) { EV_SEEN = S.eventsSeen; if (PREFS.autoOpenInc && $("modal").hidden && S.events.length) openIncident(S.events[S.events.length - 1]); }
  ACC_LOCAL += real; ACC_GH += real;
  if (ACC_LOCAL >= 10) { ACC_LOCAL = 0; GH.dirty = true; saveLocal(); }
  if (ghLinked() && ACC_GH >= (GH.cfg.every || 120)) { ACC_GH = 0; ghSave("autosave"); }
}
function openIncident(e) {
  openModal(`<div class="mcode">Incident report · ${gameDate(e.day)}</div>${incidentCard(e).replace('class="panel incident"', 'class="incident"')}
    <div class="row end" style="margin-top:10px"><button class="btn sm ghost" data-act="modal-close">Decide later</button></div>`);
}

/* ---------- actions ---------- */
/* ---------- brand names ---------- */
let BRAND_EDIT = null;
function openBrand(c, first) {
  BRAND_EDIT = c.id;
  const cd = COND[c.cond];
  openModal(`<div class="mcode">${first ? "Approved" : "Brand name"} · ${esc(c.code)}</div>
    <h2>${first ? "Name your new medicine" : "Rename " + esc(c.name)}</h2>
    <p class="desc" style="margin:8px 0 12px">${first ? `<b>${esc(c.name)}</b> has been approved for ${cd.name}. ` : ""}Choose the brand name it's sold under. It appears in brackets after the generic name, for example <span class="mono">${esc(c.name)} (${esc(c.brand || "Brand")})</span>.</p>
    <input class="inp" id="brandIn" maxlength="24" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(c.brand || genBrand())}">
    <div class="tiny bad" id="brandErr" style="min-height:1.2em;margin-top:4px"></div>
    <div class="row end" style="margin-top:6px"><button class="btn ghost" data-act="brand-sug">Suggest another</button><button class="btn pri" data-act="brand-save">${first ? "Launch" : "Save"}</button></div>`,
    false, () => { const x = S && S.cands.find(y => y.id === BRAND_EDIT); if (x && x.brandPending) { x.brandPending = false; logMsg(`${x.name} launched under the brand name ${x.brand}.`, "great"); renderPage(true); } BRAND_EDIT = null; });
  setTimeout(() => { const i = $("brandIn"); if (i) { i.focus(); i.select(); } }, 60);
}
const ACT = {
  nav(el, a) { if (el.dataset.rtab) UI.rectab = el.dataset.rtab; if (el.dataset.pf) UI.pfilter = el.dataset.pf; if (el.dataset.rt) UI.rtab = el.dataset.rt; if (el.dataset.stab) UI.stab = el.dataset.stab; closeModal(); go(a); },
  fac(el, a) { UI.fac = a; go("facilities"); },
  buyn(el, a) { PREFS.buyN = a === "max" ? "max" : +a; savePrefs(); renderPage(true); },
  rtab(el, a) { UI.rtab = a; renderPage(true); }, pf(el, a) { UI.pfilter = a; renderPage(true); }, ctab(el, a) { UI.ctab = a; renderPage(true); },
  rectab(el, a) { UI.rectab = a; renderPage(true); }, ftab(el, a) { UI.ftab = a; renderPage(true); }, stab(el, a) { UI.stab = a; renderPage(true); },
  gf(el, a) { UI.gfilter = a; renderPage(true); },
  scale(el, a) { PREFS.scale = +a; savePrefs(); applyPrefs(); renderPage(true); },
  notation(el, a) { PREFS.notation = a; savePrefs(); applyPrefs(); renderPage(true); },
  ghevery(el, a) { GH.cfg.every = +a; saveGhCfg(); renderPage(true); },
  click(el, a, ev) {
    const g = clickAction(a); const A = ACTIONS.find(x => x.id === a);
    if (!g) { sfx("error"); toast("Not enough", "You need " + Object.keys(A.cost).map(r => fmtRes(r, A.cost[r]) + " " + RESOURCES[r].name.toLowerCase()).join(", ") + "."); return; }
    sfx(A.sfx);
    if (ev && ev.clientX) floatText(ev.clientX, ev.clientY, "+" + fmtRes(A.res, g));
    if (ev && !PREFS.reduce) { const r = el.getBoundingClientRect(), d = document.createElement("span"); d.className = "ripple"; const s = Math.max(r.width, r.height); d.style.cssText = `width:${s}px;height:${s}px;left:${(ev.clientX || r.left + r.width / 2) - r.left - s / 2}px;top:${(ev.clientY || r.top + r.height / 2) - r.top - s / 2}px`; el.appendChild(d); setTimeout(() => d.remove(), 520); }
  },
  buy(el, a) { const n = buyBuilding(a, PREFS.buyN); if (n) sfx("buy"); else sfx("error"); },
  sell(el, a) { if (sellBuilding(a)) sfx("close"); },
  online(el, a) { S.off[a] = !el.checked; sfx("toggle"); renderPage(true); },
  storage(el, a) { if (buyStorage(a)) sfx("buy"); else sfx("error"); },
  tech(el, a) { if (buyTech(a)) { sfx(TECH[a].unlocksTier ? "approve" : "research"); renderChrome(); renderPage(true); } else sfx("error"); },
  repeat(el, a) { if (buyRepeat(a)) sfx("research"); else sfx("error"); },
  showdone(el) { UI.showDone = el.checked; sfx("toggle"); renderPage(true); },
  screen() { if (startScreen(UI.scrT, UI.scrC)) sfx("start"); else sfx("error"); },
  autoscreen(el) { S.auto.screen = el.checked; S.auto.screenTarget = UI.scrT; S.auto.screenCond = UI.scrC; sfx("toggle"); },
  start(el, a) { const c = S.cands.find(x => x.id === a); if (!c) return; const v = canStart(c); if (!v.ok) { sfx("error"); toast("Can't start yet", v.why); return; } startStage(c); sfx("centrifuge"); renderPage(true); },
  opt(el, a) { const c = S.cands.find(x => x.id === a); if (c && optimise(c, el.dataset.k)) { sfx("pipette"); renderPage(true); } else sfx("error"); },
  auto(el, a) { const c = S.cands.find(x => x.id === a); if (c) c.auto = el.checked; sfx("toggle"); },
  async terminate(el, a) { const c = S.cands.find(x => x.id === a); if (!c) return;
    if (PREFS.confirm && !(await confirmBox(`Discontinue ${c.code}?`, `The programme ends for good. ${c.running ? "You get back 30% of the unspent stage budget." : ""}`, "Discontinue", true))) return;
    terminate(c); sfx("fail"); renderPage(true); },
  cleararchive() { S.cands = S.cands.filter(c => !["failed","terminated","withdrawn"].includes(c.stage)); sfx("close"); renderPage(true); },
  brand(el, a) { const c = S.cands.find(x => x.id === a); if (c) openBrand(c, false); },
  "brand-sug"() { const i = $("brandIn"); if (i) { i.value = genBrand(); i.focus(); } sfx("tick"); },
  "brand-save"() {
    const c = S.cands.find(x => x.id === BRAND_EDIT), i = $("brandIn"); if (!c || !i) return;
    const v = cleanBrand(i.value);
    if (!v) { sfx("error"); i.focus(); $("brandErr").textContent = "Type a brand name, or tap Suggest another."; return; }
    if (S.cands.some(x => x !== c && (x.brand || "").toLowerCase() === v.toLowerCase())) { sfx("error"); $("brandErr").textContent = "You already sell a medicine under that name."; return; }
    const first = c.brandPending, old = c.brand;
    c.brand = v; c.brandPending = false;
    if (first) logMsg(`${c.name} launched under the brand name ${v}.`, "great");
    else if (old !== v) logMsg(`${c.name} rebranded from ${old || "—"} to ${v}.`, "");
    sfx("pen"); closeModal(); renderPage(true);
  },
  xr(el, a) { const c = S.cands.find(x => x.id === a); if (c && reformulate(c)) { sfx("approve"); renderPage(true); } else sfx("error"); },
  async withdraw(el, a) { const c = S.cands.find(x => x.id === a); if (!c) return;
    if (PREFS.confirm && !(await confirmBox(`Withdraw ${drugLabel(c)}?`, "Patients are switched to other treatments and sales stop for good.", "Withdraw", true))) return;
    withdrawDrug(c); sfx("close"); renderPage(true); },
  region(el, a) { if (buyRegion(a)) { sfx("approve"); renderPage(true); } else sfx("error"); },
  genlic(el, a) { if (licenseGeneric(a)) { sfx("buy"); renderPage(true); } else sfx("error"); },
  genup(el, a) { if (upgradeGeneric(a)) sfx("buy"); else sfx("error"); },
  acq(el, a) { if (buyAcq(a)) { sfx("approve"); renderPage(true); } else sfx("error"); },
  repurpose(el, a) { if (startRepurpose(a, el.dataset.k)) { sfx("research"); renderPage(true); } else sfx("error"); },
  resolve(el, a) { resolveEvent(a, el.dataset.k); sfx("save"); closeModal(); renderPage(true); },
  policy(el, a) { setPolicy(a, el.checked); sfx("toggle"); renderPage(true); },
  async shift() {
    if (!canShift()) { sfx("error"); return; }
    const gain = legacyGain(), next = ERAS[Math.min(S.shifts + 1, ERAS.length - 1)];
    if (!(await confirmBox("Declare a Paradigm Shift?", `Psychiatry enters the <b>${next.name}</b>. You gain <b>+${gain} Scientific Legacy</b>. Resources, facilities, research, pipeline and markets reset. Legacy, achievements and statistics stay.`, "Shift the paradigm"))) return;
    paradigmShift(); sfx("shift");
    renderChrome(); go("legacy"); saveLocal(); if (ghLinked()) ghSave("paradigm shift");
    openModal(`<div class="mcode">Paradigm shift</div><h2>${ERAS[Math.min(S.shifts, ERAS.length - 1)].name}</h2><p class="desc" style="margin:8px 0 14px">${ERAS[Math.min(S.shifts, ERAS.length - 1)].bonus} You have ${S.legacy} Scientific Legacy to spend.</p><div class="row end"><button class="btn pri" data-act="modal-close">Begin</button></div>`);
  },
  legup(el, a) { if (buyLegacy(a)) { sfx("research"); renderPage(true); } else sfx("error"); },
  theme(el, a) { PREFS.theme = a; savePrefs(); applyPrefs(); sfx("tick"); document.querySelectorAll(".theme-card").forEach(c => c.classList.toggle("on", c.dataset.arg === a)); },
  pref(el, a) { PREFS[a] = el.checked; savePrefs(); applyPrefs(); if (a === "sound" && el.checked) ensureAudio(); sfx("toggle"); if (RUNNING) renderPage(true); },
  testsfx(el, a) { ensureAudio(); sfx(a); },
  async reset() {
    if (!(await confirmBox("Start a new company?", "This deletes the current game on this device. The next save to GitHub replaces the save file; earlier versions stay in the repository's commit history.", "Start over", true))) return;
    newGame(); saveLocal(); if (ghLinked()) ghSave("new company"); renderChrome(); go("command");
  },
  async ghlink(el, a) { await linkRepo(a === "menu"); },
  async ghsave() { const ok = await ghSave("manual save"); toast(ok ? "Saved to GitHub" : "Save failed", ok ? `${GH.cfg.owner}/${GH.cfg.repo}` : GH.error || "Offline: kept on this device."); sfx(ok ? "save" : "error"); renderPage(true); },
  async ghunlink() {
    if (!(await confirmBox("Unlink GitHub?", "The access key is removed from this device. Your saves stay in the repository, and the game keeps playing from this device's copy.", "Unlink", true))) return;
    GH.cfg.token = ""; saveGhCfg(); renderPage(true); CB.run();
  },
  help() { openModal(helpHTML(), true); },
  pause() { leave("pause"); LEFT = false; sfx("close"); },
  "modal-close"() { closeModal(); },
  "menu-continue"() { continueGame(); },
  "menu-quit"() { saveAndQuit(); },
  "menu-unquit"() { MENU.quit = null; renderMenu(); },
  "menu-link"() { ensureAudio(); openModal(`<div class="mcode">Storage</div><h2>Link a GitHub repository</h2>${githubForm(true)}<div class="row end" style="margin-top:10px"><button class="btn ghost" data-act="modal-close">Close</button></div>`, true); },
  "menu-guest"() { ensureAudio(); localStorage.setItem(GUEST_KEY, "1"); continueGame(); },
  "menu-themes"() { ensureAudio(); const grp = (g, t) => `<div class="sect"><h2>${t}</h2></div><div class="theme-grid">${THEMES.filter(x => x.group === g).map(x => `<button class="theme-card ${PREFS.theme === x.id ? "on" : ""}" data-act="theme" data-arg="${x.id}"><span class="dots">${x.dots.map(c => `<i style="background:${c}"></i>`).join("")}</span><span class="tn">${x.name}</span></button>`).join("")}</div>`;
    openModal(`<div class="mcode">Appearance</div><h2>Themes</h2>${grp("dark", "Dark")}${grp("crt", "Terminal")}${grp("light", "Light")}<div class="row end" style="margin-top:14px"><button class="btn pri" data-act="modal-close">Done</button></div>`, true); }
};
async function linkRepo(inMenu) {
  const msg = t => { const m = $("ghMsg"); if (m) m.textContent = t; };
  const raw = ($("ghRepo").value || "").trim().replace(/\.git$/, "").replace(/^https?:\/\/github\.com\//i, "").replace(/^\/+|\/+$/g, "");
  const [owner, repo] = raw.split("/");
  if (!owner || !repo) { msg("Enter the repository as owner/name."); sfx("error"); return; }
  const token = ($("ghToken").value || "").trim() || GH.cfg.token;
  if (!token) { msg("Paste an access key."); sfx("error"); return; }
  const old = { ...GH.cfg };
  GH.cfg = { ...GH.cfg, owner, repo, token, branch: ($("ghBranch").value || "").trim(), path: ($("ghPath").value || "").trim() || "synapse-inc/save.json" };
  GH.sha = null;
  msg("Checking…");
  try {
    await ghTest();
    const remote = await ghLoad();
    saveGhCfg(); localStorage.removeItem(GUEST_KEY);
    if (remote && remote.state) {
      const mine = S && S.playTime > 20;
      let load = true;
      if (mine) load = await confirmBox("A save already exists there", `The repository has a save from ${remote.savedAt ? new Date(remote.savedAt).toLocaleString() : "earlier"}${remote.device ? " (" + esc(remote.device) + ")" : ""}: ${esc(remote.summary || "")}. Load it? Choose Cancel to keep this device's game and overwrite it.`, "Load the GitHub save");
      if (load) { S = normalise(remote.state); saveLocal(); GH.dirty = false; }
      else await ghSave("replaced from " + deviceName());
    } else if (S) await ghSave("first save");
    GH.error = ""; toast("GitHub linked", `${owner}/${repo}`); sfx("approve");
    if (inMenu) { closeModal(); renderMenu(); } else { renderPage(true); }
  } catch (e) {
    GH.cfg = old; saveGhCfg(); msg(e.message || "Couldn't reach GitHub"); sfx("error");
  }
}

/* ---------- input ---------- */
document.addEventListener("click", ev => {
  const el = ev.target.closest("[data-act]");
  ensureAudio();
  const t = performance.now();
  if (el && el.tagName !== "INPUT") {
    if (el.classList.contains("nav-i") && el.classList.contains("locked")) { sfx("error"); return; }
    const fn = ACT[el.dataset.act];
    if (fn) { try { fn(el, el.dataset.arg, ev); } catch (e) { console.error(e); } if (RUNNING) { liveTick(); } }
  }
  if (ev.target.id === "modal") closeModal();
  /* every button, row and switch makes a sound: if its own action played none, a soft tap does */
  const any = ev.target.closest('button,label.switch,summary,.rchip,[role="tab"]');
  if (any && PREFS.clickSounds) setTimeout(() => { if (SFX_LAST < t) sfx("tap"); }, 0);
});
document.addEventListener("change", ev => {
  const el = ev.target;
  if (el.matches("input[type=checkbox][data-act]")) { const fn = ACT[el.dataset.act]; if (fn) fn(el, el.dataset.arg, ev); if (RUNNING) liveTick(); return; }
  const k = el.dataset.chg; if (!k) return;
  if (k === "scrT") { UI.scrT = el.value; UI.scrC = null; renderPage(true); sfx("tick"); }
  else if (k === "scrC") { UI.scrC = el.value; renderPage(true); sfx("tick"); }
  else if (k === "font") { PREFS.font = el.value; savePrefs(); applyPrefs(); sfx("tick"); }
  else if (k === "vol") { PREFS.vol = +el.value; savePrefs(); applyPrefs(); sfx("tick"); }
});
document.addEventListener("input", ev => {
  const el = ev.target;
  if (el.dataset.chg === "vol") { PREFS.vol = +el.value; setVolume(PREFS.vol); }
  if (el.dataset.filter) {
    const q = el.value.trim().toLowerCase(), tbl = document.querySelector(el.dataset.filter);
    if (tbl) tbl.querySelectorAll("tr[data-s]").forEach(r => { r.style.display = !q || r.dataset.s.includes(q) ? "" : "none"; });
  }
});
document.addEventListener("keydown", ev => {
  if (ev.key === "Escape") { if (!$("modal").hidden) closeModal(); }
  if (ev.key === "Enter" && ev.target && ev.target.id === "brandIn") { ev.preventDefault(); ACT["brand-save"](); }
  if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === "s") { ev.preventDefault(); if (RUNNING && ghLinked()) ACT.ghsave(); }
});

/* leaving, even briefly: pause and come back to the start menu */
document.addEventListener("visibilitychange", () => { if (document.hidden) leave("hidden"); });
window.addEventListener("pagehide", () => leave("pagehide"));
window.addEventListener("pageshow", e => { if (e.persisted) { LEFT = false; showMenu(); } });

/* ---------- boot ---------- */
(function boot() {
  applyPrefs();
  syncLabel = syncLabelGuest;
  const local = loadLocal();
  if (local && local.state) { try { S = normalise(local.state); } catch (e) { S = null; } }
  GH.dirty = !(localMeta().pushed);
  showMenu();
  setInterval(loop, 100);
  setInterval(() => { if (RUNNING) liveTick(); }, 250);
  if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
})();
