// lib/simulation/scenarios/find-me-a-layer.js
// Scenario 8: Find Me a Layer. A cost-reduction project.
// Lessons: wasted height on a pallet is wasted freight; trimming a little
// case height can add a whole layer; every change needs a strength check;
// and a project is judged on net savings and payback.
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, money,
  bestPatternOn, checkAll, layersUnder, bottomLoad, yesNo, yn,
} from "@/lib/simulation/common";

const N = RULES.truckFloorPositions;
const SF = RULES.compressionSafetyFactor;

export function solve(p, quick = false) {
  const box = { L: p.cL, W: p.cW, H: p.cH, wt: p.cWt };
  const bp = bestPatternOn(box, PAL.L, PAL.W, 0, quick, true);
  const ti = bp.ti;
  const layers = layersUnder(p.maxH, PAL.H, box.H);
  const cases = ti * layers;
  const gap = p.maxH - PAL.H - layers * box.H;
  const newH = Math.round((box.H - p.trim) * 1000) / 1000;
  const layers2 = layersUnder(p.maxH, PAL.H, newH);
  const cases2 = ti * layers2;
  const trucks = Math.ceil(p.volume / (N * cases) - 1e-9);
  const trucks2 = Math.ceil(p.volume / (N * cases2) - 1e-9);
  const freightSave = (trucks - trucks2) * p.freight;
  const load = bottomLoad(layers2, box.wt);
  const allowed = p.bct / SF;
  const pass = load <= allowed;
  const boardSave = p.volume * p.boardSave;
  const upgrade = pass ? 0 : p.volume * p.upgrade;
  const net = freightSave + boardSave - upgrade;
  const payback = net > 0 ? p.tooling / (net / 12) : Infinity;
  const approve = net > 0 && payback <= 12 ? "yes" : "no";
  return {
    box, ti, agree: bp.agree, layers, cases, gap, newH, layers2, cases2, trucks, trucks2, freightSave, load, allowed, pass, boardSave, upgrade, net, payback, approve,
    ratios: [(p.maxH - PAL.H) / box.H, (p.maxH - PAL.H) / newH, p.volume / (N * cases), p.volume / (N * cases2)],
  };
}

function goodSet(s, p) {
  if (!s.agree || !s.ti || s.layers < 3) return false;
  if (s.layers2 !== s.layers + 1) return false;
  if (s.ratios.some(onEdge)) return false;
  if (s.trucks - s.trucks2 < 2) return false;
  if (Math.abs(s.load - s.allowed) < 0.05 * s.allowed) return false;
  if (!(s.net > 0)) return false;
  if (Math.abs(s.payback - 12) < 1) return false;
  if (s.gap < 0.5) return false;
  return true;
}

