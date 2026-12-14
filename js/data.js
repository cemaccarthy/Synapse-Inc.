/* ==========================================================================
   SYNAPSE INC. — game data
   Everything the game is built from: resources, facilities, research, the
   conditions you can develop treatments for, receptor targets, the reference
   formulary of real psychiatric medications, policies, regions and legacy.
   Novel compounds are fictional ("SX-014"); real medications appear as
   market comparators, as the generics portfolio and in the formulary.
   ========================================================================== */
"use strict";

const TIERS = [
  { n: 1, name: "Garage Lab",            short: "Garage",      desc: "A rented unit, a fume hood and a business plan. Run assays by hand and hire your first chemists." },
  { n: 2, name: "Preclinical Research",  short: "Preclinical", desc: "Automated screening, computer modelling and receptor targets. Turn data into drug candidates." },
  { n: 3, name: "Clinical Trials",       short: "Clinical",    desc: "Phase I to III. Recruit participants, run trials and find out what your compounds really do." },
  { n: 4, name: "Regulatory & Market",   short: "Market",      desc: "Approval reviews, GMP manufacturing, generics and the first sales region." },
  { n: 5, name: "Global Scale",          short: "Global",      desc: "International markets, acquisitions, lifecycle management and generic competition." },
  { n: 6, name: "Frontier Science",      short: "Frontier",    desc: "Neural mapping, precision psychiatry and brain–computer interfaces. Aim for a paradigm shift." }
];

/* ---------- resources ---------- */
const RESOURCES = {
  funding:      { name: "Funding",            sym: "$",  unit: "",     color: "green",  cap: false, tier: 1, desc: "Investor money at first, drug sales later. Pays for almost everything." },
  data:         { name: "Research Data",      sym: "RD", unit: " TB",  color: "cyan",   cap: 400,   tier: 1, desc: "Produced by scientists and instruments. Spent on research, screening and optimisation." },
  reagents:     { name: "Reagents",           sym: "Rg", unit: " L",   color: "yellow", cap: 200,   tier: 1, desc: "Solvents, building blocks and buffers. Consumed by labs and synthesis." },
  power:        { name: "Lab Power",          sym: "kW", unit: " kW",  color: "orange", cap: false, tier: 1, net: true, desc: "Net electrical capacity. Instruments slow down when demand exceeds supply." },
  compound:     { name: "API Compound",       sym: "API",unit: " g",   color: "purple", cap: 60,    tier: 2, desc: "Active pharmaceutical ingredient. Needed for trials and to supply marketed drugs." },
  participants: { name: "Trial Participants", sym: "Pt", unit: "",     color: "blue",   cap: 120,   tier: 3, desc: "Volunteers who consent to take part in trials. Recruited through clinics; the bottleneck for trials." },
  neural:       { name: "Neural Maps",        sym: "NM", unit: "",     color: "accent2",cap: 50,    tier: 6, desc: "Whole-brain circuit maps. Fuel frontier research and precision psychiatry." }
};
const RES_ORDER = ["funding", "data", "reagents", "power", "compound", "participants", "neural"];

/* ---------- facilities (Space-Company style production buildings) ----------
   prod: resource per second each; use: resource per second each (inputs);
   kw: power drawn each (negative = generates); cost: base cost; m: cost multiplier */
const BUILDINGS = [
  /* funding */
  { id: "grantwriter", res: "funding", name: "Grant Writer",          prod: { funding: 0.6 },  use: {}, kw: 0, cost: { funding: 12 }, m: 1.12, req: null,
    desc: "Drafts small-business research grant applications around the clock.", sfx: "pen" },
  { id: "angel",       res: "funding", name: "Angel Investor",        prod: { funding: 4.5 },  use: {}, kw: 0, cost: { funding: 160, data: 15 }, m: 1.13, req: "t_pitchdeck",
    desc: "A former founder who believes in better psychiatric care. Writes cheques monthly." },
  { id: "vc",          res: "funding", name: "Venture Partner",       prod: { funding: 32 },   use: {}, kw: 0, cost: { funding: 3200, data: 450 }, m: 1.14, req: "t_seriesA",
    desc: "A biotech-focused venture fund with a seat on your board." },
  { id: "publicgrant", res: "funding", name: "Public Research Grant", prod: { funding: 190 },  use: {}, kw: 0, cost: { funding: 4.5e4, data: 9e3 }, m: 1.14, req: "t_publicgrants",
    desc: "Peer-reviewed public funding. Scales with your reputation.", repScaled: true },
  { id: "licensing",   res: "funding", name: "Licensing Deal",        prod: { funding: 1500 }, use: {}, kw: 0, cost: { funding: 9e5, data: 2.2e5 }, m: 1.145, req: "t_bizdev",
    desc: "Out-license platform technology to larger partners for royalties." },
  { id: "sovereign",   res: "funding", name: "Strategic Fund Partner",prod: { funding: 1.4e4 },use: {}, kw: 0, cost: { funding: 2.2e7, data: 6e6 }, m: 1.15, req: "t_globalcap",
    desc: "Long-horizon institutional capital that funds decade-long programmes." },
  { id: "consortium",  res: "funding", name: "Philanthropic Consortium", prod: { funding: 1.6e5 }, use: {}, kw: 0, cost: { funding: 4e8, data: 1.2e8, neural: 40 }, m: 1.155, req: "t_mission",
    desc: "Foundations pooling money to end the global burden of mental illness." },

  /* research data */
  { id: "chemist",   res: "data", name: "Bench Chemist",        prod: { data: 0.25 }, use: { reagents: 0.1 }, kw: 0, cost: { funding: 25 }, m: 1.12, req: null,
    desc: "Runs binding assays by hand. Uses a few reagents." },
  { id: "tech",      res: "data", name: "Lab Technician",       prod: { data: 1.3 },  use: { reagents: 0.35 }, kw: 0, cost: { funding: 230, reagents: 30 }, m: 1.125, req: "t_labtech",
    desc: "Keeps the plate readers running and the samples labelled." },
  { id: "postdoc",   res: "data", name: "Postdoctoral Fellow",  prod: { data: 6.5 },  use: { reagents: 1.2 }, kw: 0, cost: { funding: 2600, data: 300 }, m: 1.13, req: "t_neuropharm",
    desc: "Electrophysiology and receptor pharmacology expertise." },
  { id: "hts",       res: "data", name: "HTS Robot",            prod: { data: 42 },   use: { reagents: 5 }, kw: 3, cost: { funding: 3.2e4, data: 4e3 }, m: 1.135, req: "t_hts",
    desc: "High-throughput screening: 100,000 wells a day." },
  { id: "cluster",   res: "data", name: "Modelling Cluster",    prod: { data: 260 },  use: {}, kw: 12, cost: { funding: 4.2e5, data: 6.5e4 }, m: 1.14, req: "t_insilico",
    desc: "Molecular dynamics and docking against receptor structures." },
  { id: "cryoem",    res: "data", name: "Cryo-EM Suite",        prod: { data: 1900 }, use: { reagents: 30 }, kw: 40, cost: { funding: 6.5e6, data: 1.1e6 }, m: 1.145, req: "t_cryoem",
    desc: "Near-atomic structures of receptors in their native state." },
  { id: "aidisc",    res: "data", name: "AI Discovery Platform",prod: { data: 1.6e4 },use: {}, kw: 150, cost: { funding: 1.1e8, data: 2.2e7 }, m: 1.15, req: "t_aidiscovery",
    desc: "Generative chemistry that proposes and scores millions of molecules." },
  { id: "quantum",   res: "data", name: "Quantum Chemistry Sim",prod: { data: 1.7e5 },use: {}, kw: 800, cost: { funding: 2.2e9, data: 4.5e8, neural: 25 }, m: 1.155, req: "t_quantum",
    desc: "Exact electronic-structure calculations of drug–receptor binding." },

  /* reagents */
  { id: "supplier",  res: "reagents", name: "Supplier Contract",   prod: { reagents: 0.6 }, use: { funding: 0.3 }, kw: 0, cost: { funding: 20 }, m: 1.12, req: null,
    desc: "A standing order with a chemical supplier. Billed continuously." },
  { id: "bench",     res: "reagents", name: "Synthesis Bench",     prod: { reagents: 3.2 }, use: { funding: 1.1 }, kw: 0, cost: { funding: 320, data: 25 }, m: 1.125, req: "t_synthbench",
    desc: "Make your own building blocks instead of buying them." },
  { id: "bioreactor",res: "reagents", name: "Bioreactor",          prod: { reagents: 22 },  use: {}, kw: 4, cost: { funding: 6500, data: 800 }, m: 1.13, req: "t_bioreactor",
    desc: "Engineered cells brew enzymes and chiral intermediates." },
  { id: "flow",      res: "reagents", name: "Flow Chemistry Plant",prod: { reagents: 160 }, use: {}, kw: 15, cost: { funding: 1.3e5, data: 2.2e4 }, m: 1.14, req: "t_flowchem",
    desc: "Continuous reactors: safer, greener and far faster than batch." },
  { id: "foundry",   res: "reagents", name: "Automated Foundry",   prod: { reagents: 1300 },use: {}, kw: 60, cost: { funding: 3.2e6, data: 5.5e5 }, m: 1.145, req: "t_foundry",
    desc: "Robotic synthesis cells that run without a night shift." },
  { id: "assembler", res: "reagents", name: "Molecular Assembler", prod: { reagents: 1.3e4 },use: {}, kw: 300, cost: { funding: 9e7, data: 2.2e7 }, m: 1.15, req: "t_assembler",
    desc: "Programmable atom-precise synthesis." },

  /* power */
  { id: "grid",      res: "power", name: "Grid Connection",   prod: { power: 6 },    use: {}, kw: 0, cost: { funding: 450 }, m: 1.15, req: "t_power",
    desc: "Another three-phase supply from the local utility." },
  { id: "diesel",    res: "power", name: "Diesel Generator",  prod: { power: 16 },   use: { funding: 2 }, kw: 0, cost: { funding: 1600, reagents: 60 }, m: 1.15, req: "t_power",
    desc: "Backup generator, pressed into full-time service. Burns money as fuel." },
  { id: "solar",     res: "power", name: "Solar Array",       prod: { power: 34 },   use: {}, kw: 0, cost: { funding: 2.2e4, data: 2200 }, m: 1.15, req: "t_solar",
    desc: "Rooftop and car-park photovoltaics." },
  { id: "turbine",   res: "power", name: "Gas Turbine",       prod: { power: 170 },  use: { funding: 22 }, kw: 0, cost: { funding: 3.2e5, data: 3.2e4 }, m: 1.15, req: "t_turbine",
    desc: "A combined-cycle unit for the manufacturing campus." },
  { id: "geo",       res: "power", name: "Geothermal Plant",  prod: { power: 900 },  use: {}, kw: 0, cost: { funding: 6.5e6, data: 1.1e6 }, m: 1.155, req: "t_geothermal",
    desc: "Steady, clean baseload from deep wells." },
  { id: "smr",       res: "power", name: "Small Modular Reactor", prod: { power: 5600 }, use: {}, kw: 0, cost: { funding: 1.6e8, data: 3.2e7 }, m: 1.16, req: "t_smr",
    desc: "A factory-built fission reactor for the global campus." },
  { id: "fusion",    res: "power", name: "Fusion Microreactor",prod: { power: 4.5e4 },use: {}, kw: 0, cost: { funding: 4.5e9, data: 1.1e9, neural: 60 }, m: 1.165, req: "t_fusion",
    desc: "Compact tokamak. Effectively unlimited power." },

  /* API compound */
  { id: "synth",     res: "compound", name: "Compound Synthesiser", prod: { compound: 0.16 }, use: { reagents: 1 }, kw: 2, cost: { funding: 2200, data: 220 }, m: 1.13, req: "t_synth",
    desc: "Automated multi-step synthesis of your lead compounds." },
  { id: "procline",  res: "compound", name: "Process Chemistry Line", prod: { compound: 1.3 }, use: { reagents: 6 }, kw: 6, cost: { funding: 3.2e4, data: 5.5e3 }, m: 1.135, req: "t_process",
    desc: "Scaled-up, reproducible routes for clinical supply." },
  { id: "gmp",       res: "compound", name: "GMP Plant",            prod: { compound: 11 }, use: { reagents: 40 }, kw: 25, cost: { funding: 5.5e5, data: 1.1e5 }, m: 1.14, req: "t_gmp",
    desc: "Good Manufacturing Practice: commercial-grade production." },
  { id: "contmfg",   res: "compound", name: "Continuous Manufacturing", prod: { compound: 95 }, use: { reagents: 300 }, kw: 100, cost: { funding: 1.1e7, data: 2.2e6 }, m: 1.145, req: "t_contmfg",
    desc: "Raw materials in one end, finished tablets out the other." },
  { id: "megaplant", res: "compound", name: "Global Supply Hub",    prod: { compound: 950 }, use: { reagents: 2600 }, kw: 600, cost: { funding: 3.2e8, data: 6.5e7 }, m: 1.15, req: "t_supplyhub",
    desc: "Regional mega-plants that supply whole continents." },

  /* participants */
  { id: "clinic",    res: "participants", name: "Community Clinic",       prod: { participants: 0.045 }, use: { funding: 1.2 }, kw: 0, cost: { funding: 5200, data: 500 }, m: 1.135, req: "t_clinops",
    desc: "A local outpatient site that refers interested patients.", repScaled: true },
  { id: "academic",  res: "participants", name: "Academic Medical Centre",prod: { participants: 0.28 }, use: { funding: 7 }, kw: 0, cost: { funding: 4.2e4, data: 6.5e3 }, m: 1.14, req: "t_sites",
    desc: "University psychiatry departments with research nurses.", repScaled: true },
  { id: "advocacy",  res: "participants", name: "Patient Advocacy Partnership", prod: { participants: 1.3 }, use: { funding: 25 }, kw: 0, cost: { funding: 3.2e5, data: 4.5e4 }, m: 1.145, req: "t_advocacy",
    desc: "Co-designed trials with people who have lived experience.", repScaled: true },
  { id: "dctapp",    res: "participants", name: "Decentralised Trial App",prod: { participants: 6.5 }, use: {}, kw: 10, cost: { funding: 3.2e6, data: 5.5e5 }, m: 1.15, req: "t_dct",
    desc: "Remote consent, e-diaries and home visits widen access to trials.", repScaled: true },
  { id: "sitenet",   res: "participants", name: "Global Site Network",    prod: { participants: 42 }, use: { funding: 900 }, kw: 0, cost: { funding: 5.5e7, data: 1.1e7 }, m: 1.155, req: "t_sitenet",
    desc: "Hundreds of trial sites across every continent.", repScaled: true },
  { id: "phenotype", res: "participants", name: "Digital Phenotyping Cohort", prod: { participants: 320 }, use: {}, kw: 100, cost: { funding: 1.1e9, data: 2.2e8, neural: 30 }, m: 1.16, req: "t_phenotype",
    desc: "Millions of consenting volunteers sharing passive sensor data.", repScaled: true },

  /* neural maps */
  { id: "scanner",   res: "neural", name: "Connectome Scanner", prod: { neural: 0.05 }, use: { data: 900 }, kw: 500, cost: { funding: 5.5e9, data: 1.1e9, compound: 1e5 }, m: 1.16, req: "t_connectome",
    desc: "Expansion microscopy plus ultra-high-field imaging." },
  { id: "atlas",     res: "neural", name: "Neural Atlas Consortium", prod: { neural: 0.6 }, use: { data: 8000 }, kw: 2500, cost: { funding: 1.2e11, data: 2.5e10, neural: 400 }, m: 1.165, req: "t_atlas",
    desc: "An open, global map of human brain circuits." },
  { id: "bciarray",  res: "neural", name: "BCI Recording Array", prod: { neural: 7 }, use: { data: 7e4 }, kw: 1.2e4, cost: { funding: 3e12, data: 6e11, neural: 6000 }, m: 1.17, req: "t_bci",
    desc: "Consented implant recordings that decode circuit states in real time." }
];

