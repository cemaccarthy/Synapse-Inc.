/* ==========================================================================
   SYNAPSE INC. — lab ambience
   A quiet bed of real laboratory sounds that grows with your company:
   ventilation and the fume hood, a lab fridge's compressor cycling on and off,
   keyboards, glassware, pipettes, centrifuge runs, liquid-handling robots,
   server fans, plant pumps, an MRI scanner down the corridor, footsteps and
   doors. Each sound comes from a facility you own, so a garage lab sounds
   like a garage lab and a global campus sounds like one.

   It only plays while the game is running: never on the start menu, never in
   the background. It has its own level (Settings → Sound).
   ========================================================================== */
"use strict";

const AMB = { live: false, bus: null, room: null, layers: null, timer: null, next: {}, fridge: { on: false, at: 0 }, stopT: null };
let AMB_WHITE = null, AMB_BROWN = null;

/* how much of each kind of facility you run */
function ambPresence() {
  const n = (...ids) => ids.reduce((a, id) => a + (S && S.b[id] && !S.off[id] ? S.b[id] : 0), 0);
  const total = S ? Object.values(S.b).reduce((a, v) => a + v, 0) : 0;
  return {
    total,
    people: n("chemist", "tech", "postdoc", "grantwriter", "angel", "vc", "publicgrant", "licensing"),
    bench: n("chemist", "tech", "postdoc", "bench"),
    robots: n("hts", "assembler", "flow"),
    spin: n("synth", "hts", "bioreactor", "procline", "bench"),
    servers: n("cluster", "aidisc", "quantum", "cryoem"),
    plant: n("synth", "procline", "gmp", "contmfg", "megaplant", "bioreactor", "foundry"),
    power: n("diesel", "turbine", "geo", "smr", "fusion"),
    clinic: n("clinic", "academic", "sitenet", "phenotype"),
    scanner: n("scanner", "atlas", "bciarray"),
    tier: S ? S.tier : 1
  };
}
const ambLog = v => Math.log10(1 + v);

function ambBuffers() {
  if (AMB_WHITE) return;
  const sr = AC.sampleRate, len = sr * 4;
  AMB_WHITE = AC.createBuffer(1, len, sr);
  const w = AMB_WHITE.getChannelData(0); for (let i = 0; i < len; i++) w[i] = Math.random() * 2 - 1;
  /* brown noise (rumble) with its ends matched so the loop has no click */
  AMB_BROWN = AC.createBuffer(1, len, sr);
  const b = AMB_BROWN.getChannelData(0); let v = 0, peak = 0;
  for (let i = 0; i < len; i++) { v = (v + (Math.random() * 2 - 1) * .02) * .998; b[i] = v; }
  const drift = b[len - 1] - b[0];
  for (let i = 0; i < len; i++) { b[i] -= drift * i / len; peak = Math.max(peak, Math.abs(b[i])); }
  for (let i = 0; i < len; i++) b[i] /= peak || 1;
}
/* a looping noise layer through a filter */
function ambNoise(buf, type, freq, q, pan) {
  const s = AC.createBufferSource(); s.buffer = buf; s.loop = true;
  const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = AC.createGain(); g.gain.value = 0;
  s.connect(f); f.connect(g);
  let last = g;
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); last = p; }
  last.connect(AMB.bus);
  s.start(0, Math.random() * 3.5);
  return { g, f, srcs: [s] };
}
/* a mains-hum motor: a fundamental and a few harmonics, low-passed */
function ambHum(f0, harm, cut, pan) {
  const g = AC.createGain(); g.gain.value = 0;
  const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = cut; lp.Q.value = .7;
  const srcs = [];
  harm.forEach(([r, a]) => { const o = AC.createOscillator(), og = AC.createGain(); o.frequency.value = f0 * r; og.gain.value = a; o.connect(og); og.connect(lp); o.start(); srcs.push(o); });
  lp.connect(g);
  let last = g;
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; g.connect(p); last = p; }
  last.connect(AMB.bus);
  return { g, srcs };
}
/* a pump: a low tone whose level pulses with each stroke */
function ambPump(f0, rate, pan) {
  const h = ambHum(f0, [[1, 1], [2, .5], [3, .2]], 260, pan);
  const lfo = AC.createOscillator(), lg = AC.createGain(), am = AC.createGain();
  lfo.frequency.value = rate; lg.gain.value = .5; am.gain.value = .5;
  /* re-route through an AM stage */
  h.g.disconnect(); const out = AC.createGain(); out.gain.value = 0;
  h.g.gain.value = 1; h.g.connect(am); am.connect(out); lfo.connect(lg); lg.connect(am.gain); lfo.start();
  let last = out;
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; out.connect(p); last = p; }
  last.connect(AMB.bus);
  return { g: out, srcs: h.srcs.concat([lfo]) };
}