export function generate(rng) {
  const wantPass = rng.next() < 0.5, wantGo = rng.next() < 0.6;
  for (let i = 0; i < 1500; i++) {
    const p = {
      cL: rng.pick(14, 20, 0.25),
      cW: rng.pick(10, 15, 0.25),
      cH: rng.pick(9, 13, 0.125),
      cWt: rng.pick(6, 12, 0.5),
      head: rng.pick(1, 2, 0.125),
      trim: 0,
      maxH: rng.pick(60, 80, 1),
      volume: rng.pick(150000, 600000, 10000),
      freight: rng.pick(1800, 3400, 100),
      boardSave: rng.pick(0.005, 0.03, 0.0025),
      tooling: rng.pick(30000, 180000, 5000),
      bct: 0,
      upgrade: rng.pick(0.02, 0.06, 0.005),
    };
    if (p.cW > p.cL) continue;
    // Smallest trim (in 1/8 in steps) that gains a layer, and it must fit the headspace.
    const L0 = layersUnder(p.maxH, PAL.H, p.cH);
    const needH = (p.maxH - PAL.H) / (L0 + 1);
    p.trim = Math.ceil((p.cH - needH) * 8 + 0.4) / 8;
    if (p.trim > p.head - 0.25 || p.trim <= 0) continue;
    // Case strength: the new stack's load × safety factor, give or take.
    const load = bottomLoad(L0 + 1, p.cWt);
    p.bct = Math.round((load * SF * (wantPass ? 1.08 + rng.next() * 0.4 : 0.6 + rng.next() * 0.33)) / 5) * 5;
    if (!(p.cH / p.trim > 4)) continue;
    // Cheap checks before the (slow) pattern engine.
    const g = p.maxH - PAL.H - L0 * p.cH, r1 = (p.maxH - PAL.H) / p.cH, r2 = (p.maxH - PAL.H) / (p.cH - p.trim);
    if (g < 0.5 || onEdge(r1) || onEdge(r2) || L0 < 3) continue;
    if (Math.abs(load - p.bct / SF) < 0.05 * (p.bct / SF)) continue;
    const q = solve(p, true);
    if (!goodSet(q, p)) continue;
    if ((q.approve === "yes") !== wantGo && i < 1000) continue;
    if (goodSet(solve(p), p)) return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "find-me-a-layer",
  number: 8,
  title: "Find Me a Layer",
  level: "Intermediate to advanced",
  minutes: 40,
  summary: "A cost-reduction project. Trim the case a little, gain a layer, cut trucks, and prove the savings, the strength and the payback.",
};

export function specSheet(p) {
  return [
    ["Case (current)", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH, 3)} in, ${fmt(p.cWt)} lb (tortilla chips)`],
    ["Headspace", `About ${fmt(p.head, 3)} in of empty space above the bags after they settle`],
    ["Proposal", `Trim the case height by ${fmt(p.trim, 3)} in`],
    ["Pallet / DC", `${PAL.L} × ${PAL.W} in, ${fmt(PAL.H)} in tall. DC max load height ${p.maxH} in incl. pallet. No overhang.`],
    ["Truck", `53 ft dry van, ${N} floor positions, single stack, ${money(p.freight, 0)} per truckload`],
    ["Volume", `${lb(p.volume)} cases a year`],
    ["New case", `Board saving ${money(p.boardSave, 4)} per case. BCT (lab-tested) ${lb(p.bct)} lbf.`],
    ["If the new case is too weak", `Upgrade the board: +${money(p.upgrade, 3)} per case`],
    ["One-time cost", `New cutting die and print plates, packing-line change parts, and qualification testing: ${money(p.tooling, 0)}`],
    ["Approval rule", "Projects must pay back within 12 months"],
  ];
}

/** Cases the builder may hold (for the panel's "wrong case" check). */
export function builderCases(p) {
  return [{ L: p.cL, W: p.cW, H: p.cH }, { L: p.cL, W: p.cW, H: Math.round((p.cH - p.trim) * 1000) / 1000 }];
}

export function builderSetup() {
  return { pallet: "full", trailer: "53dry" };
}

export function opening() {
  return "Finance wants freight costs down, and they've asked packaging for ideas. I've had my eye on our tortilla chip case: the pallets leave the plant with a gap on top, and the bags settle so there's air in every case. If we trim the case a little, can we gain a whole layer? Build the business case, including the risks, and tell me if we should do it.";
}

export function closing() {
  return "That's a full cost-reduction case: the opportunity, the savings, the strength check and the payback. The best packaging savings often hide in the air, in the case and on the pallet.";
}

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "today",
    title: "Today's pallet",
    learn: () => [
      "Start with what ships today. **Wasted height** = max load height − pallet height − layers × case height.",
      "Light products run out of height long before weight, so every inch of unused height is freight you pay for and don't use.",
    ],
    visual: "stack-elevation",
    highlight: ["#tBd", "#maxHI"],
    story: (p) =>
      `Enter today's case: **${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH, 3)} in**, **${fmt(p.cWt)} lb**, on the Full (48×40) pallet. **DC limit:** **${p.maxH} in**, including the pallet. No overhang.`,
    task: () => "How many cases per layer, how many layers, how many cases per pallet, and how much height goes unused?",
    inputs: () => [
      { key: "ti", label: "Cases per layer", type: "number", step: 1 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "cases", label: "Cases per pallet", type: "number", step: 1 },
      { key: "gap", label: "Unused height", type: "number", unit: "in", step: 0.01 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "ti", val: s.ti, hint: "Edge Offset blank; read the top row of the patterns table." },
        { key: "layers", val: s.layers, hint: `(${"max height"} − ${fmt(PAL.H)} in pallet) ÷ case height, rounded down.` },
        { key: "cases", val: s.cases, hint: "Cases per layer × layers." },
        { key: "gap", val: s.gap, tol: 0.05, hint: `Max height − ${fmt(PAL.H)} in − layers × case height.` },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        ti: numField(s.ti, String(s.ti)),
        layers: numField(s.layers, String(s.layers)),
        cases: numField(s.cases, String(s.cases)),
        gap: numField(s.gap, `${fmt(s.gap)} in`, 0.05),
      },
      work: [
        `Top pattern, no overhang: **${s.ti} cases per layer**`,
        `Layers: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(p.cH, 3)} = ${fmt(s.ratios[0])} → **${s.layers}**, so **${s.cases} cases** per pallet`,
        `Unused: ${p.maxH} − ${fmt(PAL.H)} − ${s.layers} × ${fmt(p.cH, 3)} = **${fmt(s.gap)} in**`,
      ],
    }),
    why: "That gap is the opportunity. The question is how little the case has to shrink to turn it into a layer.",
    reveal: (s) => `**${s.ti} × ${s.layers} = ${s.cases} cases**, **${fmt(s.gap)} in** unused.`,
    known: (s) => ({ ti: s.ti, cases: s.cases, layers: s.layers }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "trim",
    title: "Trim the case",
    learn: () => [
      "**Headspace** is the empty room above the product inside the case. Product that settles (chips, cereal, powder) often leaves more than it needs.",
      "Trimming the case height uses that air. Keep a little headspace so the top flaps don't crush the product.",
      "Change the case height in the builder and watch the layer count.",
    ],
    visual: "case-trim",
    highlight: ["#caseList"],
    story: (p, k) =>
      `There's about **${fmt(p.head, 3)} in** of headspace in each case. The proposal is to trim the case height by **${fmt(p.trim, 3)} in**.` +
      (k.layers ? `\n**Today:** ${k.layers} layers, ${k.cases} cases per pallet.` : ""),
    task: () => "What's the new case height, how many layers fit now, and how many cases per pallet?",
    inputs: () => [
      { key: "H", label: "New case height", type: "number", unit: "in", step: 0.01 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "cases", label: "Cases per pallet", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "H", val: s.newH, tol: RULES.tolCaseDimIn, hint: "Today's height minus the trim." },
        { key: "layers", val: s.layers2, hint: `(Max height − ${fmt(PAL.H)}) ÷ the new case height, rounded down.` },
        { key: "cases", val: s.cases2, hint: "Same cases per layer (the footprint didn't change) × the new layers." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        H: numField(s.newH, `${fmt(s.newH, 3)} in`, RULES.tolCaseDimIn),
        layers: numField(s.layers2, String(s.layers2)),
        cases: numField(s.cases2, String(s.cases2)),
      },
      work: [
        `New height: ${fmt(p.cH, 3)} − ${fmt(p.trim, 3)} = **${fmt(s.newH, 3)} in** (still ${fmt(p.head - p.trim, 3)} in of headspace)`,
        `Layers: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(s.newH, 3)} = ${fmt(s.ratios[1])} → **${s.layers2}**, one more than today`,
        `Cases: ${s.ti} × ${s.layers2} = **${s.cases2}**, up ${fmt(((s.cases2 - s.cases) / s.cases) * 100, 1)}%`,
      ],
    }),
    why: `A fraction of an inch per case added a whole layer: ${"every"} pallet now carries more.`,
    reveal: (s) => `**${fmt(s.newH, 3)} in**, **${s.layers2} layers**, **${s.cases2} cases**.`,
    known: (s) => ({ cases2: s.cases2, layers2: s.layers2 }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "freight",
    title: "Freight savings",
    learn: () => [
      `This light load fills all ${N} floor positions long before it weighs out.`,
      `**Trucks a year** = cases a year ÷ (${N} × cases per pallet), rounded **up** (a part-load still needs a truck).`,
      "**Freight savings** = trucks saved × cost per truckload.",
    ],
    visual: "truck",
    highlight: ["#vtrk"],
    story: (p, k) =>
      `We ship **${lb(p.volume)} cases a year** at **${money(p.freight, 0)} per truckload**, ${N} pallets a truck.` +
      (k.cases && k.cases2 ? `\n**Pallets:** ${k.cases} cases today, ${k.cases2} with the trimmed case.` : ""),
    task: () => "How many trucks a year today, how many with the new case, and what's the annual freight saving?",
    inputs: () => [
      { key: "before", label: "Trucks a year, today", type: "number", step: 1 },
      { key: "after", label: "Trucks a year, new case", type: "number", step: 1 },
      { key: "save", label: "Annual freight saving", type: "number", unit: "$", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "before", val: s.trucks, hint: `Cases a year ÷ (${N} × cases per pallet today), rounded up.` },
        { key: "after", val: s.trucks2, hint: `Cases a year ÷ (${N} × cases per pallet with the new case), rounded up.` },
        { key: "save", val: s.freightSave, tol: 1, hint: "Trucks saved × cost per truckload." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        before: numField(s.trucks, String(s.trucks)),
        after: numField(s.trucks2, String(s.trucks2)),
        save: numField(s.freightSave, money(s.freightSave, 0), 1),
      },
      work: [
        `Today: ${lb(p.volume)} ÷ (${N} × ${s.cases}) = ${fmt(s.ratios[2])} → **${s.trucks} trucks**`,
        `New case: ${lb(p.volume)} ÷ (${N} × ${s.cases2}) = ${fmt(s.ratios[3])} → **${s.trucks2} trucks**`,
        `Saving: ${s.trucks - s.trucks2} × ${money(p.freight, 0)} = **${money(s.freightSave, 0)} a year**`,
      ],
    }),
    why: "Fewer trucks also means less fuel, fewer dock appointments and less handling. Freight is the headline, not the whole story.",
    reveal: (s) => `**${s.trucks} → ${s.trucks2} trucks**, saving **${money(s.freightSave, 0)}** a year.`,
    known: (s) => ({ freightSave: s.freightSave }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "strength",
    title: "Risk: will the bottom case hold?",
    learn: () => [
      "An extra layer means **more weight on the bottom case**. That's the risk in this project.",
      "**Load on the bottom case** = (layers − 1) × case weight.",
      `**Allowed load** = BCT ÷ ${SF} (our safety factor for stacking, humidity and time in storage). The load must be at or under it.`,
    ],
    visual: "compression-column",
    highlight: [],
    story: (p, k) =>
      `The lab tested the trimmed case: BCT **${lb(p.bct)} lbf**. Case weight is **${fmt(p.cWt)} lb**. **Safety factor:** ${SF}×.` + (k.layers2 ? `\n**New pallet:** ${k.layers2} layers.` : ""),
    task: () => "What load does the bottom case carry on the new pallet, what's the allowed load, and does it pass?",
    inputs: () => [
      { key: "load", label: "Load on the bottom case", type: "number", unit: "lb", step: 0.1 },
      { key: "allowed", label: "Allowed load", type: "number", unit: "lb", step: 0.1 },
      yesNo("pass", "Does the case pass?"),
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "load", val: s.load, tolPct: 1, hint: "(New layers − 1) × case weight." },
        { key: "allowed", val: s.allowed, tolPct: 1, hint: `BCT ÷ ${SF}.` },
        { key: "pass", val: yn(s.pass), choice: true, hint: "Is the load at or under the allowed load?" },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        load: pctField(s.load, `${fmt(s.load, 1)} lb`, 1),
        allowed: pctField(s.allowed, `${fmt(s.allowed, 1)} lb`, 1),
        pass: choiceField(yn(s.pass), s.pass ? "Yes" : "No"),
      },
      work: [
        `Load: (${s.layers2} − 1) × ${fmt(p.cWt)} = **${fmt(s.load, 1)} lb**`,
        `Allowed: ${lb(p.bct)} ÷ ${SF} = **${fmt(s.allowed, 1)} lb**`,
        s.pass
          ? "**Passes.** The trimmed case can carry the extra layer."
          : `**Fails.** The board needs upgrading (+${money(p.upgrade, 3)} per case), and that cost goes into the business case.`,
      ],
    }),
    why: "A cost saving that causes damage isn't a saving. Check strength before you count the money.",
    reveal: (s) => `Load **${fmt(s.load, 1)} lb**, allowed **${fmt(s.allowed, 1)} lb**: **${s.pass ? "passes" : "fails, so upgrade the board"}**.`,
    known: (s) => ({ pass: s.pass }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "business",
    title: "The business case",
    learn: () => [
      "**Net annual savings** = freight saving + board saving − any board upgrade cost.",
      "**Payback** (months) = one-time cost ÷ (net annual savings ÷ 12).",
      "Our approval rule: the project must pay back within **12 months**.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p, k) =>
      `**Board:** the smaller case saves **${money(p.boardSave, 4)}** per case${k.pass === false ? `, but the upgrade adds **${money(p.upgrade, 3)}** per case` : ""}. **Volume:** ${lb(p.volume)} cases a year. **One-time:** ${money(p.tooling, 0)} for a new die and plates, packing-line change parts and testing.` +
      (k.freightSave ? `\n**Freight saving:** ${money(k.freightSave, 0)} a year.` : "") +
      "\n**Approval rule:** the project must pay back within **12 months**.",
    task: () => "What are the net annual savings and the payback in months, and do we approve the project?",
    inputs: () => [
      { key: "net", label: "Net annual savings", type: "number", unit: "$", step: 1 },
      { key: "payback", label: "Payback", type: "number", unit: "months", step: 0.1 },
      yesNo("approve", "Approve the project?"),
      { key: "why", label: "What would you tell finance? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["payback", "saving", "truck", "layer", "freight", "strength", "risk", "month"]);
      const g = checkAll(a, [
        { key: "net", val: s.net, tolPct: 1, hint: "Freight saving + cases a year × board saving − any upgrade cost (cases a year × upgrade per case)." },
        { key: "payback", val: s.payback, tol: 0.2, hint: "One-time cost ÷ (net annual savings ÷ 12)." },
        { key: "approve", val: s.approve, choice: true, hint: "Is the payback within 12 months?" },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: (s, p) => ({
      fields: {
        net: pctField(s.net, money(s.net, 0), 1),
        payback: numField(s.payback, `${fmt(s.payback, 1)} months`, 0.2),
        approve: choiceField(s.approve, s.approve === "yes" ? "Yes" : "No"),
      },
      work: [
        `Board saving: ${lb(p.volume)} × ${money(p.boardSave, 4)} = ${money(s.boardSave, 0)}`,
        s.pass ? "No upgrade needed." : `Upgrade: ${lb(p.volume)} × ${money(p.upgrade, 3)} = −${money(s.upgrade, 0)}`,
        `Net: ${money(s.freightSave, 0)} + ${money(s.boardSave, 0)}${s.pass ? "" : ` − ${money(s.upgrade, 0)}`} = **${money(s.net, 0)} a year**`,
        `Payback: ${money(p.tooling, 0)} ÷ (${money(s.net, 0)} ÷ 12) = **${fmt(s.payback, 1)} months**`,
        s.approve === "yes"
          ? "**Approve:** it pays back inside 12 months."
          : "**Don't approve as it stands:** it pays back too slowly. Look for cheaper one-time costs, a cheaper board fix, or more volume, and bring it back.",
      ],
    }),
    why: "Finance thinks in net savings and payback. Speak that language, and show you checked the risk.",
    reveal: (s) => `Net **${money(s.net, 0)}** a year, payback **${fmt(s.payback, 1)} months**: **${s.approve === "yes" ? "approve" : "don't approve yet"}**.`,
    known: () => ({}),
  },
];
