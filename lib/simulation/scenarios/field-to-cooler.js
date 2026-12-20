// lib/simulation/scenarios/field-to-cooler.js
// Scenario 6: Field to Cooler. Fresh produce in a refrigerated trailer.
// Lessons: cold air needs room to move (top clearance, aligned vents, no
// full wrap); a reefer's payload is smaller; time out of the cold costs
// money; and risks are ranked by likelihood × impact.
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, moneyField, money,
  bestPatternOn, checkAll, layersUnder, yesNo, yn,
} from "@/lib/simulation/common";

const REEFER_H = 100; // the builder's 53' Reefer preset, inside height
const N = RULES.truckFloorPositions;
const RISKS = [
  { key: "temp", label: "Reefer unit set to the wrong temperature" },
  { key: "late", label: "Truck arrives late at the field" },
  { key: "shift", label: "Load shifts and blocks the air path" },
  { key: "precool", label: "Product loaded before it's cooled" },
];

export function solve(p, quick = false) {
  const box = { L: p.cL, W: p.cW, H: p.cH, wt: p.cWt };
  const bp = bestPatternOn(box, PAL.L, PAL.W, 0, quick, true);
  const ti = bp.ti;
  const maxAir = REEFER_H - p.gap;
  const byAir = layersUnder(maxAir, PAL.H, box.H);
  const byDC = layersUnder(p.dcH, PAL.H, box.H);
  const layers = Math.min(byAir, byDC);
  const limit = byAir < byDC ? "air" : byDC < byAir ? "dc" : null;
  const cases = ti * layers;
  const gross = cases * box.wt + PAL.wt;
  const byWt = Math.floor(p.payload / gross);
  const pallets = Math.min(N, byWt);
  const truckCases = pallets * cases;
  const loss = truckCases * p.price * p.rate * p.hours;
  const precool = pallets * p.coolCost;
  const decide = precool < loss ? "precool" : "skip";
  const scores = RISKS.map((r) => ({ ...r, L: p.risk[r.key][0], I: p.risk[r.key][1], score: p.risk[r.key][0] * p.risk[r.key][1] }));
  const top = scores.reduce((m, r) => (r.score > m.score ? r : m), scores[0]);
  return {
    box, ti, agree: bp.agree, maxAir, byAir, byDC, layers, limit, cases, gross, byWt, pallets, truckCases, loss, precool, decide, scores, top,
    ratios: [(maxAir - PAL.H) / box.H, (p.dcH - PAL.H) / box.H, p.payload / gross],
  };
}

function goodSet(s) {
  if (!s.agree || !s.ti || !s.limit || s.layers < 3) return false;
  if (s.ratios.some(onEdge)) return false;
  if (Math.abs(s.loss - s.precool) < 0.15 * Math.max(s.loss, s.precool)) return false;
  if (s.scores.filter((r) => r.score === s.top.score).length !== 1) return false;
  return true;
}

