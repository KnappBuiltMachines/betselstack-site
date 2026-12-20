// lib/simulation/scenarios/damage-claim.js
// Scenario 10: Damage Claim. A retailer is charging us for crushed cases.
// Lessons: lab BCT isn't real-world strength; storage time, humidity,
// stacking pattern and overhang each take a share; find the biggest one;
// pick the cheapest fix that works; and show the fix pays for itself.
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, moneyField, money,
  bestPattern, checkAll, layersUnder, yesNo, yn,
} from "@/lib/simulation/common";

// Our design factors: the share of lab BCT a case keeps in each condition.
const STORAGE = { 10: 0.75, 30: 0.65, 60: 0.58, 90: 0.5 };
const HUMID = { 70: 0.8, 80: 0.65, 90: 0.45 };
const INTERLOCK = 0.55;
const OVERHANG = { 0.5: 0.85, 1: 0.65 };
const MARGIN = 1.5;
const CAUSES = [
  { key: "storage", label: "Time in storage" },
  { key: "humid", label: "Humidity" },
  { key: "pattern", label: "Interlocked stacking pattern" },
  { key: "overhang", label: "Overhang at the pallet edge" },
];
const FIXES = [
  { value: "a", label: "A: column stack with tie sheets" },
  { value: "b", label: "B: stronger board" },
  { value: "ab", label: "Both A and B" },
];

function doubleLoad(L, ti, wt) {
  return (L - 1) * wt + (L * ti * wt + PAL.wt) / ti;
}

export function solve(p, quick = false) {
  const box = { L: p.cL, W: p.cW, H: p.cH, wt: p.cWt };
  // Today's spec lets the cases hang over: the builder's Edge Offset.
  const bp = quick ? { ti: 0, agree: true } : bestPattern(box, p.oh);
  const ti = quick ? p._ti || 0 : bp.ti;
  const layers = layersUnder(p.maxH, PAL.H, box.H);
  const cases = ti * layers;
  const load = ti ? doubleLoad(layers, ti, box.wt) : 0;
  const f = { storage: STORAGE[p.days], humid: HUMID[p.rh], pattern: INTERLOCK, overhang: OVERHANG[p.oh] };
  const combined = f.storage * f.humid * f.pattern * f.overhang;
  const eff = p.bct * combined;
  const need = MARGIN * load;
  const cause = CAUSES.reduce((m, c) => (f[c.key] < f[m.key] ? c : m), CAUSES[0]);
  const effA = eff / INTERLOCK;
  const effB = eff * (1 + p.gain);
  const effAB = effA * (1 + p.gain);
  const perCase = { a: cases ? p.tieCost / cases : 0, b: p.boardCost };
  perCase.ab = perCase.a + perCase.b;
  const fixes = [
    { key: "a", eff: effA, ok: effA >= need, cost: perCase.a },
    { key: "b", eff: effB, ok: effB >= need, cost: perCase.b },
    { key: "ab", eff: effAB, ok: effAB >= need, cost: perCase.ab },
  ];
  const ok = fixes.filter((x) => x.ok);
  const fix = ok.length ? ok.reduce((m, x) => (x.cost < m.cost ? x : m), ok[0]) : null;
  const claims = p.pallets * p.dmg * p.claim;
  const fixAnnual = fix ? p.pallets * cases * fix.cost : 0;
  const net = 0.9 * claims - fixAnnual;
  return { box, ti, agree: bp.agree, layers, cases, load, f, combined, eff, need, cause, fixes, fix, claims, fixAnnual, net, ratio: (p.maxH - PAL.H) / box.H };
}

function goodSet(s) {
  if (!s.agree || !s.ti || s.layers < 3 || onEdge(s.ratio)) return false;
  if (!(s.eff < s.need * 0.95)) return false;                                  // today fails, clearly
  const fs = Object.values(s.f).sort((a, b) => a - b);
  if (fs[1] - fs[0] < 0.04) return false;                                      // one clear biggest cause
  if (s.fixes.some((x) => Math.abs(x.eff - s.need) < 0.04 * s.need)) return false;
  if (!s.fix) return false;
  const others = s.fixes.filter((x) => x.ok && x.key !== s.fix.key);
  if (others.some((x) => x.cost - s.fix.cost < 0.01)) return false;
  if (!(s.net > 0.1 * s.claims)) return false;
  return true;
}