/* ---------- manual actions (click buttons on the dashboard) ---------- */
const ACTIONS = [
  { id: "assay",   label: "Run binding assay",  res: "data",     base: 1,  cost: { reagents: 0.5 }, sfx: "pipette",  verb: "Pipette" },
  { id: "pitch",   label: "Pitch investors",    res: "funding",  base: 5,  cost: {},                sfx: "pen",      verb: "Pitch" },
  { id: "prep",    label: "Prepare reagents",   res: "reagents", base: 1,  cost: { funding: 0.5 },  sfx: "bottle",   verb: "Prepare" }
];

/* ---------- receptor targets / mechanisms ----------
   eff/safe/abuse: centre of the random roll for candidates; sd: spread.
   onset: weeks to clinical effect (lower is better). */
const TARGETS = [
  { id: "sert",   name: "SERT inhibition",              cls: "SSRI",  eff: 52, safe: 72, abuse: 4,  onset: 4, sd: 11, conds: ["mdd","gad","ocd","ptsd","social","panic","pmdd"], tier: 2,
    desc: "Block serotonin reuptake. The backbone of modern antidepressant care." },
  { id: "snri",   name: "SERT / NET inhibition",        cls: "SNRI",  eff: 55, safe: 64, abuse: 4,  onset: 4, sd: 11, conds: ["mdd","gad","social","panic"], tier: 2,
    desc: "Dual reuptake inhibition of serotonin and noradrenaline." },
  { id: "gabaa",  name: "GABA-A positive modulation",   cls: "Anxiolytic / hypnotic", eff: 62, safe: 55, abuse: 42, onset: 0.2, sd: 10, conds: ["gad","panic","insomnia","agitation"], tier: 2,
    desc: "Enhance the brain's main inhibitory receptor. Fast relief, with dependence risk." },
  { id: "d2p",    name: "D2 partial agonism",           cls: "Third-generation antipsychotic", eff: 56, safe: 62, abuse: 2, onset: 3, sd: 11, conds: ["scz","bipolar","tourette","autism","mdd"], tier: 2,
    desc: "Stabilise dopamine signalling without fully blocking it." },
  { id: "dat",    name: "DAT / NET release",            cls: "Stimulant", eff: 66, safe: 55, abuse: 58, onset: 0.1, sd: 10, conds: ["adhd","narcolepsy","binge"], tier: 2,
    desc: "Raise synaptic dopamine and noradrenaline. Highly effective, tightly controlled." },
  { id: "melat",  name: "Melatonin MT1/MT2 agonism",    cls: "Chronobiotic", eff: 40, safe: 88, abuse: 2, onset: 1, sd: 9, conds: ["insomnia","sad"], tier: 2,
    desc: "Shift and stabilise the circadian clock." },
  { id: "a2a",    name: "Alpha-2A agonism",             cls: "Non-stimulant", eff: 46, safe: 70, abuse: 3, onset: 3, sd: 10, conds: ["adhd","tourette","ptsd"], tier: 2,
    desc: "Strengthen prefrontal signalling via postsynaptic alpha-2A receptors." },
  { id: "d2a",    name: "D2 / 5-HT2A antagonism",       cls: "Second-generation antipsychotic", eff: 60, safe: 50, abuse: 2, onset: 2, sd: 12, conds: ["scz","bipolar","agitation","autism"], tier: 3,
    desc: "Broad receptor blockade. Effective, but metabolic side effects are common." },
  { id: "nmda",   name: "NMDA receptor antagonism",     cls: "Rapid-acting antidepressant", eff: 68, safe: 52, abuse: 40, onset: 0.1, sd: 12, conds: ["trd","mdd","ppd"], tier: 3,
    desc: "Glutamate modulation that can lift depression within hours." },
  { id: "orexin", name: "Orexin receptor antagonism",   cls: "DORA hypnotic", eff: 54, safe: 74, abuse: 24, onset: 0.2, sd: 10, conds: ["insomnia"], tier: 3,
    desc: "Switch off the wake signal instead of sedating the whole brain." },
  { id: "neuroster", name: "Neurosteroid GABA-A modulation", cls: "Neuroactive steroid", eff: 64, safe: 60, abuse: 30, onset: 0.3, sd: 11, conds: ["ppd","mdd"], tier: 3,
    desc: "Synaptic and extrasynaptic GABA-A modulation with short treatment courses." },
  { id: "opioidmod", name: "Mu-opioid partial agonism / antagonism", cls: "Addiction medicine", eff: 58, safe: 58, abuse: 34, onset: 0.5, sd: 11, conds: ["oud","aud"], tier: 3,
    desc: "Stabilise opioid systems to reduce craving and withdrawal." },
  { id: "nachr",  name: "α4β2 nicotinic partial agonism", cls: "Smoking cessation", eff: 52, safe: 70, abuse: 4, onset: 1, sd: 10, conds: ["nicotine"], tier: 3,
    desc: "Ease withdrawal while blunting the reward from smoking." },
  { id: "vmat2",  name: "VMAT2 inhibition",             cls: "Movement disorder", eff: 58, safe: 66, abuse: 2, onset: 2, sd: 10, conds: ["td","tourette"], tier: 4,
    desc: "Reduce dopamine packaging to calm involuntary movements." },
  { id: "taar1",  name: "TAAR1 agonism",                cls: "Novel antipsychotic", eff: 55, safe: 76, abuse: 3, onset: 3, sd: 13, conds: ["scz","bipolar"], tier: 4,
    desc: "Modulate dopamine without D2 blockade: fewer motor side effects." },
  { id: "musc",   name: "Muscarinic M1/M4 agonism",     cls: "Novel antipsychotic", eff: 60, safe: 68, abuse: 2, onset: 3, sd: 12, conds: ["scz","agitation"], tier: 4,
    desc: "Act on cholinergic circuits that regulate dopamine." },
  { id: "h3",     name: "Histamine H3 inverse agonism", cls: "Wake-promoting", eff: 52, safe: 74, abuse: 4, onset: 2, sd: 10, conds: ["narcolepsy","adhd"], tier: 4,
    desc: "Increase histamine release to promote wakefulness." },
  { id: "moodion",name: "Ion-channel mood stabilisation", cls: "Mood stabiliser", eff: 58, safe: 52, abuse: 2, onset: 3, sd: 11, conds: ["bipolar"], tier: 4,
    desc: "Damp neuronal excitability to prevent mood episodes." },
  { id: "psyched",name: "5-HT2A agonism (psychedelic)", cls: "Psychedelic-assisted therapy", eff: 70, safe: 58, abuse: 18, onset: 0.2, sd: 14, conds: ["trd","ptsd","aud","mdd","anorexia"], tier: 5,
    desc: "Single-session treatment given alongside psychotherapy, under supervision." },
  { id: "kappa",  name: "Kappa-opioid antagonism",      cls: "Anhedonia modulator", eff: 54, safe: 72, abuse: 3, onset: 2, sd: 12, conds: ["mdd","aud","anorexia"], tier: 5,
    desc: "Block the stress-dysphoria circuit to restore reward." },
  { id: "plasto", name: "Non-hallucinogenic neuroplastogen", cls: "Neuroplastogen", eff: 72, safe: 74, abuse: 6, onset: 0.3, sd: 12, conds: ["trd","mdd","ptsd","ocd","aud","oud","anorexia"], tier: 6,
    desc: "Promote synaptic growth without perceptual effects." },
  { id: "pgx",    name: "Genotype-guided precision agent", cls: "Precision psychiatry", eff: 74, safe: 80, abuse: 4, onset: 1, sd: 9, conds: ["mdd","scz","bipolar","gad","adhd","ocd","ptsd"], tier: 6,
    desc: "Molecules matched to a patient's genotype and circuit profile." },
  { id: "bci",    name: "Closed-loop neuromodulation (BCI)", cls: "Brain–computer interface therapy", eff: 80, safe: 66, abuse: 1, onset: 0.1, sd: 10, conds: ["trd","ocd","bipolar","scz","oud"], tier: 6,
    desc: "An implant that detects a symptom circuit and corrects it in milliseconds. Uses API for its drug-eluting electrodes." }
];