function ambBuild() {
  ambBuffers();
  AMB.bus = AC.createGain(); AMB.bus.gain.value = 0; AMB.bus.connect(master);
  AMB.room = AC.createConvolver(); AMB.room.buffer = room ? room.buffer : null;
  const wet = AC.createGain(); wet.gain.value = .35; AMB.room.connect(wet); wet.connect(AMB.bus);
  AMB.layers = {
    hvac:   ambNoise(AMB_BROWN, "lowpass", 220, .5, 0),          /* ventilation rumble */
    air:    ambNoise(AMB_WHITE, "bandpass", 700, .45, -.15),     /* air through ceiling vents */
    hood:   ambNoise(AMB_WHITE, "bandpass", 1300, .6, .45),      /* the fume hood's draw */
    fridge: ambHum(59.7, [[1, 1], [2, .7], [3, .45], [4, .2], [6, .1]], 520, -.35), /* lab fridge compressor */
    fans:   ambNoise(AMB_WHITE, "bandpass", 2600, .35, .3),      /* server racks */
    whine:  ambHum(7840, [[1, 1]], 12000, .3),                   /* fan whine */
    pump:   ambPump(48, 1.15, -.25),                             /* plant pumps */
    gen:    ambHum(30, [[1, 1], [2, .8], [3, .5], [5, .2]], 300, .5)   /* generators, far off */
  };
  AMB.fridge = { on: Math.random() < .5, at: AC.currentTime + 4 + Math.random() * 20 };
}
function ambTarget(p) {
  /* levels measured offline: the whole bed sits around -45 dB, well under the game's own sounds */
  return {
    hvac: .022 + .01 * Math.min(1, ambLog(p.total) / 2.5),
    air: .022 + .01 * Math.min(1, ambLog(p.total) / 2.5),
    hood: p.tier >= 1 ? .032 : 0,
    fridge: AMB.fridge.on ? .005 : 0,
    fans: p.servers ? .01 + .01 * Math.min(1, ambLog(p.servers) / 2) : 0,
    whine: p.servers ? .001 : 0,
    pump: p.plant ? .006 + .006 * Math.min(1, ambLog(p.plant) / 2) : 0,
    gen: p.power ? .006 + .006 * Math.min(1, ambLog(p.power) / 2) : 0
  };
}