export function generate(rng) {
  const wantAir = rng.next() < 0.5, wantCool = rng.next() < 0.6;
  for (let i = 0; i < 900; i++) {
    const risk = {};
    for (const r of RISKS) risk[r.key] = [rng.pick(1, 5, 1), rng.pick(2, 5, 1)];
    const p = {
      cL: rng.pick(15.5, 20, 0.25),
      cW: rng.pick(11.5, 15.5, 0.25),
      cH: rng.pick(7, 11, 0.25),
      cWt: rng.pick(20, 32, 0.5),
      gap: rng.pick(8, 12, 1),
      dcH: rng.pick(78, 96, 1),
      payload: rng.pick(40000, 44000, 500),
      price: rng.pick(18, 35, 1),
      rate: rng.pick(0.005, 0.02, 0.0025),
      hours: rng.pick(1, 3.5, 0.5),
      coolCost: rng.pick(12, 32, 1),
      risk,
    };
    if (p.cW > p.cL) continue;
    const q = solve(p, true);
    if (!goodSet(q)) continue;
    if ((q.limit === "air") !== wantAir && i < 600) continue;
    if ((q.decide === "precool") !== wantCool && i < 600) continue;
    const s = solve(p);
    if (goodSet(s)) return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "field-to-cooler",
  number: 6,
  title: "Field to Cooler",
  level: "Intermediate",
  minutes: 35,
  summary: "Fresh lettuce in a refrigerated trailer. Leave room for cold air, stack for airflow, price the cost of warm hours on the dock, and rank the risks.",
};

export function specSheet(p) {
  return [
    ["Case (grower's carton)", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in, ${fmt(p.cWt)} lb, vented on the ends`],
    ["Pallet", `${PAL.L} × ${PAL.W} in, ${fmt(PAL.H)} in tall, ${PAL.wt} lb. No overhang.`],
    ["Trailer", `53 ft reefer: ${REEFER_H} in inside height, ${N} floor positions, single stack`],
    ["Carrier's airflow rule", `At least ${p.gap} in between the top of the load and the ceiling`],
    ["Customer DC", `Max load height ${p.dcH} in, including the pallet`],
    ["Reefer payload", `${lb(p.payload)} lb (the refrigeration unit and insulation weigh more than a dry van's)`],
    ["Product value", `${money(p.price, 0)} per case`],
    ["Warm-dock loss", `${fmt(p.rate * 100, 2)}% of cases rejected per hour out of the cold; loads usually wait ${fmt(p.hours, 1)} h`],
    ["Forced-air precooling", `${money(p.coolCost, 0)} per pallet (cuts the warm wait to zero)`],
  ];
}

/** The spec sheet's case (cL × cW × cH) is the case in the builder. */
export const caseInParams = true;

export function builderSetup() {
  return { pallet: "full", trailer: "53reefer" };
}

export function opening() {
  return "Harvest season. A lettuce grower wants us to plan their loads from the field cooler to a grocery DC, 900 miles away in a refrigerated trailer. With produce, the enemy is heat: every hour warm is shelf life gone. Plan the pallet for cold air, then help me decide where to spend money to protect the product.";
}

export function closing() {
  return "You planned for airflow, sized the load for a reefer, priced the cost of warm hours, and ranked the risks. With perishables, packaging is part of the cold chain, and the cold chain is only as strong as its warmest hour.";
}

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "pattern",
    title: "Cases per layer",
    learn: () => [
      "Produce cartons must **not overhang**: an overhanging case blocks the air channels and gets crushed against the trailer wall. Leave **Edge Offset** blank.",
      "Underhang (a little gap at the pallet edge) is fine: it gives the air somewhere to go.",
    ],
    visual: "pallet-footprint",
    highlight: ["#tBd"],
    story: (p) => `Enter the grower's carton in the builder: **${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in**, **${fmt(p.cWt)} lb**, on the Full (48×40) pallet. No overhang.`,
    task: () => "How many cases per layer?",
    inputs: () => [{ key: "ti", label: "Cases per layer", type: "number", step: 1 }],
    grade(a, s) {
      return checkAll(a, [{ key: "ti", val: s.ti, hint: (v) => (num(v) > s.ti ? "That's more than fits with no overhang. Check Edge Offset is blank." : "Read the top row of the patterns table (sorted by TI).") }]);
    },
    solution: (s) => ({ fields: { ti: numField(s.ti, String(s.ti)) }, work: [`Top pattern on 48 × 40 with no overhang: **${s.ti} cases per layer**.`] }),
    why: "Same pallet math as any load. The airflow rules come next.",
    reveal: (s) => `**${s.ti} cases per layer.**`,
    known: (s) => ({ ti: s.ti }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "height",
    title: "Height: room for cold air",
    learn: () => [
      "A reefer blows cold air from the front, **along the ceiling** to the back, then down through and around the load and back along the floor.",
      `Load too close to the ceiling and the air can't reach the back of the trailer: the rear pallets warm up. Carriers set a **minimum gap** above the load.`,
      `**Max load height for airflow** = the reefer's inside height (${REEFER_H} in) − the gap. Then compare it with the DC's limit; the lower one controls.`,
    ],
    visual: "reefer-air",
    highlight: ["#maxHI"],
    story: (p, k) =>
      `**Reefer:** ${REEFER_H} in inside. **Carrier's rule:** at least **${p.gap} in** of air above the load. **DC limit:** **${p.dcH} in**, including the pallet.` +
      (k.ti ? `\n**Your pallet:** ${k.ti} cases per layer, ${fmt(p.cH)} in tall each.` : ""),
    task: () => "What's the max load height for airflow, how many layers does each limit allow, which controls, and how many layers do you load?",
    inputs: () => [
      { key: "maxAir", label: "Max load height for airflow", type: "number", unit: "in", step: 0.5 },
      { key: "byAir", label: "Layers allowed by airflow", type: "number", step: 1 },
      { key: "byDC", label: "Layers allowed by the DC", type: "number", step: 1 },
      { key: "limit", label: "Which controls?", type: "radio", options: [{ value: "air", label: "Airflow gap" }, { value: "dc", label: "DC height limit" }] },
      { key: "layers", label: "Layers", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "maxAir", val: s.maxAir, tol: 0.01, hint: `Reefer inside height minus the carrier's gap.` },
        { key: "byAir", val: s.byAir, hint: `(Airflow height − ${fmt(PAL.H)} in pallet) ÷ case height, rounded down.` },
        { key: "byDC", val: s.byDC, hint: `(DC limit − ${fmt(PAL.H)} in pallet) ÷ case height, rounded down.` },
        { key: "limit", val: s.limit, choice: true, hint: "Which gave fewer layers?" },
        { key: "layers", val: s.layers, hint: "The smaller of the two." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        maxAir: numField(s.maxAir, `${s.maxAir} in`, 0.01),
        byAir: numField(s.byAir, String(s.byAir)),
        byDC: numField(s.byDC, String(s.byDC)),
        limit: choiceField(s.limit, s.limit === "air" ? "Airflow gap" : "DC height limit"),
        layers: numField(s.layers, String(s.layers)),
      },
      work: [
        `Airflow: ${REEFER_H} − ${p.gap} = **${s.maxAir} in**`,
        `By airflow: (${s.maxAir} − ${fmt(PAL.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.ratios[0])} → **${s.byAir}**`,
        `By the DC: (${p.dcH} − ${fmt(PAL.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.ratios[1])} → **${s.byDC}**`,
        `**${s.layers} layers**: the **${s.limit === "air" ? "airflow gap" : "DC limit"}** controls.`,
      ],
    }),
    why: "In a reefer, empty space above the load isn't waste. It's the duct the cold air travels through.",
    reveal: (s) => `Airflow max **${s.maxAir} in**: ${s.byAir} layers; DC: ${s.byDC}. **${s.layers} layers** (${s.limit === "air" ? "airflow" : "DC"} controls).`,
    known: (s) => ({ layers: s.layers, cases: s.cases }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "truck",
    title: "The reefer load",
    learn: () => [
      "A reefer's refrigeration unit and thick insulated walls weigh more than a dry van's, so its **payload is lower**. Wet, dense produce can weigh out.",
      `**Pallets** = payload ÷ gross pallet weight, rounded down, but no more than ${N}.`,
      "The builder's **TRUCK** view (53' Reefer) can check it with **Fill to payload**. It also shows the cases on the load.",
    ],
    visual: "truck",
    highlight: ["#vtrk", "#trkPayload"],
    story: (p, k) =>
      `**Reefer payload:** ${lb(p.payload)} lb, ${N} floor positions, single stack.` +
      (k.cases ? `\n**Your pallet:** ${k.layers} layers, ${k.cases} cases at ${fmt(p.cWt)} lb, on a ${PAL.wt} lb pallet.` : ""),
    task: () => "What does one pallet weigh, how many pallets go on the reefer, and how many cases ship?",
    inputs: () => [
      { key: "gross", label: "Gross pallet weight", type: "number", unit: "lb", step: 1 },
      { key: "pallets", label: "Pallets per reefer", type: "number", step: 1 },
      { key: "cases", label: "Cases per reefer", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "gross", val: s.gross, tolPct: RULES.tolWeightPct, hint: `Cases × case weight + the ${PAL.wt} lb pallet.` },
        { key: "pallets", val: s.pallets, hint: `Payload ÷ gross weight, rounded down, and no more than ${N}.` },
        { key: "cases", val: s.truckCases, hint: "Pallets × cases per pallet." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        gross: pctField(s.gross, `${lb(s.gross)} lb`),
        pallets: numField(s.pallets, String(s.pallets)),
        cases: numField(s.truckCases, lb(s.truckCases)),
      },
      work: [
        `Gross: ${s.cases} × ${fmt(p.cWt)} + ${PAL.wt} = **${lb(s.gross)} lb**`,
        `${lb(p.payload)} ÷ ${lb(s.gross)} = ${fmt(s.ratios[2])} → ${s.byWt} by weight; ${N} floor positions → **${s.pallets} pallets** (${s.byWt < N ? "the reefer weighs out" : "the floor fills first"})`,
        `Cases: ${s.pallets} × ${s.cases} = **${lb(s.truckCases)}**`,
      ],
    }),
    why: "Plan reefer loads on the reefer's numbers, not a dry van's.",
    reveal: (s) => `**${lb(s.gross)} lb** per pallet, **${s.pallets} pallets**, **${lb(s.truckCases)} cases**.`,
    known: (s) => ({ pallets: s.pallets, truckCases: s.truckCases }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "airflow",
    title: "Stack and secure for airflow",
    learn: () => [
      "Produce cartons have **vent holes**. Cold air only reaches the product if the vents **line up** from case to case.",
      "A **column stack** keeps vents aligned. An **interlock** or pinwheel pattern turns cases and blocks the vents.",
      "**Full stretch wrap** seals the pallet like a bag and traps field heat. Produce loads are usually held with **corner boards and straps** (or netting) so air can pass.",
    ],
    visual: "reefer-air",
    highlight: ["#interlockBtn", "#v3d"],
    story: () => "The DC rejected warm pallets from another grower last week: the outside cases were cold, the middle ones weren't. Choose how we stack and secure this load.",
    task: () => "Pick the stacking pattern and how the load is held together.",
    inputs: () => [
      { key: "method", label: "Stacking", type: "radio", options: [{ value: "column", label: "Column stack, vents lined up" }, { value: "interlock", label: "Interlock" }, { value: "pinwheel", label: "Pinwheel" }] },
      { key: "hold", label: "Holding the load", type: "radio", options: [{ value: "wrap", label: "Full stretch wrap, top to bottom" }, { value: "straps", label: "Corner boards and straps" }, { value: "none", label: "Nothing: it's going in a reefer" }] },
      { key: "why", label: "Why? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a) {
      const kw = hasWords(a.why, ["vent", "air", "align", "cool", "heat", "trap", "flow"]);
      const g = checkAll(a, [
        { key: "method", val: "column", choice: true, hint: "Which pattern keeps every case's vent holes lined up with the case below?" },
        { key: "hold", val: "straps", choice: true, hint: "The load needs holding together, but cold air still has to get in. Which option does both?" },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: () => ({
      fields: { method: choiceField("column", "Column stack, vents lined up"), hold: choiceField("straps", "Corner boards and straps") },
      work: [
        "**Column stack**: every case sits squarely on the one below, so the vents form open channels from top to bottom.",
        "**Corner boards and straps** hold the load together without sealing it. Full wrap traps heat; nothing at all lets the load shift and block the air path.",
      ],
    }),
    why: "For produce, the pallet is part of the cooling system. Stability matters, but not at the cost of airflow.",
    reveal: () => "**Column stack** with vents lined up, held with **corner boards and straps**.",
    known: () => ({}),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "coldchain",
    title: "Cost of a warm dock",
    learn: () => [
      "Field heat keeps working after harvest. Every hour a load waits warm, more cases are rejected at the DC.",
      "**Expected loss per truck** = cases × value per case × rejection rate per hour × hours.",
      "Compare that with what it costs to prevent it. Spend the money when prevention costs less than the loss it avoids.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p, k) =>
      `Loads usually wait **${fmt(p.hours, 1)} h** on a warm dock. About **${fmt(p.rate * 100, 2)}%** of cases are rejected for each hour. Each case is worth **${money(p.price, 0)}**. **Forced-air precooling** costs **${money(p.coolCost, 0)} per pallet** and removes the warm wait.` +
      (k.pallets ? `\n**Your reefer:** ${k.pallets} pallets, ${lb(k.truckCases)} cases.` : ""),
    task: () => "What's the expected loss per truck without precooling, what does precooling cost per truck, and do we pay for it?",
    inputs: () => [
      { key: "loss", label: "Expected loss per truck, no precooling", type: "number", unit: "$", step: 1 },
      { key: "cost", label: "Precooling cost per truck", type: "number", unit: "$", step: 1 },
      { key: "decide", label: "Decision", type: "radio", options: [{ value: "precool", label: "Pay for precooling" }, { value: "skip", label: "Skip it" }] },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "loss", val: s.loss, tolPct: 1, hint: "Cases per truck × value per case × rejection rate per hour × hours." },
        { key: "cost", val: s.precool, tol: 1, hint: "Pallets per truck × precooling cost per pallet." },
        { key: "decide", val: s.decide, choice: true, hint: "Which costs more per truck: the expected loss, or preventing it?" },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        loss: pctField(s.loss, money(s.loss, 0), 1),
        cost: numField(s.precool, money(s.precool, 0), 1),
        decide: choiceField(s.decide, s.decide === "precool" ? "Pay for precooling" : "Skip it"),
      },
      work: [
        `Loss: ${lb(s.truckCases)} × ${money(p.price, 0)} × ${fmt(p.rate * 100, 2)}% × ${fmt(p.hours, 1)} h = **${money(s.loss, 0)}** per truck`,
        `Precooling: ${s.pallets} × ${money(p.coolCost, 0)} = **${money(s.precool, 0)}** per truck`,
        s.decide === "precool"
          ? `Precooling costs less than the loss it prevents: **pay for it**, and save about ${money(s.loss - s.precool, 0)} a truck.`
          : `Here precooling costs more than the expected loss: **skip it** for now, and work on cutting the wait instead (it's cheaper).`,
      ],
    }),
    why: "Put a price on the risk, then compare it with the price of the fix. That turns \"we should\" into a decision.",
    reveal: (s) => `Loss **${money(s.loss, 0)}**, precooling **${money(s.precool, 0)}** per truck: **${s.decide === "precool" ? "pay for precooling" : "skip it"}**.`,
    known: () => ({}),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "risks",
    title: "Rank the risks",
    learn: () => [
      "A **risk matrix** scores each risk on **likelihood** (how often, 1–5) and **impact** (how bad, 1–5).",
      "**Risk score** = likelihood × impact. The highest score gets attention first.",
      "Scores come from people who know the operation: drivers, the cooler crew, the DC's receiving team.",
    ],
    visual: "risk-matrix",
    highlight: [],
    story: (p) =>
      "Our team scored four cold-chain risks for this lane (likelihood, impact):\n" +
      RISKS.map((r) => `**${r.label}:** ${p.risk[r.key][0]}, ${p.risk[r.key][1]}`).join("\n"),
    task: () => "Which risk scores highest, and what's its score?",
    inputs: () => [
      { key: "top", label: "Highest risk", type: "radio", options: RISKS.map((r) => ({ value: r.key, label: r.label })) },
      { key: "score", label: "Its score", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "top", val: s.top.key, choice: true, hint: "Multiply likelihood × impact for each risk and compare." },
        { key: "score", val: s.top.score, hint: "Likelihood × impact for that risk." },
      ]);
    },
    solution: (s) => ({
      fields: { top: choiceField(s.top.key, s.top.label), score: numField(s.top.score, String(s.top.score)) },
      work: [
        ...s.scores.map((r) => `${r.label}: ${r.L} × ${r.I} = ${r.key === s.top.key ? `**${r.score}**` : r.score}`),
        `**${s.top.label}** is the one to tackle first.`,
      ],
    }),
    why: "You can't fix everything at once. A risk matrix tells you where the first hour and the first dollar go.",
    reveal: (s) => `**${s.top.label}**, score **${s.top.score}**.`,
    known: () => ({}),
  },
];