/* ---------- conditions (markets) ----------
   market: $/s at 100% share in the home region; burden: outcomes weight;
   bar: efficacy of current standard of care (Phase II/III benchmark);
   diff: trial difficulty (time & cost multiplier, lower odds). */
const CONDITIONS = [
  { id: "mdd",       name: "Major depressive disorder",      short: "Depression",  market: 4.2e4, burden: 2400, bar: 52, diff: 1.15, tier: 2,
    soc: ["escitalopram","sertraline","bupropion","venlafaxine","vortioxetine"], note: "One of the leading causes of disability worldwide. Many people need several medicines before one works." },
  { id: "gad",       name: "Generalised anxiety disorder",   short: "Anxiety",     market: 2.4e4, burden: 1500, bar: 50, diff: 1.0,  tier: 2,
    soc: ["escitalopram","duloxetine","buspirone","pregabalin"], note: "Persistent, hard-to-control worry that affects sleep, work and relationships." },
  { id: "panic",     name: "Panic disorder",                 short: "Panic",       market: 9e3,   burden: 700,  bar: 54, diff: 0.95, tier: 2,
    soc: ["sertraline","clonazepam","alprazolam","paroxetine"], note: "Recurrent, unexpected panic attacks and fear of the next one." },
  { id: "insomnia",  name: "Chronic insomnia",               short: "Insomnia",    market: 1.8e4, burden: 650,  bar: 48, diff: 0.85, tier: 2,
    soc: ["zopiclone","zolpidem","suvorexant","trazodone","lemborexant"], note: "Trouble falling or staying asleep at least three nights a week for months." },
  { id: "adhd",      name: "ADHD",                           short: "ADHD",        market: 2.6e4, burden: 1100, bar: 60, diff: 1.0,  tier: 2,
    soc: ["dextroamphetamine","methylphenidate","lisdexamfetamine","atomoxetine","guanfacine"], note: "Attention-deficit/hyperactivity disorder affects children and adults alike." },
  { id: "scz",       name: "Schizophrenia",                  short: "Schizophrenia",market: 3.2e4, burden: 2600, bar: 56, diff: 1.35, tier: 2,
    soc: ["aripiprazole","risperidone","olanzapine","clozapine","paliperidone"], note: "A serious illness with high unmet need, especially for negative and cognitive symptoms." },
  { id: "bipolar",   name: "Bipolar disorder",               short: "Bipolar",     market: 2.2e4, burden: 1900, bar: 55, diff: 1.25, tier: 2,
    soc: ["lithium","lamotrigine","quetiapine","valproate","cariprazine"], note: "Episodes of mania and depression; long-term prevention matters most." },
  { id: "ocd",       name: "Obsessive–compulsive disorder",  short: "OCD",         market: 1.1e4, burden: 900,  bar: 46, diff: 1.15, tier: 2,
    soc: ["fluvoxamine","sertraline","clomipramine"], note: "Intrusive thoughts and compulsions; many people respond only partly to treatment." },
  { id: "ptsd",      name: "Post-traumatic stress disorder", short: "PTSD",        market: 1.4e4, burden: 1300, bar: 44, diff: 1.2,  tier: 2,
    soc: ["sertraline","paroxetine","prazosin"], note: "Few approved medicines exist; most care relies on trauma-focused psychotherapy." },
  { id: "social",    name: "Social anxiety disorder",        short: "Social anxiety", market: 8e3, burden: 600, bar: 48, diff: 0.95, tier: 2,
    soc: ["paroxetine","sertraline","venlafaxine"], note: "Intense fear of social situations that limits school, work and friendships." },
  { id: "pmdd",      name: "Premenstrual dysphoric disorder",short: "PMDD",        market: 5e3,   burden: 420,  bar: 50, diff: 0.9,  tier: 2,
    soc: ["fluoxetine","sertraline"], note: "Severe mood symptoms in the luteal phase of the menstrual cycle." },
  { id: "sad",       name: "Seasonal affective disorder",    short: "SAD",         market: 3.5e3, burden: 300,  bar: 46, diff: 0.85, tier: 2,
    soc: ["bupropion"], note: "Depressive episodes that recur with the season, usually winter." },
  { id: "tourette",  name: "Tourette syndrome",              short: "Tourette",    market: 3e3,   burden: 260,  bar: 50, diff: 1.0,  tier: 2,
    soc: ["aripiprazole","guanfacine","haloperidol"], note: "Motor and vocal tics beginning in childhood." },
  { id: "autism",    name: "Irritability associated with autism", short: "Autism irritability", market: 4e3, burden: 380, bar: 52, diff: 1.15, tier: 2,
    soc: ["risperidone","aripiprazole"], note: "Severe irritability and distress; care centres on the person's own goals and quality of life." },
  { id: "trd",       name: "Treatment-resistant depression", short: "TRD",         market: 2.6e4, burden: 2100, bar: 40, diff: 1.3,  tier: 3,
    soc: ["esketamine","ketamine"], note: "Depression that has not improved after two or more adequate treatments." },
  { id: "ppd",       name: "Postpartum depression",          short: "PPD",         market: 9e3,   burden: 900,  bar: 50, diff: 1.05, tier: 3,
    soc: ["zuranolone","brexanolone","sertraline"], note: "Depression during pregnancy or after birth, affecting parent and child." },
  { id: "agitation", name: "Acute agitation",                short: "Agitation",   market: 7e3,   burden: 420,  bar: 56, diff: 0.95, tier: 3,
    soc: ["lorazepam","olanzapine","haloperidol"], note: "Severe distress and agitation in emergency and inpatient settings." },
  { id: "aud",       name: "Alcohol use disorder",           short: "Alcohol use", market: 1.2e4, burden: 1700, bar: 42, diff: 1.2,  tier: 3,
    soc: ["naltrexone","acamprosate","disulfiram"], note: "Hugely under-treated: few people who could benefit are offered medication." },
  { id: "oud",       name: "Opioid use disorder",            short: "Opioid use",  market: 1.5e4, burden: 2200, bar: 50, diff: 1.25, tier: 3,
    soc: ["buprenorphine","methadone","naltrexone"], note: "Medication for opioid use disorder saves lives; access is the main barrier." },
  { id: "nicotine",  name: "Nicotine dependence",            short: "Nicotine",    market: 9e3,   burden: 1000, bar: 48, diff: 0.9,  tier: 3,
    soc: ["varenicline","bupropion"], note: "Smoking remains a leading preventable cause of death." },
  { id: "narcolepsy",name: "Narcolepsy",                     short: "Narcolepsy",  market: 6e3,   burden: 300,  bar: 54, diff: 1.0,  tier: 3,
    soc: ["modafinil","sodiumoxybate","pitolisant","solriamfetol"], note: "Excessive daytime sleepiness, often with cataplexy." },
  { id: "binge",     name: "Binge-eating disorder",          short: "Binge eating",market: 5e3,   burden: 380,  bar: 50, diff: 1.0,  tier: 3,
    soc: ["lisdexamfetamine"], note: "Recurrent binge episodes with distress and loss of control." },
  { id: "td",        name: "Tardive dyskinesia",             short: "TD",          market: 7e3,   burden: 320,  bar: 54, diff: 0.95, tier: 4,
    soc: ["valbenazine","deutetrabenazine"], note: "Involuntary movements that can follow long-term antipsychotic use." },
  { id: "anorexia",  name: "Anorexia nervosa",               short: "Anorexia",    market: 6e3,   burden: 1400, bar: 34, diff: 1.45, tier: 5,
    soc: ["olanzapine"], note: "The psychiatric illness with the highest mortality, and no approved medication." }
];

