// lib/simulation/scenarios/warehouse-club.js
// Scenario 5: Warehouse Club. Laundry detergent jugs for a club store.
// Lessons: compare pack options on cost per unit, not cost per case; a
// cheaper case is no good if it breaks the customer's handling rules
// (single-person lift limit); every new case still has to pass the lab.
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, moneyField, money,
  bestPatternOn, checkAll, layersUnder, bottomLoad, yesNo, yn, designInputs, gradeDesign, runLab,
} from "@/lib/simulation/common";

const SF = RULES.compressionSafetyFactor;
const LIFT = 50; // club's single-person lift limit, lb per case

function option(p, n) {
  const box = n === 4
    ? { L: p.l4, W: p.w4, H: p.h, wt: 4 * p.jugWt + p.b4 }
    : { L: p.l6, W: p.w6, H: p.h, wt: 6 * p.jugWt + p.b6 };
  return { n, box, heavy: box.wt > LIFT };
}

function palletFor(p, o, quick) {
  const bp = bestPatternOn(o.box, PAL.L, PAL.W, 0, quick, true);
  const ti = bp.ti;
  const byH = layersUnder(p.maxH, PAL.H, o.box.H);
  const byW = ti ? Math.floor((p.maxWt - PAL.wt + 1e-9) / (ti * o.box.wt)) : 0;
  const layers = Math.min(byH, byW);
  const units = ti * layers * o.n;
  const cost = (o.n === 4 ? p.c4 : p.c6) / o.n + (p.palCost + p.freight) / units;
  return {
    ...o, ti, agree: bp.agree, byH, byW, layers, cases: ti * layers, units, cost,
    limit: byH < byW ? "height" : byW < byH ? "weight" : null,
    ratios: [(p.maxH - PAL.H) / o.box.H, ti ? (p.maxWt - PAL.wt) / (ti * o.box.wt) : 0],
  };
}

export function solve(p, quick = false) {
  const a = palletFor(p, option(p, 4), quick);
  const b = palletFor(p, option(p, 6), quick);
  const cheaper = a.cost <= b.cost ? "4" : "6";
  const pick = b.heavy ? "4" : cheaper;
  const chosen = pick === "4" ? a : b;
  const diff = Math.abs(a.cost - b.cost) * p.volume;
  const diffRounded = Math.abs(Math.round(a.cost * 100) - Math.round(b.cost * 100)) / 100 * p.volume;
  // The worked answer shows the per-jug difference to 4 decimals; show the
  // annual figure from that same number so the line multiplies out exactly.
  const perJug4 = Math.round(Math.abs(a.cost - b.cost) * 10000) / 10000;
  const diffShown = perJug4 * p.volume;
  return { a, b, cheaper, pick, chosen, diff, diffRounded, perJug4, diffShown, load: bottomLoad(chosen.layers, chosen.box.wt) };
}

function goodSet(s) {
  for (const o of [s.a, s.b]) {
    if (!o.agree || !o.ti || !o.limit || o.layers < 3) return false;
    if (o.ratios.some(onEdge)) return false;
  }
  if (Math.abs(s.a.box.wt - LIFT) < 1.5 || Math.abs(s.b.box.wt - LIFT) < 1.5) return false;
  if (s.a.heavy) return false;
  if (Math.abs(s.a.cost - s.b.cost) < 0.03) return false;
  return true;
}