/* ---------- one-off sounds ---------- */
function ambPlay(fn, boost) {
  if (!AMB.live) return;
  ROUTE_BUS = AMB.bus; ROUTE_ROOM = AMB.room; BOOST = boost || 1;
  try { fn(); } catch (e) {} finally { ROUTE_BUS = null; ROUTE_ROOM = null; BOOST = 1; }
}
const AMB_EVENTS = {
  /* someone typing at a keyboard across the room */
  typing: { boost: 6, when: p => p.people > 0 || p.tier >= 1, every: [9, 26], play() {
    const pan = arnd(-.7, .7), n = Math.floor(arnd(8, 34)); let t = 0;
    for (let i = 0; i < n; i++) {
      const space = Math.random() < .14;
      hiss({ when: t, dur: .012, freq: space ? arnd(1400, 1800) : arnd(2800, 4600), q: 1.6, gain: space ? .012 : .009, pan, send: .45 });
      body(space ? arnd(380, 460) : arnd(1700, 2500), WOOD, { when: t, gain: space ? .01 : .006, decay: .03, pan, send: .4 });
      t += Math.random() < .08 ? arnd(.35, .9) : arnd(.07, .19);
    }
  } },
  /* glassware set down or touching in a rack */
  glass: { boost: 4, when: p => p.bench > 0, every: [14, 40], play() {
    const pan = arnd(-.8, .8), n = Math.random() < .4 ? 2 : 1;
    for (let i = 0; i < n; i++) body(arnd(1600, 3400), GLASS, { when: i * arnd(.08, .2), gain: .009, decay: arnd(.3, .6), pan, send: .7 });
  } },
  /* micropipette plunger clicks and tip ejects */
  pipette: { boost: 6, when: p => p.bench > 0, every: [16, 45], play() {
    const pan = arnd(-.6, .6), n = Math.floor(arnd(2, 6)); let t = 0;
    for (let i = 0; i < n; i++) {
      hiss({ when: t, dur: .01, freq: arnd(3600, 4200), q: 3, gain: .012, pan, send: .35 });
      body(arnd(2400, 2800), STEEL, { when: t, gain: .004, decay: .04, pan, send: .3 });
      t += arnd(.6, 1.6);
    }
    hiss({ when: t, dur: .02, freq: 2400, q: 2, gain: .01, pan, send: .4 });  /* tip eject */
  } },
  /* a vortex mixer buzzing a tube */
  vortex: { boost: 5.5, when: p => p.bench > 2, every: [40, 110], play() {
    const pan = arnd(-.6, .6), d = arnd(1.2, 2.6);
    sweep({ dur: d, from: 47, to: 49, type: "sawtooth", gain: .006, pan, send: .3, attack: .05 });
    hiss({ dur: d, type: "bandpass", freq: 1800, q: 3, gain: .006, pan, attack: .05, send: .3 });
  } },
  /* a benchtop centrifuge: lid, spin up, run, spin down, done beeps */
  centrifuge: { boost: 3, when: p => p.spin > 0, every: [55, 150], play() {
    const pan = arnd(-.5, .5), run = arnd(6, 14);
    body(170, KNOCK, { gain: .02, decay: .1, pan, send: .4 });
    sweep({ when: .1, dur: 5, from: 60, to: arnd(380, 460), type: "sawtooth", gain: .0022, pan, send: .3, attack: 2.5 });
    sweep({ when: 5, dur: run, from: 420, to: 425, type: "triangle", gain: .0016, pan, send: .3, attack: 1 });
    sweep({ when: 5 + run, dur: 7, from: 420, to: 50, type: "sawtooth", gain: .002, pan, send: .3, attack: .5 });
    hiss({ when: .1, dur: 12 + run, type: "bandpass", freq: 900, q: .8, gain: .004, attack: 3, pan, send: .3 });
    for (let i = 0; i < 3; i++) sweep({ when: 12.5 + run + i * .32, dur: .14, from: 2900, to: 2900, type: "sine", gain: .004, pan, send: .4, attack: .005 });
  } },
  /* a liquid-handling robot moving its gantry */
  robot: { boost: 28, when: p => p.robots > 0, every: [18, 50], play() {
    const pan = arnd(-.6, .6), n = Math.floor(arnd(3, 7)); let t = 0;
    for (let i = 0; i < n; i++) {
      const f = arnd(380, 640), d = arnd(.18, .5);
      sweep({ when: t, dur: d, from: f, to: f * arnd(1.05, 1.25), type: "square", gain: .0018, pan, send: .3, attack: .03 });
      hiss({ when: t + d, dur: .012, freq: 3000, q: 3, gain: .006, pan, send: .3 });
      t += d + arnd(.15, .6);
    }
  } },
  /* an MRI scanner down the corridor */
  mri: { boost: 10, when: p => p.scanner > 0, every: [60, 160], play() {
    const pan = arnd(-.4, .4), rate = arnd(.09, .16), n = Math.floor(arnd(30, 70));
    for (let i = 0; i < n; i++) body(arnd(980, 1020), KNOCK, { when: i * rate, gain: .004, decay: .04, pan, send: .8 });
  } },
  /* footsteps passing through */
  steps: { boost: 5, when: p => p.total >= 8, every: [30, 90], play() {
    const n = Math.floor(arnd(6, 12)), dir = Math.random() < .5 ? 1 : -1, gap = arnd(.48, .6);
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), pan = dir * (-.85 + 1.7 * k), lvl = .5 + .5 * Math.sin(Math.PI * k);
      hiss({ when: i * gap, dur: .07, type: "lowpass", freq: 260, q: .8, gain: .03 * lvl, pan, send: .5 });
      hiss({ when: i * gap + .03, dur: .03, freq: 2200, q: 1, gain: .004 * lvl, pan, send: .5 });
    }
  } },
  /* a door closing somewhere else in the building */
  door: { boost: 1.6, when: p => p.total >= 15, every: [70, 200], play() {
    const pan = arnd(-.9, .9);
    hiss({ dur: .3, type: "lowpass", freq: 500, to: 200, q: .7, gain: .006, pan, send: .7, attack: .1 });
    body(arnd(75, 95), KNOCK, { when: .3, gain: .05, decay: .2, pan, send: .8 });
    hiss({ when: .34, dur: .015, freq: 2600, q: 3, gain: .008, pan, send: .6 });
  } },
  /* a desk phone in a distant office */
  phone: { boost: 18, when: p => p.tier >= 3 && p.people > 4, every: [120, 300], play() {
    const pan = arnd(-.9, .9), rings = Math.floor(arnd(1, 3));
    for (let r = 0; r < rings; r++) for (let i = 0; i < 2; i++) {
      const w = r * 3 + i * .5;
      sweep({ when: w, dur: .4, from: 440, to: 440, type: "sine", gain: .0016, pan, send: .8, attack: .01 });
      sweep({ when: w, dur: .4, from: 480, to: 480, type: "sine", gain: .0016, pan, send: .8, attack: .01 });
    }
  } },
  /* a cardboard box of supplies set down, paper shuffled */
  paperwork: { boost: 6, when: p => p.people > 0, every: [35, 100], play() {
    const pan = arnd(-.7, .7);
    paper(0, arnd(.2, .5), Math.floor(arnd(8, 18)), { gain: .012, pan, lo: 1800, hi: 4800 });
  } },
  /* a timer chiming on a bench */
  timer: { boost: 40, when: p => p.bench > 1, every: [80, 220], play() {
    const pan = arnd(-.7, .7);
    for (let i = 0; i < 4; i++) sweep({ when: i * .22, dur: .1, from: 3500, to: 3500, type: "square", gain: .0012, pan, send: .5, attack: .005 });
  } }
};

