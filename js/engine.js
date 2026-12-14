/* ==========================================================================
   SYNAPSE INC. — simulation engine
   Pure game state and rules. One real second = one game day while playing.
   Time never advances while the start menu is up or the app is in the
   background: there is no offline progress by design.
   ========================================================================== */
"use strict";

const SUFFIX = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "UDc", "DDc", "TDc", "QaDc", "QiDc", "SxDc", "SpDc", "OcDc", "NoDc", "Vg"];
let NOTATION = "standard";
const DAY = 1;                 /* game days per real second */
const YEAR = 365;
const START_DATE = Date.UTC(2026, 0, 1);
const STAGES = ["lead", "pc", "p1", "p2", "p3", "review", "market"];
const STAGE_NAME = { lead: "Lead", pc: "Preclinical", p1: "Phase I", p2: "Phase II", p3: "Phase III", review: "Regulatory review",
  market: "Marketed", failed: "Failed", terminated: "Terminated", withdrawn: "Withdrawn" };
const STAGE_DAYS = { pc: 180, p1: 240, p2: 420, p3: 600, review: 240 };
const STAGE_TIER = { pc: 2, p1: 3, p2: 3, p3: 3, review: 4 };
const NEXT = { lead: "pc", pc: "p1", p1: "p2", p2: "p3", p3: "review", review: "market" };

/* target-unlock research, generated from TARGETS */
(function addTargetTechs() {
  const base = { 2: [700, 7000], 3: [3e4, 3e5], 4: [6e5, 6e6], 5: [1.2e7, 2e8], 6: [6e8, 1.5e10] };
  const k = {};
  TARGETS.forEach(t => {
    const i = k[t.tier] = (k[t.tier] || 0) + 1, b = base[t.tier], f = 1 + 0.55 * (i - 1);
    const cost = { data: Math.round(b[0] * f), funding: Math.round(b[1] * f) };
    if (t.tier === 6) cost.neural = 20 * i;
    TECHS.push({ id: "tg_" + t.id, tier: t.tier, name: t.name, cost, req: [], target: t.id,
      desc: `Unlocks the ${t.cls} target for screening. ${t.desc}` });
  });
})();
const TECH = Object.fromEntries(TECHS.map(t => [t.id, t]));
const BLD = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const TGT = Object.fromEntries(TARGETS.map(t => [t.id, t]));
const COND = Object.fromEntries(CONDITIONS.map(c => [c.id, c]));
const MED = Object.fromEntries(FORMULARY.map(m => [m.id, m]));
const REP = Object.fromEntries(REPEATABLES.map(r => [r.id, r]));
const LEG = Object.fromEntries(LEGACY.map(l => [l.id, l]));
const POL = Object.fromEntries(POLICIES.map(p => [p.id, p]));
const REG = Object.fromEntries(REGIONS.map(r => [r.id, r]));

/* real repurposing stories, available with Drug Repurposing */
const REPURPOSE = [
  { med: "ketamine",        cond: "trd",      note: "Anaesthetic to rapid-acting antidepressant." },
  { med: "prazosin",        cond: "ptsd",     note: "Blood-pressure medicine studied for trauma nightmares." },
  { med: "propranolol",     cond: "social",   note: "Beta blocker for performance anxiety." },
  { med: "naltrexone",      cond: "aud",      note: "Opioid antagonist that reduces heavy drinking." },
  { med: "lisdexamfetamine",cond: "binge",    note: "ADHD stimulant for binge-eating disorder." },
  { med: "olanzapine",      cond: "anorexia", note: "Antipsychotic studied for weight restoration in anorexia." },
  { med: "guanfacine",      cond: "tourette", note: "ADHD medicine used for tics." },
  { med: "clonidine",       cond: "ptsd",     note: "Alpha-2 agonist studied for hyperarousal." },
  { med: "modafinil",       cond: "adhd",     note: "Wake-promoting agent studied in adult ADHD." },
  { med: "varenicline",     cond: "aud",      note: "Smoking-cessation drug studied for alcohol use." },
  { med: "quetiapine",      cond: "gad",      note: "Antipsychotic studied as an anxiolytic." },
  { med: "lithium",         cond: "mdd",      note: "Mood stabiliser used to augment antidepressants." },
  { med: "pregabalin",      cond: "social",   note: "Gabapentinoid studied for social anxiety." },
  { med: "bupropion",       cond: "adhd",     note: "Antidepressant studied for adult ADHD." },
  { med: "aripiprazole",    cond: "ocd",      note: "Low-dose augmentation in resistant OCD." },
  { med: "psilocybin",      cond: "mdd",      note: "Psychedelic-assisted therapy for depression." }
];
/* stems for fictional nonproprietary names */
const STEMS = { sert: "oxetine", snri: "faxine", gabaa: "azepam", d2p: "piprazole", dat: "amfetamine", melat: "melteon", a2a: "facine",
  d2a: "peridone", nmda: "etamine", orexin: "orexant", neuroster: "anolone", opioidmod: "orphine", nachr: "nicline", vmat2: "benazine",
  taar1: "taront", musc: "meline", h3: "lisant", moodion: "trigine", psyched: "cybin", kappa: "caprant", plasto: "plastine", pgx: "genomide", bci: "" };
const NAME_PRE = ["zuv","quil","ravo","tesu","mibe","yelo","kira","vexa","ibra","teno","walo","fima","goro","heli","jano","sumo","pexi","nuvo","rilu","zeta",
  "kova","melu","osti","vani","tribo","alvo","cendu","forti","glato","hazu","ixo","jubo","lexo","movi","nubo","orvi","puvo","quorvi","saba","tuvi"];
const REAL_NAMES = new Set(FORMULARY.map(m => m.name.toLowerCase()).concat(["oxazepam","flurazepam","nitrazepam","fluoxetine","paroxetine","duloxetine",
  "atomoxetine","reboxetine","vortioxetine","venlafaxine","desvenlafaxine","risperidone","paliperidone","iloperidone","aripiprazole","brexpiprazole",
  "ketamine","esketamine","suvorexant","lemborexant","daridorexant","ramelteon","tasimelteon","guanfacine","varenicline","cytisinicline","valbenazine",
  "tetrabenazine","deutetrabenazine","ulotaront","ralmitaront","xanomeline","pitolisant","lamotrigine","psilocybin","buprenorphine","brexanolone","ganaxolone","zuranolone"]));

/* ---------- helpers ---------- */
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const sig = x => 1 / (1 + Math.exp(-x));
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- state ---------- */
let S = null;
function freshRun(keep) {
  const k = keep || {};
  const legacyUp = k.legacyUp || {};
  const L = id => legacyUp[id] || 0;
  const s = {
    v: 1, app: "synapse-inc",
    created: k.created || Date.now(), playTime: k.playTime || 0, runTime: 0, day: 0,
    res: { funding: 150 * LEG.l_headstart.eff(L("l_headstart")), data: 0, reagents: 25, power: 0, compound: 0, participants: 0, neural: 0 },
    stor: {}, b: {}, off: {}, techs: {}, rep: {}, tier: 1,
    reputation: 25 + LEG.l_standing.eff(L("l_standing")),
    outcomes: 0, outcomesTotal: k.outcomesTotal || 0,
    cands: [], screens: [], nextCode: 14 + Math.floor(Math.random() * 8),
    generics: {}, regions: { home: true }, policies: {}, events: [], log: [],
    ach: k.ach || {}, stats: k.stats || { produced: {}, clicks: 0, screened: 0, approved: 0, failed: 0, recalls: 0, scandals: 0, condsServed: {}, maxRep: 0, shiftsAt: [] },
    runStats: { screened: 0, approved: 0 },
    legacy: k.legacy || 0, legacyUp, shifts: k.shifts || 0, legacyEarned: k.legacyEarned || 0,
    acq: [], acqDay: -1, shortage: 0, auto: { screen: false, screenTarget: null, screenCond: null, resolve: false },
    eventsSeen: 0, msgFlags: {},
    history: k.history || [], cards: k.cards || {}, cardNo: k.cardNo || 0
  };
  /* Published Methods: keep the research of the first N tiers */
  const keepT = LEG.l_keeptech.eff(L("l_keeptech"));
  if (keepT > 0 && k.techs) {
    for (const id in k.techs) { const t = TECH[id]; if (t && t.tier <= keepT) s.techs[id] = true; }
    for (const id in s.techs) { const t = TECH[id]; if (t.unlocksTier) s.tier = Math.max(s.tier, t.unlocksTier); }
  }
  return s;
}
function newGame() { S = freshRun(); logMsg("Synapse Inc. is incorporated. A rented garage, a fume hood and a business plan.", "good"); return S; }

/* bring an older or partial save up to date */
function normalise(s) {
  const oldSave = !Array.isArray(s.history);
  const d = freshRun();
  for (const k in d) if (s[k] === undefined) s[k] = d[k];
  for (const r of RES_ORDER) if (typeof s.res[r] !== "number" || !isFinite(s.res[r])) s.res[r] = 0;
  s.stats = Object.assign({ produced: {}, clicks: 0, screened: 0, approved: 0, failed: 0, recalls: 0, scandals: 0, condsServed: {}, maxRep: 0, shiftsAt: [] }, s.stats);
  s.auto = Object.assign({ screen: false, screenTarget: null, screenCond: null, resolve: false }, s.auto);
  /* saves from before the timeline and the card collection */
  if (oldSave) s.history = seedHistory(s);
  if (!s.cards || typeof s.cards !== "object") s.cards = {};
  if (typeof s.cardNo !== "number") s.cardNo = Object.keys(s.cards).length;
  /* saves from before brand names: give approved drugs one, and ask about the ones still on sale */
  for (const c of s.cands || []) if (c.name && !c.brand && (c.stage === "market" || c.stage === "withdrawn")) { c.brand = genBrand(s.cands); if (c.stage === "market") c.brandPending = true; }
  for (const c of s.cands || []) if (c.name && (c.stage === "market" || c.stage === "withdrawn") && !s.cards[c.id]) { mintCard(c, s); if (c.stage === "withdrawn") s.cards[c.id].status = "withdrawn"; }
  return s;
}