/* ---------- reference formulary: real psychiatric medications ----------
   Information is general and educational (class, mechanism, main uses and US
   controlled-substance schedule). sch: "" = not controlled. d: market demand
   tier (1–5) for the generics division. gen: true if generic versions exist. */
const FORMULARY = [
  /* SSRIs */
  { id: "escitalopram", name: "Escitalopram", cls: "SSRI", mech: "Selective serotonin reuptake inhibitor (the S-enantiomer of citalopram)", uses: "Depression, generalised anxiety disorder", sch: "", d: 5, gen: true, conds: ["mdd","gad"] },
  { id: "sertraline",   name: "Sertraline",   cls: "SSRI", mech: "Selective serotonin reuptake inhibitor", uses: "Depression, panic disorder, OCD, PTSD, social anxiety, PMDD", sch: "", d: 5, gen: true, conds: ["mdd","panic","ocd","ptsd","social","pmdd"] },
  { id: "fluoxetine",   name: "Fluoxetine",   cls: "SSRI", mech: "Selective serotonin reuptake inhibitor with a long half-life", uses: "Depression, OCD, bulimia nervosa, panic disorder, PMDD", sch: "", d: 4, gen: true, conds: ["mdd","ocd","panic","pmdd"] },
  { id: "paroxetine",   name: "Paroxetine",   cls: "SSRI", mech: "Selective serotonin reuptake inhibitor", uses: "Depression, panic disorder, social anxiety, GAD, PTSD", sch: "", d: 3, gen: true, conds: ["mdd","panic","social","gad","ptsd"] },
  { id: "citalopram",   name: "Citalopram",   cls: "SSRI", mech: "Selective serotonin reuptake inhibitor", uses: "Depression", sch: "", d: 3, gen: true, conds: ["mdd"] },
  { id: "fluvoxamine",  name: "Fluvoxamine",  cls: "SSRI", mech: "Selective serotonin reuptake inhibitor", uses: "OCD", sch: "", d: 2, gen: true, conds: ["ocd"] },
  /* SNRIs */
  { id: "venlafaxine",  name: "Venlafaxine",  cls: "SNRI", mech: "Serotonin–noradrenaline reuptake inhibitor", uses: "Depression, GAD, social anxiety, panic disorder", sch: "", d: 4, gen: true, conds: ["mdd","gad","social","panic"] },
  { id: "desvenlafaxine",name:"Desvenlafaxine",cls: "SNRI", mech: "Serotonin–noradrenaline reuptake inhibitor (active metabolite of venlafaxine)", uses: "Depression", sch: "", d: 2, gen: true, conds: ["mdd"] },
  { id: "duloxetine",   name: "Duloxetine",   cls: "SNRI", mech: "Serotonin–noradrenaline reuptake inhibitor", uses: "Depression, GAD; also chronic pain conditions", sch: "", d: 4, gen: true, conds: ["mdd","gad"] },
  { id: "levomilnacipran",name:"Levomilnacipran",cls:"SNRI", mech: "Serotonin–noradrenaline reuptake inhibitor", uses: "Depression", sch: "", d: 1, gen: false, conds: ["mdd"] },
  /* other antidepressants */
  { id: "bupropion",    name: "Bupropion",    cls: "NDRI", mech: "Noradrenaline–dopamine reuptake inhibitor", uses: "Depression, seasonal affective disorder, smoking cessation", sch: "", d: 4, gen: true, conds: ["mdd","sad","nicotine"] },
  { id: "mirtazapine",  name: "Mirtazapine",  cls: "NaSSA", mech: "Alpha-2 antagonist that increases noradrenaline and serotonin release", uses: "Depression", sch: "", d: 3, gen: true, conds: ["mdd"] },
  { id: "trazodone",    name: "Trazodone",    cls: "SARI", mech: "Serotonin antagonist and reuptake inhibitor", uses: "Depression; widely used off-label for insomnia", sch: "", d: 4, gen: true, conds: ["mdd","insomnia"] },
  { id: "vortioxetine", name: "Vortioxetine", cls: "Multimodal antidepressant", mech: "Serotonin reuptake inhibition plus several serotonin-receptor actions", uses: "Depression", sch: "", d: 2, gen: false, conds: ["mdd"] },
  { id: "vilazodone",   name: "Vilazodone",   cls: "SPARI", mech: "Serotonin reuptake inhibitor and 5-HT1A partial agonist", uses: "Depression", sch: "", d: 1, gen: true, conds: ["mdd"] },
  { id: "amitriptyline",name: "Amitriptyline",cls: "Tricyclic antidepressant", mech: "Serotonin and noradrenaline reuptake inhibition with many receptor effects", uses: "Depression; also neuropathic pain and migraine prevention", sch: "", d: 3, gen: true, conds: ["mdd"] },
  { id: "nortriptyline",name: "Nortriptyline",cls: "Tricyclic antidepressant", mech: "Mainly noradrenaline reuptake inhibition", uses: "Depression", sch: "", d: 2, gen: true, conds: ["mdd"] },
  { id: "clomipramine", name: "Clomipramine", cls: "Tricyclic antidepressant", mech: "Potent serotonin reuptake inhibition", uses: "OCD", sch: "", d: 1, gen: true, conds: ["ocd"] },
  { id: "phenelzine",   name: "Phenelzine",   cls: "MAOI", mech: "Irreversible monoamine oxidase inhibitor", uses: "Depression (especially atypical or treatment-resistant)", sch: "", d: 1, gen: true, conds: ["mdd","trd"] },
  { id: "selegiline",   name: "Selegiline (transdermal)", cls: "MAOI", mech: "Monoamine oxidase inhibitor delivered through the skin", uses: "Depression", sch: "", d: 1, gen: false, conds: ["mdd"] },
  /* rapid-acting */
  { id: "ketamine",     name: "Ketamine",     cls: "NMDA antagonist", mech: "NMDA receptor antagonist; an anaesthetic studied for rapid antidepressant effects", uses: "Anaesthesia; used under supervision for treatment-resistant depression", sch: "CIII", d: 3, gen: true, conds: ["trd"] },
  { id: "esketamine",   name: "Esketamine",   cls: "NMDA antagonist", mech: "S-enantiomer of ketamine, given as a nasal spray in a clinic", uses: "Treatment-resistant depression; depression with suicidal thoughts", sch: "CIII", d: 2, gen: false, conds: ["trd"] },
  { id: "dxmbupropion", name: "Dextromethorphan–bupropion", cls: "NMDA antagonist combination", mech: "NMDA antagonist and sigma-1 agonist, with bupropion slowing its breakdown", uses: "Depression", sch: "", d: 2, gen: false, conds: ["mdd"] },
  { id: "zuranolone",   name: "Zuranolone",   cls: "Neuroactive steroid", mech: "GABA-A receptor positive allosteric modulator, given as a 14-day course", uses: "Postpartum depression", sch: "CIV", d: 1, gen: false, conds: ["ppd"] },
  { id: "brexanolone",  name: "Brexanolone",  cls: "Neuroactive steroid", mech: "GABA-A receptor positive allosteric modulator, given by infusion", uses: "Postpartum depression", sch: "CIV", d: 1, gen: false, conds: ["ppd"] },
  /* benzodiazepines */
  { id: "clonazepam",   name: "Clonazepam",   cls: "Benzodiazepine", mech: "GABA-A receptor positive allosteric modulator, long-acting", uses: "Panic disorder, seizure disorders", sch: "CIV", d: 4, gen: true, conds: ["panic"] },
  { id: "lorazepam",    name: "Lorazepam",    cls: "Benzodiazepine", mech: "GABA-A receptor positive allosteric modulator, intermediate-acting", uses: "Anxiety, acute agitation, status epilepticus, pre-procedure sedation", sch: "CIV", d: 4, gen: true, conds: ["gad","agitation"] },
  { id: "alprazolam",   name: "Alprazolam",   cls: "Benzodiazepine", mech: "GABA-A receptor positive allosteric modulator, short-acting", uses: "Anxiety, panic disorder", sch: "CIV", d: 4, gen: true, conds: ["gad","panic"] },
  { id: "diazepam",     name: "Diazepam",     cls: "Benzodiazepine", mech: "GABA-A receptor positive allosteric modulator, long-acting", uses: "Anxiety, alcohol withdrawal, muscle spasm, seizures", sch: "CIV", d: 3, gen: true, conds: ["gad","aud"] },
  { id: "chlordiazepoxide", name: "Chlordiazepoxide", cls: "Benzodiazepine", mech: "GABA-A receptor positive allosteric modulator; the first benzodiazepine", uses: "Anxiety, alcohol withdrawal", sch: "CIV", d: 1, gen: true, conds: ["gad","aud"] },
  { id: "temazepam",    name: "Temazepam",    cls: "Benzodiazepine", mech: "GABA-A receptor positive allosteric modulator", uses: "Short-term treatment of insomnia", sch: "CIV", d: 2, gen: true, conds: ["insomnia"] },
  /* anxiolytics, other */
  { id: "buspirone",    name: "Buspirone",    cls: "Azapirone", mech: "5-HT1A receptor partial agonist", uses: "Generalised anxiety disorder", sch: "", d: 3, gen: true, conds: ["gad"] },
  { id: "hydroxyzine",  name: "Hydroxyzine",  cls: "Antihistamine", mech: "H1 receptor antagonist", uses: "Anxiety, itching", sch: "", d: 3, gen: true, conds: ["gad"] },
  { id: "pregabalin",   name: "Pregabalin",   cls: "Gabapentinoid", mech: "Binds the α2δ subunit of voltage-gated calcium channels", uses: "GAD (in Europe and elsewhere); neuropathic pain, fibromyalgia", sch: "CV", d: 3, gen: true, conds: ["gad"] },
  { id: "prazosin",     name: "Prazosin",     cls: "Alpha-1 blocker", mech: "Alpha-1 adrenergic receptor antagonist", uses: "High blood pressure; used off-label for PTSD nightmares", sch: "", d: 2, gen: true, conds: ["ptsd"] },
  /* hypnotics */
  { id: "zopiclone",    name: "Zopiclone",    cls: "Z-drug hypnotic", mech: "GABA-A receptor positive allosteric modulator (cyclopyrrolone)", uses: "Short-term treatment of insomnia (outside the US)", sch: "CIV", d: 3, gen: true, conds: ["insomnia"] },
  { id: "eszopiclone",  name: "Eszopiclone",  cls: "Z-drug hypnotic", mech: "S-enantiomer of zopiclone; GABA-A positive allosteric modulator", uses: "Insomnia", sch: "CIV", d: 2, gen: true, conds: ["insomnia"] },
  { id: "zolpidem",     name: "Zolpidem",     cls: "Z-drug hypnotic", mech: "GABA-A positive allosteric modulator selective for α1-containing receptors", uses: "Insomnia", sch: "CIV", d: 4, gen: true, conds: ["insomnia"] },
  { id: "zaleplon",     name: "Zaleplon",     cls: "Z-drug hypnotic", mech: "GABA-A positive allosteric modulator, very short-acting", uses: "Difficulty falling asleep", sch: "CIV", d: 1, gen: true, conds: ["insomnia"] },
  { id: "suvorexant",   name: "Suvorexant",   cls: "Orexin receptor antagonist", mech: "Dual orexin-1/orexin-2 receptor antagonist", uses: "Insomnia", sch: "CIV", d: 2, gen: false, conds: ["insomnia"] },
  { id: "lemborexant",  name: "Lemborexant",  cls: "Orexin receptor antagonist", mech: "Dual orexin receptor antagonist", uses: "Insomnia", sch: "CIV", d: 2, gen: false, conds: ["insomnia"] },
  { id: "daridorexant", name: "Daridorexant", cls: "Orexin receptor antagonist", mech: "Dual orexin receptor antagonist", uses: "Insomnia", sch: "CIV", d: 1, gen: false, conds: ["insomnia"] },
  { id: "ramelteon",    name: "Ramelteon",    cls: "Melatonin agonist", mech: "MT1/MT2 melatonin receptor agonist", uses: "Difficulty falling asleep", sch: "", d: 1, gen: true, conds: ["insomnia"] },
  { id: "doxepin",      name: "Doxepin (low dose)", cls: "Tricyclic / H1 antagonist", mech: "At low doses, a selective H1 histamine receptor antagonist", uses: "Insomnia with difficulty staying asleep", sch: "", d: 1, gen: true, conds: ["insomnia"] },
  /* stimulants & ADHD */
  { id: "dextroamphetamine", name: "Dextroamphetamine", cls: "Stimulant (amphetamine)", mech: "Releases dopamine and noradrenaline and blocks their reuptake", uses: "ADHD, narcolepsy", sch: "CII", d: 4, gen: true, conds: ["adhd","narcolepsy"] },
  { id: "mixedamph",    name: "Mixed amphetamine salts", cls: "Stimulant (amphetamine)", mech: "Dextro- and levo-amphetamine; dopamine and noradrenaline release", uses: "ADHD, narcolepsy", sch: "CII", d: 5, gen: true, conds: ["adhd","narcolepsy"] },
  { id: "lisdexamfetamine", name: "Lisdexamfetamine", cls: "Stimulant (prodrug)", mech: "Prodrug converted to dextroamphetamine in the blood", uses: "ADHD, moderate-to-severe binge-eating disorder", sch: "CII", d: 4, gen: true, conds: ["adhd","binge"] },
  { id: "methylphenidate", name: "Methylphenidate", cls: "Stimulant", mech: "Dopamine and noradrenaline reuptake inhibitor", uses: "ADHD, narcolepsy", sch: "CII", d: 5, gen: true, conds: ["adhd","narcolepsy"] },
  { id: "dexmethylphenidate", name: "Dexmethylphenidate", cls: "Stimulant", mech: "The active d-enantiomer of methylphenidate", uses: "ADHD", sch: "CII", d: 3, gen: true, conds: ["adhd"] },
  { id: "atomoxetine",  name: "Atomoxetine",  cls: "Non-stimulant", mech: "Selective noradrenaline reuptake inhibitor", uses: "ADHD", sch: "", d: 3, gen: true, conds: ["adhd"] },
  { id: "viloxazine",   name: "Viloxazine",   cls: "Non-stimulant", mech: "Noradrenaline reuptake inhibitor with serotonergic activity", uses: "ADHD", sch: "", d: 1, gen: false, conds: ["adhd"] },
  { id: "guanfacine",   name: "Guanfacine (extended-release)", cls: "Alpha-2A agonist", mech: "Selective alpha-2A adrenergic receptor agonist", uses: "ADHD; used off-label for tics", sch: "", d: 3, gen: true, conds: ["adhd","tourette"] },
  { id: "clonidine",    name: "Clonidine (extended-release)", cls: "Alpha-2 agonist", mech: "Alpha-2 adrenergic receptor agonist", uses: "ADHD; also high blood pressure", sch: "", d: 2, gen: true, conds: ["adhd"] },
  /* wake-promoting */
  { id: "modafinil",    name: "Modafinil",    cls: "Wake-promoting agent", mech: "Dopamine reuptake inhibition, among other actions", uses: "Narcolepsy, shift-work sleep disorder, obstructive sleep apnoea", sch: "CIV", d: 3, gen: true, conds: ["narcolepsy"] },
  { id: "armodafinil",  name: "Armodafinil",  cls: "Wake-promoting agent", mech: "R-enantiomer of modafinil", uses: "Narcolepsy, shift-work sleep disorder", sch: "CIV", d: 2, gen: true, conds: ["narcolepsy"] },
  { id: "solriamfetol", name: "Solriamfetol", cls: "Wake-promoting agent", mech: "Dopamine and noradrenaline reuptake inhibitor", uses: "Excessive sleepiness in narcolepsy or sleep apnoea", sch: "CIV", d: 1, gen: false, conds: ["narcolepsy"] },
  { id: "pitolisant",   name: "Pitolisant",   cls: "H3 inverse agonist", mech: "Histamine H3 receptor antagonist / inverse agonist", uses: "Narcolepsy", sch: "", d: 1, gen: false, conds: ["narcolepsy"] },
  { id: "sodiumoxybate",name: "Sodium oxybate", cls: "CNS depressant", mech: "GABA-B and GHB receptor agonist", uses: "Narcolepsy with cataplexy", sch: "CIII", d: 2, gen: false, conds: ["narcolepsy"] },
  /* antipsychotics */
  { id: "aripiprazole", name: "Aripiprazole", cls: "Third-generation antipsychotic", mech: "D2 and 5-HT1A partial agonist, 5-HT2A antagonist", uses: "Schizophrenia, bipolar mania, adjunct for depression, Tourette's, autism-related irritability", sch: "", d: 5, gen: true, conds: ["scz","bipolar","mdd","tourette","autism"] },
  { id: "brexpiprazole",name: "Brexpiprazole",cls: "Third-generation antipsychotic", mech: "D2 and 5-HT1A partial agonist, 5-HT2A antagonist", uses: "Schizophrenia, adjunct for depression, agitation in Alzheimer's dementia", sch: "", d: 2, gen: false, conds: ["scz","mdd","agitation"] },
  { id: "cariprazine",  name: "Cariprazine",  cls: "Third-generation antipsychotic", mech: "D3-preferring D2/D3 partial agonist", uses: "Schizophrenia, bipolar mania and depression, adjunct for depression", sch: "", d: 2, gen: false, conds: ["scz","bipolar","mdd"] },
  { id: "risperidone",  name: "Risperidone",  cls: "Second-generation antipsychotic", mech: "D2 and 5-HT2A receptor antagonist", uses: "Schizophrenia, bipolar mania, autism-related irritability", sch: "", d: 4, gen: true, conds: ["scz","bipolar","autism"] },
  { id: "paliperidone", name: "Paliperidone", cls: "Second-generation antipsychotic", mech: "Active metabolite of risperidone; available as long-acting injections", uses: "Schizophrenia, schizoaffective disorder", sch: "", d: 3, gen: true, conds: ["scz"] },
  { id: "olanzapine",   name: "Olanzapine",   cls: "Second-generation antipsychotic", mech: "D2 and 5-HT2A antagonist with broad receptor activity", uses: "Schizophrenia, bipolar disorder, acute agitation", sch: "", d: 4, gen: true, conds: ["scz","bipolar","agitation","anorexia"] },
  { id: "quetiapine",   name: "Quetiapine",   cls: "Second-generation antipsychotic", mech: "D2 and 5-HT2A antagonist with strong H1 blockade", uses: "Schizophrenia, bipolar mania and depression, adjunct for depression", sch: "", d: 5, gen: true, conds: ["scz","bipolar","mdd"] },
  { id: "ziprasidone",  name: "Ziprasidone",  cls: "Second-generation antipsychotic", mech: "D2 and 5-HT2A antagonist", uses: "Schizophrenia, bipolar mania, acute agitation", sch: "", d: 2, gen: true, conds: ["scz","bipolar","agitation"] },
  { id: "lurasidone",   name: "Lurasidone",   cls: "Second-generation antipsychotic", mech: "D2, 5-HT2A and 5-HT7 antagonist", uses: "Schizophrenia, bipolar depression", sch: "", d: 3, gen: true, conds: ["scz","bipolar"] },
  { id: "asenapine",    name: "Asenapine",    cls: "Second-generation antipsychotic", mech: "Multi-receptor antagonist, absorbed under the tongue or through the skin", uses: "Schizophrenia, bipolar mania", sch: "", d: 1, gen: true, conds: ["scz","bipolar"] },
  { id: "lumateperone", name: "Lumateperone", cls: "Second-generation antipsychotic", mech: "5-HT2A antagonist with presynaptic D2 partial agonism", uses: "Schizophrenia, bipolar depression", sch: "", d: 2, gen: false, conds: ["scz","bipolar"] },
  { id: "clozapine",    name: "Clozapine",    cls: "Second-generation antipsychotic", mech: "Broad receptor antagonist; uniquely effective in treatment-resistant schizophrenia", uses: "Treatment-resistant schizophrenia; reducing suicidal behaviour", sch: "", d: 2, gen: true, conds: ["scz"] },
  { id: "haloperidol",  name: "Haloperidol",  cls: "First-generation antipsychotic", mech: "Potent D2 receptor antagonist", uses: "Schizophrenia, acute agitation, Tourette's", sch: "", d: 3, gen: true, conds: ["scz","agitation","tourette"] },
  { id: "chlorpromazine", name: "Chlorpromazine", cls: "First-generation antipsychotic", mech: "D2 antagonist; the first antipsychotic", uses: "Schizophrenia", sch: "", d: 1, gen: true, conds: ["scz"] },
  { id: "xanomeline",   name: "Xanomeline–trospium", cls: "Muscarinic antipsychotic", mech: "M1/M4 muscarinic agonist with a peripheral blocker to limit side effects", uses: "Schizophrenia", sch: "", d: 1, gen: false, conds: ["scz"] },
  { id: "pimavanserin", name: "Pimavanserin", cls: "Atypical antipsychotic", mech: "5-HT2A inverse agonist without dopamine blockade", uses: "Hallucinations and delusions in Parkinson's disease psychosis", sch: "", d: 1, gen: false, conds: ["scz"] },
  /* mood stabilisers */
  { id: "lithium",      name: "Lithium",      cls: "Mood stabiliser", mech: "Multiple intracellular actions, including GSK-3 and inositol pathways", uses: "Bipolar disorder (acute mania and long-term prevention); reduces suicide risk", sch: "", d: 4, gen: true, conds: ["bipolar"] },
  { id: "lamotrigine",  name: "Lamotrigine",  cls: "Mood stabiliser / anticonvulsant", mech: "Blocks voltage-gated sodium channels, reducing glutamate release", uses: "Bipolar maintenance (especially depressive episodes), epilepsy", sch: "", d: 4, gen: true, conds: ["bipolar"] },
  { id: "valproate",    name: "Valproate (divalproex)", cls: "Mood stabiliser / anticonvulsant", mech: "Increases GABA and blocks sodium and calcium channels", uses: "Bipolar mania, epilepsy, migraine prevention", sch: "", d: 3, gen: true, conds: ["bipolar"] },
  { id: "carbamazepine",name: "Carbamazepine",cls: "Mood stabiliser / anticonvulsant", mech: "Voltage-gated sodium channel blocker", uses: "Bipolar mania (extended-release), epilepsy, trigeminal neuralgia", sch: "", d: 2, gen: true, conds: ["bipolar"] },
  /* addiction medicine */
  { id: "buprenorphine",name: "Buprenorphine",cls: "Opioid partial agonist", mech: "Mu-opioid partial agonist with a ceiling effect on breathing suppression", uses: "Opioid use disorder; pain", sch: "CIII", d: 4, gen: true, conds: ["oud"] },
  { id: "methadone",    name: "Methadone",    cls: "Opioid agonist", mech: "Long-acting full mu-opioid agonist, dispensed through specialist programmes", uses: "Opioid use disorder; pain", sch: "CII", d: 3, gen: true, conds: ["oud"] },
  { id: "naltrexone",   name: "Naltrexone",   cls: "Opioid antagonist", mech: "Mu-opioid receptor antagonist (oral or monthly injection)", uses: "Alcohol use disorder, opioid use disorder", sch: "", d: 3, gen: true, conds: ["aud","oud"] },
  { id: "naloxone",     name: "Naloxone",     cls: "Opioid antagonist", mech: "Fast-acting mu-opioid antagonist", uses: "Emergency reversal of opioid overdose", sch: "", d: 3, gen: true, conds: ["oud"] },
  { id: "acamprosate",  name: "Acamprosate",  cls: "Glutamate modulator", mech: "Thought to restore glutamate/GABA balance after alcohol withdrawal", uses: "Maintaining abstinence in alcohol use disorder", sch: "", d: 1, gen: true, conds: ["aud"] },
  { id: "disulfiram",   name: "Disulfiram",   cls: "Aldehyde dehydrogenase inhibitor", mech: "Causes an unpleasant reaction if alcohol is consumed", uses: "Alcohol use disorder", sch: "", d: 1, gen: true, conds: ["aud"] },
  { id: "varenicline",  name: "Varenicline",  cls: "Nicotinic partial agonist", mech: "α4β2 nicotinic acetylcholine receptor partial agonist", uses: "Smoking cessation", sch: "", d: 3, gen: true, conds: ["nicotine"] },
  /* movement / other */
  { id: "valbenazine",  name: "Valbenazine",  cls: "VMAT2 inhibitor", mech: "Vesicular monoamine transporter 2 inhibitor", uses: "Tardive dyskinesia, Huntington's chorea", sch: "", d: 2, gen: false, conds: ["td"] },
  { id: "deutetrabenazine", name: "Deutetrabenazine", cls: "VMAT2 inhibitor", mech: "Deuterated tetrabenazine; VMAT2 inhibitor", uses: "Tardive dyskinesia, Huntington's chorea", sch: "", d: 2, gen: false, conds: ["td"] },
  { id: "propranolol",  name: "Propranolol",  cls: "Beta blocker", mech: "Non-selective beta-adrenergic receptor antagonist", uses: "High blood pressure; used off-label for performance anxiety", sch: "", d: 3, gen: true, conds: ["social"] },
  /* investigational */
  { id: "psilocybin",   name: "Psilocybin (investigational)", cls: "Psychedelic", mech: "Prodrug of psilocin, a 5-HT2A receptor agonist", uses: "In clinical trials for treatment-resistant depression, given with psychological support", sch: "CI", d: 0, gen: false, conds: ["trd"], investigational: true }
];