/* ---------- start / stop ---------- */
function ambWanted() { return !!(AC && AUDIO.on && PREFS.ambience && RUNNING && S && !document.hidden); }
function ambStart() {
  if (AMB.live) return;
  if (AMB.stopT) { clearTimeout(AMB.stopT); AMB.stopT = null; ambTeardown(); }
  try { ambBuild(); } catch (e) { return; }
  AMB.live = true; AMB.next = {};
  const now = AC.currentTime;
  for (const k in AMB_EVENTS) { const e = AMB_EVENTS[k]; AMB.next[k] = now + arnd(e.every[0] * .3, e.every[1]); }
  AMB.bus.gain.setValueAtTime(0, now);
  AMB.bus.gain.linearRampToValueAtTime(PREFS.ambVol, now + 2.5);
  ambUpdate(true);
  AMB.timer = setInterval(ambUpdate, 500);
}
function ambTeardown() {
  if (!AMB.layers) return;
  for (const k in AMB.layers) for (const s of AMB.layers[k].srcs) { try { s.stop(); } catch (e) {} }
  try { AMB.bus.disconnect(); } catch (e) {}
  AMB.layers = null; AMB.bus = null; AMB.room = null;
}
function ambStop() {
  if (!AMB.live) return;
  AMB.live = false;
  clearInterval(AMB.timer); AMB.timer = null;
  const now = AC.currentTime;
  try { AMB.bus.gain.cancelScheduledValues(now); AMB.bus.gain.setValueAtTime(AMB.bus.gain.value, now); AMB.bus.gain.linearRampToValueAtTime(0, now + .5); } catch (e) {}
  AMB.stopT = setTimeout(() => { AMB.stopT = null; ambTeardown(); }, 700);
}
/* call whenever the game starts, stops, or a setting changes */
function ambSync() { if (ambWanted()) ambStart(); else ambStop(); }
function ambLevel() { if (AMB.live) AMB.bus.gain.setTargetAtTime(PREFS.ambVol, AC.currentTime, .15); }
function ambUpdate(first) {
  if (!AMB.live) return;
  if (!ambWanted()) { ambStop(); return; }
  const now = AC.currentTime, p = ambPresence();
  /* the fridge compressor cycles on and off, with a relay click */
  if (now >= AMB.fridge.at) {
    AMB.fridge.on = !AMB.fridge.on;
    AMB.fridge.at = now + (AMB.fridge.on ? arnd(35, 80) : arnd(25, 70));
    if (!first) ambPlay(() => { body(140, KNOCK, { gain: .012, decay: .06, pan: -.35, send: .4 }); hiss({ dur: .01, freq: 3000, q: 3, gain: .006, pan: -.35 }); });
  }
  const t = ambTarget(p);
  for (const k in AMB.layers) AMB.layers[k].g.gain.setTargetAtTime(t[k] || 0, now, k === "fridge" ? .6 : 1.5);
  /* one-off sounds, more often in a bigger, busier company */
  const busy = 1 + .35 * ambLog(p.total);
  for (const k in AMB_EVENTS) {
    if (now < AMB.next[k]) continue;
    const e = AMB_EVENTS[k];
    AMB.next[k] = now + arnd(e.every[0], e.every[1]) / busy;
    if (e.when(p)) ambPlay(() => e.play(), e.boost);
  }
}
