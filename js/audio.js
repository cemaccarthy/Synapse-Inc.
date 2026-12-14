/* ==========================================================================
   SYNAPSE INC. — sound
   Every sound is modelled on a real object in a lab or office, not a synth
   beep: resonant bodies (glass, steel, wood, ceramic) are built from their own
   inharmonic partials; paper, liquids and motors from shaped noise; and
   everything plays in a small, damped room. Built on the mdnotes sound engine.

   Mixing: on iPhone / iPad (Safari 16.4+) the audio session is set to
   "ambient", so a video or music that is already playing keeps playing and
   the game's sounds come through on top of it.
   ========================================================================== */
"use strict";

const AUDIO = { on: true, mix: true, vol: 0.8, clicks: true };
let AC = null, master = null, room = null, noiseBuf = null;

function setAudioSession() {
  try {
    const want = AUDIO.mix ? "ambient" : "playback";
    if (navigator.audioSession && navigator.audioSession.type !== want) navigator.audioSession.type = want;
  } catch (_) {}
}
function ensureAudio() {
  setAudioSession();
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    AC = new Ctx();
    const comp = AC.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = .003; comp.release.value = .2;
    comp.connect(AC.destination);
    master = AC.createGain(); master.gain.value = AUDIO.vol; master.connect(comp);
    /* a small, damped room: decaying stereo noise that darkens as it fades */
    const sr = AC.sampleRate, len = Math.floor(sr * .7), ir = AC.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lp = 0;
      for (let i = 0; i < len; i++) { const k = i / len, cut = .9 - .82 * k; lp += (Math.random() * 2 - 1 - lp) * cut; d[i] = lp * Math.pow(1 - k, 3.2) * (i < sr * .004 ? i / (sr * .004) : 1); }
    }
    room = AC.createConvolver(); room.buffer = ir;
    const wet = AC.createGain(); wet.gain.value = .22; room.connect(wet); wet.connect(comp);
    noiseBuf = AC.createBuffer(1, sr, sr);
    const n = noiseBuf.getChannelData(0); for (let i = 0; i < sr; i++) n[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
function setVolume(v) { AUDIO.vol = v; if (master) master.gain.value = v; }

const arnd = (a, b) => a + Math.random() * (b - a);
let BOOST = 1, ROUTE_BUS = null, ROUTE_ROOM = null;
function route(node, pan, send) {
  if (BOOST !== 1) { const b = AC.createGain(); b.gain.value = BOOST; node.connect(b); node = b; }
  let last = node;
  if (pan && AC.createStereoPanner) { const p = AC.createStereoPanner(); p.pan.value = pan; node.connect(p); last = p; }
  /* ambience (js/ambience.js) plays through its own bus and room so it has its own level */
  last.connect(ROUTE_BUS || master);
  const rm = ROUTE_BUS ? ROUTE_ROOM : room;
  if (rm && send) { const g = AC.createGain(); g.gain.value = send; last.connect(g); g.connect(rm); }
}
/* a struck resonant body: partials = [ratio, amplitude, relative decay] */
function body(f, partials, { gain = .1, decay = .3, when = 0, attack = .0015, pan = 0, send = .35 } = {}) {
  const t = AC.currentTime + when, out = AC.createGain(); out.gain.value = gain;
  for (const [r, a, d] of partials) {
    const fr = f * r; if (fr > AC.sampleRate / 2.2) continue;
    const o = AC.createOscillator(), g = AC.createGain(), end = t + decay * d;
    o.frequency.value = fr;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + attack); g.gain.exponentialRampToValueAtTime(.0001, end);
    o.connect(g); g.connect(out); o.start(t); o.stop(end + .03);
  }
  route(out, pan, send);
}
/* shaped noise: paper, liquid, motors, the click of a plunger */
function hiss({ when = 0, dur = .05, type = "bandpass", freq = 2000, to = 0, q = 1, gain = .05, attack = .002, pan = 0, send = .25 } = {}) {
  const t = AC.currentTime + when, src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  src.buffer = noiseBuf;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f); f.connect(g); route(g, pan, send);
  src.start(t, Math.random() * .6, dur + .05);
}
/* a pitched sweep: motors and liquid bubbles */
function sweep({ when = 0, dur = .3, from = 200, to = 400, type = "sine", gain = .03, pan = 0, send = .2, attack = .01 } = {}) {
  const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); route(g, pan, send); o.start(t); o.stop(t + dur + .05);
}
const WOOD    = [[1,1,1],[2.76,.32,.45],[5.4,.1,.25]];
const MARIMBA = [[1,1,1],[3.93,.22,.32],[9.2,.05,.12]];
const CERAMIC = [[1,1,1],[2.32,.42,.6],[4.25,.2,.42],[6.63,.08,.26]];
const KNOCK   = [[1,1,1],[2.6,.3,.5],[4.1,.1,.3]];
const GLASS   = [[1,1,1],[2.71,.5,.7],[5.12,.28,.45],[8.4,.12,.3]];          /* a glass vial or beaker */
const BELL    = [[1,1,1],[2.0,.6,.8],[2.76,.35,.6],[5.4,.2,.4],[8.93,.1,.25]]; /* a brass service bell / timer bell */
const BOWL    = [[1,1,1],[2.71,.45,.85],[5.15,.2,.6],[8.1,.08,.4]];          /* a singing bowl */
const STEEL   = [[1,1,1],[1.58,.5,.7],[2.48,.3,.5],[3.7,.15,.3]];            /* a steel tray or lab bench */
const COIN    = [[1,1,1],[1.84,.6,.6],[2.97,.4,.45],[4.3,.2,.3]];