/* ---------- regions (distribution) ---------- */
const REGIONS = [
  { id: "home",   name: "United States",          mult: 1.0,  cost: 0,      tier: 4, lmic: false, desc: "Your home market." },
  { id: "canada", name: "Canada",                 mult: 0.12, cost: 4e6,    tier: 4, lmic: false, desc: "Health Canada review; provincial formularies." },
  { id: "uk",     name: "United Kingdom",         mult: 0.16, cost: 9e6,    tier: 5, lmic: false, desc: "MHRA licence and NICE appraisal." },
  { id: "eu",     name: "European Union",         mult: 0.85, cost: 6e7,    tier: 5, lmic: false, desc: "One EMA review for 27 member states." },
  { id: "japan",  name: "Japan",                  mult: 0.32, cost: 1.5e8,  tier: 5, lmic: false, desc: "PMDA review; bridging studies in Japanese participants." },
  { id: "aus",    name: "Australia & New Zealand",mult: 0.09, cost: 2.5e8,  tier: 5, lmic: false, desc: "TGA and Medsafe approvals." },
  { id: "brazil", name: "Brazil",                 mult: 0.22, cost: 8e8,    tier: 5, lmic: true,  desc: "ANVISA approval; the public SUS system covers most people." },
  { id: "china",  name: "China",                  mult: 0.75, cost: 4e9,    tier: 5, lmic: false, desc: "NMPA approval and national reimbursement listing." },
  { id: "india",  name: "India",                  mult: 0.38, cost: 9e9,    tier: 5, lmic: true,  desc: "CDSCO approval; huge unmet need, very price-sensitive." },
  { id: "sea",    name: "Southeast Asia",         mult: 0.28, cost: 3e10,   tier: 5, lmic: true,  desc: "ASEAN markets with growing psychiatric services." },
  { id: "mena",   name: "Middle East & North Africa", mult: 0.18, cost: 9e10, tier: 5, lmic: true, desc: "Gulf regulators and regional distributors." },
  { id: "latam",  name: "Rest of Latin America",  mult: 0.2,  cost: 3e11,   tier: 6, lmic: true,  desc: "Mexico, Argentina, Colombia, Chile and more." },
  { id: "africa", name: "Sub-Saharan Africa",     mult: 0.3,  cost: 1e12,   tier: 6, lmic: true,  desc: "Where the treatment gap is widest. Access pricing matters most here." }
];