/* ---------- logging ---------- */
function logMsg(msg, kind) {
  if (!S) return;
  S.log.unshift({ t: Date.now(), d: Math.floor(S.day), m: msg, k: kind || "" });
  if (S.log.length > 250) S.log.length = 250;
  if (typeof onLog === "function") onLog(msg, kind);
}

/* ---------- derived values ---------- */
const has = id => !!(S && S.techs[id]);
const lv = id => (S.rep[id] || 0);
const leg = id => LEG[id].eff(S.legacyUp[id] || 0);
const achCount = () => Object.keys(S.ach).length;
function eraMult() { return Math.pow(1.5, Math.min(S.shifts, 50)); }
function globalMult() { return eraMult() * (1 + 0.01 * achCount()); }

function repMult(res) {
  const r = REPEATABLES.find(x => x.res === res);
  return r ? Math.pow(r.eff, lv(r.id)) : 1;
}
function prodMult(res, b) {
  let m = globalMult() * repMult(res);
  if (res === "data") {
    m *= leg("l_memory");
    if (S.policies.publish) m *= 1.1;
    if (S.policies.overtime && b && ["chemist","tech","postdoc"].includes(b.id)) m *= 1.2;
  }
  if (res === "funding") m *= leg("l_trust");
  if (res === "participants") {
    m *= leg("l_network") * (0.4 + S.reputation / 80);
    if (S.policies.fasttrack) m *= 1.6;
    if (S.policies.cab) m *= 1.2;
  }
  if (res === "compound" && S.shortage > 0) m *= 0.5;
  if (b && b.repScaled && res === "funding") m *= (0.3 + S.reputation / 50);
  return m;
}
function capOf(res) {
  const R = RESOURCES[res];
  if (!R.cap) return Infinity;
  return R.cap * Math.pow(2, S.stor[res] || 0) * repMult("storage") * (1 + 0.5 * Math.min(S.shifts, 10));
}
const STOR_FUND = { data: 1.5, reagents: 2, compound: 60, participants: 140, neural: 4e7 };
function storageCost(res) {
  const c = capOf(res);
  const o = {}; o[res] = Math.floor(c * 0.75); o.funding = Math.floor(c * STOR_FUND[res] * Math.pow(1.05, S.stor[res] || 0));
  return o;
}

/* building costs */
function bCost(b, n) {
  const owned = S.b[b.id] || 0, o = {};
  for (const r in b.cost) {
    const base = b.cost[r] * Math.pow(b.m, owned);
    o[r] = n === 1 ? base : base * (Math.pow(b.m, n) - 1) / (b.m - 1);
  }
  return o;
}
function maxAfford(b) {
  let n = 0;
  for (const r in b.cost) {
    const owned = S.b[b.id] || 0, base = b.cost[r] * Math.pow(b.m, owned), have = S.res[r];
    const k = Math.floor(Math.log(have * (b.m - 1) / base + 1) / Math.log(b.m));
    n = n === 0 && r === Object.keys(b.cost)[0] ? k : Math.min(n, k);
  }
  return Math.max(0, Math.min(n, 1000));
}
function canAfford(cost) { for (const r in cost) if ((S.res[r] || 0) < cost[r] - 1e-9) return false; return true; }
function pay(cost) { for (const r in cost) S.res[r] -= cost[r]; }
function bUnlocked(b) { return !b.req || has(b.req); }

function repCost(r) {
  const l = lv(r.id), o = {};
  for (const k in r.cost) o[k] = r.cost[k] * Math.pow(r.g, l);
  return o;
}
function techVisible(t) { return t.tier <= S.tier && t.req.every(has); }
function techCost(t) { return t.cost; }
function legCost(l) { return Math.ceil(l.cost * Math.pow(l.g, S.legacyUp[l.id] || 0)); }

/* trial capacity */
function trialSlots() { return 2 + (has("t_cro1") ? 1 : 0) + (has("t_cro2") ? 1 : 0) + (has("t_cro3") ? 2 : 0) + leg("l_slots"); }
function screenSlots() { return 1 + (has("t_screenslots") ? 1 : 0) + (has("t_screenslots2") ? 1 : 0) + leg("l_slots"); }
function activeTrials() { return S.cands.filter(c => ["pc","p1","p2","p3"].includes(c.stage) && c.running).length; }
function speedMult() {
  let m = repMult("speed") * leg("l_speed");
  if (has("t_adaptive")) m *= 0.8;
  if (has("t_cro3")) m *= 0.85;
  if (S.shifts >= 2) m *= 0.9;
  return m;
}
function stageDays(c, st) {
  let d = STAGE_DAYS[st] * speedMult();
  if (c && COND[c.cond]) d *= (0.7 + 0.3 * COND[c.cond].diff);
  if (st === "pc" && S.policies.threers) d *= 0.8;
  if (S.policies.fasttrack && ["p1","p2","p3"].includes(st)) d *= 0.85;
  if (st === "p3" && S.policies.skipext) d *= 0.6;
  return d;
}
function costScale() { return Math.pow(1.22, Math.min(S.runStats.approved, 60)); }
function stageCost(c, st) {
  const cd = COND[c.cond], s = costScale() * cd.diff * (c.origin === "repurpose" ? 0.6 : 1), p = cd.diff * Math.pow(1.1, Math.min(S.runStats.approved, 40));
  switch (st) {
    case "pc":     return { funding: 1.5e4 * s, data: 1500 * s, compound: 4 * s };
    case "p1":     return { funding: 8e4 * s, compound: 15 * s, participants: Math.round(30 * p) };
    case "p2":     return { funding: 3e5 * s, compound: 50 * s, participants: Math.round(110 * p) };
    case "p3":     return { funding: 1.2e6 * s, compound: 160 * s, participants: Math.round(420 * p) };
    case "review": return { funding: 1.5e6 * s, data: 1.2e5 * s };
  }
  return {};
}
function screenCost() {
  const s = Math.pow(1.07, Math.min(S.runStats.screened, 200));
  return { data: 400 * s, reagents: 80 * s, funding: 1500 * s };
}
function screenDays() { return 60 * speedMult() * (has("t_hts") ? 0.75 : 1); }
function optCost(c) { return { data: 900 * Math.pow(3, c.opt) * costScale(), funding: 5000 * Math.pow(2.5, c.opt) * costScale() }; }

/* ---------- candidates ---------- */
function rollStat(base, sd, bonus) { return clamp(Math.round(base + gauss() * sd + bonus), 3, 98); }
function newCode() { return pick(CODE_PREFIX) + "-" + String(S.nextCode++).padStart(3, "0"); }
function makeCandidate(tid, cid, opt) {
  const t = TGT[tid], o = opt || {};
  let bonusE = leg("l_library") + (has("t_insilico") ? 3 : 0) + (has("t_aidiscovery") ? 4 : 0) + (o.bonus || 0);
  let bonusS = leg("l_library") + (S.shifts >= 3 ? 3 : 0) + (o.bonus || 0);
  if (S.shifts >= 1 && ["nmda","neuroster","psyched","plasto"].includes(tid)) bonusE += 3;
  const tr = { eff: rollStat(t.eff, t.sd, bonusE), safe: rollStat(t.safe, t.sd, bonusS), abuse: clamp(Math.round(t.abuse + gauss() * 8), 0, 95) };
  const c = { id: uid(), code: newCode(), target: tid, cond: cid, tr, est: {}, stage: "lead", running: false, prog: 0, dur: 0, auto: false, opt: 0,
    origin: o.origin || "screen", born: S.day, patentDay: null, marketDay: null, er: false, shareMod: 1, revMod: 1, name: null, med: o.med || null };
  reveal(c, 40, 40, 40);
  return c;
}
function reveal(c, we, ws, wa) {
  const k = has("t_biomarkers") ? 0.7 : 1;
  const set = (stat, w) => {
    w = Math.max(0, w * k);
    const cur = c.est[stat];
    if (cur && cur[1] - cur[0] <= w) return;
    const v = c.tr[stat], lo = clamp(v - Math.random() * w, 0, 100);
    c.est[stat] = [Math.round(lo), Math.round(clamp(lo + w, v, 100))];
  };
  set("eff", we); set("safe", ws); set("abuse", wa);
}
const estMid = (c, s) => (c.est[s][0] + c.est[s][1]) / 2;
function quality(eff, safe, abuse, tid) {
  const t = TGT[tid];
  return eff * 0.6 + safe * 0.4 - Math.max(0, abuse - 20) * 0.3 + (t && t.onset < 1 ? 4 : 0);
}
function schedule(abuse) { return abuse > 62 ? "CII" : abuse > 48 ? "CIII" : abuse > 32 ? "CIV" : abuse > 22 ? "CV" : ""; }
/* success probability of a stage, from given stats (true for the roll, estimates for display) */
function stageOdds(c, st, eff, safe, abuse) {
  const cd = COND[c.cond]; let p;
  switch (st) {
    case "pc": p = 0.55 + 0.4 * safe / 100; break;
    case "p1": p = 0.45 + 0.5 * safe / 100 - abuse / 400; break;
    case "p2": p = 0.05 + 0.88 * sig((eff - cd.bar) / 7 + 0.4) + (has("t_biomarkers") ? 0.06 : 0); p = Math.pow(clamp(p, 0.02, 0.98), cd.diff); break;
    case "p3": p = 0.05 + 0.85 * sig((eff - cd.bar) / 6) * (0.55 + 0.45 * safe / 100); p = Math.pow(clamp(p, 0.02, 0.98), cd.diff); break;
    case "review": p = 0.45 + 0.35 * S.reputation / 100 + (quality(eff, safe, abuse, c.target) - cd.bar) / 60; break;
    default: p = 1;
  }
  if (c.origin === "repurpose" && (st === "p1" || st === "pc")) p = Math.max(p, 0.95);
  return clamp(p, 0.02, 0.98);
}
function estOdds(c, st) { return stageOdds(c, st, estMid(c, "eff"), estMid(c, "safe"), estMid(c, "abuse")); }

