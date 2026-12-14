/* ==========================================================================
   SYNAPSE INC. — background hum
   The faint hum of a lightbulb overhead: mains hum at 120 Hz and its
   harmonics, a thin ballast buzz, and a very slow drift in level, like an
   old lamp in a quiet lab. Nothing else, so the music has room.

   It only plays while the game is running: never on the start menu, never in
   the background. It has its own switch and level (Settings → Sound).
   ========================================================================== */
"use strict";

const AMB = { live: false, bus: null, nodes: [], stopT: null };

function ambBuild() {
  AMB.bus = AC.createGain(); AMB.bus.gain.value = 0; AMB.bus.connect(master);
  const add = n => (AMB.nodes.push(n), n);
  /* the hum: 120 Hz and harmonics (a mains-powered lamp hums at twice the mains frequency) */
  const hum = AC.createGain(); hum.gain.value = .011;
  const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900; lp.Q.value = .5;
  [[120, 1], [240, .55], [360, .32], [480, .2], [600, .1], [720, .06]].forEach(([f, a]) => {
    const o = add(AC.createOscillator()), g = AC.createGain();
    o.frequency.value = f * (1 + (Math.random() - .5) * .002); g.gain.value = a;
    o.connect(g); g.connect(lp); o.start();
  });
  lp.connect(hum);
  /* the ballast buzz: a thin, rough edge on the hum, so it still comes through on small speakers */
  const bz = add(AC.createOscillator()); bz.type = "sawtooth"; bz.frequency.value = 120;
  const bp = AC.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2400; bp.Q.value = .9;
  const bg = AC.createGain(); bg.gain.value = .0016;
  bz.connect(bp); bp.connect(bg); bg.connect(hum); bz.start();
  /* a very slow drift in level */
  const drift = add(AC.createOscillator()), dg = AC.createGain();
  drift.frequency.value = .07; dg.gain.value = .0022; drift.connect(dg); dg.connect(hum.gain); drift.start();
  let last = hum;
  if (AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = .12; hum.connect(p); last = p; }
  last.connect(AMB.bus);
}

/* ---------- start / stop ---------- */
function ambWanted() { return !!(AC && AUDIO.on && PREFS.ambience && RUNNING && S && !document.hidden); }
function ambTeardown() {
  for (const n of AMB.nodes) { try { n.stop(); } catch (e) {} }
  AMB.nodes = [];
  if (AMB.bus) { try { AMB.bus.disconnect(); } catch (e) {} AMB.bus = null; }
}
function ambStart() {
  if (AMB.live) return;
  if (AMB.stopT) { clearTimeout(AMB.stopT); AMB.stopT = null; ambTeardown(); }
  try { ambBuild(); } catch (e) { ambTeardown(); return; }
  AMB.live = true;
  const now = AC.currentTime;
  AMB.bus.gain.setValueAtTime(0, now);
  AMB.bus.gain.linearRampToValueAtTime(PREFS.ambVol, now + 2.5);
}
function ambStop() {
  if (!AMB.live) return;
  AMB.live = false;
  const now = AC.currentTime;
  try { AMB.bus.gain.cancelScheduledValues(now); AMB.bus.gain.setValueAtTime(AMB.bus.gain.value, now); AMB.bus.gain.linearRampToValueAtTime(0, now + .5); } catch (e) {}
  AMB.stopT = setTimeout(() => { AMB.stopT = null; ambTeardown(); }, 700);
}
/* call whenever the game starts, stops, or a setting changes (also starts or stops the music) */
function ambSync() {
  if (ambWanted()) ambStart(); else ambStop();
  if (typeof musicSync === "function") musicSync();
}
function ambLevel() { if (AMB.live) AMB.bus.gain.setTargetAtTime(PREFS.ambVol, AC.currentTime, .15); }
