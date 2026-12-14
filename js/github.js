/* ==========================================================================
   SYNAPSE INC. — GitHub save
   Like mdnotes, the game's data lives in a GitHub repository you link: one
   JSON file (synapse-inc/save.json by default) committed with the Contents
   API. A working copy is kept on the device so the game opens instantly and
   survives a lost connection; whichever copy is newer wins when you return.
   The access key is stored only on this device.
   ========================================================================== */
"use strict";

const GH_CFG_KEY = "synapse.github", LOCAL_SAVE = "synapse.save", LOCAL_META = "synapse.savemeta";
const GH = { cfg: loadGhCfg(), sha: null, syncing: false, lastSync: 0, error: "", online: true, dirty: false, remoteSavedAt: 0 };

function loadGhCfg() {
  try { return Object.assign({ token: "", owner: "", repo: "", branch: "", path: "synapse-inc/save.json", every: 120 }, JSON.parse(localStorage.getItem(GH_CFG_KEY) || "{}")); }
  catch (e) { return { token: "", owner: "", repo: "", branch: "", path: "synapse-inc/save.json", every: 120 }; }
}
function saveGhCfg() { try { localStorage.setItem(GH_CFG_KEY, JSON.stringify(GH.cfg)); } catch (e) {} }
const ghLinked = () => !!(GH.cfg.token && GH.cfg.owner && GH.cfg.repo);
const ghRepoPath = () => `/repos/${encodeURIComponent(GH.cfg.owner)}/${encodeURIComponent(GH.cfg.repo)}`;
const ghFilePath = () => String(GH.cfg.path || "synapse-inc/save.json").replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");

