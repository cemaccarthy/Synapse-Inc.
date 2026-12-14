/* ==========================================================================
   SYNAPSE INC. — background music
   Plays the audio files in the repository's music/ folder. Just upload mp3s
   there on GitHub: the game finds them by itself (through GitHub's public
   API, cached for a few hours), or from music/tracks.json if that exists.

   Shuffle without repeats: the tracks are dealt in a random order, and every
   one plays before any plays again. The order carries over between visits,
   and each new round is shuffled afresh (never starting with the track that
   just played).

   Volume goes through Web Audio, because iPhone and iPad ignore the volume
   of an <audio> element. Music plays only while the game is running.
   ========================================================================== */
"use strict";

const MUSIC_DIR = "music/";
const MUSIC_EXT = /\.(mp3|m4a|aac|ogg|oga|wav|flac)$/i;
const MUSIC_CACHE = "synapse.music.list", MUSIC_BAG = "synapse.music.bag";
const MUSIC_MAX_GAIN = .5;   /* the slider's top end: music never gets loud */
const MUSIC = { list: null, loading: null, el: null, src: null, gain: null, cur: null, live: false, unlocked: false, errors: 0, status: "", fadeT: null };

/* which repository this copy of the game is served from */
function musicRepo() {
  const h = location.hostname;
  if (h.endsWith(".github.io")) {
    const repo = decodeURIComponent(location.pathname.split("/")[1] || "");
    if (repo) return h.split(".")[0] + "/" + repo;
  }
  return "cemaccarthy/Synapse-Inc.";
}
async function musicLoadList(force) {
  if (MUSIC.loading) return MUSIC.loading;
  MUSIC.loading = (async () => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(MUSIC_CACHE) || "null"); } catch (e) {}
    if (!force && cached && Date.now() - cached.t < 3 * 3600e3) return cached.files;
    let files = null;
    try {
      const r = await fetch(`https://api.github.com/repos/${musicRepo()}/contents/${MUSIC_DIR.slice(0, -1)}`, { headers: { Accept: "application/vnd.github+json" }, cache: "no-store" });
      if (r.ok) files = (await r.json()).filter(f => f.type === "file" && MUSIC_EXT.test(f.name)).map(f => f.name);
      else if (r.status === 404) files = [];
    } catch (e) {}
    if (files === null) {   /* GitHub unreachable or rate-limited: fall back to an optional list */
      try {
        const r = await fetch(MUSIC_DIR + "tracks.json", { cache: "no-store" });
        if (r.ok) { const j = await r.json(); files = (Array.isArray(j) ? j : j.tracks || []).filter(n => MUSIC_EXT.test(n)); }
      } catch (e) {}
    }
    if (files === null) return cached ? cached.files : [];
    files.sort();
    try { localStorage.setItem(MUSIC_CACHE, JSON.stringify({ t: Date.now(), files })); } catch (e) {}
    return files;
  })();
  let repo = [];
  try { repo = await MUSIC.loading; } finally { MUSIC.loading = null; }
  /* plus any tracks added from this device */
  const dev = await devAll().catch(() => []), local = dev.map(t => "local:" + t.id);
  MUSIC.repoCount = repo.length; MUSIC.localCount = local.length; MUSIC.localBytes = dev.reduce((n, t) => n + (t.size || 0), 0);
  MUSIC.list = repo.concat(local);
  return MUSIC.list;
}

/* ---------- music kept on this device ----------
   Tracks picked from the device (on iPad: from the Files app) are stored in this browser's own storage
   (IndexedDB) and never uploaded anywhere. On iPhone and iPad a home-screen app has its own storage,
   separate from Safari, so add them from inside the app you play in. */