export function generate(rng) {
  const want = rng.oneOf(["a", "b", "ab"]);
  for (let i = 0; i < 2000; i++) {
    const p = {
      cL: rng.pick(12, 18, 0.25),
      cW: rng.pick(9, 13, 0.25),
      cH: rng.pick(8, 12, 0.25),
      cWt: rng.pick(18, 32, 0.5),
      oh: rng.oneOf([0.5, 1]),
      maxH: rng.pick(48, 60, 1),
      days: rng.oneOf([10, 30, 60, 90]),
      rh: rng.oneOf([70, 80, 90]),
      bct: 0,
      gain: rng.pick(0.25, 0.6, 0.05),
      tieCost: rng.pick(3, 8, 0.5),
      boardCost: rng.pick(0.04, 0.12, 0.01),
      pallets: rng.pick(2000, 12000, 500),
      dmg: rng.pick(0.02, 0.08, 0.005),
      claim: rng.pick(300, 1200, 50),
    };
    if (p.cW > p.cL) continue;
    const r = (p.maxH - PAL.H) / p.cH;
    if (onEdge(r) || Math.floor(r) < 3) continue;
    // Screen with an estimated cases-per-layer before running the engine.
    p._ti = Math.floor((48 + 2 * p.oh) / p.cL) * Math.floor((40 + 2 * p.oh) / p.cW);
    const s0 = solve(p, true);
    // BCT: today's real-world strength is 40–90% of what's needed.
    p.bct = Math.round((s0.need * (0.4 + rng.next() * 0.5)) / s0.combined / 10) * 10;
    const q = solve(p, true);
    if (!goodSet(q) || (q.fix.key !== want && i < 1400)) continue;
    delete p._ti;
    const s = solve(p);
    if (!s.ti) continue;
    // Re-set BCT on the real pattern, then check again.
    p.bct = Math.round((s.need * (want === "ab" ? 0.4 + rng.next() * 0.14 : 0.56 + rng.next() * 0.34)) / s.combined / 10) * 10;
    const s2 = solve(p);
    if (goodSet(s2) && (s2.fix.key === want || i >= 1400)) return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "damage-claim",
  number: 10,
  title: "Damage Claim",
  level: "Advanced",
  minutes: 45,
  summary: "A retailer is charging us for crushed cases. Find out why lab strength wasn't enough, find the biggest cause, choose the cheapest fix that works, and prove it pays.",
};

export function specSheet(p) {
  return [
    ["Case (current)", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in, ${fmt(p.cWt)} lb (pasta sauce). Lab BCT ${lb(p.bct)} lbf at standard conditions.`],
    ["Current pallet spec", `Interlocked, ${fmt(p.oh)} in overhang allowed per side, max ${p.maxH} in incl. pallet`],
    ["Retailer's warehouse", `Stores pallets 2 high for about ${p.days} days at about ${p.rh}% relative humidity`],
    ["Design factors: storage", Object.entries(STORAGE).map(([d, v]) => `${d} days ${v}`).join(", ")],
    ["Design factors: humidity", Object.entries(HUMID).map(([h, v]) => `${h}% RH ${v}`).join(", ") + " (lab = 50% RH, 1.0)"],
    ["Design factors: pattern", `Interlock ${INTERLOCK}, column stack 1.0`],
    ["Design factors: overhang", Object.entries(OVERHANG).map(([o, v]) => `${o} in ${v}`).join(", ") + ", none 1.0"],
    ["Margin", `Real-world strength must be at least ${MARGIN} × the load`],
    ["Fix A", `Column stack with tie sheets: ${money(p.tieCost)} of tie sheets per pallet`],
    ["Fix B", `Stronger board: BCT +${Math.round(p.gain * 100)}%, +${money(p.boardCost)} per case`],
    ["Claims", `${lb(p.pallets)} pallets a year; ${fmt(p.dmg * 100, 1)}% get damage claims, about ${money(p.claim, 0)} each`],
  ];
}

/** The spec sheet's case (cL × cW × cH) is the case in the builder. */
export const caseInParams = true;

export function builderSetup() {
  return { pallet: "full", trailer: "53dry" };
}

export function opening() {
  return "Bad news from sales: our pasta sauce customer is charging us back for crushed cases, and the claims are growing. The bottom layers are collapsing in their warehouse, mostly late in the summer. Our case passed its lab compression test, so something between the lab and their warehouse is eating the strength. Find it, fix it, and show me the fix pays.";
}

export function closing() {
  return "That's a root-cause investigation: measure the load, account for the real conditions, find the biggest loss, choose the cheapest fix that works, and prove it pays. Lab numbers are where a design starts, not where it lives.";
}

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "load",
    title: "The load in their warehouse",
    learn: () => [
      "Rebuild today's pallet exactly as it ships: same case, same overhang (**Edge Offset**), same height limit.",
      "The retailer stores pallets **two high**. The bottom case of the bottom pallet carries every case above it **plus** the whole top pallet, shared across the cases in a layer.",
      "**Load** = (layers − 1) × case weight + (top pallet's gross weight ÷ cases per layer).",
    ],
    visual: "compression-column",
    highlight: ["#maxOHI", "#tBd"],
    story: (p) =>
      `Enter today's case: **${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in**, **${fmt(p.cWt)} lb**. Set **Edge Offset** to **${fmt(p.oh)}** (today's spec allows that overhang). Max **${p.maxH} in** including the pallet. The retailer stores pallets **2 high**.`,
    task: () => "How many cases per layer and layers, and what load does the bottom case carry when two pallets are stacked?",
    inputs: () => [
      { key: "ti", label: "Cases per layer", type: "number", step: 1 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "load", label: "Load on the bottom case", type: "number", unit: "lb", step: 0.1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "ti", val: s.ti, hint: (v) => (num(v) < s.ti ? "Is Edge Offset set to today's overhang? The overhang lets more cases fit." : "Check Edge Offset is today's overhang, then read the top pattern.") },
        { key: "layers", val: s.layers, hint: `(Max height − ${fmt(PAL.H)} in pallet) ÷ case height, rounded down.` },
        { key: "load", val: s.load, tolPct: 1, hint: `(Layers − 1) × case weight, plus the top pallet's gross weight (cases × case weight + ${PAL.wt} lb) ÷ cases per layer.` },
      ]);
    },
    solution: (s, p) => {
      const top = s.cases * p.cWt + PAL.wt;
      return {
        fields: {
          ti: numField(s.ti, String(s.ti)),
          layers: numField(s.layers, String(s.layers)),
          load: pctField(s.load, `${fmt(s.load, 1)} lb`, 1),
        },
        work: [
          `Top pattern with ${fmt(p.oh)} in overhang: **${s.ti} cases per layer**; layers (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.ratio)} → **${s.layers}**`,
          `Cases above in its own pallet: (${s.layers} − 1) × ${fmt(p.cWt)} = ${fmt((s.layers - 1) * p.cWt, 1)} lb`,
          `Top pallet: ${s.cases} × ${fmt(p.cWt)} + ${PAL.wt} = ${lb(top)} lb, shared by ${s.ti} cases = ${fmt(top / s.ti, 1)} lb`,
          `Load: **${fmt(s.load, 1)} lb**`,
        ],
      };
    },
    why: "Know the real load first. Here it's set by how the customer stores the product, not how we ship it.",
    reveal: (s) => `**${s.ti} × ${s.layers}**, load **${fmt(s.load, 1)} lb**.`,
    known: (s) => ({ load: s.load, cases: s.cases }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "real",
    title: "Real-world strength",
    learn: () => [
      "Lab **BCT** is measured on fresh cases at 50% humidity, perfectly lined up, crushed in minutes. Real cases lose strength from every difference.",
      "Each condition has a **design factor** (the share of strength kept). **Combined factor** = all the factors multiplied together.",
      `**Real-world strength** = BCT × combined factor. It must be at least **${MARGIN} × the load**.`,
    ],
    visual: "humidity",
    highlight: [],
    story: (p, k) =>
      `**Lab BCT:** ${lb(p.bct)} lbf. **Conditions:** about **${p.days} days** in storage at **${p.rh}% RH**, **interlocked**, **${fmt(p.oh)} in** overhang. The design factors are on the spec sheet.` +
      (k.load ? `\n**Load:** ${fmt(k.load, 1)} lb.` : ""),
    task: () => "What's the combined factor, the real-world strength, and the strength needed? Does today's case pass?",
    inputs: () => [
      { key: "factor", label: "Combined factor", type: "number", step: 0.001 },
      { key: "eff", label: "Real-world strength", type: "number", unit: "lbf", step: 1 },
      { key: "need", label: `Strength needed (${MARGIN} × load)`, type: "number", unit: "lbf", step: 1 },
      yesNo("pass", "Does today's case pass?"),
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "factor", val: s.combined, tol: 0.005, hint: "Multiply the storage, humidity, pattern and overhang factors for these conditions." },
        { key: "eff", val: s.eff, tolPct: 2, hint: "BCT × combined factor." },
        { key: "need", val: s.need, tolPct: 1, hint: `${MARGIN} × the load on the bottom case.` },
        { key: "pass", val: "no", choice: true, hint: "Compare the real-world strength with what's needed." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        factor: numField(s.combined, fmt(s.combined, 3), 0.005),
        eff: pctField(s.eff, `${lb(s.eff)} lbf`, 2),
        need: pctField(s.need, `${lb(s.need)} lbf`, 1),
        pass: choiceField("no", "No"),
      },
      work: [
        `Factors: storage ${s.f.storage} × humidity ${s.f.humid} × interlock ${s.f.pattern} × overhang ${s.f.overhang} = **${fmt(s.combined, 3)}**`,
        `Real-world: ${lb(p.bct)} × ${fmt(s.combined, 3)} = **${lb(s.eff)} lbf**`,
        `Needed: ${MARGIN} × ${fmt(s.load, 1)} = **${lb(s.need)} lbf**`,
        `**Fails**: the case keeps only ${Math.round(s.combined * 100)}% of its lab strength in their warehouse. That's why the bottom layers collapse.`,
      ],
    }),
    why: "The case wasn't bad. The design never accounted for where it would spend its life.",
    reveal: (s) => `Factor **${fmt(s.combined, 3)}**, real-world **${lb(s.eff)} lbf**, needed **${lb(s.need)} lbf**: **fails**.`,
    known: () => ({}),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "cause",
    title: "Find the biggest cause",
    learn: () => [
      "Root cause analysis means finding which condition takes the **biggest share** of the strength: the **lowest factor**.",
      "Fix the biggest cause first. It usually gives the most for the money.",
      "Some causes you control (pattern, overhang, board); some you don't (the customer's humidity and storage time).",
    ],
    visual: "risk-matrix",
    highlight: [],
    story: (p) => `**Today's factors:** storage (${p.days} days) ${STORAGE[p.days]}, humidity (${p.rh}% RH) ${HUMID[p.rh]}, interlock ${INTERLOCK}, overhang (${fmt(p.oh)} in) ${OVERHANG[p.oh]}.`,
    task: () => "Which condition costs the most strength?",
    inputs: () => [{ key: "cause", label: "Biggest cause", type: "radio", options: CAUSES.map((c) => ({ value: c.key, label: c.label })) }],
    grade(a, s) {
      return checkAll(a, [{ key: "cause", val: s.cause.key, choice: true, hint: "Which factor is the lowest?" }]);
    },
    solution: (s) => ({
      fields: { cause: choiceField(s.cause.key, s.cause.label) },
      work: [
        `Lowest factor: **${s.cause.label}** (${s.f[s.cause.key]}).`,
        ["pattern", "overhang"].includes(s.cause.key)
          ? "Good news: that's one we control with the pallet spec."
          : "That's the customer's environment, which we can't change. We'll have to make the load stronger to cope with it.",
      ],
    }),
    why: "Naming the biggest cause keeps the fix focused, and the conversation with the customer factual.",
    reveal: (s) => `**${s.cause.label}** (factor ${s.f[s.cause.key]}).`,
    known: () => ({}),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "fix",
    title: "Choose the fix",
    learn: () => [
      `**Fix A**: column stack with tie sheets. The pattern factor goes from ${INTERLOCK} to 1.0, so real-world strength ÷ ${INTERLOCK}.`,
      "**Fix B**: stronger board. BCT goes up by the stated percentage.",
      "Choose the **cheapest per case** that meets the needed strength. Fix A's cost per case = tie-sheet cost per pallet ÷ cases per pallet.",
    ],
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn"],
    story: (p, k) =>
      `**Fix A:** column stack with tie sheets, **${money(p.tieCost)}** per pallet. **Fix B:** stronger board, BCT **+${Math.round(p.gain * 100)}%**, **+${money(p.boardCost)}** per case.` +
      (k.cases ? `\n**Today's pallet:** ${k.cases} cases.` : ""),
    task: () => "What's the real-world strength with fix A, and with fix B? Which is the cheapest choice that passes?",
    inputs: () => [
      { key: "a", label: "Real-world strength with fix A", type: "number", unit: "lbf", step: 1 },
      { key: "b", label: "Real-world strength with fix B", type: "number", unit: "lbf", step: 1 },
      { key: "fix", label: "Cheapest fix that passes", type: "radio", options: FIXES },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "a", val: s.fixes[0].eff, tolPct: 2, hint: `Today's real-world strength ÷ ${INTERLOCK} (the interlock factor goes away).` },
        { key: "b", val: s.fixes[1].eff, tolPct: 2, hint: "Today's real-world strength × (1 + the BCT gain)." },
        { key: "fix", val: s.fix.key, choice: true, hint: "Which options reach the needed strength? Of those, which costs least per case? (Both together: A's strength × B's gain, and both costs.)" },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        a: pctField(s.fixes[0].eff, `${lb(s.fixes[0].eff)} lbf`, 2),
        b: pctField(s.fixes[1].eff, `${lb(s.fixes[1].eff)} lbf`, 2),
        fix: choiceField(s.fix.key, FIXES.find((x) => x.value === s.fix.key).label),
      },
      work: [
        `Needed: **${lb(s.need)} lbf**`,
        `A: ${lb(s.eff)} ÷ ${INTERLOCK} = **${lb(s.fixes[0].eff)} lbf** (${s.fixes[0].ok ? "passes" : "short"}), cost ${money(p.tieCost)} ÷ ${s.cases} = ${money(s.fixes[0].cost, 3)} per case`,
        `B: ${lb(s.eff)} × ${fmt(1 + p.gain)} = **${lb(s.fixes[1].eff)} lbf** (${s.fixes[1].ok ? "passes" : "short"}), ${money(s.fixes[1].cost, 3)} per case`,
        `Both: ${lb(s.fixes[2].eff)} lbf (${s.fixes[2].ok ? "passes" : "short"}), ${money(s.fixes[2].cost, 3)} per case`,
        `Cheapest that passes: **${FIXES.find((x) => x.value === s.fix.key).label}**.`,
      ],
    }),
    why: "The cheapest fix that works beats the strongest fix you can think of. Over-packaging is a cost too.",
    reveal: (s) => `A **${lb(s.fixes[0].eff)}**, B **${lb(s.fixes[1].eff)}** lbf. Choose **${FIXES.find((x) => x.value === s.fix.key).label}**.`,
    known: (s) => ({ fix: s.fix.key }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "business",
    title: "Does the fix pay?",
    learn: () => [
      "**Claims a year** = pallets a year × damage rate × cost per claim.",
      "**Fix cost a year** = pallets a year × cases per pallet × fix cost per case.",
      "We expect the fix to stop about **90%** of the claims. **Net savings** = 90% of claims − fix cost.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p, k) =>
      `We ship **${lb(p.pallets)} pallets a year**. **${fmt(p.dmg * 100, 1)}%** come back with claims averaging **${money(p.claim, 0)}**.` +
      (k.fix ? `\n**Your fix:** ${FIXES.find((x) => x.value === k.fix).label}, ${k.cases} cases per pallet.` : ""),
    task: () => "What do claims cost a year today, what will the fix cost a year, and what are the net savings?",
    inputs: () => [
      { key: "claims", label: "Claims a year, today", type: "number", unit: "$", step: 1 },
      { key: "fix", label: "Fix cost a year", type: "number", unit: "$", step: 1 },
      { key: "net", label: "Net savings a year", type: "number", unit: "$", step: 1 },
      { key: "why", label: "What would you tell the customer? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["humid", "storage", "stack", "column", "board", "overhang", "root", "cause", "fix"]);
      const g = checkAll(a, [
        { key: "claims", val: s.claims, tolPct: 1, hint: "Pallets a year × damage rate × cost per claim." },
        { key: "fix", val: s.fixAnnual, tolPct: 1, hint: "Pallets a year × cases per pallet × fix cost per case (for both fixes, add the two costs)." },
        { key: "net", val: s.net, tolPct: 1.5, hint: "90% of today's claims, minus the fix cost." },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: (s, p) => ({
      fields: {
        claims: pctField(s.claims, money(s.claims, 0), 1),
        fix: pctField(s.fixAnnual, money(s.fixAnnual, 0), 1),
        net: pctField(s.net, money(s.net, 0), 1.5),
      },
      work: [
        `Claims: ${lb(p.pallets)} × ${fmt(p.dmg * 100, 1)}% × ${money(p.claim, 0)} = **${money(s.claims, 0)}**`,
        `Fix: ${lb(p.pallets)} × ${s.cases} × ${money(s.fix.cost, 4)} = **${money(s.fixAnnual, 0)}**`,
        `Net: 90% × ${money(s.claims, 0)} − ${money(s.fixAnnual, 0)} = **${money(s.net, 0)} a year**`,
        "And a customer who stops seeing crushed pallets, which no claim report shows.",
      ],
    }),
    why: "A root-cause fix should end with numbers: what it costs, what it saves, and what you'll measure to prove it worked.",
    reveal: (s) => `Claims **${money(s.claims, 0)}**, fix **${money(s.fixAnnual, 0)}**, net **${money(s.net, 0)}** a year.`,
    known: () => ({}),
  },
];