class GhError extends Error { constructor(m, status, net) { super(m); this.status = status; this.net = net; } }
async function ghApi(method, path, body, opts) {
  let r;
  try {
    r = await fetch("https://api.github.com" + path, Object.assign({
      method, cache: "no-store",
      headers: { "Accept": "application/vnd.github+json", "Authorization": "Bearer " + GH.cfg.token, "X-GitHub-Api-Version": "2022-11-28",
        ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined
    }, opts || {}));
  } catch (e) { throw new GhError("You're offline", 0, true); }
  if (!r.ok) {
    let msg = ""; try { msg = (await r.json()).message || ""; } catch (_) {}
    if (r.status === 401) msg = "GitHub rejected the access key (it may have expired)";
    else if (r.status === 403 && /not accessible|permission/i.test(msg)) msg = "The access key can't change this repository: give it Contents: Read and write";
    throw new GhError(msg || ("GitHub error " + r.status), r.status, false);
  }
  return r.status === 204 ? null : r.json();
}
/* UTF-8 safe base64 */
function toB64(str) { const u8 = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function fromB64(b) { const bin = atob(String(b).replace(/\s/g, "")); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); }

/* check a repository and key; fills in the default branch */
async function ghTest() {
  const info = await ghApi("GET", ghRepoPath());
  if (!GH.cfg.branch) GH.cfg.branch = info.default_branch || "main";
  if (info.permissions && info.permissions.push === false) throw new GhError("This key can read the repository but not write to it", 403, false);
  return info;
}
/* the save file in the repository, or null if there isn't one yet */
async function ghLoad() {
  try {
    const q = GH.cfg.branch ? "?ref=" + encodeURIComponent(GH.cfg.branch) : "";
    const f = await ghApi("GET", `${ghRepoPath()}/contents/${ghFilePath()}${q}`);
    GH.sha = f.sha;
    let text = f.content ? fromB64(f.content) : "";
    if (!text && f.git_url) { const b = await ghApi("GET", `${ghRepoPath()}/git/blobs/${f.sha}`); text = fromB64(b.content); }
    const data = JSON.parse(text);
    GH.remoteSavedAt = data.savedAt || 0;
    return data;
  } catch (e) {
    if (e.status === 404 || (e.status === 409 && /empty/i.test(e.message))) { GH.sha = null; return null; }
    throw e;
  }
}
function saveEnvelope() {
  /* the notebook is trimmed so a save fits in the request a browser allows while the page is closing */
  return { app: "synapse-inc", format: 1, savedAt: Date.now(), device: deviceName(), summary: saveSummary(), state: Object.assign({}, S, { log: S.log.slice(0, 60) }) };
}
function saveSummary() {
  if (!S) return "";
  return `Tier ${S.tier} · ${TIERS[S.tier - 1].name} · ${marketed().length} marketed · ${fmtN(S.outcomesTotal)} lifetime outcomes · ${S.shifts} shifts`;
}
function deviceName() {
  const ua = navigator.userAgent;
  return /iPad/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ? "iPad" : /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "Browser";
}
/* the on-device working copy */
function saveLocal() {
  if (!S) return;
  try { const env = saveEnvelope(); localStorage.setItem(LOCAL_SAVE, JSON.stringify(env)); localStorage.setItem(LOCAL_META, JSON.stringify({ savedAt: env.savedAt, pushed: !GH.dirty })); } catch (e) {}
}
function loadLocal() { try { return JSON.parse(localStorage.getItem(LOCAL_SAVE) || "null"); } catch (e) { return null; } }
function localMeta() { try { return JSON.parse(localStorage.getItem(LOCAL_META) || "{}"); } catch (e) { return {}; } }

/* commit the save to GitHub. keepalive: used when the app is being left */
async function ghSave(reason, keepalive) {
  if (!ghLinked() || !S) return false;
  if (GH.syncing && !keepalive) { GH.again = true; return false; }
  GH.syncing = true; updateSyncChip();
  const env = saveEnvelope();
  const text = JSON.stringify(env);
  try { localStorage.setItem(LOCAL_SAVE, text); } catch (e) {}
  const body = { message: `Synapse Inc. save: ${reason || "autosave"} (Tier ${S.tier}, ${gameDate(S.day)})`, content: toB64(text) };
  if (GH.cfg.branch) body.branch = GH.cfg.branch;
  if (GH.sha) body.sha = GH.sha;
  const ka = keepalive && text.length < 45000 ? { keepalive: true } : undefined;
  try {
    let r;
    try { r = await ghApi("PUT", `${ghRepoPath()}/contents/${ghFilePath()}`, body, ka); }
    catch (e) {
      /* the file changed elsewhere (another device): this device is the one being played, so it wins */
      if (e.status === 409 || e.status === 422) {
        try { await ghLoad(); } catch (_) {}
        if (GH.sha) body.sha = GH.sha; else delete body.sha;
        r = await ghApi("PUT", `${ghRepoPath()}/contents/${ghFilePath()}`, body, ka);
      } else throw e;
    }
    GH.sha = r && r.content ? r.content.sha : GH.sha;
    GH.lastSync = Date.now(); GH.error = ""; GH.online = true; GH.dirty = false; GH.remoteSavedAt = env.savedAt;
    try { localStorage.setItem(LOCAL_META, JSON.stringify({ savedAt: env.savedAt, pushed: true })); } catch (e) {}
    return true;
  } catch (e) {
    GH.online = !e.net; GH.error = e.net ? "" : e.message; GH.dirty = true;
    try { localStorage.setItem(LOCAL_META, JSON.stringify({ savedAt: env.savedAt, pushed: false })); } catch (_) {}
    return false;
  } finally {
    GH.syncing = false; updateSyncChip();
    if (GH.again && !keepalive) { GH.again = false; setTimeout(() => ghSave("autosave"), 1500); }
  }
}
function syncLabel() {
  if (!ghLinked()) return { t: "not linked", c: "error" };
  if (GH.syncing) return { t: "saving…", c: "busy" };
  if (GH.error) return { t: "GitHub error", c: "error" };
  if (!GH.online) return { t: "offline · saved on device", c: "warn" };
  if (GH.dirty) return { t: "unsaved changes", c: "warn" };
  return { t: GH.lastSync ? "saved " + new Date(GH.lastSync).toTimeString().slice(0, 5) : "linked", c: "ok" };
}
let updateSyncChip = () => {};