let DEV_DB = null;
function devDB() {
  if (DEV_DB) return DEV_DB;
  DEV_DB = new Promise((res, rej) => {
    const r = indexedDB.open("synapse-music", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("tracks", { keyPath: "id" });
    r.onsuccess = () => res(r.result); r.onerror = () => { DEV_DB = null; rej(r.error); };
  });
  return DEV_DB;
}
function devTx(mode, fn) {
  return devDB().then(db => new Promise((res, rej) => {
    const tx = db.transaction("tracks", mode), st = tx.objectStore("tracks"); let out;
    const q = fn(st); if (q) q.onsuccess = () => { out = q.result; };
    tx.oncomplete = () => res(out); tx.onerror = tx.onabort = () => rej(tx.error);
  }));
}
/* metadata only (no audio), for counting */
function devAll() {
  return devDB().then(db => new Promise((res, rej) => {
    const out = [], q = db.transaction("tracks").objectStore("tracks").openCursor();
    q.onsuccess = () => { const c = q.result; if (!c) return res(out); out.push({ id: c.value.id, size: c.value.size, name: c.value.name }); c.continue(); };
    q.onerror = () => rej(q.error);
  }));
}
const devGet = id => devTx("readonly", st => st.get(id));
async function devAdd(files) {
  const list = [...files].filter(f => /^audio\//.test(f.type) || MUSIC_EXT.test(f.name));
  const have = await devAll().catch(() => []);
  const seen = new Set(have.map(t => t.name + "|" + t.size));   /* adding the same files twice keeps one copy */
  let added = 0, i = 0;
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  for (const f of list) {
    i++; MUSIC.status = `Adding tracks… ${i} of ${list.length}`;
    if (seen.has(f.name + "|" + f.size)) continue;
    seen.add(f.name + "|" + f.size);
    try {
      /* stored as raw bytes, which every version of Safari keeps reliably */
      const buf = await f.arrayBuffer();
      await devTx("readwrite", st => st.put({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: f.name, type: f.type || "audio/mpeg", size: f.size, added: Date.now(), data: buf }));
      added++;
    } catch (e) { MUSIC.status = "This device ran out of space for music."; break; }
  }
  if (MUSIC.status.startsWith("Adding")) MUSIC.status = "";
  await musicLoadList();
  return { added, skipped: files.length - list.length };
}
async function devClear() { await devTx("readwrite", st => st.clear()); if (MUSIC.cur && MUSIC.cur.startsWith("local:")) { MUSIC.cur = null; if (MUSIC.el) MUSIC.el.pause(); } await musicLoadList(); if (MUSIC.live && !MUSIC.cur) musicPlayNext(); }
function devLabel() {
  if (MUSIC.list === null) return "…";
  const n = MUSIC.localCount || 0;
  return n ? `${n} track${n === 1 ? "" : "s"} · ${(MUSIC.localBytes / 1048576).toFixed(MUSIC.localBytes < 1e7 ? 1 : 0)} MB` : "None yet";
}

/* ---------- shuffle without repeats ---------- */
function loadBag() { try { return JSON.parse(localStorage.getItem(MUSIC_BAG) || "null") || { left: [], last: null }; } catch (e) { return { left: [], last: null }; } }
function saveBag(b) { try { localStorage.setItem(MUSIC_BAG, JSON.stringify(b)); } catch (e) {} }
function nextTrack() {
  const list = MUSIC.list || []; if (!list.length) return null;
  const bag = loadBag(), have = new Set(list);
  bag.left = bag.left.filter(n => have.has(n));
  if (!bag.left.length) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    if (a.length > 1 && a[0] === bag.last) a.push(a.shift());
    bag.left = a;
  }
  const t = bag.left.shift(); bag.last = t; saveBag(bag);
  return t;
}

/* ---------- playback ---------- */
function musicVol() { return Math.max(0, Math.min(1, PREFS.musicVol)) * MUSIC_MAX_GAIN; }
function musicEl() {
  if (MUSIC.el) return MUSIC.el;
  const el = MUSIC.el = new Audio();
  el.preload = "auto"; el.setAttribute("playsinline", ""); el.setAttribute("webkit-playsinline", "");
  el.addEventListener("ended", () => { MUSIC.cur = null; if (MUSIC.live) musicPlayNext(); });
  el.addEventListener("playing", () => { MUSIC.errors = 0; MUSIC.status = ""; });
  el.addEventListener("error", () => {
    if (!MUSIC.cur) return;            /* the silent unlock clip, not a track */
    MUSIC.errors++; MUSIC.cur = null;
    if (MUSIC.errors >= Math.min(5, (MUSIC.list || []).length)) { MUSIC.status = "Couldn't play the music files."; return; }
    if (MUSIC.live) setTimeout(musicPlayNext, 400);
  });
  return el;
}
/* route the <audio> element through Web Audio, so the volume works on iPhone and iPad */
function musicRoute() {
  if (MUSIC.src || !AC) return;
  try {
    MUSIC.src = AC.createMediaElementSource(musicEl());
    MUSIC.gain = AC.createGain(); MUSIC.gain.gain.value = 0;
    MUSIC.src.connect(MUSIC.gain); MUSIC.gain.connect(AC.destination);
  } catch (e) { MUSIC.src = null; }
}
/* iOS only lets a page start audio from a tap; play a moment of silence on the first tap so later tracks can start by themselves */
let SILENT_URL = null;
function silentUrl() {
  if (SILENT_URL) return SILENT_URL;
  const n = 800, b = new ArrayBuffer(44 + n), v = new DataView(b), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + n, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, "data"); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return (SILENT_URL = URL.createObjectURL(new Blob([b], { type: "audio/wav" })));
}
function musicUnlock() {
  if (MUSIC.unlocked || MUSIC.cur) return;
  const el = musicEl();
  el.src = silentUrl();
  const p = el.play();
  if (p && p.then) p.then(() => { if (!MUSIC.cur) el.pause(); MUSIC.unlocked = true; }).catch(() => {});
}
document.addEventListener("pointerdown", () => { if (AC) musicUnlock(); }, true);