/* ---------- policies (switches in Operations) ----------
   rep: reputation target change; other effects applied in engine.js */
const POLICIES = [
  { id: "publish",   name: "Publish all trial results",         group: "Research integrity", good: true,  rep: +10, req: "t_clinops",
    desc: "Register every trial and publish negative results too. +10 reputation target, +10% research data. Failed trials return more data." },
  { id: "dsmb",      name: "Independent safety monitoring board",group: "Research integrity", good: true, rep: +8, req: "t_clinops",
    desc: "Outside experts watch trial safety data. Costs 0.4% of funding income. Halves the severity of safety events." },
  { id: "cab",       name: "Lived-experience advisory boards",  group: "Research integrity", good: true,  rep: +5, req: "t_advocacy",
    desc: "People with lived experience help design trials. +20% recruitment, +5 reputation target. Costs funding." },
  { id: "fasttrack", name: "Fast-track enrolment",              group: "Corner cutting",     good: false, rep: -8, req: "t_clinops",
    desc: "Loosen screening criteria. +60% recruitment and 15% faster trials, but safety signals slip through: more post-market events." },
  { id: "skipext",   name: "Skip long-term safety extension",   group: "Corner cutting",     good: false, rep: -14, req: "t_regulatory",
    desc: "Phase III runs 40% faster, but post-market events are 2.5× as likely and scandals can follow." },
  { id: "aggressive",name: "Aggressive marketing",              group: "Commercial",         good: false, rep: -15, req: "t_regulatory",
    desc: "Direct-to-consumer ads and heavy sales-rep detailing. +35% revenue, −15 reputation target, scandal risk." },
  { id: "pricehike", name: "Annual list-price increases",       group: "Commercial",         good: false, rep: -18, req: "t_regulatory",
    desc: "+25% revenue. Patients ration doses: −20% patient outcomes, −18 reputation target, scandal risk." },
  { id: "pap",       name: "Patient assistance programme",      group: "Access",             good: true,  rep: +10, req: "t_regulatory",
    desc: "Free or discounted medicine for uninsured patients. −12% revenue, +40% patient outcomes, +10 reputation target." },
  { id: "access",    name: "Tiered access pricing",             group: "Access",             good: true,  rep: +8, req: "t_globalaccess",
    desc: "Affordable prices in lower-income regions: their revenue ×0.35, their patient outcomes ×2.5." },
  { id: "threers",   name: "3Rs animal research programme",     group: "Research integrity", good: true,  rep: +4, req: "t_insilico",
    desc: "Replace, reduce and refine animal studies with in-silico and organoid models. Preclinical studies 20% faster, +4 reputation target." },
  { id: "greenchem", name: "Green chemistry commitment",        group: "Operations",         good: true,  rep: +3, req: "t_flowchem",
    desc: "Solvent recycling and renewable feedstocks. Reagent facilities use 10% more power, +3 reputation target." },
  { id: "overtime",  name: "Mandatory lab overtime",            group: "Operations",         good: false, rep: -6, req: "t_labtech",
    desc: "+20% research data from staff. Burnout: −6 reputation target and a growing chance that staff leave." }
];

/* ---------- research (tech tree) ----------
   cost: one-off; tier: tier it belongs to; req: other techs; unlocksTier: moves to tier */