function paper(when, span, grains, { lo = 2200, hi = 5200, gain = .035, pan = 0 } = {}) {
  for (let i = 0; i < grains; i++) {
    const k = i / grains, env = Math.sin(Math.PI * Math.min(1, k * 1.15));
    hiss({ when: when + k * span + arnd(0, span / grains), dur: arnd(.012, .03), freq: arnd(lo, hi), q: arnd(.5, 1.2), gain: gain * (.35 + .65 * env) * arnd(.6, 1), pan: pan + arnd(-.15, .15), send: .3 });
  }
}
function drip(when, f) { sweep({ when, dur: .06, from: f, to: f * 2.2, gain: .05, send: .4, attack: .004 }); }

let SFX_LAST = 0;
const SFX_LEVEL = { tap: 3, toggle: 3, tick: 3, page: 4, pipette: 2.6, pen: 3, bottle: 2.2, buy: 1.6, research: 1.2, approve: 1.3, pass: 1.4, fail: .9,
  alert: 1.1, scandal: .9, achieve: 1, shift: 1, hit: 1.3, coin: 1.2, error: .8, start: 1.2, centrifuge: 1.1, open: 3, close: 3, save: 2.5 };
function sfx(kind) {
  if (!AUDIO.on || !AC) return;
  SFX_LAST = performance.now();
  if (AC.state === "suspended") AC.resume();
  BOOST = SFX_LEVEL[kind] || 1;
  try { playSfx(kind); } catch (e) {} finally { BOOST = 1; }
}
function playSfx(kind) {
  switch (kind) {
    case "tap":       /* fingertip on a wooden desk */
      body(arnd(1550, 1700), WOOD, { gain: .05, decay: .07, send: .25 }); hiss({ dur: .012, freq: 3400, q: .8, gain: .025 }); break;
    case "toggle":    /* a small rocker switch: press… release */
      hiss({ dur: .014, freq: 4300, q: 2.5, gain: .05 }); body(2350, WOOD, { gain: .025, decay: .03, send: .2 });
      hiss({ when: .05, dur: .012, freq: 3700, q: 2.5, gain: .028 }); body(2050, WOOD, { when: .05, gain: .015, decay: .025, send: .2 }); break;
    case "tick":      /* a light ceramic tick */
      body(2093, CERAMIC, { gain: .03, decay: .3, send: .45 }); hiss({ dur: .008, freq: 5200, q: 1, gain: .018 }); break;
    case "page":      /* turning a page of a lab notebook */
      paper(0, .16, 15, { gain: .032, pan: .12 }); hiss({ when: .14, dur: .08, type: "lowpass", freq: 900, to: 380, q: .7, gain: .028, send: .35 }); break;
    case "open":      /* a clipboard set down */
      body(220, KNOCK, { gain: .05, decay: .1, send: .3 }); paper(.01, .08, 6, { gain: .02 }); break;
    case "close":
      paper(0, .08, 7, { gain: .02, pan: -.1 }); break;
    case "pipette":   /* the plunger click of a micropipette, then a drop into a well */
      hiss({ dur: .01, freq: 3900, q: 3, gain: .05 }); body(arnd(2500, 2700), STEEL, { gain: .02, decay: .04, send: .15 });
      drip(.05, arnd(900, 1300)); break;
    case "pen":       /* clicking a ballpoint pen */
      hiss({ dur: .008, freq: 5000, q: 3, gain: .05 }); body(arnd(3000, 3300), CERAMIC, { gain: .02, decay: .03, send: .1 });
      hiss({ when: .07, dur: .008, freq: 4400, q: 3, gain: .035 }); body(2800, CERAMIC, { when: .07, gain: .015, decay: .03, send: .1 }); break;
    case "bottle":    /* setting a glass reagent bottle on the bench */
      body(arnd(1200, 1400), GLASS, { gain: .035, decay: .35, send: .45 }); body(160, KNOCK, { gain: .05, decay: .08, send: .2 }); break;
    case "buy":       /* a glass vial slotted into a rack */
      body(arnd(2300, 2600), GLASS, { gain: .03, decay: .45, send: .5 }); body(arnd(3100, 3400), GLASS, { when: .045, gain: .018, decay: .3, send: .5 });
      body(300, WOOD, { gain: .03, decay: .06, send: .2 }); break;
    case "coin":      /* coins dropped on a desk */
      for (let i = 0; i < 3; i++) body(arnd(2600, 3400), COIN, { when: i * .06 + arnd(0, .02), gain: .03, decay: .3, send: .4, pan: arnd(-.2, .2) }); break;
    case "research":  /* a mechanical lab timer's bell */
      body(1760, BELL, { gain: .045, decay: 1.2, send: .6 }); hiss({ dur: .01, freq: 4000, q: 2, gain: .02 }); break;
    case "hit":       /* a plate reader tray sliding out, then a soft chime of glass */
      hiss({ dur: .18, type: "bandpass", freq: 700, to: 1300, q: 1.5, gain: .02, send: .2 }); body(1568, GLASS, { when: .17, gain: .035, decay: .6, send: .55 }); break;
    case "start":     /* a centrifuge lid closing and spinning up */
    case "centrifuge":
      body(180, KNOCK, { gain: .06, decay: .1, send: .25 });
      sweep({ when: .05, dur: .7, from: 70, to: 420, type: "sawtooth", gain: .008, send: .15, attack: .2 });
      hiss({ when: .05, dur: .7, type: "bandpass", freq: 300, to: 1600, q: 2, gain: .018, attack: .25, send: .15 }); break;
    case "pass":      /* two soft marimba notes */
      body(784, MARIMBA, { gain: .055, decay: .55, send: .5, attack: .003 }); body(1174.7, MARIMBA, { when: .095, gain: .05, decay: .6, send: .55, attack: .003 }); break;
    case "approve":   /* a rubber stamp hits the approval form, then a brass bell */
      body(110, KNOCK, { gain: .1, decay: .12, send: .3 }); hiss({ dur: .04, type: "lowpass", freq: 900, q: .7, gain: .05 });
      paper(.05, .06, 4, { gain: .02 }); body(1318.5, BELL, { when: .22, gain: .04, decay: 1.4, send: .65 }); body(1975.5, BELL, { when: .36, gain: .03, decay: 1.4, send: .65 }); break;
    case "fail":      /* a beaker set down too hard */
      body(arnd(900, 1000), GLASS, { gain: .03, decay: .2, send: .3 }); body(150, KNOCK, { gain: .08, decay: .13, send: .3 });
      body(140, KNOCK, { when: .14, gain: .06, decay: .12, send: .3 }); break;
    case "alert":     /* a tap on a brass service bell */
      body(2637, BELL, { gain: .045, decay: 1.0, send: .5 }); hiss({ dur: .006, freq: 6000, q: 2, gain: .02 }); break;
    case "scandal":   /* crumpled paper, then a gavel */
      for (let i = 0; i < 18; i++) hiss({ when: arnd(0, .2), dur: arnd(.006, .022), freq: arnd(900, 6000), q: arnd(1, 4), gain: arnd(.015, .045), pan: arnd(-.25, .25), send: .25 });
      body(120, WOOD, { when: .26, gain: .12, decay: .2, send: .45 }); body(118, WOOD, { when: .5, gain: .1, decay: .2, send: .45 }); break;
    case "achieve":   /* a three-bar marimba run */
      [523.25, 659.25, 1046.5].forEach((f, i) => body(f, MARIMBA, { when: i * .08, gain: .05, decay: .7, send: .55, attack: .003 })); break;
    case "shift":     /* a singing bowl struck and left to ring */
      body(196, BOWL, { gain: .08, decay: 4.5, send: .8, attack: .01 }); body(293.7, BOWL, { when: .6, gain: .05, decay: 4, send: .8, attack: .01 }); break;
    case "save":      /* a file-drawer latch */
      body(1900, STEEL, { gain: .02, decay: .08, send: .2 }); hiss({ dur: .02, freq: 2500, q: 2, gain: .025 }); break;
    case "error":     /* two muted knocks on wood */
      body(205, KNOCK, { gain: .09, decay: .13, send: .35 }); body(196, KNOCK, { when: .13, gain: .075, decay: .12, send: .35 }); break;
  }
}