function musicFade(to, secs) {
  if (!MUSIC.gain) return;
  const g = MUSIC.gain.gain, now = AC.currentTime;
  g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(to, now + secs);
}
let MUSIC_URL = null;
async function musicPlayNext() {
  const t = nextTrack(); if (!t) return;
  const el = musicEl();
  MUSIC.cur = t;
  let src = MUSIC_DIR + encodeURIComponent(t);
  if (t.startsWith("local:")) {
    const rec = await devGet(t.slice(6)).catch(() => null);
    if (MUSIC.cur !== t) return;                                  /* skipped while loading */
    if (!rec) { MUSIC.cur = null; if (MUSIC.live) setTimeout(musicPlayNext, 50); return; }
    if (MUSIC_URL) URL.revokeObjectURL(MUSIC_URL);
    src = MUSIC_URL = URL.createObjectURL(new Blob([rec.data], { type: rec.type }));
  }
  if (!MUSIC.live) { MUSIC.cur = null; return; }
  el.src = src;
  musicFade(0, .01);
  const p = el.play();
  if (p && p.catch) p.catch(() => { MUSIC.status = "Tap anywhere to start the music."; });
  musicFade(musicVol(), 1.5);
}
function musicWanted() { return !!(AC && PREFS.music && RUNNING && S && !document.hidden); }
async function musicSync() {
  if (musicWanted()) {
    if (MUSIC.live) return;
    MUSIC.live = true;
    if (AC.state === "suspended") AC.resume();
    musicRoute();
    if (!MUSIC.list) await musicLoadList();
    if (!MUSIC.live) return;
    if (!MUSIC.list.length) { MUSIC.status = ""; return; }
    const el = musicEl();
    if (MUSIC.cur && el.src && !el.ended) {          /* carry on with the same track */
      clearTimeout(MUSIC.fadeT);
      musicFade(0, .01);
      const p = el.play(); if (p && p.catch) p.catch(() => {});
      musicFade(musicVol(), 1.2);
    } else musicPlayNext();
  } else if (MUSIC.live) {
    MUSIC.live = false;
    if (!MUSIC.el || !MUSIC.cur) return;
    musicFade(0, .4);
    clearTimeout(MUSIC.fadeT);
    MUSIC.fadeT = setTimeout(() => { if (!MUSIC.live && MUSIC.el) MUSIC.el.pause(); }, 450);
    /* if the page is being hidden right now, a timer may not run: pause straight away */
    if (document.hidden && MUSIC.el) MUSIC.el.pause();
  }
}
function musicLevel() { if (MUSIC.live && MUSIC.cur) musicFade(musicVol(), .15); }
function musicSkip() { if (!MUSIC.live || !(MUSIC.list || []).length) return; MUSIC.cur = null; musicPlayNext(); }
async function musicRefresh() { MUSIC.status = "Checking the music folder…"; await musicLoadList(true); MUSIC.status = ""; if (MUSIC.live && !MUSIC.cur) musicPlayNext(); }
function musicNow() {
  if (!PREFS.music) return "Music is off";
  if (MUSIC.status) return MUSIC.status;
  if (!MUSIC.list) return "Looking for music…";
  if (!MUSIC.list.length) return "No tracks yet";
  /* track names are never shown in the game */
  return MUSIC.cur ? `Playing · ${MUSIC.list.length} track${MUSIC.list.length === 1 ? "" : "s"} in the shuffle` : "Paused";
}