const TECHS = [
  /* tier 1 */
  { id: "t_pitchdeck",  tier: 1, name: "Investor Pitch Deck",      cost: { data: 12 },                   req: [], desc: "Unlocks Angel Investors. Pitches earn 50% more." },
  { id: "t_labtech",    tier: 1, name: "Lab Operations",           cost: { data: 30, funding: 120 },     req: [], desc: "Unlocks Lab Technicians and the overtime policy." },
  { id: "t_synthbench", tier: 1, name: "In-house Synthesis",       cost: { data: 45, funding: 200 },     req: [], desc: "Unlocks Synthesis Benches." },
  { id: "t_storage",    tier: 1, name: "Inventory Management",     cost: { data: 60 },                   req: [], desc: "Unlocks storage expansions for capped resources." },
  { id: "t_assays",     tier: 1, name: "Standardised Assays",      cost: { data: 90, reagents: 40 },     req: [], desc: "Binding assays give 3× data." },
  { id: "t_power",      tier: 1, name: "Electrical Build-out",     cost: { data: 140, funding: 500 },    req: ["t_labtech"], desc: "Unlocks Lab Power: Grid Connections and Diesel Generators. Needed for instruments." },
  { id: "t_neuropharm", tier: 1, name: "Neuropharmacology Group",  cost: { data: 240, funding: 1500 },   req: ["t_assays"], desc: "Unlocks Postdoctoral Fellows." },
  { id: "t_seriesA",    tier: 1, name: "Series A Financing",       cost: { data: 320, funding: 2500 },   req: ["t_pitchdeck"], desc: "Unlocks Venture Partners." },
  { id: "t_preclinical",tier: 1, name: "Preclinical Research Programme", cost: { data: 380, funding: 6000, reagents: 150 }, req: ["t_power","t_neuropharm"], unlocksTier: 2,
    desc: "Move out of the garage. Unlocks Tier 2: receptor targets, compound screening and API synthesis." },

  /* tier 2 */
  { id: "t_synth",      tier: 2, name: "Automated Synthesis",      cost: { data: 450, funding: 3000 },   req: [], desc: "Unlocks Compound Synthesisers (API)." },
  { id: "t_hts",        tier: 2, name: "High-Throughput Screening",cost: { data: 1200, funding: 1.2e4 }, req: [], desc: "Unlocks HTS Robots. Screening campaigns run 25% faster." },
  { id: "t_bioreactor", tier: 2, name: "Bioprocessing",            cost: { data: 900, funding: 8000 },   req: [], desc: "Unlocks Bioreactors." },
  { id: "t_solar",      tier: 2, name: "Renewable Power",          cost: { data: 1500, funding: 1.5e4 }, req: [], desc: "Unlocks Solar Arrays." },
  { id: "t_insilico",   tier: 2, name: "In-silico Modelling",      cost: { data: 4000, funding: 6e4 },   req: ["t_hts"], desc: "Unlocks Modelling Clusters and the 3Rs policy. Screening results are 3 points better." },
  { id: "t_leadopt",    tier: 2, name: "Lead Optimisation",        cost: { data: 2500, funding: 2e4 },   req: [], desc: "Spend research data to improve a candidate before Phase I." },
  { id: "t_medchem2",   tier: 2, name: "Medicinal Chemistry II",   cost: { data: 9000, funding: 1e5 },   req: ["t_leadopt"], desc: "Lead optimisation gains are 50% larger." },
  { id: "t_screenslots",tier: 2, name: "Second Screening Line",    cost: { data: 6000, funding: 5e4 },   req: ["t_hts"], desc: "+1 concurrent screening campaign." },
  { id: "t_turbine",    tier: 2, name: "Combined-Cycle Power",     cost: { data: 1.4e4, funding: 1.6e5 },req: ["t_solar"], desc: "Unlocks Gas Turbines." },
  { id: "t_clinical",   tier: 2, name: "Investigational New Drug Filing", cost: { data: 2.2e4, funding: 2.5e5, compound: 40 }, req: ["t_synth","t_insilico"], unlocksTier: 3,
    desc: "File your first IND. Unlocks Tier 3: participants, clinics and Phase I–III trials." },

  /* tier 3 */
  { id: "t_clinops",    tier: 3, name: "Clinical Operations",      cost: { data: 2.5e4, funding: 2e5 },  req: [], desc: "Unlocks Community Clinics and the first trial policies." },
  { id: "t_sites",      tier: 3, name: "Academic Site Partnerships",cost: { data: 4e4, funding: 4e5 },  req: ["t_clinops"], desc: "Unlocks Academic Medical Centres." },
  { id: "t_process",    tier: 3, name: "Process Chemistry",        cost: { data: 3.5e4, funding: 3e5 },  req: [], desc: "Unlocks Process Chemistry Lines." },
  { id: "t_flowchem",   tier: 3, name: "Flow Chemistry",           cost: { data: 6e4, funding: 6e5 },    req: [], desc: "Unlocks Flow Chemistry Plants and the green chemistry policy." },
  { id: "t_publicgrants",tier:3, name: "Grant Office",             cost: { data: 5e4, funding: 2e5 },    req: [], desc: "Unlocks Public Research Grants (income scales with reputation)." },
  { id: "t_cro1",       tier: 3, name: "CRO Partnership",          cost: { data: 7e4, funding: 8e5 },    req: ["t_clinops"], desc: "+1 concurrent trial." },
  { id: "t_adaptive",   tier: 3, name: "Adaptive Trial Design",    cost: { data: 1.2e5, funding: 1.2e6 },req: ["t_cro1"], desc: "Trials run 20% faster." },
  { id: "t_biomarkers", tier: 3, name: "Biomarker Stratification", cost: { data: 1.6e5, funding: 1.5e6 },req: ["t_clinops"], desc: "Trials reveal hidden stats more precisely. Phase II success +6%." },
  { id: "t_advocacy",   tier: 3, name: "Patient Partnership Office",cost: { data: 2e5, funding: 2e6 },  req: ["t_sites"], desc: "Unlocks Patient Advocacy Partnerships and lived-experience advisory boards." },
  { id: "t_cryoem",     tier: 3, name: "Structural Biology",       cost: { data: 3e5, funding: 3e6 },    req: [], desc: "Unlocks Cryo-EM Suites." },
  { id: "t_bizdev",     tier: 3, name: "Business Development",     cost: { data: 2.5e5, funding: 2.5e6 },req: [], desc: "Unlocks Licensing Deals." },
  { id: "t_regulatory", tier: 3, name: "New Drug Application",     cost: { data: 4e5, funding: 5e6, compound: 400, participants: 200 }, req: ["t_cro1","t_process"], unlocksTier: 4,
    desc: "Build a regulatory affairs team. Unlocks Tier 4: approval reviews, manufacturing, the market and generics." },

  /* tier 4 */
  { id: "t_gmp",        tier: 4, name: "GMP Manufacturing",        cost: { data: 4e5, funding: 4e6 },    req: [], desc: "Unlocks GMP Plants." },
  { id: "t_pv",         tier: 4, name: "Pharmacovigilance",        cost: { data: 6e5, funding: 6e6 },    req: [], desc: "Post-market safety signals are found earlier: events cost 40% less." },
  { id: "t_generics",   tier: 4, name: "Generics Division",        cost: { data: 5e5, funding: 8e6 },    req: [], desc: "License and manufacture off-patent medicines from the formulary." },
  { id: "t_controlled", tier: 4, name: "Controlled-Substance Compliance", cost: { data: 1e6, funding: 1.5e7 }, req: ["t_generics"], desc: "DEA registration, vaults and quotas. Required to make Schedule II–IV medicines." },
  { id: "t_cro2",       tier: 4, name: "Global CRO Alliance",      cost: { data: 1.5e6, funding: 2e7 },  req: [], desc: "+1 concurrent trial." },
  { id: "t_dct",        tier: 4, name: "Decentralised Trials",     cost: { data: 2e6, funding: 2.5e7 },  req: [], desc: "Unlocks Decentralised Trial Apps." },
  { id: "t_geothermal", tier: 4, name: "Geothermal Power",         cost: { data: 2.5e6, funding: 3e7 },  req: [], desc: "Unlocks Geothermal Plants." },
  { id: "t_marketing",  tier: 4, name: "Medical Science Liaisons", cost: { data: 1.5e6, funding: 2e7 },  req: [], desc: "+20% market share for every marketed drug (education, not hype)." },
  { id: "t_canada",     tier: 4, name: "Cross-border Filing",      cost: { data: 1e6, funding: 1e7 },    req: [], desc: "Allows expansion into Canada (Market → Regions)." },
  { id: "t_screenslots2",tier:4, name: "Third Screening Line",     cost: { data: 1.2e6, funding: 1.2e7 },req: [], desc: "+1 concurrent screening campaign." },
  { id: "t_global",     tier: 4, name: "Global Expansion Strategy",cost: { data: 6e6, funding: 1.2e8, compound: 5e4 }, req: ["t_gmp","t_cro2"], unlocksTier: 5,
    desc: "Unlocks Tier 5: international regions, acquisitions, lifecycle management and repurposing." },

  /* tier 5 */
  { id: "t_contmfg",    tier: 5, name: "Continuous Manufacturing", cost: { data: 8e6, funding: 1.5e8 },  req: [], desc: "Unlocks Continuous Manufacturing." },
  { id: "t_foundry",    tier: 5, name: "Robotic Synthesis",        cost: { data: 6e6, funding: 1e8 },    req: [], desc: "Unlocks Automated Foundries." },
  { id: "t_aidiscovery",tier: 5, name: "AI-Driven Discovery",      cost: { data: 2e7, funding: 3e8 },    req: [], desc: "Unlocks AI Discovery Platforms. Screening results are 4 points better." },
  { id: "t_sitenet",    tier: 5, name: "Global Site Network",      cost: { data: 2.5e7, funding: 4e8 },  req: [], desc: "Unlocks Global Site Networks." },
  { id: "t_smr",        tier: 5, name: "Modular Nuclear",          cost: { data: 3e7, funding: 5e8 },    req: [], desc: "Unlocks Small Modular Reactors." },
  { id: "t_acquisitions",tier:5, name: "Corporate Development",    cost: { data: 1.5e7, funding: 2.5e8 },req: [], desc: "Acquire smaller labs and their candidates." },
  { id: "t_lifecycle",  tier: 5, name: "Lifecycle Management",     cost: { data: 2e7, funding: 3e8 },    req: [], desc: "Develop extended-release reformulations: +5 years of exclusivity, once per drug." },
  { id: "t_repurpose",  tier: 5, name: "Drug Repurposing",         cost: { data: 2.5e7, funding: 3.5e8 },req: ["t_generics"], desc: "Run new trials of known medicines (such as ketamine for TRD) for new indications." },
  { id: "t_globalaccess",tier:5, name: "Global Access Strategy",   cost: { data: 1e7, funding: 1.5e8 },  req: [], desc: "Unlocks the tiered access pricing policy." },
  { id: "t_globalcap",  tier: 5, name: "Global Capital Markets",   cost: { data: 4e7, funding: 6e8 },    req: [], desc: "Unlocks Strategic Fund Partners." },
  { id: "t_supplyhub",  tier: 5, name: "Regional Supply Hubs",     cost: { data: 8e7, funding: 1.5e9 },  req: ["t_contmfg"], desc: "Unlocks Global Supply Hubs." },
  { id: "t_cro3",       tier: 5, name: "Platform Trials",          cost: { data: 1e8, funding: 2e9 },    req: [], desc: "+2 concurrent trials. Trials run 15% faster." },
  { id: "t_frontier",   tier: 5, name: "Frontier Neuroscience Institute", cost: { data: 4e8, funding: 1e10, compound: 1e6, participants: 5e4 }, req: ["t_aidiscovery","t_cro3"], unlocksTier: 6,
    desc: "Unlocks Tier 6: neural maps, precision psychiatry, brain–computer interfaces and the Paradigm Shift." },

  /* tier 6 */
  { id: "t_connectome", tier: 6, name: "Connectomics",             cost: { data: 5e8, funding: 1.5e10 }, req: [], desc: "Unlocks Connectome Scanners and Neural Maps." },
  { id: "t_quantum",    tier: 6, name: "Quantum Chemistry",        cost: { data: 1e9, funding: 3e10, neural: 15 }, req: ["t_connectome"], desc: "Unlocks Quantum Chemistry Simulators." },
  { id: "t_fusion",     tier: 6, name: "Fusion Power",             cost: { data: 2e9, funding: 6e10, neural: 30 }, req: ["t_connectome"], desc: "Unlocks Fusion Microreactors." },
  { id: "t_assembler",  tier: 6, name: "Atom-precise Synthesis",   cost: { data: 1.5e9, funding: 4e10, neural: 20 }, req: ["t_connectome"], desc: "Unlocks Molecular Assemblers." },
  { id: "t_phenotype",  tier: 6, name: "Digital Phenotyping",      cost: { data: 3e9, funding: 8e10, neural: 40 }, req: ["t_connectome"], desc: "Unlocks Digital Phenotyping Cohorts." },
  { id: "t_mission",    tier: 6, name: "Global Mental Health Mission", cost: { data: 4e9, funding: 1e11, neural: 60 }, req: ["t_connectome"], desc: "Unlocks Philanthropic Consortia." },
  { id: "t_precision",  tier: 6, name: "Precision Psychiatry",     cost: { data: 6e9, funding: 1.5e11, neural: 100 }, req: ["t_connectome"], desc: "Every marketed drug gives +30% patient outcomes (the right drug for the right person)." },
  { id: "t_atlas",      tier: 6, name: "Open Neural Atlas",        cost: { data: 1.5e10, funding: 4e11, neural: 250 }, req: ["t_precision"], desc: "Unlocks Neural Atlas Consortia." },
  { id: "t_bci",        tier: 6, name: "Brain–Computer Interfaces",cost: { data: 1e11, funding: 3e12, neural: 2000 }, req: ["t_atlas"], desc: "Unlocks BCI Recording Arrays." },
  { id: "t_paradigm",   tier: 6, name: "Paradigm Shift Programme", cost: { data: 2e10, funding: 6e11, neural: 500 }, req: ["t_precision"], desc: "Lets you declare a Paradigm Shift (Legacy) once your patient outcomes are high enough." }
];