export function generate(rng) {
  for (let i = 0; i < 900; i++) {
    const jugL = rng.pick(5.8, 7, 0.1), jugW = rng.pick(3.6, 4.6, 0.1), jugH = rng.pick(10.5, 12, 0.1);
    const p = {
      jugL, jugW, jugH,
      jugWt: rng.pick(5.8, 10, 0.1),
      // Supplier quotes (RSC, C-flute, clearance included).
      l4: Math.round((2 * jugL + 0.45) * 100) / 100,
      w4: Math.round((2 * jugW + 0.45) * 100) / 100,
      l6: Math.round((2 * jugL + 0.45) * 100) / 100,
      w6: Math.round((3 * jugW + 0.45) * 100) / 100,
      h: Math.round((jugH + 0.77) * 100) / 100,
      b4: rng.pick(0.9, 1.3, 0.05),
      b6: rng.pick(1.1, 1.6, 0.05),
      maxH: rng.pick(54, 64, 1),
      maxWt: rng.pick(2200, 2800, 100),
      c4: rng.pick(0.55, 0.85, 0.01),
      c6: rng.pick(0.7, 1.1, 0.01),
      palCost: rng.pick(14, 20, 0.5),
      freight: rng.pick(55, 95, 5),
      volume: rng.pick(120000, 300000, 10000),
      bct: 0,
    };
    if (p.l6 < p.w6) { const t = p.l6; p.l6 = p.w6; p.w6 = t; }
    if (onEdge((p.maxH - PAL.H) / p.h)) continue;
    const q = solve(p, true);
    if (!goodSet(q)) continue;
    const s = solve(p);
    if (!goodSet(s)) continue;
    p.bct = Math.round((s.load * SF * (1.1 + rng.next() * 0.9)) / 10) * 10;
    return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "warehouse-club",
  number: 5,
  title: "Warehouse Club",
  level: "Intermediate",
  minutes: 35,
  summary: "Laundry detergent for a club store. Compare a 4-count and a 6-count case on cost per jug, then check them against the club's lift limit and the lab.",
};

export function specSheet(p) {
  return [
    ["Jug", `${fmt(p.jugL)} × ${fmt(p.jugW)} × ${fmt(p.jugH)} in, ${fmt(p.jugWt)} lb filled`],
    ["4-count case quote", `${fmt(p.l4)} × ${fmt(p.w4)} × ${fmt(p.h)} in, board ${fmt(p.b4)} lb, ${money(p.c4)} per case`],
    ["6-count case quote", `${fmt(p.l6)} × ${fmt(p.w6)} × ${fmt(p.h)} in, board ${fmt(p.b6)} lb, ${money(p.c6)} per case`],
    ["Club pallet rules", `48 × 40 pallet, max ${p.maxH} in and ${lb(p.maxWt)} lb (both incl. pallet), full layers only, no overhang`],
    ["Club case rule", `No case over ${LIFT} lb (single-person lift limit)`],
    ["Per pallet", `Pallet, wrap and labels ${money(p.palCost)}; freight to the club DC ${money(p.freight)}`],
    ["Volume", `${lb(p.volume)} jugs a year`],
  ];
}

/** Cases the builder may hold (for the panel's "wrong case" check). */
export function builderCases(p) {
  return [{ L: p.l4, W: p.w4, H: p.h }, { L: p.l6, W: p.w6, H: p.h }];
}

export function builderSetup() {
  return { pallet: "full", trailer: "53dry" };
}

export function opening() {
  return "We just won a club store listing for a liquid laundry detergent. Club stores sell by the case and run tight rules on how product arrives. Our case supplier quoted two designs: a 4-count and a 6-count. Purchasing likes the 6-count because it's fewer boxes. Your job: work out which one actually costs less per jug, and whether the club will take it.";
}

export function closing() {
  return "You compared the cases on cost per jug, checked them against the club's rules, and proved the pallet in the lab. Cheapest on paper isn't always the answer: the customer's rules and the people handling the product count too.";
}

const caseOptions = [
  { value: "4", label: "4-count case" },
  { value: "6", label: "6-count case" },
];

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "weights",
    title: "Case weights",
    learn: () => [
      "**Case weight** = jugs × jug weight + the case's own board weight.",
      `Club stores set a **single-person lift limit**: here, no case over **${LIFT} lb**. Heavier cases hurt the people who stock shelves and get refused at the dock.`,
      "Ergonomics is a real packaging requirement, not a nice-to-have.",
    ],
    visual: "case-compare",
    highlight: [],
    story: (p) =>
      `Each jug weighs **${fmt(p.jugWt)} lb** filled. The supplier's quotes: the 4-count case's board weighs **${fmt(p.b4)} lb**, the 6-count's **${fmt(p.b6)} lb**.\n**Club rule:** no case over **${LIFT} lb**.`,
    task: () => "What does each case weigh, and is the 6-count over the club's lift limit?",
    inputs: () => [
      { key: "wt4", label: "4-count case weight", type: "number", unit: "lb", step: 0.01 },
      { key: "wt6", label: "6-count case weight", type: "number", unit: "lb", step: 0.01 },
      yesNo("heavy", `Is the 6-count over ${LIFT} lb?`),
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "wt4", val: s.a.box.wt, tolPct: RULES.tolWeightPct, hint: "4 jugs × jug weight, plus the 4-count board weight." },
        { key: "wt6", val: s.b.box.wt, tolPct: RULES.tolWeightPct, hint: "6 jugs × jug weight, plus the 6-count board weight." },
        { key: "heavy", val: yn(s.b.heavy), choice: true, hint: `Compare the 6-count weight with ${LIFT} lb.` },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        wt4: pctField(s.a.box.wt, `${fmt(s.a.box.wt)} lb`),
        wt6: pctField(s.b.box.wt, `${fmt(s.b.box.wt)} lb`),
        heavy: choiceField(yn(s.b.heavy), s.b.heavy ? "Yes" : "No"),
      },
      work: [
        `4-count: 4 × ${fmt(p.jugWt)} + ${fmt(p.b4)} = **${fmt(s.a.box.wt)} lb**`,
        `6-count: 6 × ${fmt(p.jugWt)} + ${fmt(p.b6)} = **${fmt(s.b.box.wt)} lb**, ${s.b.heavy ? `**over** the ${LIFT} lb limit` : `under the ${LIFT} lb limit`}`,
      ],
    }),
    why: "Keep this in mind. A case that breaks the lift limit is out, however cheap it is.",
    reveal: (s) => `4-count **${fmt(s.a.box.wt)} lb**, 6-count **${fmt(s.b.box.wt)} lb** (${s.b.heavy ? "over" : "under"} ${LIFT} lb).`,
    known: (s) => ({ wt4: s.a.box.wt, wt6: s.b.box.wt }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  ...[4, 6].map((n) => ({
    id: `pallet${n}`,
    title: `Pallet: ${n}-count case`,
    learn: () => [
      "Club stores take **full layers only** and **no overhang**: leave Edge Offset blank.",
      "Check **both** limits: height (incl. the pallet) and weight (incl. the pallet). The builder's **Max Pallet Weight** box checks the weight for you.",
      "**Jugs per pallet** = cases per layer × layers × jugs per case.",
    ],
    visual: "stack-elevation",
    highlight: ["#tBd", "#maxHI", "#palWtI"],
    story: (p, k) => {
      const L = n === 4 ? p.l4 : p.l6, W = n === 4 ? p.w4 : p.w6;
      const wt = n === 4 ? k.wt4 : k.wt6;
      return `Enter the **${n}-count** case in the builder: **${fmt(L)} × ${fmt(W)} × ${fmt(p.h)} in**${wt ? `, **${fmt(wt)} lb**` : ""}, on the Full (48×40) pallet.\n**Club limits:** max **${p.maxH} in** and **${lb(p.maxWt)} lb**, both including the ${PAL.wt} lb, ${fmt(PAL.H)} in pallet.`;
    },
    task: () => "How many cases per layer and layers fit, which limit controls, and how many jugs ship per pallet?",
    inputs: () => [
      { key: "ti", label: "Cases per layer", type: "number", step: 1 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "limit", label: "Which limit controls?", type: "radio", options: [{ value: "height", label: "Height" }, { value: "weight", label: "Weight" }] },
      { key: "units", label: "Jugs per pallet", type: "number", step: 1 },
    ],
    grade(a, s) {
      const o = n === 4 ? s.a : s.b;
      return checkAll(a, [
        { key: "ti", val: o.ti, hint: "Edge Offset blank; read the top row of the patterns table." },
        { key: "layers", val: o.layers, hint: `Height: (max height − ${fmt(PAL.H)}) ÷ case height. Weight: (max weight − ${PAL.wt}) ÷ one layer's weight. Round each down; the smaller wins.` },
        { key: "limit", val: o.limit, choice: true, hint: "Which of the two gave fewer layers?" },
        { key: "units", val: o.units, hint: `Cases per layer × layers × ${n} jugs.` },
      ]);
    },
    solution: (s, p) => {
      const o = n === 4 ? s.a : s.b;
      return {
        fields: {
          ti: numField(o.ti, String(o.ti)),
          layers: numField(o.layers, String(o.layers)),
          limit: choiceField(o.limit, o.limit === "height" ? "Height" : "Weight"),
          units: numField(o.units, lb(o.units)),
        },
        work: [
          `Top pattern, no overhang: **${o.ti} cases per layer** (one layer weighs ${fmt(o.ti * o.box.wt)} lb)`,
          `Height: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(o.box.H)} = ${fmt(o.ratios[0])} → ${o.byH}. Weight: (${lb(p.maxWt)} − ${PAL.wt}) ÷ ${fmt(o.ti * o.box.wt)} = ${fmt(o.ratios[1])} → ${o.byW}`,
          `**${o.layers} layers**, **${o.limit}** controls`,
          `Jugs: ${o.ti} × ${o.layers} × ${n} = **${lb(o.units)}**`,
        ],
      };
    },
    why: n === 4 ? "Now the 6-count, so we can compare them like for like." : "Different case sizes fill the pallet differently. Jugs per pallet is what spreads the pallet and freight cost.",
    reveal: (s) => {
      const o = n === 4 ? s.a : s.b;
      return `**${o.ti} × ${o.layers} layers** (${o.limit} controls), **${lb(o.units)} jugs** per pallet.`;
    },
    known: (s) => (n === 4 ? { u4: s.a.units } : { u6: s.b.units }),
  })),

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "cost",
    title: "Cost per jug",
    learn: () => [
      "Compare pack options on **cost per unit sold** (here, per jug), never per case: a 6-count case costs more but holds more.",
      "**Cost per jug** = case price ÷ jugs per case + (pallet cost + freight per pallet) ÷ jugs per pallet.",
      "Give each cost to the cent.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p, k) =>
      `**Case prices:** 4-count **${money(p.c4)}**, 6-count **${money(p.c6)}**. **Per pallet:** pallet, wrap and labels **${money(p.palCost)}**, freight **${money(p.freight)}**.` +
      (k.u4 && k.u6 ? `\n**Your pallets:** ${lb(k.u4)} jugs (4-count), ${lb(k.u6)} jugs (6-count).` : ""),
    task: () => "Work out the cost per jug for each case, and pick the cheaper one.",
    inputs: () => [
      { key: "c4", label: "Cost per jug, 4-count", type: "number", unit: "$", step: 0.01 },
      { key: "c6", label: "Cost per jug, 6-count", type: "number", unit: "$", step: 0.01 },
      { key: "cheaper", label: "Cheaper per jug", type: "radio", options: caseOptions },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "c4", val: s.a.cost, tol: 0.01, hint: "Case price ÷ 4, plus (pallet cost + freight) ÷ jugs per pallet." },
        { key: "c6", val: s.b.cost, tol: 0.01, hint: "Case price ÷ 6, plus (pallet cost + freight) ÷ jugs per pallet." },
        { key: "cheaper", val: s.cheaper, choice: true, hint: "Which cost per jug is lower?" },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        c4: moneyField(s.a.cost, money(s.a.cost)),
        c6: moneyField(s.b.cost, money(s.b.cost)),
        cheaper: choiceField(s.cheaper, `${s.cheaper}-count case`),
      },
      work: [
        `4-count: ${money(p.c4)} ÷ 4 + (${money(p.palCost)} + ${money(p.freight)}) ÷ ${lb(s.a.units)} = **${money(s.a.cost, 3)}**`,
        `6-count: ${money(p.c6)} ÷ 6 + (${money(p.palCost)} + ${money(p.freight)}) ÷ ${lb(s.b.units)} = **${money(s.b.cost, 3)}**`,
        `The **${s.cheaper}-count** is cheaper by ${money(Math.abs(s.a.cost - s.b.cost), 3)} per jug.`,
      ],
    }),
    why: "Cost per unit is how the buyer sees it. Now check that the cheaper option is one the club will accept.",
    reveal: (s) => `4-count **${money(s.a.cost)}**, 6-count **${money(s.b.cost)}** per jug. The **${s.cheaper}-count** is cheaper.`,
    known: (s) => ({ cheaper: s.cheaper, c4: s.a.cost, c6: s.b.cost }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "decide",
    title: "Recommend a case",
    learn: () => [
      "A recommendation weighs **cost** against **risk** and the customer's **rules**.",
      `A case over the lift limit risks back injuries for store staff, and the club can refuse the delivery. That rule isn't negotiable.`,
      "**Annual cost difference** = difference in cost per jug × jugs a year. You can use your per-jug costs rounded to the cent.",
    ],
    visual: "risk-matrix",
    highlight: [],
    story: (p, k) =>
      `Purchasing wants a recommendation for **${lb(p.volume)} jugs a year**.` +
      (k.c4 ? `\n**Your costs per jug (Step 4):** 4-count **${money(k.c4)}**, 6-count **${money(k.c6)}**.` : "") +
      (k.cheaper ? ` On cost, the **${k.cheaper}-count** wins.` : "") +
      (k.wt6 ? ` The 6-count weighs **${fmt(k.wt6)} lb**; the club's limit is **${LIFT} lb**.` : ""),
    task: () => "What's the annual cost difference between the two cases, and which one do you recommend?",
    inputs: () => [
      { key: "diff", label: "Annual cost difference between the two cases", type: "number", unit: "$", step: 1 },
      { key: "pick", label: "Recommend", type: "radio", options: caseOptions },
      { key: "why", label: "Why? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["lift", "ergonom", "injur", "weight", "cost", "cheap", "rule", "safety"]);
      const g = checkAll(a, [
        { key: "diff", val: s.diff, tolPct: 1, alt: [s.diffRounded], hint: "Difference in cost per jug × jugs a year." },
        { key: "pick", val: s.pick, choice: true, hint: s.b.heavy ? "The 6-count may be cheaper, but check it against every club rule." : "With both cases inside the club's rules, which costs less?" },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: (s, p) => ({
      fields: {
        diff: pctField(s.diff, money(s.diffShown ?? s.diff, 0), 1),
        pick: choiceField(s.pick, `${s.pick}-count case`),
      },
      work: [
        `${money(s.a.cost, 4)} − ${money(s.b.cost, 4)} = ${money(s.perJug4 ?? Math.abs(s.a.cost - s.b.cost), 4)} per jug (sign dropped)`,
        `${money(s.perJug4 ?? Math.abs(s.a.cost - s.b.cost), 4)} × ${lb(p.volume)} jugs = **${money(s.diffShown ?? s.diff, 0)} a year** (using per-jug costs rounded to the cent gives ${money(s.diffRounded, 0)}; both are accepted)`,
        s.b.heavy
          ? `The 6-count is cheaper, but at ${fmt(s.b.box.wt)} lb it breaks the ${LIFT} lb lift limit. **Recommend the 4-count**; the ${money(s.diffShown ?? s.diff, 0)} a year is the price of a case people can lift safely.`
          : s.cheaper === "6"
            ? `Both cases meet the club's rules, and the 6-count saves ${money(s.diffShown ?? s.diff, 0)} a year. **Recommend the 6-count.**`
            : `The 4-count is cheaper per jug and within every rule. **Recommend the 4-count**, which saves ${money(s.diffShown ?? s.diff, 0)} a year.`,
      ],
    }),
    why: "Put the cost and the reason side by side. \"It costs a bit more, because the alternative breaks the customer's safety rule\" is a recommendation a manager can sign.",
    reveal: (s) => `**${money(s.diffShown ?? s.diff, 0)} a year** difference. Recommend the **${s.pick}-count**.`,
    known: (s) => ({ pick: s.pick, layers: s.chosen.layers, pickWt: s.chosen.box.wt }),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "stability",
    title: "Stability: design and test",
    learn: () => [
      "**There's no single right answer here.** Propose a design and our lab runs an **ISTA 3E** sequence: compression, vibration and impact.",
      "Liquid jugs slosh, so heavy loads of them push hard on the wrap when the truck brakes. The case still has to carry the stack.",
      "**Column stack** keeps case corners lined up. **Interlock** ties layers together but costs stacking strength. **Tie sheets**, **corner boards**, a **top cap** and **stretch wrap** each help.",
    ],
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn", "#v3d"],
    submitLabel: "Send to the lab",
    story: (p, k) =>
      `Build the pallet with the case you recommended${k.pick ? ` (**${k.pick}-count**, ${k.layers} layers${k.pickWt ? `, ${fmt(k.pickWt)} lb per case` : ""})` : ""}.\n` +
      `**Case BCT:** ${lb(p.bct)} lbf. **Safety factor:** ${SF}× (the bottom case may carry at most BCT ÷ ${SF}).\nPropose a design and I'll send it to the lab.`,
    task: () => "Choose the stacking and the supplies. The lab test decides if it works.",
    inputs: () => designInputs(),
    grade(a, s, p) {
      return gradeDesign(a, labCfg(s, p));
    },
    testAnswer: () => ({ method: "column", supplies: ["tie", "wrap"], tieEvery: 2 }),
    solution: (s, p) => ({
      fields: {},
      work: [
        `**Compression:** the bottom case carries ${lb(s.load)} lb; with the ${SF}× safety factor it needs ${lb(s.load * SF)} lbf. BCT is ${lb(p.bct)} lbf, so a column stack passes${p.bct * (1 - RULES.interlockStrengthLoss) >= s.load * SF ? ", and so does interlock" : "; interlock loses too much strength"}.`,
        `**Vibration:** a column stack needs tie sheets at least every ${RULES.lbTieSheetMaxEvery} layers, or corner boards plus a top cap.`,
        "**Unitizing:** stretch wrap, or strapping with corner boards.",
        "A design that passes: column stack, tie sheets every 2 layers, stretch wrap.",
      ],
    }),
    why: "A new case is a new design. Even when the pallet math works, the lab has the last word.",
    reveal: () => "**Column stack**, **tie sheets every 2–3 layers**, **stretch wrap**.",
    known: () => ({}),
  },
];

function labCfg(s, p) {
  return { testName: "ISTA 3E", load: s.load, bct: p.bct, tieMaxEvery: RULES.lbTieSheetMaxEvery, lockAlt: true };
}

export function labTest(design, s, p) {
  return runLab(design, labCfg(s, p));
}
