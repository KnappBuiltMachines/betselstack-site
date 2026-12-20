// lib/simulation/scenarios/tall-and-tippy.js
// Scenario 7: Tall and Tippy. A half-pallet store display.
// Lessons: a narrow base limits safe height; center of gravity and tip
// angle; buying stretch wrap on containment force, not on gauge; and
// pricing a safety risk against the cost of preventing it.
import { RULES } from "@/lib/simulation/rules";
import {
  num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, moneyField, money,
  bestPatternOn, checkAll, layersUnder, bottomLoad, yesNo, yn, designInputs, gradeDesign, runLab,
} from "@/lib/simulation/common";

const HALF = { L: 48, W: 20, H: 5.5, wt: 25 }; // the builder's Half (48×20) pallet
const SF = RULES.compressionSafetyFactor;
const FORCE_PCT = 0.02; // containment force rule: 2% of the gross load weight
const FORCE_MIN = 5;
const FILMS = [
  { key: "a", name: "60-gauge cast film" },
  { key: "b", name: "80-gauge cast film" },
  { key: "c", name: "47-gauge pre-stretched film" },
];
const deg = (r) => (r * 180) / Math.PI;

export function solve(p, quick = false) {
  const box = { L: p.cL, W: p.cW, H: p.cH, wt: p.cWt };
  const bp = bestPatternOn(box, HALF.L, HALF.W, 0, quick, true);
  const ti = bp.ti;
  const maxStable = p.ratio * HALF.W;
  const byStable = layersUnder(maxStable, HALF.H, box.H);
  const byDisp = layersUnder(p.dispH, HALF.H, box.H);
  const layers = Math.min(byStable, byDisp);
  const limit = byStable < byDisp ? "stable" : byDisp < byStable ? "display" : null;
  const product = ti * layers * box.wt;
  const gross = product + HALF.wt;
  const loadH = HALF.H + layers * box.H;
  const cog = (HALF.wt * (HALF.H / 2) + product * (HALF.H + (layers * box.H) / 2)) / gross;
  const tip = deg(Math.atan(HALF.W / 2 / cog));
  const force = Math.max(FORCE_MIN, FORCE_PCT * gross);
  const films = FILMS.map((f) => {
    const revs = Math.ceil(force / p.film[f.key][0] - 1e-9);
    return { ...f, per: p.film[f.key][0], price: p.film[f.key][1], revs, cost: revs * p.film[f.key][1] };
  });
  const best = films.reduce((m, f) => (f.cost < m.cost ? f : m), films[0]);
  const none = p.displays * p.tipRate * p.tipCost;
  const tray = p.displays * (p.trayCost + 0.2 * p.tipRate * p.tipCost);
  const mitigate = tray < none ? "tray" : "none";
  return {
    box, ti, agree: bp.agree, maxStable, byStable, byDisp, layers, limit, product, gross, loadH, cog, tip, force, films, best, none, tray, mitigate,
    load: bottomLoad(layers, box.wt),
    ratios: [(maxStable - HALF.H) / box.H, (p.dispH - HALF.H) / box.H],
  };
}

function goodSet(s, p) {
  if (!s.agree || !s.ti || !s.limit || s.layers < 3) return false;
  if (s.ratios.some(onEdge)) return false;
  if (s.tip - p.tipMin < 1.5) return false;
  if (s.force > FORCE_MIN && Math.abs(s.force / s.best.per - Math.round(s.force / s.best.per)) < 0.08) return false;
  for (const f of s.films) if (Math.abs(s.force / f.per - Math.round(s.force / f.per)) < 0.05) return false;
  const costs = s.films.map((f) => f.cost).sort((a, b) => a - b);
  if (costs[1] - costs[0] < 0.03) return false;
  if (Math.abs(s.none - s.tray) < 0.1 * Math.max(s.none, s.tray)) return false;
  return true;
}