/* repeatable research: infinite levels, cost × growth each level */
const REPEATABLES = [
  { id: "r_data",    name: "Assay Miniaturisation",   tier: 2, res: "data",     eff: 1.25, cost: { data: 2000, funding: 2e4 },  g: 3.2, desc: "+25% research data per level (compounding)." },
  { id: "r_fund",    name: "Investor Relations",      tier: 2, res: "funding",  eff: 1.25, cost: { data: 1500, funding: 3e4 },  g: 3.2, desc: "+25% funding production per level (not drug sales)." },
  { id: "r_reag",    name: "Route Scouting",          tier: 2, res: "reagents", eff: 1.25, cost: { data: 1800, funding: 2.5e4 },g: 3.2, desc: "+25% reagent production per level." },
  { id: "r_power",   name: "Power Electronics",       tier: 2, res: "power",    eff: 1.2,  cost: { data: 2500, funding: 3e4 },  g: 3.2, desc: "+20% power generation per level." },
  { id: "r_api",     name: "Crystallisation Science", tier: 2, res: "compound", eff: 1.25, cost: { data: 3000, funding: 4e4 },  g: 3.3, desc: "+25% API production per level." },
  { id: "r_pt",      name: "Community Outreach",      tier: 3, res: "participants", eff: 1.25, cost: { data: 4e4, funding: 4e5 }, g: 3.4, desc: "+25% participant recruitment per level." },
  { id: "r_speed",   name: "Trial Operations Excellence", tier: 3, res: "speed", eff: 0.92, cost: { data: 6e4, funding: 6e5 }, g: 3.6, desc: "Trials and screening run 8% faster per level (compounding)." },
  { id: "r_storage", name: "Warehouse Automation",    tier: 2, res: "storage",  eff: 1.5,  cost: { data: 2500, funding: 2e4 },  g: 3.5, desc: "+50% storage capacity per level." },
  { id: "r_rev",     name: "Market Access Science",   tier: 4, res: "revenue",  eff: 1.3,  cost: { data: 1e6, funding: 1e7 },  g: 3.6, desc: "+30% revenue from marketed and generic drugs per level." },
  { id: "r_out",     name: "Real-World Evidence",     tier: 4, res: "outcomes", eff: 1.2,  cost: { data: 1.5e6, funding: 1.5e7 }, g: 3.8, desc: "+20% patient outcomes per level." },
  { id: "r_neural",  name: "Circuit Reconstruction",  tier: 6, res: "neural",   eff: 1.3,  cost: { data: 2e9, funding: 5e10, neural: 50 }, g: 4, desc: "+30% neural map production per level." }
];

/* ---------- legacy (prestige) upgrades ---------- */
const LEGACY = [
  { id: "l_memory",   name: "Institutional Memory",   cost: 1, g: 1.6, max: 0, desc: "+20% research data per level.",             eff: l => Math.pow(1.2, l) },
  { id: "l_trust",    name: "Investor Trust",         cost: 1, g: 1.6, max: 0, desc: "+25% funding production per level.",        eff: l => Math.pow(1.25, l) },
  { id: "l_network",  name: "Trial Network",          cost: 2, g: 1.7, max: 0, desc: "+20% participant recruitment per level.",   eff: l => Math.pow(1.2, l) },
  { id: "l_speed",    name: "Seasoned Clinicians",    cost: 2, g: 1.8, max: 25, desc: "Trials run 5% faster per level.",           eff: l => Math.pow(0.95, l) },
  { id: "l_library",  name: "Compound Library",       cost: 3, g: 1.9, max: 20, desc: "New candidates roll +1.5 efficacy and safety per level.", eff: l => 1.5 * l },
  { id: "l_standing", name: "Ethical Standing",       cost: 2, g: 1.7, max: 15, desc: "+3 reputation target per level; start runs with more reputation.", eff: l => 3 * l },
  { id: "l_patent",   name: "Patent Counsel",         cost: 4, g: 2.0, max: 10, desc: "+1 year of patent life per level.",          eff: l => l },
  { id: "l_headstart",name: "Head Start",             cost: 1, g: 2.2, max: 12, desc: "Start each run with 10× more funding per level (from $150).", eff: l => Math.pow(10, l) },
  { id: "l_outcomes", name: "Patient-Centred Care",   cost: 3, g: 1.8, max: 0, desc: "+25% patient outcomes per level.",          eff: l => Math.pow(1.25, l) },
  { id: "l_revenue",  name: "Brand Trust",            cost: 3, g: 1.8, max: 0, desc: "+25% revenue per level.",                   eff: l => Math.pow(1.25, l) },
  { id: "l_slots",    name: "Parallel Pipelines",     cost: 6, g: 2.6, max: 5, desc: "+1 trial slot and +1 screening line per level.", eff: l => l },
  { id: "l_keeptech", name: "Published Methods",      cost: 8, g: 3.0, max: 5, desc: "Keep the research of one more tier after a Paradigm Shift (tier 1 first).", eff: l => l },
  { id: "l_click",    name: "Hands-on Founder",       cost: 1, g: 1.5, max: 0, desc: "Manual actions are 2× stronger per level.", eff: l => Math.pow(2, l) }
];

/* eras reached by Paradigm Shifts: each a permanent bonus and a new name for the era */
const ERAS = [
  { name: "Monoamine Era",          bonus: "Starting era." },
  { name: "Glutamate Era",          bonus: "+50% all production. Rapid-acting targets roll +3 efficacy." },
  { name: "Neurocircuit Era",       bonus: "+50% all production. Trials 10% faster." },
  { name: "Neuroplasticity Era",    bonus: "+50% all production. Candidates roll +3 safety." },
  { name: "Precision Psychiatry Era", bonus: "+50% all production. Revenue ×2." },
  { name: "Connectome Era",         bonus: "+50% all production. Patient outcomes ×2." },
  { name: "Mind–Machine Era",       bonus: "+50% all production. Legacy gains +25%." },
  { name: "Post-Scarcity Care Era", bonus: "+50% all production for every era beyond this one." }
];

/* acquisition targets — names are procedurally combined */
const LAB_PREFIX = ["Helix","Cortex","Lumen","Vireo","Aster","Northwind","Halcyon","Meridian","Quill","Sable","Tidal","Orchid","Kestrel","Juniper","Beacon","Lattice","Ember","Cobalt","Willow","Arbor"];
const LAB_SUFFIX = ["Neuro","Therapeutics","Bio","Neuroscience","Pharma","Labs","Biosciences","Mind Sciences","Medicines","Neurotech"];

/* candidate code prefixes */
const CODE_PREFIX = ["SX","SYN","NX","SY"];

/* post-market and lab events (choices resolved in engine.js) */
const EVENT_TEXT = {
  sideeffect: "Pharmacovigilance has detected a rare adverse-event signal for {drug}.",
  diversion:  "Regulators have raised concerns about diversion and misuse of {drug}.",
  contamination: "A batch of {drug} failed release testing for an impurity.",
  lawsuit:    "A class action alleges that {company} downplayed risks in its marketing.",
  newindication: "Real-world data suggest {drug} may help a second group of patients.",
  testimonial: "A patient advocacy group honours {company} for {drug}.",
  competitor: "A competitor has launched a new treatment for {cond}.",
  shortage:   "A supplier shortage threatens production of a key intermediate.",
  burnout:    "Long hours are taking their toll: several scientists have resigned.",
  whistle:    "A former employee has gone to the press about trial practices."
};