function canStart(c) {
  const st = NEXT[c.stage];
  if (!st || c.running || st === "market") return { ok: false, why: "" };
  if (S.tier < STAGE_TIER[st]) return { ok: false, why: `Needs Tier ${STAGE_TIER[st]} (${TIERS[STAGE_TIER[st] - 1].name})` };
  if (st !== "review" && activeTrials() >= trialSlots()) return { ok: false, why: "All trial slots are busy" };
  const cost = stageCost(c, st);
  if (!canAfford(cost)) return { ok: false, why: "Not enough resources", cost };
  return { ok: true, cost, st };
}
function startStage(c) {
  const v = canStart(c); if (!v.ok) return false;
  pay(v.cost);
  c.stage = v.st; c.running = true; c.prog = 0; c.dur = stageDays(c, v.st);
  if (v.st === "pc" && c.patentDay == null) c.patentDay = S.day;
  logMsg(`${c.code} entered ${STAGE_NAME[v.st]} for ${COND[c.cond].short}.`, "");
  return true;
}
function patentYears() { return 20 + leg("l_patent"); }
function patentEnd(c) {
  if (c.patentDay == null) return Infinity;
  const yrs = c.origin === "repurpose" ? 7 : patentYears();
  return c.patentDay + (yrs + (c.er ? 5 : 0)) * YEAR;
}
/* brand (trade) names: the player picks one when a drug is approved; these are only suggestions */
const BRAND_A = ["Zen","Lum","Cal","Ser","Nov","Equi","Vel","Aur","Sol","Clar","Mir","Ten","Xyl","Bel","Cor","Ely","Hal","Lyr","Neur","Orl","Quel","Rel","Sym","Tran","Ver","Ami","Brio","Ceri","Doval","Evo","Fen","Ivo","Kal","Lio","Nexa","Omni","Pelu","Rava","Sela","Tova","Vivo"];
const BRAND_B = ["vex","lia","tra","quil","zor","nyx","fyn","dex","rin","sia","vel","mira","tor","dra","za","vant","lune","ora","qen","sta","via","xio","melo","teva"];
const REAL_BRANDS = new Set(["lexapro","abilify","prozac","zoloft","xanax","valium","ativan","klonopin","seroquel","zyprexa","risperdal","adderall","vyvanse","ritalin","wellbutrin","effexor","cymbalta","lamictal","lithobid","ambien","lunesta","spravato","rexulti","vraylar","latuda","caplyta","trintellix","auvelity","zurzuvae","belsomra","dayvigo","quviviq","rozerem","strattera","intuniv","chantix","austedo","ingrezza","cobenfy","wakix","zulresso","suboxone","sublocade","vivitrol","clozaril","haldol","depakote","tegretol","buspar","desyrel","remeron","paxil","celexa","pristiq","fetzima","viibryd","imovane","sonata","restoril","halcion"]);
function genBrand(cands) {
  const used = new Set((cands || (S ? S.cands : [])).map(x => (x.brand || "").toLowerCase()));
  for (let i = 0; i < 60; i++) {
    const n = pick(BRAND_A) + pick(BRAND_B);
    if (!REAL_BRANDS.has(n.toLowerCase()) && !used.has(n.toLowerCase())) return n;
  }
  return pick(BRAND_A) + pick(BRAND_B) + Math.floor(rnd(2, 99));
}
function cleanBrand(v) { return String(v || "").replace(/[()\[\]{}<>"]/g, "").replace(/\s+/g, " ").trim().slice(0, 24); }
/* "generic (Brand)" */
function drugLabel(c) { if (!c) return ""; const n = c.name || c.code; return c.brand ? `${n} (${c.brand})` : n; }

/* ---------- timeline: every approval, failure, scandal, withdrawal and milestone, kept for good ---------- */
const HIST_MAX = 800;
let CARD_VER = 0;   /* bumped whenever a card changes, so the Collection page redraws */
function hist(k, n, x, id) {
  if (!S) return;
  S.history.push({ k, n, x: x || "", d: Math.floor(S.day), e: S.shifts, t: Date.now(), id: id || null });
  if (S.history.length > HIST_MAX) {
    /* drop the oldest failure first; approvals, scandals and milestones are rarer and matter more */
    const i = S.history.findIndex(h => h.k === "fail");
    S.history.splice(i >= 0 ? i : 0, 1);
  }
}
/* rebuild a timeline from the lab notebook for saves made before it existed */
function seedHistory(s) {
  const out = [], e = s.shifts || 0;
  for (const l of (s.log || []).slice().reverse()) {
    let m;
    if ((m = l.m.match(/^APPROVED: (.+?) \((.+?)\) for (.+?)(?: · Schedule (\w+))?\.$/))) out.push({ k: "approve", n: `${m[1]} approved`, x: m[3] + (m[4] ? " · Schedule " + m[4] : ""), d: l.d, e, t: l.t, id: null });
    else if ((m = l.m.match(/^(\S+) failed (.+?): (.+?)\.( Results published\.)?$/))) out.push({ k: "fail", n: `${m[1]} failed ${m[2]}`, x: m[3][0].toUpperCase() + m[3].slice(1), d: l.d, e, t: l.t, id: null });
    else if ((m = l.m.match(/^SCANDAL: (.+)$/))) out.push({ k: "scandal", n: "Scandal", x: m[1][0].toUpperCase() + m[1].slice(1), d: l.d, e, t: l.t, id: null });
    else if ((m = l.m.match(/^(.+) was withdrawn from the market( by the regulator)?\.$/))) out.push({ k: "recall", n: `${m[1]} withdrawn`, x: m[2] ? "Ordered off the market by the regulator" : "Voluntary recall", d: l.d, e, t: l.t, id: null });
    else if ((m = l.m.match(/^TIER (\d): (.+?)\. /))) out.push({ k: "tier", n: `Tier ${m[1]}: ${m[2]}`, x: "", d: l.d, e, t: l.t, id: null });
  }
  return out;
}

/* ---------- trading cards: one for every medicine you bring to market ---------- */
const PILL_SHAPES = ["round", "oval", "caplet", "capsule", "softgel", "diamond", "triangle", "hexagon"];
const PILL_COLORS = { white: "#f3f1ea", cream: "#eee0bd", yellow: "#f1cf4a", orange: "#ef9447", peach: "#f5c2a2", pink: "#f2a3bf", red: "#d4524e",
  lavender: "#c3b2e9", purple: "#8b69c6", sky: "#a7d0f1", blue: "#3d7cd3", teal: "#4cb1a7", green: "#79c079", grey: "#b7bcc5", brown: "#a37350", black: "#2c2c30" };
const GRADES = [["legendary", "Legendary", 32], ["epic", "Epic", 22], ["rare", "Rare", 13], ["uncommon", "Uncommon", 5], ["common", "Common", -1e9]];
function cardScore(eff, safe, abuse, bar) { return (eff - bar) + (safe - 60) * .4 - Math.max(0, abuse - 20) * .3; }
function gradeOf(score) { return GRADES.find(g => score >= g[2]); }
function randomPill(c) {
  const shape = pick(PILL_SHAPES), cols = Object.keys(PILL_COLORS);
  const c1 = pick(["white", "white", "cream", "yellow", "orange", "peach", "pink", "lavender", "sky", "blue", "teal", "green"]);
  let c2 = pick(cols); if (c2 === c1) c2 = "white";
  const digits = (c.code.match(/\d+/) || ["1"])[0].slice(-2);
  const imp = ((c.brand || c.name || "SYN").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() + digits).slice(0, 6);
  return { shape, c1, c2, imp, score: ["round", "oval", "caplet"].includes(shape) && Math.random() < .5 };
}
function mintCard(c, s) {
  s = s || S;
  if (s.cards[c.id]) return s.cards[c.id];
  const mid = st => c.est && c.est[st] ? Math.round((c.est[st][0] + c.est[st][1]) / 2) : c.tr[st];
  const eff = mid("eff"), safe = mid("safe"), abuse = mid("abuse");
  const prev = Object.values(s.cards);
  s.cardNo = (s.cardNo || 0) + 1;
  const k = s.cards[c.id] = { id: c.id, no: s.cardNo, code: c.code, name: c.name, brand: c.brand || "", target: c.target, cond: c.cond, origin: c.origin || "screen",
    era: s.shifts || 0, day: Math.floor(c.marketDay != null ? c.marketDay : s.day), made: Date.now(), eff, safe, abuse, sch: schedule(abuse), er: !!c.er,
    grade: gradeOf(cardScore(eff, safe, abuse, COND[c.cond].bar))[0], first: !prev.some(p => p.target === c.target), rev: 0, out: 0, peak: 0, status: "market", pill: null };
  k.pill = randomPill(c);
  CARD_VER++;
  return k;
}
function cardStatus(c, st) { const k = S && S.cards[c.id]; if (k) { k.status = st; CARD_VER++; } }
function genName(c) {
  if (c.origin === "repurpose" && c.med) return MED[c.med].name;
  if (c.target === "bci") return "NeuroLoop " + c.code.split("-")[1];
  for (let i = 0; i < 40; i++) {
    const n = pick(NAME_PRE) + STEMS[c.target];
    if (!REAL_NAMES.has(n) && !S.cands.some(x => x.name === n)) return n;
  }
  return c.code.toLowerCase();
}
function finishStage(c) {
  const st = c.stage;
  const p = stageOdds(c, st, c.tr.eff, c.tr.safe, c.tr.abuse);
  c.running = false; c.prog = 0;
  if (Math.random() < p) {
    if (st === "pc") reveal(c, 30, 20, 24);
    if (st === "p1") reveal(c, 26, 10, 12);
    if (st === "p2") reveal(c, 10, 8, 10);
    if (st === "p3") reveal(c, 4, 4, 5);
    if (st === "review") {
      c.stage = "market"; c.marketDay = S.day; c.name = genName(c); c.brand = genBrand(); c.brandPending = true;
      S.stats.approved++; S.runStats.approved++;
      S.stats.condsServed[c.cond] = (S.stats.condsServed[c.cond] || 0) + 1;
      S.reputation = clamp(S.reputation + 2, 0, 100);
      const sch = schedule(c.tr.abuse);
      logMsg(`APPROVED: ${c.name} (${c.code}) for ${COND[c.cond].name}${sch ? " · Schedule " + sch.slice(1) : ""}.`, "great");
      mintCard(c, S);
      hist("approve", `${c.name} approved`, `${COND[c.cond].name} · ${TGT[c.target].cls}${sch ? " · Schedule " + sch.slice(1) : ""}`, c.id);
      sfxEvt("approve"); notify("Approved", `${c.name} for ${COND[c.cond].short}`);
      return;
    }
    logMsg(`${c.code} passed ${STAGE_NAME[st]} (${COND[c.cond].short}).`, "good");
    sfxEvt("pass");
    if (c.auto) startStage(c);
  } else {
    c.stage = "failed"; c.failedAt = st; S.stats.failed++;
    const refund = { data: (stageCost(c, st).funding || 0) * (S.policies.publish ? 0.12 : 0.05) };
    S.res.data = Math.min(capOf("data"), S.res.data + refund.data);
    const why = st === "pc" ? "toxicology findings" : st === "p1" ? "safety and tolerability" : st === "p2" ? "efficacy no better than placebo" : st === "p3" ? "missed its primary endpoint" : "the regulator issued a complete response letter";
    logMsg(`${c.code} failed ${STAGE_NAME[st]}: ${why}.${S.policies.publish ? " Results published." : ""}`, "bad");
    hist("fail", `${c.code} failed ${STAGE_NAME[st]}`, `${why[0].toUpperCase() + why.slice(1)} · ${COND[c.cond].name} · ${TGT[c.target].cls}`, c.id);
    sfxEvt("fail");
    if (st === "p3") S.msgFlags.p3fail = true;
  }
}
function terminate(c) {
  if (c.running) {
    const cost = stageCost(c, c.stage);
    S.res.funding += (cost.funding || 0) * 0.3 * (1 - c.prog);
  }
  c.stage = "terminated"; c.running = false;
  logMsg(`${c.code} was discontinued.`, "");
}
function optimise(c, stat) {
  if (!has("t_leadopt") || c.stage !== "lead" && c.stage !== "pc" || c.opt >= 5) return false;
  const cost = optCost(c); if (!canAfford(cost)) return false;
  pay(cost); c.opt++;
  const g = Math.round(rnd(1, 4.4) * (has("t_medchem2") ? 1.5 : 1));
  if (stat === "eff") { c.tr.eff = clamp(c.tr.eff + g, 0, 99); if (Math.random() < 0.3) c.tr.abuse = clamp(c.tr.abuse + 2, 0, 99); c.est.eff = c.est.eff.map(v => clamp(v + g, 0, 100)); }
  else if (stat === "safe") { c.tr.safe = clamp(c.tr.safe + g, 0, 99); c.est.safe = c.est.safe.map(v => clamp(v + g, 0, 100)); }
  else { c.tr.abuse = clamp(c.tr.abuse - g * 2, 0, 99); c.est.abuse = c.est.abuse.map(v => clamp(v - g * 2, 0, 100)); c.tr.eff = clamp(c.tr.eff - 1, 0, 99); }
  reveal(c, 40, 40, 40);
  return true;
}

/* ---------- screening ---------- */
function startScreen(tid, cid) {
  if (!has("tg_" + tid) || !COND[cid] || !TGT[tid].conds.includes(cid)) return false;
  if (S.screens.length >= screenSlots()) return false;
  const cost = screenCost(); if (!canAfford(cost)) return false;
  pay(cost);
  S.screens.push({ id: uid(), target: tid, cond: cid, prog: 0, dur: screenDays() });
  S.runStats.screened++; S.stats.screened++;
  return true;
}
function finishScreen(sc) {
  const c = makeCandidate(sc.target, sc.cond);
  S.cands.push(c);
  logMsg(`Screening hit: ${c.code} (${TGT[sc.target].cls}) for ${COND[sc.cond].short}.`, "good");
  sfxEvt("hit");
  pruneCands();
}
function pruneCands() {
  const dead = S.cands.filter(c => ["failed","terminated","withdrawn"].includes(c.stage));
  if (dead.length > 40) { const drop = new Set(dead.slice(0, dead.length - 40).map(c => c.id)); S.cands = S.cands.filter(c => !drop.has(c.id)); }
  const leads = S.cands.filter(c => c.stage === "lead");
  if (leads.length > 60) {  /* the weakest leads are shelved when the library is full */
    leads.sort((a, b) => quality(estMid(a,"eff"), estMid(a,"safe"), estMid(a,"abuse"), a.target) - quality(estMid(b,"eff"), estMid(b,"safe"), estMid(b,"abuse"), b.target));
    const drop = new Set(leads.slice(0, leads.length - 60).map(c => c.id)); S.cands = S.cands.filter(c => !drop.has(c.id));
  }
}

/* ---------- market ---------- */
function regionsMult(forOutcomes) {
  let m = 0;
  for (const id in S.regions) {
    if (!S.regions[id]) continue;
    const r = REG[id]; let k = r.mult;
    if (r.lmic && S.policies.access) k *= forOutcomes ? 2.5 : 0.35;
    m += k;
  }
  return m;
}
function marketed() { return S.cands.filter(c => c.stage === "market"); }
function rawShare(c) {
  const cd = COND[c.cond], q = quality(c.tr.eff, c.tr.safe, c.tr.abuse, c.target), bench = cd.bar * 0.6 + 62 * 0.4;
  let s = clamp(0.1 * Math.pow(2, (q - bench) / 8), 0.01, 0.55) * c.shareMod;
  if (has("t_marketing")) s *= 1.2;
  if (S.policies.aggressive) s *= 1.15;
  return clamp(s, 0.005, 0.8);
}
/* drugs in the same condition share the market */
function shares() {
  const by = {}, out = {};
  for (const c of marketed()) (by[c.cond] = by[c.cond] || []).push(c);
  for (const k in by) {
    const list = by[k], raw = list.map(rawShare), total = 1 - raw.reduce((p, s) => p * (1 - s), 1), sum = raw.reduce((a, b) => a + b, 0);
    list.forEach((c, i) => out[c.id] = total * raw[i] / sum);
  }
  return out;
}
function patentFactor(c) {
  const end = patentEnd(c);
  if (S.day < end) return 1;
  const yrs = (S.day - end) / YEAR;
  return 0.12 + 0.88 * Math.exp(-yrs * 1.6);
}
function revMult() {
  let m = globalMult() * repMult("revenue") * leg("l_revenue") * (0.85 + S.reputation / 300);
  if (S.policies.aggressive) m *= 1.35;
  if (S.policies.pricehike) m *= 1.25;
  if (S.policies.pap) m *= 0.88;
  if (S.shifts >= 4) m *= 2;
  return m;
}
function outMult() {
  let m = globalMult() * repMult("outcomes") * leg("l_outcomes");
  if (S.policies.pap) m *= 1.4;
  if (S.policies.pricehike) m *= 0.8;
  if (has("t_precision")) m *= 1.3;
  if (S.shifts >= 5) m *= 2;
  return m;
}
function schedFactor(sch) { return sch === "CII" ? 0.8 : sch === "CIII" ? 0.88 : sch === "CIV" ? 0.94 : 1; }
/* per-drug economics, before the API supply limit */
function drugEcon(c, sh) {
  const cd = COND[c.cond], share = sh[c.id] || 0, pf = patentFactor(c), sch = schedule(c.tr.abuse);
  const rev = 3 * cd.market * share * regionsMult(false) * pf * revMult() * c.revMod * schedFactor(sch);
  const out = cd.burden * share * regionsMult(true) * (c.tr.eff / 100) * (0.5 + 0.5 * c.tr.safe / 100) * outMult() * (pf < 1 ? 1.3 : 1);
  const api = cd.market * share * regionsMult(false) * 1e-4 * (c.target === "bci" ? 0.3 : 1);
  return { rev, out, api, share, pf, sch };
}
/* generics */
function genericUnlocked(m) { return !m.investigational && m.gen && (!m.sch || has("t_controlled")); }
function genLicenseCost(m) { return { funding: 2e5 * Math.pow(1.6, Object.keys(S.generics).length) * (1 + m.d), data: 2e4 * Math.pow(1.4, Object.keys(S.generics).length) }; }
function genUpCost(m) { const l = S.generics[m.id] || 0; return { funding: 1.5e5 * (1 + m.d) * Math.pow(1.55, l), compound: 30 * (1 + m.d) * Math.pow(1.45, l) }; }
function genEcon(m) {
  const l = S.generics[m.id] || 0; if (!l) return { rev: 0, out: 0, api: 0 };
  const d2 = m.d * m.d, mult = Math.pow(1.35, l - 1) * l;
  return { rev: 45 * d2 * mult * regionsMult(false) * revMult() * schedFactor(m.sch) * 0.6,
           out: 9 * d2 * mult * regionsMult(true) * outMult() * 0.5,
           api: 0.004 * d2 * mult * regionsMult(false) };
}

/* ---------- the tick ---------- */
const RATES = {};        /* net per-second rate shown in the UI */
let LAST_ECON = { drugs: {}, gens: {}, supply: 1, rev: 0, out: 0, powerSupply: 0, powerDemand: 0, powerEff: 1 };
function tick(dt) {
  if (!S) return;
  S.day += dt * DAY; S.runTime += dt; S.playTime += dt;
  const res = S.res;
  /* 1. power */
  let supply = 0, demand = 0;
  for (const b of BUILDINGS) {
    const n = S.b[b.id] || 0; if (!n || S.off[b.id]) continue;
    if (b.prod.power) supply += n * b.prod.power * prodMult("power", b);
    if (b.kw) demand += n * b.kw * (S.policies.greenchem && b.res === "reagents" ? 1.1 : 1);
  }
  const pEff = demand > 0 ? Math.min(1, supply / demand) : 1;
  /* 2. gross production & consumption */
  const P = {}, C = {}, eff = {};
  RES_ORDER.forEach(r => { P[r] = 0; C[r] = 0; });
  for (const b of BUILDINGS) {
    const n = S.b[b.id] || 0; if (!n || S.off[b.id] || b.res === "power" && !Object.keys(b.use).length) continue;
    const e = b.kw ? pEff : 1;
    for (const r in b.use) C[r] += n * b.use[r] * e;
  }
  /* marketed drugs & generics need API */
  const sh = shares(); let apiNeed = 0;
  const drugs = {}, gens = {};
  for (const c of marketed()) { drugs[c.id] = drugEcon(c, sh); apiNeed += drugs[c.id].api; }
  for (const id in S.generics) { const m = MED[id]; gens[id] = genEcon(m); apiNeed += gens[id].api; }
  C.compound += apiNeed;
  /* tentative production to judge scarcity */
  for (const b of BUILDINGS) {
    const n = S.b[b.id] || 0; if (!n || S.off[b.id]) continue;
    for (const r in b.prod) if (r !== "power") P[r] += n * b.prod[r] * prodMult(r, b) * (b.kw ? pEff : 1);
  }
  const ratio = {};
  for (const r of RES_ORDER) {
    if (r === "power") { ratio[r] = 1; continue; }
    ratio[r] = C[r] > 0 && res[r] + (P[r] - C[r]) * dt < 0 ? clamp((res[r] / dt + P[r]) / C[r], 0, 1) : 1;
  }
  /* 3. apply with input limits */
  const gross = {}; RES_ORDER.forEach(r => gross[r] = 0);
  for (const b of BUILDINGS) {
    const n = S.b[b.id] || 0; if (!n || S.off[b.id]) { eff[b.id] = 0; continue; }
    let e = b.kw ? pEff : 1;
    for (const r in b.use) e = Math.min(e, ratio[r] * (b.kw ? pEff : 1));
    eff[b.id] = e;
    for (const r in b.use) gross[r] -= n * b.use[r] * e;
    for (const r in b.prod) if (r !== "power") gross[r] += n * b.prod[r] * prodMult(r, b) * e;
  }
  /* 4. market */
  const supplyRatio = apiNeed > 0 ? ratio.compound : 1;
  gross.compound -= apiNeed * supplyRatio;
  let rev = 0, out = 0;
  for (const id in drugs) { rev += drugs[id].rev * supplyRatio; out += drugs[id].out * supplyRatio; }
  for (const id in gens) { rev += gens[id].rev * supplyRatio; out += gens[id].out * supplyRatio; }
  gross.funding += rev;
  /* policies that cost money */
  if (S.policies.dsmb) gross.funding -= Math.max(0, P.funding + rev) * 0.004;
  if (S.policies.cab) gross.funding -= Math.max(0, P.funding + rev) * 0.003;
  /* 5. integrate */
  for (const r of RES_ORDER) {
    if (r === "power") continue;
    const before = res[r];
    res[r] = clamp(res[r] + gross[r] * dt, 0, capOf(r));
    if (res[r] > before) S.stats.produced[r] = (S.stats.produced[r] || 0) + (res[r] - before);
    RATES[r] = gross[r];
  }
  res.power = supply - demand; RATES.power = 0;
  S.outcomes += out * dt; S.outcomesTotal += out * dt;
  for (const id in drugs) { const k = S.cards[id]; if (!k) continue; const d = drugs[id];
    k.rev += d.rev * supplyRatio * dt; k.out += d.out * supplyRatio * dt; if (d.share > k.peak) k.peak = d.share; }
  LAST_ECON = { drugs, gens, supply: supplyRatio, rev, out, powerSupply: supply, powerDemand: demand, powerEff: pEff, eff };
  /* 6. reputation drifts toward the target set by your conduct */
  const tgt = repTarget();
  S.reputation += (tgt - S.reputation) * (1 - Math.exp(-0.0025 * dt));
  S.stats.maxRep = Math.max(S.stats.maxRep || 0, S.reputation);
  if (S.shortage > 0) S.shortage = Math.max(0, S.shortage - dt);
  /* 7. pipeline */
  for (const sc of S.screens.slice()) {
    sc.prog += dt / sc.dur;
    if (sc.prog >= 1) { S.screens.splice(S.screens.indexOf(sc), 1); finishScreen(sc); }
  }
  if (S.auto.screen && S.auto.screenTarget && S.auto.screenCond) while (S.screens.length < screenSlots() && startScreen(S.auto.screenTarget, S.auto.screenCond));
  for (const c of S.cands) {
    if (c.running) { c.prog += dt / c.dur; if (c.prog >= 1) finishStage(c); }
    else if (c.auto && NEXT[c.stage] && NEXT[c.stage] !== "market" && !["failed","terminated","withdrawn","market"].includes(c.stage)) startStage(c);
    if (c.stage === "market" && c.marketDay != null && S.day - c.marketDay > 2 * YEAR) c.est = { eff: [c.tr.eff, c.tr.eff], safe: [c.tr.safe, c.tr.safe], abuse: [c.tr.abuse, c.tr.abuse] };
  }
  /* 8. events */
  rollEvents(dt);
  if (S.tier >= 5 && has("t_acquisitions") && (S.acq.length === 0 || S.day - S.acqDay > 180)) refreshAcq();
  checkAch();
}

function repTarget() {
  let t = 30 + leg("l_standing") + Math.min(15, S.runStats.approved * 0.6) + Math.min(10, S.shifts * 2);
  for (const id in S.policies) if (S.policies[id] && POL[id]) t += POL[id].rep;
  return clamp(t, 0, 100);
}

/* ---------- events ---------- */
function rollEvents(dt) {
  if (S.events.length >= 3) return;
  const sev = S.policies.dsmb ? 0.5 : 1;
  for (const c of marketed()) {
    let p = 0.25 / YEAR * dt * clamp((100 - c.tr.safe) / 40, 0.2, 2.5);
    if (S.policies.fasttrack) p *= 1.5;
    if (S.policies.skipext) p *= 2.5;
    if (Math.random() < p) { pushEvent("sideeffect", c); return; }
    const sch = schedule(c.tr.abuse);
    if (sch && Math.random() < 0.15 / YEAR * dt * (sch === "CII" ? 2 : 1)) { pushEvent("diversion", c); return; }
    if (Math.random() < 0.05 / YEAR * dt) { pushEvent(Math.random() < 0.5 ? "newindication" : "testimonial", c); return; }
    if (Math.random() < 0.06 / YEAR * dt) { pushEvent("competitor", c); return; }
  }
  const nGen = Object.keys(S.generics).length + marketed().length;
  if (nGen && Math.random() < 0.08 / YEAR * dt * Math.min(5, nGen)) { pushEvent("contamination"); return; }
  if (S.tier >= 3 && Math.random() < 0.05 / YEAR * dt) { pushEvent("shortage"); return; }
  let h = 0;
  if (S.policies.aggressive) h += 0.35; if (S.policies.pricehike) h += 0.45;
  if (S.policies.fasttrack) h += 0.2; if (S.policies.skipext) h += 0.3;
  if (h && Math.random() < h / YEAR * dt * sev) { pushEvent(S.policies.aggressive || S.policies.pricehike ? "lawsuit" : "whistle"); return; }
  if (S.policies.overtime && Math.random() < 0.6 / YEAR * dt) { pushEvent("burnout"); return; }
}
function pushEvent(type, c) {
  const e = { id: uid(), type, cand: c ? c.id : null, day: S.day, t: Date.now() };
  if (type === "competitor") e.cond = c.cond;
  if (type === "newindication") {
    const t = TGT[c.target], opts = t.conds.filter(k => k !== c.cond && COND[k].tier <= S.tier);
    if (!opts.length) return;
    e.newCond = pick(opts);
  }
  S.events.push(e); S.eventsSeen++;
  sfxEvt("alert");
  logMsg(eventText(e), "warn");
  notify("Incident", eventText(e));
}
function eventText(e) {
  const c = e.cand && S.cands.find(x => x.id === e.cand);
  return EVENT_TEXT[e.type].replace("{drug}", c ? drugLabel(c) : "a product").replace("{company}", "Synapse Inc.").replace("{cond}", e.cond ? COND[e.cond].short : "");
}
function drugRev(c) { const d = LAST_ECON.drugs[c && c.id]; return d ? d.rev : 0; }
function fundIncome() { return Math.max(RATES.funding || 0, LAST_ECON.rev || 0, 1); }
function eventChoices(e) {
  const c = e.cand && S.cands.find(x => x.id === e.cand);
  const pv = has("t_pv") ? 0.6 : 1, sev = S.policies.dsmb ? 0.5 : 1, inc = fundIncome();
  switch (e.type) {
    case "sideeffect": return [
      { k: "label", t: "Update the label and alert prescribers", d: `Costs ${fmt$(inc * 60 * pv)}. Market share −10%. Reputation +2.`, safe: true },
      { k: "study", t: "Commission a safety study", d: `Costs ${fmtN((RATES.data || 0) * 240 + 1e3)} research data. The signal may not be real.` },
      { k: "recall", t: "Voluntarily withdraw the drug", d: "Patients are switched safely. Reputation +6." },
      { k: "hide", t: "Say nothing", d: "Half the time nothing happens. Otherwise: scandal, fine and forced recall.", bad: true }];
    case "diversion": return [
      { k: "rems", t: "Fund prescriber education and a REMS programme", d: `Costs ${fmt$(inc * 90)}. Revenue −5%.`, safe: true },
      { k: "adf", t: "Develop an abuse-deterrent formulation", d: `Costs ${fmt$(inc * 200)} and ${fmtN((RATES.data || 0) * 300 + 1e4)} data. Misuse potential −15.` },
      { k: "ignore", t: "Take no action", d: "Risk regulatory action and a reputation hit.", bad: true }];
    case "contamination": return [
      { k: "recallbatch", t: "Recall and destroy the batch", d: "Lose 30% of your API stock. Reputation +1.", safe: true },
      { k: "release", t: "Release it anyway", d: "Likely fine and serious reputation damage.", bad: true }];
    case "lawsuit": return [
      { k: "settle", t: "Settle", d: `Pay ${fmt$(Math.max(S.res.funding * 0.1 * sev, inc * 120))}.`, safe: true },
      { k: "fight", t: "Fight it in court", d: "50/50: win (+2 reputation) or lose (25% of funding, −10 reputation)." },
      { k: "reform", t: "Settle and end aggressive practices", d: "Pay the settlement, switch off aggressive marketing and price hikes. Reputation +5." }];
    case "whistle": return [
      { k: "audit", t: "Commission an independent audit", d: "Switches off fast-track enrolment and skipped safety extensions. Reputation +3.", safe: true },
      { k: "deny", t: "Deny everything", d: "Half the time it blows over; otherwise a scandal.", bad: true }];
    case "newindication": return [
      { k: "trial", t: `Start a supplemental programme for ${COND[e.newCond].short}`, d: "Adds a candidate at Phase II with known safety." , safe: true },
      { k: "decline", t: "Not now", d: "Nothing happens." }];
    case "testimonial": return [
      { k: "thanks", t: "Thank them publicly", d: "Reputation +4.", safe: true },
      { k: "fund", t: "Fund their peer-support programme", d: `Costs ${fmt$(inc * 60)}. Reputation +8, a burst of patient outcomes.` }];
    case "competitor": return [
      { k: "accept", t: "Compete on evidence", d: "Your share in this condition falls 12%.", safe: true },
      { k: "h2h", t: "Run a head-to-head trial", d: `Costs ${fmt$(inc * 150)}. If your drug is better, share rises 10%; if not, it falls 20%.` }];
    case "shortage": return [
      { k: "premium", t: "Pay a supply premium", d: `Costs ${fmt$(inc * 80)}.`, safe: true },
      { k: "ration", t: "Ration production", d: "API production halved for 180 days." }];
    case "burnout": return [
      { k: "hire", t: "Hire replacements and end overtime", d: `Costs ${fmt$(inc * 40)}. The overtime policy is switched off.`, safe: true },
      { k: "push", t: "Keep pushing", d: "Lose 10% of your scientists.", bad: true }];
  }
  return [{ k: "ok", t: "Acknowledge", d: "" }];
}
function resolveEvent(id, k) {
  const i = S.events.findIndex(e => e.id === id); if (i < 0) return;
  const e = S.events[i]; S.events.splice(i, 1);
  const c = e.cand && S.cands.find(x => x.id === e.cand);
  const pv = has("t_pv") ? 0.6 : 1, sev = S.policies.dsmb ? 0.5 : 1, inc = fundIncome();
  const spend = v => { S.res.funding = Math.max(0, S.res.funding - v); };
  const rep = v => { S.reputation = clamp(S.reputation + v, 0, 100); };
  const scandal = (why) => { S.stats.scandals++; rep(-20 * sev); spend(S.res.funding * 0.2 * sev); logMsg("SCANDAL: " + why, "bad"); hist("scandal", "Scandal", why[0].toUpperCase() + why.slice(1)); sfxEvt("scandal"); };
  const withdraw = (forced) => { if (c && c.stage === "market") { c.stage = "withdrawn"; S.stats.recalls++; logMsg(`${drugLabel(c)} was withdrawn from the market${forced ? " by the regulator" : ""}.`, "bad");
    hist("recall", `${drugLabel(c)} withdrawn`, forced ? "Ordered off the market by the regulator" : "Voluntary recall after a safety signal", c.id); cardStatus(c, "withdrawn"); } };
  switch (k) {
    case "label": spend(inc * 60 * pv); if (c) c.shareMod *= 0.9; rep(2); logMsg(`Label updated for ${c ? drugLabel(c) : "the drug"}.`, ""); break;
    case "study": S.res.data = Math.max(0, S.res.data - ((RATES.data || 0) * 240 + 1e3)); if (Math.random() < 0.6) logMsg("The safety study found no causal link. Signal closed.", "good"); else { if (c) c.shareMod *= 0.88; rep(-4); logMsg("The safety study confirmed the signal. Label updated.", "warn"); } break;
    case "recall": withdraw(false); rep(6); S.msgFlags.recalled = true; break;
    case "hide": if (Math.random() < 0.5) logMsg("The signal went unnoticed… this time.", "warn"); else { scandal(`Synapse Inc. hid safety data on ${c ? drugLabel(c) : "a drug"}.`); withdraw(true); } break;
    case "rems": spend(inc * 90); if (c) c.revMod *= 0.95; rep(1); break;
    case "adf": spend(inc * 200); S.res.data = Math.max(0, S.res.data - ((RATES.data || 0) * 300 + 1e4)); if (c) c.tr.abuse = clamp(c.tr.abuse - 15, 0, 99); logMsg("Abuse-deterrent formulation launched.", "good"); break;
    case "ignore": if (Math.random() < 0.5) { rep(-12 * sev); if (c) c.revMod *= 0.8; logMsg("Regulators restricted distribution.", "bad"); } break;
    case "recallbatch": S.res.compound *= 0.7; rep(1); break;
    case "release": if (Math.random() < 0.7) scandal("contaminated product reached pharmacies."); break;
    case "settle": spend(Math.max(S.res.funding * 0.1 * sev, inc * 120)); break;
    case "reform": spend(Math.max(S.res.funding * 0.1 * sev, inc * 120)); S.policies.aggressive = false; S.policies.pricehike = false; rep(5); break;
    case "fight": if (Math.random() < 0.5) { rep(2); logMsg("Synapse Inc. won in court.", "good"); } else { spend(S.res.funding * 0.25 * sev); rep(-10 * sev); logMsg("Synapse Inc. lost in court.", "bad"); } break;
    case "audit": S.policies.fasttrack = false; S.policies.skipext = false; rep(3); break;
    case "deny": if (Math.random() < 0.5) scandal("trial shortcuts exposed in the press."); break;
    case "trial": if (c) { const n = makeCandidate(c.target, e.newCond, { origin: "supplement" }); n.tr = { ...c.tr }; n.tr.eff = clamp(c.tr.eff + Math.round(gauss() * 8), 5, 98);
      n.est = { safe: [c.tr.safe, c.tr.safe], abuse: [c.tr.abuse, c.tr.abuse] }; reveal(n, 20, 0, 0); n.stage = "p1"; n.code = c.code + "s"; n.patentDay = c.patentDay; S.cands.push(n);
      logMsg(`Supplemental programme ${n.code} for ${COND[e.newCond].short} is ready for Phase II.`, "good"); } break;
    case "thanks": rep(4); break;
    case "fund": spend(inc * 60); rep(8); S.outcomes += (LAST_ECON.out || 1) * 120; S.outcomesTotal += (LAST_ECON.out || 1) * 120; break;
    case "accept": for (const d of marketed()) if (d.cond === e.cond) d.shareMod *= 0.88; break;
    case "h2h": spend(inc * 150); for (const d of marketed()) if (d.cond === e.cond) d.shareMod *= d.tr.eff >= COND[d.cond].bar + 6 ? 1.1 : 0.8; break;
    case "premium": spend(inc * 80); break;
    case "ration": S.shortage = 180; break;
    case "hire": spend(inc * 40); S.policies.overtime = false; break;
    case "push": for (const id of ["chemist","tech","postdoc"]) S.b[id] = Math.floor((S.b[id] || 0) * 0.9); break;
  }
}
function autoResolve() {
  for (const e of S.events.slice()) {
    if (S.day - e.day < 30) continue;
    const ch = eventChoices(e), safe = ch.find(x => x.safe) || ch[0];
    resolveEvent(e.id, safe.k);
    logMsg(`Auto-resolved: ${safe.t}.`, "");
  }
}

/* ---------- acquisitions ---------- */
function refreshAcq() {
  S.acqDay = S.day; S.acq = [];
  const tg = TARGETS.filter(t => t.tier <= S.tier);
  for (let i = 0; i < 3; i++) {
    const t = pick(tg), cond = pick(t.conds.filter(k => COND[k].tier <= S.tier)) || t.conds[0];
    const stage = pick(["pc", "p1", "p1", "p2"]);
    const price = Math.max(5e7, fundIncome() * 900) * (stage === "p2" ? 3 : stage === "p1" ? 1.8 : 1) * rnd(0.8, 1.3);
    S.acq.push({ id: uid(), name: pick(LAB_PREFIX) + " " + pick(LAB_SUFFIX), target: t.id, cond, stage, price, bonus: Math.round(rnd(0, 6)) });
  }
}
function buyAcq(id) {
  const a = S.acq.find(x => x.id === id); if (!a || S.res.funding < a.price) return false;
  S.res.funding -= a.price;
  const c = makeCandidate(a.target, a.cond, { origin: "acq", bonus: a.bonus });
  /* the listed stage is the next one to run: the lab has completed the ones before it */
  const idx = ["lead", "pc", "p1", "p2"].indexOf(a.stage);
  if (idx >= 2) reveal(c, 30, 20, 24);
  if (idx >= 3) reveal(c, 26, 10, 12);
  c.stage = idx === 1 ? "lead" : idx === 2 ? "pc" : "p1";
  c.patentDay = S.day - 365;
  S.cands.push(c); S.acq = S.acq.filter(x => x !== a);
  logMsg(`Acquired ${a.name} and its programme ${c.code} (${COND[a.cond].short}).`, "great");
  S.res.data = Math.min(capOf("data"), S.res.data + (RATES.data || 0) * 120);
  return true;
}

/* ---------- repurposing ---------- */
function repurposeAvail() { return REPURPOSE.filter(r => COND[r.cond].tier <= S.tier && (S.generics[r.med] || r.med === "psilocybin") && !S.cands.some(c => c.med === r.med && c.cond === r.cond && !["failed","terminated"].includes(c.stage))); }
function repurposeCost() { return { funding: 2e6 * costScale(), data: 2e5 * costScale() }; }
function startRepurpose(medId, condId) {
  const r = REPURPOSE.find(x => x.med === medId && x.cond === condId); if (!r) return false;
  const cost = repurposeCost(); if (!canAfford(cost)) return false;
  pay(cost);
  const m = MED[medId];
  const tid = { ketamine: "nmda", prazosin: "a2a", propranolol: "a2a", naltrexone: "opioidmod", lisdexamfetamine: "dat", olanzapine: "d2a", guanfacine: "a2a",
    clonidine: "a2a", modafinil: "h3", varenicline: "nachr", quetiapine: "d2a", lithium: "moodion", pregabalin: "gabaa", bupropion: "dat", aripiprazole: "d2p", psilocybin: "psyched" }[medId] || "sert";
  const c = makeCandidate(tid, condId, { origin: "repurpose", med: medId });
  const abuse = { CII: 66, CIII: 52, CIV: 36, CV: 25, CI: 30, "": 4 }[m.sch] || 4;
  c.tr.abuse = abuse; c.tr.safe = clamp(c.tr.safe + 10, 0, 95);
  c.est.safe = [c.tr.safe, c.tr.safe]; c.est.abuse = [abuse, abuse]; reveal(c, 30, 0, 0);
  c.stage = "p1"; c.code = m.name.slice(0, 3).toUpperCase() + "-R" + String(S.nextCode++).padStart(2, "0");
  S.cands.push(c);
  logMsg(`Repurposing programme ${c.code}: ${m.name} for ${COND[condId].short}. Ready for Phase II.`, "good");
  return true;
}

/* ---------- prestige ---------- */
function shiftNeed() { return 1e9 * Math.pow(25, S.shifts); }
function legacyGain() {
  if (S.outcomes < shiftNeed()) return 0;
  return Math.floor(6 * Math.pow(S.outcomes / 1e9, 0.4) * (S.shifts >= 6 ? 1.25 : 1));
}
function canShift() { return has("t_paradigm") && S.outcomes >= shiftNeed(); }
function paradigmShift() {
  if (!canShift()) return false;
  const gain = legacyGain();
  const keep = { created: S.created, playTime: S.playTime, outcomesTotal: S.outcomesTotal, ach: S.ach, stats: S.stats, legacy: S.legacy + gain,
    legacyUp: S.legacyUp, shifts: S.shifts + 1, legacyEarned: S.legacyEarned + gain, techs: S.techs,
    history: S.history, cards: S.cards, cardNo: S.cardNo };
  keep.stats.shiftsAt = (keep.stats.shiftsAt || []).concat([Date.now()]);
  const era = ERAS[Math.min(keep.shifts, ERAS.length - 1)].name;
  S = freshRun(keep);
  logMsg(`PARADIGM SHIFT. Psychiatry enters the ${era}. +${gain} Scientific Legacy.`, "great");
  hist("shift", `Paradigm Shift: the ${era}`, `+${gain} Scientific Legacy`);
  return gain;
}
function buyLegacy(id) {
  const l = LEG[id], cur = S.legacyUp[id] || 0;
  if (l.max && cur >= l.max) return false;
  const c = legCost(l); if (S.legacy < c) return false;
  S.legacy -= c; S.legacyUp[id] = cur + 1; return true;
}

/* ---------- achievements ---------- */
const ACH = [];
(function buildAch() {
  const RN = { funding: "Funding", data: "Research data", reagents: "Reagents", compound: "API", participants: "Participants", neural: "Neural maps" };
  const tiers = [1e2, 1e4, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21];
  for (const r in RN) tiers.forEach((v, i) => { if (r === "neural" && i > 5) return; if (r === "participants" && i > 6) return;
    ACH.push({ id: `p_${r}_${i}`, name: `${RN[r]} ${["I","II","III","IV","V","VI","VII","VIII"][i]}`, desc: `Produce ${fmtN(r === "neural" || r === "participants" ? v / 100 : v)} ${RN[r].toLowerCase()} in total.`,
      test: () => (S.stats.produced[r] || 0) >= (r === "neural" || r === "participants" ? v / 100 : v) }); });
  [10, 50, 100, 250, 500, 1000, 2500, 5000].forEach((v, i) => ACH.push({ id: `b_${i}`, name: ["First hires","Growing team","Campus","Research park","Industrial scale","Megacorp","Continental","Planetary"][i],
    desc: `Own ${v} facilities at once.`, test: () => totalBuildings() >= v }));
  [1, 10, 50, 200, 1000, 5000].forEach((v, i) => ACH.push({ id: `s_${i}`, name: ["First hit","Hit list","Library builder","Chemical space","Exhaustive search","Every corner"][i], desc: `Run ${v} screening campaigns.`, test: () => S.stats.screened >= v }));
  [1, 5, 10, 25, 50, 100, 250].forEach((v, i) => ACH.push({ id: `a_${i}`, name: ["First approval","Portfolio","Franchise","Pharmacopoeia","Half a century","Centurion","Standard of care"][i], desc: `Get ${v} drug${v > 1 ? "s" : ""} approved (all runs).`, test: () => S.stats.approved >= v }));
  [1, 5, 10, 15, 20, CONDITIONS.length].forEach((v, i) => ACH.push({ id: `c_${i}`, name: ["A start","Broad psychiatry","Many minds","Comprehensive","Nearly everything","Every condition"][i], desc: `Have approved drugs for ${v} different conditions.`, test: () => Object.keys(S.stats.condsServed).length >= v }));
  [1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21, 1e24, 1e30].forEach((v, i) => ACH.push({ id: `o_${i}`, name: `Lives improved ${["I","II","III","IV","V","VI","VII","VIII","IX"][i]}`, desc: `Reach ${fmtN(v)} lifetime patient outcomes.`, test: () => S.outcomesTotal >= v }));
  [2, 5, 9, REGIONS.length].forEach((v, i) => ACH.push({ id: `r_${i}`, name: ["Across the border","Multinational","Global","Everywhere"][i], desc: `Sell in ${v} regions at once.`, test: () => Object.keys(S.regions).filter(k => S.regions[k]).length >= v }));
  [1, 10, 25, 50].forEach((v, i) => ACH.push({ id: `g_${i}`, name: ["Generic start","Essential medicines","Formulary","Everything off-patent"][i], desc: `License ${v} generic medicines at once.`, test: () => Object.keys(S.generics).length >= v }));
  [1, 2, 3, 5, 8, 12, 20].forEach((v, i) => ACH.push({ id: `x_${i}`, name: ["Paradigm shift","New era","Revolutionary","Renaissance","Visionary","Immortal legacy","Beyond eras"][i], desc: `Complete ${v} Paradigm Shift${v > 1 ? "s" : ""}.`, test: () => S.shifts >= v }));
  [2, 3, 4, 5, 6].forEach(v => ACH.push({ id: `t_${v}`, name: TIERS[v - 1].name, desc: `Reach Tier ${v}.`, test: () => S.tier >= v }));
  ACH.push({ id: "rep80", name: "Trusted", desc: "Reach 80 reputation.", test: () => S.reputation >= 80 });
  ACH.push({ id: "rep95", name: "Beyond reproach", desc: "Reach 95 reputation.", test: () => S.reputation >= 95 });
  ACH.push({ id: "clean", name: "Clean sweep", desc: "Have every good-conduct policy on and every corner-cutting policy off (at least 6 good).", test: () => POLICIES.filter(p => p.good && S.policies[p.id]).length >= 6 && !POLICIES.some(p => !p.good && S.policies[p.id]) });
  ACH.push({ id: "ideal", name: "Ideal molecule", desc: "Market a drug with efficacy ≥ 80, safety ≥ 80 and misuse potential ≤ 5.", test: () => marketed().some(c => c.tr.eff >= 80 && c.tr.safe >= 80 && c.tr.abuse <= 5) });
  ACH.push({ id: "p3fail", name: "Lessons learned", desc: "Have a candidate fail Phase III. It happens to everyone.", test: () => !!S.msgFlags.p3fail });
  ACH.push({ id: "recall", name: "Patients first", desc: "Voluntarily withdraw a drug after a safety signal.", test: () => !!S.msgFlags.recalled });
  ACH.push({ id: "clicks1", name: "Hands on", desc: "Perform 1,000 manual actions.", test: () => S.stats.clicks >= 1000 });
  ACH.push({ id: "clicks2", name: "Bench veteran", desc: "Perform 10,000 manual actions.", test: () => S.stats.clicks >= 10000 });
  ACH.push({ id: "play1", name: "Committed", desc: "Play for 10 hours.", test: () => S.playTime >= 36000 });
  ACH.push({ id: "play2", name: "Career", desc: "Play for 100 hours.", test: () => S.playTime >= 360000 });
  ACH.push({ id: "repurp", name: "Old drug, new trick", desc: "Get a repurposed medicine approved for a new indication.", test: () => S.cands.some(c => c.origin === "repurpose" && c.stage === "market") });
  ACH.push({ id: "bci", name: "Mind and machine", desc: "Market a closed-loop BCI therapy.", test: () => S.cands.some(c => c.target === "bci" && c.stage === "market") });
  ACH.push({ id: "access", name: "Health for all", desc: "Sell in 5 lower-income regions with tiered access pricing on.", test: () => S.policies.access && REGIONS.filter(r => r.lmic && S.regions[r.id]).length >= 5 });
})();
function totalBuildings() { let n = 0; for (const k in S.b) n += S.b[k]; return n; }
let achCheckT = 0;
function checkAch() {
  achCheckT++; if (achCheckT % 5) return;
  const got = [];
  for (const a of ACH) if (!S.ach[a.id] && a.test()) { S.ach[a.id] = Date.now(); logMsg(`Achievement: ${a.name}. ${a.desc}`, "great"); got.push(a.name); }
  if (got.length) { sfxEvt("achieve"); notify(got.length > 1 ? got.length + " achievements" : "Achievement", got.length > 2 ? got.slice(0, 2).join(", ") + " and more" : got.join(", ")); }
}

/* ---------- player actions ---------- */
function clickAction(id) {
  const a = ACTIONS.find(x => x.id === id); if (!a) return 0;
  if (!canAfford(a.cost)) return 0;
  pay(a.cost);
  let g = a.base * leg("l_click") * globalMult();
  if (id === "assay" && has("t_assays")) g *= 3;
  if (id === "pitch" && has("t_pitchdeck")) g *= 1.5;
  g += Math.max(0, RATES[a.res] || 0) * 0.04;
  const before = S.res[a.res];
  S.res[a.res] = Math.min(capOf(a.res), S.res[a.res] + g);
  S.stats.produced[a.res] = (S.stats.produced[a.res] || 0) + (S.res[a.res] - before);
  S.stats.clicks++;
  return g;
}
function buyBuilding(id, n) {
  const b = BLD[id]; if (!b || !bUnlocked(b)) return 0;
  if (n === "max") n = maxAfford(b);
  if (!n) return 0;
  const cost = bCost(b, n); if (!canAfford(cost)) return 0;
  pay(cost); S.b[id] = (S.b[id] || 0) + n; return n;
}
function sellBuilding(id) { if ((S.b[id] || 0) > 0) { S.b[id]--; return true; } return false; }
function buyTech(id) {
  const t = TECH[id]; if (!t || S.techs[id] || !techVisible(t)) return false;
  if (!canAfford(t.cost)) return false;
  pay(t.cost); S.techs[id] = true;
  if (t.unlocksTier) { const up = t.unlocksTier > S.tier; S.tier = Math.max(S.tier, t.unlocksTier); logMsg(`TIER ${t.unlocksTier}: ${TIERS[t.unlocksTier - 1].name}. ${TIERS[t.unlocksTier - 1].desc}`, "great"); if (up) hist("tier", `Tier ${t.unlocksTier}: ${TIERS[t.unlocksTier - 1].name}`, TIERS[t.unlocksTier - 1].desc); }
  else logMsg(`Research complete: ${t.name}.`, "good");
  if (id === "t_connectome" && !(S.res.neural > 0)) S.res.neural = 5;
  return true;
}
function buyRepeat(id) {
  const r = REP[id]; if (!r || r.tier > S.tier) return false;
  const c = repCost(r); if (!canAfford(c)) return false;
  pay(c); S.rep[id] = lv(id) + 1; return true;
}
function buyStorage(res) {
  if (!has("t_storage")) return false;
  const c = storageCost(res); if (!canAfford(c)) return false;
  pay(c); S.stor[res] = (S.stor[res] || 0) + 1; return true;
}
function buyRegion(id) {
  const r = REG[id]; if (!r || S.regions[id] || r.tier > S.tier) return false;
  if (id === "canada" && !has("t_canada")) return false;
  if (S.res.funding < r.cost) return false;
  S.res.funding -= r.cost; S.regions[id] = true;
  logMsg(`Market access secured: ${r.name}.`, "great"); return true;
}
function licenseGeneric(id) {
  const m = MED[id]; if (!m || !has("t_generics") || S.generics[id] || !genericUnlocked(m)) return false;
  const c = genLicenseCost(m); if (!canAfford(c)) return false;
  pay(c); S.generics[id] = 1; logMsg(`Generic licence: ${m.name}${m.sch ? " (Schedule " + m.sch.slice(1) + ")" : ""}.`, "good"); return true;
}
function upgradeGeneric(id) {
  const m = MED[id]; if (!S.generics[id]) return false;
  const c = genUpCost(m); if (!canAfford(c)) return false;
  pay(c); S.generics[id]++; return true;
}
function reformulate(c) {
  if (!has("t_lifecycle") || c.stage !== "market" || c.er) return false;
  const cost = { funding: drugRev(c) * 400 + 1e6, data: (RATES.data || 0) * 200 + 1e5 };
  if (!canAfford(cost)) return false;
  pay(cost); c.er = true; if (S.cards[c.id]) S.cards[c.id].er = true; logMsg(`${c.name} XR${c.brand ? " (" + c.brand + " XR)" : ""}: extended-release reformulation approved. +5 years of exclusivity.`, "good"); return true;
}
function erCost(c) { return { funding: drugRev(c) * 400 + 1e6, data: (RATES.data || 0) * 200 + 1e5 }; }
function withdrawDrug(c) { if (c.stage !== "market") return; c.stage = "withdrawn"; logMsg(`${drugLabel(c)} was discontinued.`, ""); hist("recall", `${drugLabel(c)} discontinued`, "Taken off the market by Synapse Inc.", c.id); cardStatus(c, "withdrawn"); }
function setPolicy(id, on) {
  const p = POL[id]; if (!p || !has(p.req)) return false;
  S.policies[id] = !!on; logMsg(`Policy ${on ? "adopted" : "ended"}: ${p.name}.`, p.good === on ? "good" : "warn"); return true;
}

/* ---------- formatting ---------- */
function fmtN(x, dp) {
  if (x == null || !isFinite(x)) return x === Infinity ? "∞" : "0";
  const neg = x < 0; x = Math.abs(x);
  let s;
  if (x < 1000) s = x < 10 && dp !== 0 ? (Math.round(x * 100) / 100).toString() : x < 100 && dp !== 0 ? (Math.round(x * 10) / 10).toString() : Math.floor(x).toString();
  else {
    const e = Math.floor(Math.log10(x));
    if (NOTATION === "scientific" || (e >= SUFFIX.length * 3 && NOTATION !== "engineering")) s = (x / Math.pow(10, e)).toFixed(2) + "e" + e;
    else if (NOTATION === "engineering") { const e3 = Math.floor(e / 3) * 3; s = (x / Math.pow(10, e3)).toFixed(e - e3 === 2 ? 0 : e - e3 === 1 ? 1 : 2) + "e" + e3; }
    else { const k = Math.floor(e / 3), v = x / Math.pow(1000, k); s = v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + SUFFIX[k]; }
  }
  return (neg ? "−" : "") + s;
}
const fmt$ = x => "$" + fmtN(x);
function fmtRes(r, x) { return r === "funding" ? fmt$(x) : fmtN(x) + (RESOURCES[r].unit || ""); }
function fmtTime(sec) {
  sec = Math.max(0, sec);
  if (sec < 60) return Math.ceil(sec) + "s";
  if (sec < 3600) return Math.floor(sec / 60) + "m " + String(Math.floor(sec % 60)).padStart(2, "0") + "s";
  if (sec < 86400) return Math.floor(sec / 3600) + "h " + String(Math.floor(sec % 3600 / 60)).padStart(2, "0") + "m";
  return Math.floor(sec / 86400) + "d " + Math.floor(sec % 86400 / 3600) + "h";
}
function gameDate(day) {
  const d = new Date(START_DATE + Math.floor(day) * 86400000);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}
function fmtYears(days) { return (days / YEAR).toFixed(1) + " yr"; }

/* hooks the UI fills in */
let onLog = null;
let sfxEvt = () => {};
let notify = () => {};