export function generate(rng) {
  for (let i = 0; i < 900; i++) {
    const p = {
      cL: rng.pick(9, 13, 0.25),
      cW: rng.pick(6, 9, 0.25),
      cH: rng.pick(8.5, 12.5, 0.25),
      cWt: rng.pick(10, 20, 0.5),
      ratio: rng.oneOf([2.5, 2.75, 3]),
      dispH: rng.pick(50, 64, 1),
      tipMin: rng.pick(12, 16, 1),
      film: {
        a: [rng.pick(1.6, 2.2, 0.1), rng.pick(0.05, 0.08, 0.005)],
        b: [rng.pick(2.6, 3.4, 0.1), rng.pick(0.09, 0.13, 0.005)],
        c: [rng.pick(2.0, 2.8, 0.1), rng.pick(0.06, 0.09, 0.005)],
      },
      displays: rng.pick(400, 1500, 50),
      tipRate: rng.pick(0.002, 0.012, 0.001),
      tipCost: rng.pick(1500, 6000, 500),
      trayCost: rng.pick(6, 18, 1),
      bct: 0,
    };
    if (p.cW > p.cL) continue;
    const q = solve(p, true);
    if (!goodSet(q, p)) continue;
    const s = solve(p);
    if (!goodSet(s, p)) continue;
    p.bct = Math.round((Math.max(s.load, 20) * SF * (1.1 + rng.next() * 0.9)) / 10) * 10;
    return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "tall-and-tippy",
  number: 7,
  title: "Tall and Tippy",
  level: "Intermediate to advanced",
  minutes: 40,
  summary: "A half-pallet display that goes straight onto the store floor. Find how tall is safe, check the tip angle, buy the right stretch wrap, and price the tip-over risk.",
};

export function specSheet(p) {
  return [
    ["Case", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in, ${fmt(p.cWt)} lb (dish soap)`],
    ["Pallet", `Half pallet, ${HALF.L} × ${HALF.W} in, ${fmt(HALF.H)} in tall, ${HALF.wt} lb. No overhang.`],
    ["Store display limit", `Max ${p.dispH} in tall, including the pallet`],
    ["Stability rule", `Load height (incl. pallet) no more than ${fmt(p.ratio)} × the narrow side of the base`],
    ["Tip rule", `Must not tip at less than ${p.tipMin}° of tilt`],
    ["Stretch wrap rule", `Containment force at least ${FORCE_PCT * 100}% of the gross weight (minimum ${FORCE_MIN} lbf)`],
    ...FILMS.map((f) => [f.name, `${fmt(p.film[f.key][0])} lbf per revolution, ${money(p.film[f.key][1], 3)} per revolution`]),
    ["Promotion", `${lb(p.displays)} displays`],
  ];
}

/** The spec sheet's case (cL × cW × cH) is the case in the builder. */
export const caseInParams = true;

export function builderSetup() {
  return { pallet: "half", trailer: "53dry" };
}

export function opening() {
  return "Marketing sold a store promotion: dish soap on half-pallet displays that roll straight off the truck onto the sales floor. Shoppers will be reaching, bumping carts and leaning on these. A half pallet is only 20 inches wide, so tall means tippy. Make it stable, make it hold together, and tell me what the safety risk costs.";
}

export function closing() {
  return "You found the safe height, checked the tip angle, bought wrap on what it does instead of what it's called, and priced the tip-over risk. Displays are packaging that meets the public: stability there is about people, not just product.";
}

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "pattern",
    title: "Cases per layer",
    learn: () => [
      "Choose the **Half (48×20)** pallet in the builder.",
      "Displays can't overhang: shoppers' carts would catch the cases. Leave **Edge Offset** blank.",
    ],
    visual: "pallet-footprint-half",
    highlight: ["#tBd"],
    story: (p) => `Enter the case: **${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in**, **${fmt(p.cWt)} lb**, on the **Half (48×20)** pallet. No overhang.`,
    task: () => "How many cases per layer?",
    inputs: () => [{ key: "ti", label: "Cases per layer", type: "number", step: 1 }],
    grade(a, s) {
      return checkAll(a, [{ key: "ti", val: s.ti, hint: (v) => (num(v) > s.ti ? "That's more than fits with no overhang. Check Edge Offset is blank and the pallet is Half (48×20)." : "Check the pallet is Half (48×20), then read the top pattern.") }]);
    },
    solution: (s) => ({ fields: { ti: numField(s.ti, String(s.ti)) }, work: [`Top pattern on the 48 × 20 half pallet, no overhang: **${s.ti} cases per layer**.`] }),
    why: "A small footprint means few cases per layer, so the temptation is to go tall. That's where the trouble starts.",
    reveal: (s) => `**${s.ti} cases per layer.**`,
    known: (s) => ({ ti: s.ti }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "height",
    title: "How tall is safe?",
    learn: () => [
      "The narrower the base, the easier a load tips. Retailers limit **height compared with the narrow side of the base** (here 20 in).",
      "**Max stable height** = ratio × 20 in. It includes the pallet, like the display limit.",
      "Check both limits; the lower one controls.",
    ],
    visual: "half-tip",
    highlight: ["#maxHI"],
    story: (p, k) =>
      `**Stability rule:** load height no more than **${fmt(p.ratio)} ×** the 20 in base. **Store display limit:** **${p.dispH} in**. Both include the ${fmt(HALF.H)} in pallet.` +
      (k.ti ? `\n**Your pallet:** ${k.ti} cases per layer, ${fmt(p.cH)} in tall each.` : ""),
    task: () => "What's the max stable height, how many layers does each limit allow, which controls, and how many layers do you load?",
    inputs: () => [
      { key: "maxStable", label: "Max stable height", type: "number", unit: "in", step: 0.5 },
      { key: "byStable", label: "Layers allowed by stability", type: "number", step: 1 },
      { key: "byDisp", label: "Layers allowed by the display limit", type: "number", step: 1 },
      { key: "limit", label: "Which controls?", type: "radio", options: [{ value: "stable", label: "Stability rule" }, { value: "display", label: "Display limit" }] },
      { key: "layers", label: "Layers", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "maxStable", val: s.maxStable, tol: 0.01, hint: "Ratio × the 20 in narrow side." },
        { key: "byStable", val: s.byStable, hint: `(Max stable height − ${fmt(HALF.H)} in pallet) ÷ case height, rounded down.` },
        { key: "byDisp", val: s.byDisp, hint: `(Display limit − ${fmt(HALF.H)} in pallet) ÷ case height, rounded down.` },
        { key: "limit", val: s.limit, choice: true, hint: "Which gave fewer layers?" },
        { key: "layers", val: s.layers, hint: "The smaller of the two." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        maxStable: numField(s.maxStable, `${fmt(s.maxStable)} in`, 0.01),
        byStable: numField(s.byStable, String(s.byStable)),
        byDisp: numField(s.byDisp, String(s.byDisp)),
        limit: choiceField(s.limit, s.limit === "stable" ? "Stability rule" : "Display limit"),
        layers: numField(s.layers, String(s.layers)),
      },
      work: [
        `Max stable: ${fmt(p.ratio)} × 20 = **${fmt(s.maxStable)} in**`,
        `By stability: (${fmt(s.maxStable)} − ${fmt(HALF.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.ratios[0])} → **${s.byStable}**`,
        `By the display limit: (${p.dispH} − ${fmt(HALF.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.ratios[1])} → **${s.byDisp}**`,
        `**${s.layers} layers**: the **${s.limit === "stable" ? "stability rule" : "display limit"}** controls. Load height ${fmt(s.loadH)} in.`,
      ],
    }),
    why: "On a full 40 in base the same height would be fine. Footprint and height have to be judged together.",
    reveal: (s) => `Max stable **${fmt(s.maxStable)} in**: ${s.byStable} layers; display: ${s.byDisp}. **${s.layers} layers**.`,
    known: (s) => ({ layers: s.layers, gross: Math.round(s.gross), loadH: s.loadH }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "tip",
    title: "Tip angle",
    learn: () => [
      "A load tips when its **center of gravity (CG)** passes over the edge of its base.",
      "**CG height** = (pallet weight × pallet CG height + product weight × product CG height) ÷ total weight. The pallet's CG is half its height; the product's is the pallet height plus half the stack height.",
      "**Tip angle** = arctan(half the narrow base ÷ CG height). Half of 20 in is 10 in. A bigger angle is more stable.",
    ],
    visual: "half-tip",
    highlight: [],
    story: (p, k) =>
      `**Rule:** the display must not tip at less than **${p.tipMin}°**.` +
      (k.layers ? `\n**Your display:** ${k.layers} layers of ${k.ti} cases at ${fmt(p.cWt)} lb, ${fmt(p.cH)} in tall each, on a ${HALF.wt} lb, ${fmt(HALF.H)} in half pallet.` : ""),
    task: () => "Work out the CG height and the tip angle. Does it meet the rule?",
    inputs: () => [
      { key: "cog", label: "CG height above the floor", type: "number", unit: "in", step: 0.1 },
      { key: "tip", label: "Tip angle", type: "number", unit: "°", step: 0.1 },
      yesNo("ok", "Meets the tip rule?"),
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "cog", val: s.cog, tol: 0.3, hint: "Weight each part's CG height by its weight: product CG is pallet height + half the stack height." },
        { key: "tip", val: s.tip, tol: 0.5, hint: "arctan(10 ÷ CG height), in degrees." },
        { key: "ok", val: "yes", choice: true, hint: "Compare your tip angle with the rule." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        cog: numField(s.cog, `${fmt(s.cog)} in`, 0.3),
        tip: numField(s.tip, `${fmt(s.tip, 1)}°`, 0.5),
        ok: choiceField("yes", "Yes"),
      },
      work: [
        `Product: ${s.ti} × ${s.layers} × ${fmt(p.cWt)} = ${lb(s.product)} lb, CG at ${fmt(HALF.H)} + ${fmt((s.layers * p.cH) / 2)} = ${fmt(HALF.H + (s.layers * p.cH) / 2)} in`,
        `CG: (${HALF.wt} × ${fmt(HALF.H / 2)} + ${lb(s.product)} × ${fmt(HALF.H + (s.layers * p.cH) / 2)}) ÷ ${lb(s.gross)} = **${fmt(s.cog)} in**`,
        `Tip angle: arctan(10 ÷ ${fmt(s.cog)}) = **${fmt(s.tip, 1)}°**, more than ${p.tipMin}°: it meets the rule.`,
      ],
    }),
    why: "The height-to-base rule is a shortcut for this calculation. When you're near a limit, do the real math.",
    reveal: (s) => `CG **${fmt(s.cog)} in**, tip angle **${fmt(s.tip, 1)}°**: meets the rule.`,
    known: () => ({}),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "wrap",
    title: "Buy wrap on force, not gauge",
    learn: () => [
      "Stretch wrap holds a load by squeezing it: that squeeze is **containment force**, in lbf, and each revolution of film adds some.",
      "Thicker film (higher gauge) isn't always better value. **Pre-stretched** film can give more force per dollar.",
      "**Revolutions** = required force ÷ force per revolution, rounded **up**. **Cost per display** = revolutions × price per revolution.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p, k) =>
      `**Our rule:** containment force at least **${FORCE_PCT * 100}%** of the gross weight, and never under **${FORCE_MIN} lbf**.\n` +
      FILMS.map((f) => `**${f.name}:** ${fmt(p.film[f.key][0])} lbf per revolution, ${money(p.film[f.key][1], 3)} per revolution`).join("\n") +
      (k.gross ? `\n**Your display:** ${lb(k.gross)} lb gross.` : ""),
    task: () => "What containment force do you need, which film is cheapest per display, and what does it cost per display?",
    inputs: () => [
      { key: "force", label: "Required containment force", type: "number", unit: "lbf", step: 0.1 },
      { key: "film", label: "Cheapest film that meets it", type: "radio", options: FILMS.map((f) => ({ value: f.key, label: f.name })) },
      { key: "cost", label: "Wrap cost per display", type: "number", unit: "$", step: 0.01 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "force", val: s.force, tol: 0.2, hint: `${FORCE_PCT * 100}% of the gross weight (minimum ${FORCE_MIN} lbf).` },
        { key: "film", val: s.best.key, choice: true, hint: "For each film: revolutions (rounded up) × price per revolution. Pick the lowest." },
        { key: "cost", val: s.best.cost, tol: 0.01, hint: "Revolutions × price per revolution for that film." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        force: numField(s.force, `${fmt(s.force, 1)} lbf`, 0.2),
        film: choiceField(s.best.key, s.best.name),
        cost: moneyField(s.best.cost, money(s.best.cost)),
      },
      work: [
        `Force: ${FORCE_PCT * 100}% × ${lb(s.gross)} lb = ${fmt(FORCE_PCT * s.gross, 1)} lbf${s.force === FORCE_MIN ? ` → the ${FORCE_MIN} lbf minimum applies` : ""} → **${fmt(s.force, 1)} lbf**`,
        ...s.films.map((f) => `${f.name}: ${fmt(s.force, 1)} ÷ ${fmt(f.per)} = ${fmt(s.force / f.per)} → ${f.revs} revolutions × ${money(f.price, 3)} = ${f.key === s.best.key ? `**${money(f.cost, 3)}**` : money(f.cost, 3)}`),
        `**${s.best.name}** is cheapest at ${money(s.best.cost)} per display.`,
      ],
    }),
    why: "Specify wrap by the containment force the load needs. Then buy the cheapest film that delivers it.",
    reveal: (s) => `**${fmt(s.force, 1)} lbf**; **${s.best.name}**, **${money(s.best.cost)}** per display.`,
    known: () => ({}),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "stability",
    title: "Stability: design and test",
    learn: () => [
      "**There's no single right answer here.** Propose a design and our lab runs an **ISTA 3E** sequence: compression, vibration and impact.",
      "A tall, narrow load sways more on the truck. Layers need tying together so the columns don't lean.",
      "**Column stack** keeps case corners lined up. **Interlock** ties layers together but costs stacking strength. **Tie sheets**, **corner boards**, a **top cap** and **stretch wrap** each help.",
    ],
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn", "#v3d"],
    submitLabel: "Send to the lab",
    story: (p, k) =>
      `Build the display${k.layers ? ` (${k.layers} layers of ${fmt(p.cWt)} lb cases)` : ""}.\n` +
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
    why: "A display gets one shot: it rides the truck, then stands in an aisle for weeks. Test it like that's true.",
    reveal: () => "**Column stack**, **tie sheets every 2–3 layers**, **stretch wrap**.",
    known: () => ({}),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "risk",
    title: "Price the tip-over risk",
    learn: () => [
      "Even a display that meets the rules can be knocked over by a cart. A **display base tray** widens the footprint and cuts tip-overs by about **80%**.",
      "**Expected cost** = displays × chance of a tip-over × cost of one (cleanup, lost product, and possibly an injury claim).",
      "With the tray: displays × (tray cost + 20% of the old expected cost per display).",
    ],
    visual: "risk-matrix",
    highlight: [],
    story: (p) =>
      `The promotion runs **${lb(p.displays)} displays**. Store data says about **${fmt(p.tipRate * 100, 1)}%** of displays like this get knocked over, at about **${money(p.tipCost, 0)}** each. A base tray costs **${money(p.trayCost, 0)}** per display.`,
    task: () => "What's the expected tip-over cost for the promotion without the tray, the total cost with it, and do we add the tray?",
    inputs: () => [
      { key: "none", label: "Expected cost, no tray", type: "number", unit: "$", step: 1 },
      { key: "tray", label: "Total cost with the tray", type: "number", unit: "$", step: 1 },
      { key: "decide", label: "Decision", type: "radio", options: [{ value: "tray", label: "Add the tray" }, { value: "none", label: "No tray" }] },
      { key: "why", label: "Anything besides cost? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["injur", "safe", "people", "shopper", "child", "liab", "brand", "reput"]);
      const g = checkAll(a, [
        { key: "none", val: s.none, tolPct: 1, hint: "Displays × tip-over rate × cost per tip-over." },
        { key: "tray", val: s.tray, tolPct: 1, hint: "Displays × (tray cost + 20% × rate × cost per tip-over)." },
        { key: "decide", val: s.mitigate, choice: true, hint: "Which total is lower?" },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: (s, p) => ({
      fields: {
        none: pctField(s.none, money(s.none, 0), 1),
        tray: pctField(s.tray, money(s.tray, 0), 1),
        decide: choiceField(s.mitigate, s.mitigate === "tray" ? "Add the tray" : "No tray"),
      },
      work: [
        `No tray: ${lb(p.displays)} × ${fmt(p.tipRate * 100, 1)}% × ${money(p.tipCost, 0)} = **${money(s.none, 0)}**`,
        `With tray: ${lb(p.displays)} × (${money(p.trayCost, 0)} + 20% × ${fmt(p.tipRate * 100, 1)}% × ${money(p.tipCost, 0)}) = **${money(s.tray, 0)}**`,
        s.mitigate === "tray"
          ? `The tray pays for itself: **add it**, saving about ${money(s.none - s.tray, 0)}, and fewer people get hurt.`
          : `On cost alone the tray doesn't pay back (${money(s.tray - s.none, 0)} more). **No tray** is the numbers answer, but raise the injury risk with the retailer: a single serious injury can cost far more than the average says.`,
      ],
    }),
    why: "Expected cost is a starting point. When people can get hurt, put the number on the table and the safety question next to it.",
    reveal: (s) => `No tray **${money(s.none, 0)}**, with tray **${money(s.tray, 0)}**: **${s.mitigate === "tray" ? "add the tray" : "no tray"}** on cost.`,
    known: () => ({}),
  },
];

function labCfg(s, p) {
  return { testName: "ISTA 3E", load: s.load, bct: p.bct, tieMaxEvery: RULES.lbTieSheetMaxEvery, lockAlt: true };
}

export function labTest(design, s, p) {
  return runLab(design, labCfg(s, p));
}
