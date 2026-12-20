// lib/simulation/scenarios/light-and-bulky.js
// Scenario 3: Light and Bulky. Cereal cartons to a grocery DC.
// Lessons: light products run out of height, not weight; a truck can be full
// while carrying a fraction of its payload; and double-stacking only works if
// the bottom cases can carry the weight, in the conditions they'll really see.
//
// Same shape as salsa-launch.js: generate(rng) -> params, solve(params) ->
// answer key (frozen per run, never sent to the browser), steps[].
import { generateCases } from "@/lib/case-size/calc";
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, near, num, fmt, r2, lb, onEdge, hasWords, dimInputs, dimsMatch, bestPattern,
  numField, pctField, choiceField, designInputs, gradeDesign, runLab,
} from "@/lib/simulation/common";

const T_CFLUTE = 0.16; // C-flute as the builder shows it (5/32 rounded)
const CLR = RULES.defaultClearanceIn;
const SF = RULES.compressionSafetyFactor;

/** The upright case: two rows of cartons, thin sides touching along the length. */
function caseFor(p) {
  const n = p.count / 2;
  const list = generateCases({
    pkgType: "cuboid", uL: p.cL, uW: p.cW, uH: p.cH, count: p.count, maxLayers: 1,
    style: "RSC", t: T_CFLUTE, clr: CLR, unitWtLbs: p.cWt,
  });
  const want = [n * p.cW + CLR + 2 * T_CFLUTE, 2 * p.cL + CLR + 2 * T_CFLUTE].sort((a, b) => b - a);
  const hit = list.find((c) => {
    const got = [c.odL, c.odW].sort((a, b) => b - a);
    return Math.abs(got[0] - want[0]) < 0.011 && Math.abs(got[1] - want[1]) < 0.011;
  });
  if (!hit) return null;
  return { L: Math.max(hit.odL, hit.odW), W: Math.min(hit.odL, hit.odW), H: hit.odH, wt: hit.caseWt, units: r2(p.count * p.cWt), arr: hit.arr };
}

/** Weight on the bottom case of a double stack with `L` layers per pallet. */
function doubleLoad(L, ti, wt) {
  const topGross = L * ti * wt + PAL.wt;
  return (L - 1) * wt + topGross / ti;
}

export function solve(p) {
  const box = caseFor(p);
  if (!box) return null;
  const bp = bestPattern(box, 0);
  if (!bp.ti) return null;
  const ti = bp.ti;
  const layersH = Math.floor((p.maxH - PAL.H + 1e-9) / box.H);
  const layersW = Math.floor((p.maxWt - PAL.wt + 1e-9) / (ti * box.wt));
  const layers = Math.min(layersH, layersW);
  const total = layers * ti;
  const gross = total * box.wt + PAL.wt;
  const loadH = r2(PAL.H + layers * box.H);
  const N = RULES.truckFloorPositions;
  const pct = ((N * gross) / p.payload) * 100;
  const combined = r2(2 * loadH);
  const fits = combined <= p.usableH - RULES.lbClearanceIn + 1e-9;
  const load = doubleLoad(layers, ti, box.wt);
  const allowed = p.bct / SF;
  const allowedHumid = (p.bct * (1 - p.humid)) / SF;
  let lFew = 0;
  for (let L = layers; L >= 1; L--) {
    if (doubleLoad(L, ti, box.wt) <= allowedHumid) { lFew = L; break; }
  }
  return {
    box, ti, agree: bp.agree, layersH, layersW, layers, total, gross, loadH, pct, combined, fits,
    load, allowed, allowedHumid, lFew, casesSingle: N * total, casesDouble: 2 * N * total, casesFew: 2 * N * lFew * ti,
  };
}

function goodSet(s, p) {
  if (!s || !s.agree) return false;
  if (!(s.layersW > s.layersH)) return false;                       // height controls, weight never close
  if (s.gross > p.maxWt * 0.85) return false;
  if (s.layers < 4) return false;
  if (onEdge((p.maxH - PAL.H) / s.box.H)) return false;
  if (!s.fits || p.usableH - RULES.lbClearanceIn - s.combined < 0.5) return false; // fits, with room to spare
  if (s.pct > 90) return false;                                    // clearly cubes out
  if (!(s.load * SF <= p.bct * 0.98)) return false;               // dry double stack passes
  if (!(s.load > s.allowedHumid * 1.02)) return false;            // humid summer fails
  if (!(s.lFew >= 2 && 2 * s.lFew > s.layers)) return false;       // a shorter double stack beats single-stacking
  if (s.lFew < s.layers && doubleLoad(s.lFew + 1, s.ti, s.box.wt) < s.allowedHumid * 1.02) return false;
  if (doubleLoad(s.lFew, s.ti, s.box.wt) > s.allowedHumid * 0.98) return false;
  return true;
}

export function generate(rng) {
  for (let i = 0; i < 800; i++) {
    const p = {
      cL: rng.pick(7.2, 8.2, 0.1),
      cW: rng.pick(2.2, 2.9, 0.1),
      cH: rng.pick(10.5, 12.5, 0.1),
      cWt: rng.pick(0.8, 1.3, 0.01),
      count: rng.oneOf([12, 14]),
      maxH: rng.pick(50, 56, 1),
      maxWt: 2200,
      usableH: rng.pick(106, 110, 1),
      payload: 44000,
      humid: rng.pick(0.3, 0.45, 0.05),
      bct: 0,
    };
    const s0 = solve({ ...p, bct: 1000 });
    if (!s0 || !s0.agree) continue;
    // Case strength: the dry double stack passes with some margin.
    p.bct = Math.round((s0.load * SF * (1.1 + rng.next() * 0.45)) / 10) * 10;
    if (p.bct < 300 || p.bct > 900) continue;
    if (goodSet(solve(p), p)) return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "light-and-bulky",
  number: 3,
  title: "Light and Bulky",
  level: "Intermediate to advanced",
  minutes: 40,
  summary: "Cereal cartons that weigh almost nothing. Cube out the truck, decide whether to double-stack, and check it survives a humid summer.",
};

export function specSheet(p) {
  return [
    ["Carton", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in (face × thickness × height), ${fmt(p.cWt)} lb filled`],
    ["Cartons per case", `${p.count}: two rows of ${p.count / 2}, standing upright`],
    ["Case style", "RSC, C-flute (5/32 in), calculator default clearance"],
    ["Case compression strength (BCT)", `${lb(p.bct)} lbf, dry (lab tested)`],
    ["Required safety factor", `${SF}× (BCT ÷ ${SF} = the most a bottom case should carry)`],
    ["Pallet", `${PAL.L} × ${PAL.W} in, ${fmt(PAL.H)} in tall, ${PAL.wt} lb`],
    ["DC max load height", `${p.maxH} in, including the pallet`],
    ["DC max load weight", `${lb(p.maxWt)} lb, including the pallet`],
    ["Overhang allowed", "None"],
    ["Truck", `53 ft dry van, ${RULES.truckFloorPositions} floor positions, usable inside height ${p.usableH} in`],
    ["Double-stack clearance", `At least ${RULES.lbClearanceIn} in between the top pallet and the ceiling`],
    ["Truck payload limit", `${lb(p.payload)} lb`],
  ];
}

export function builderSetup(p) {
  // A custom trailer at this run's usable inside height, so the TRUCK view's
  // double-stack check uses the same number as the question.
  return { pallet: "full", trailer: "custom", trailerDims: { L: 636, W: 96, H: p.usableH }, payloadLb: p.payload };
}

export function opening() {
  return "Cereal is the opposite of the salsa job. The product weighs almost nothing and takes up a lot of space, so we're paying to ship air. Design the case and pallet, then tell me whether we can double-stack in the trailer. If we can, freight cost per case drops a lot. If we're wrong, we deliver a truck of crushed boxes.";
}

export function closing() {
  return "You turned a cube-out problem into a compression decision, and you checked it against the worst season, not the average day. That's the real skill: double-stacking can nearly halve freight per case, but only when the math says the bottom cases survive the conditions they'll actually see.";
}

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "case",
    title: "Carton orientation and case",
    learn: () => [
      "A cereal carton is strongest standing **upright**: its tall side panels line up with the load from above, so the product helps the case carry the stack.",
      "Upright cartons also go straight onto a store shelf the way shoppers see them.",
      "In the **Case Size Calculator**: choose **Box shape**, enter the carton (L = face width, W = thickness, H = height), pick **RSC**, **C-flute**, default clearance. Choose the row with two rows of cartons, thin sides touching along the case length.",
    ],
    visual: "carton-orient",
    highlight: ["#csBtn"],
    story: (p) => `The carton is **${fmt(p.cL)} in** wide (face), **${fmt(p.cW)} in** thick and **${fmt(p.cH)} in** tall, **${fmt(p.cWt)} lb** filled. Marketing wants **${p.count} per case**: two rows of ${p.count / 2}.\n**Case:** RSC, C-flute, the calculator's default clearance.`,
    task: (p) =>
      `Should the cartons stand upright or lie flat? Then build the case: **${p.count / 2} cartons** along the length (thin sides touching) × **2 rows** across the width. Enter the outside dimensions and the case weight.`,
    inputs: () => [
      { key: "orient", label: "Carton orientation", type: "radio", options: [{ value: "upright", label: "Standing upright" }, { value: "flat", label: "Lying flat" }] },
      ...dimInputs,
      { key: "wt", label: "Case weight (the calculator's CASE WT)", type: "number", unit: "lb", step: 0.01 },
    ],
    grade(a, s, p) {
      if (a.orient === "flat") return { correct: false, hints: ["Which way do the carton's big panels carry weight best: standing up, or lying down?"] };
      if (a.orient !== "upright") return { correct: false, hints: ["Pick an orientation first."] };
      if (!dimsMatch(a, s.box))
        return { correct: false, hints: [`Length: ${p.count / 2} carton thicknesses side by side. Width: 2 carton faces. Height: the carton standing up. Add clearance and board (RSC, C-flute).`] };
      if (!near(num(a.wt), s.box.wt, (s.box.wt * RULES.tolWeightPct) / 100))
        return { correct: false, hints: ["Right case. Now its weight: the CASE WT for that row (cartons plus board)."] };
      return { correct: true };
    },
    solution: (s, p) => {
      const b = s.box, n = p.count / 2;
      return {
        fields: {
          orient: choiceField("upright", "Standing upright"),
          L: numField(b.L, `${fmt(b.L)} in`, RULES.tolCaseDimIn),
          W: numField(b.W, `${fmt(b.W)} in`, RULES.tolCaseDimIn),
          H: numField(b.H, `${fmt(b.H)} in`, RULES.tolCaseDimIn),
          wt: pctField(b.wt, `${fmt(b.wt)} lb`),
        },
        work: [
          "**Upright**: the carton's tall panels carry load best standing up, and they go straight onto the shelf.",
          `One side: ${n} × ${fmt(p.cW)} in = ${fmt(n * p.cW)} in; other side: 2 × ${fmt(p.cL)} in = ${fmt(2 * p.cL)} in. Each + ${fmt(CLR, 3)} in clearance + 2 × ${fmt(T_CFLUTE)} in board → **${fmt(b.L)} × ${fmt(b.W)} in** (longer side is the length)`,
          `Height: ${fmt(p.cH)} + ${fmt(CLR, 3)} + 4 × ${fmt(T_CFLUTE)} = **${fmt(b.H)} in**`,
          `Weight: ${p.count} × ${fmt(p.cWt)} lb = ${fmt(b.units)} lb + about ${fmt(b.wt - b.units)} lb of board = **${fmt(b.wt)} lb**`,
        ],
      };
    },
    why: "Orientation is a strength decision as much as a size decision. Upright cartons share the stacking load with the case.",
    reveal: (s) => `**Upright**, case **${fmt(s.box.L)} × ${fmt(s.box.W)} × ${fmt(s.box.H)} in**, **${fmt(s.box.wt)} lb**.`,
    known: (s) => ({ caseBox: s.box }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "pattern",
    title: "Best pattern",
    learn: () => [
      "The **patterns table** lists every layout, best first. **TI** is cases per layer.",
      "No overhang is allowed, so leave **Edge Offset** blank.",
    ],
    visual: "pallet-footprint",
    highlight: ["#maxOHI", "#tBd"],
    story: (p, k) => `Enter your case in the builder${k.caseBox ? ` (**${fmt(k.caseBox.L)} × ${fmt(k.caseBox.W)} × ${fmt(k.caseBox.H)} in**, **${fmt(k.caseBox.wt)} lb**)` : ""} on the **Full (${PAL.L}×${PAL.W})** pallet. **No overhang** allowed: leave Edge Offset blank.`,
    task: () => "Find the pattern with the most cases per layer. How many cases per layer?",
    inputs: () => [{ key: "ti", label: "Cases per layer", type: "number", step: 1 }],
    grade(a, s) {
      const ti = num(a.ti);
      if (ti === s.ti) return { correct: true };
      if (ti > s.ti) return { correct: false, hints: ["That's more than fits with no overhang. Check Edge Offset is blank."] };
      return { correct: false, hints: [`You're ${s.ti - ti} short. Try rotating some cases 90°.`, "Sort the patterns table by TI and check the top row."] };
    },
    solution: (s) => ({
      fields: { ti: numField(s.ti, String(s.ti)) },
      work: [`With the ${fmt(s.box.L)} × ${fmt(s.box.W)} in case on the ${PAL.L} × ${PAL.W} pallet and no overhang, the top pattern holds **${s.ti} cases per layer**.`],
    }),
    why: "Long, narrow cases give the engine lots of ways to mix orientations, so the best pattern is often a split pattern rather than straight rows.",
    reveal: (s) => `**${s.ti} cases per layer.**`,
    known: (s) => ({ ti: s.ti }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "layers",
    title: "Layers and the limiting factor",
    learn: () => [
      "**Layers by height** = (max height − pallet height) ÷ case height, rounded down.",
      "Light products usually run out of **height** long before **weight**. Check both anyway, with the builder's **Max Stack Height** and **Max Pallet Weight** boxes.",
    ],
    visual: "stack-elevation",
    highlight: ["#maxHI", "#palWtI"],
    story: (p, k) =>
      `**DC limits:** max **${p.maxH} in** tall and max **${lb(p.maxWt)} lb**, both including the ${fmt(PAL.H)} in, ${PAL.wt} lb pallet.` +
      (k.ti && k.caseBox ? `\n**Your pallet:** ${k.ti} cases per layer, ${fmt(k.caseBox.H)} in tall, ${fmt(k.caseBox.wt)} lb each.` : ""),
    task: () => "Enter the layers allowed by height, the gross pallet weight at that height, and which limit controls.",
    inputs: () => [
      { key: "layers", label: "Layers allowed by height", type: "number", step: 1 },
      { key: "gross", label: "Gross pallet weight at that many layers", type: "number", unit: "lb", step: 1 },
      { key: "limit", label: "Which limit controls?", type: "radio", options: [{ value: "height", label: "Height" }, { value: "weight", label: "Weight" }] },
    ],
    grade(a, s) {
      if (num(a.layers) !== s.layers) return { correct: false, hints: [`Take off the pallet's ${fmt(PAL.H)} in, divide by the case height, round down.`] };
      if (!near(num(a.gross), s.gross, (s.gross * RULES.tolWeightPct) / 100)) return { correct: false, hints: [`Layers × cases per layer × case weight, plus the ${PAL.wt} lb pallet.`] };
      if (a.limit !== "height") return { correct: false, hints: ["Compare the gross weight with the DC's weight limit. Is weight even close?"] };
      return { correct: true };
    },
    solution: (s, p) => ({
      fields: {
        layers: numField(s.layers, String(s.layers)),
        gross: pctField(s.gross, `${lb(s.gross)} lb`),
        limit: choiceField("height", "Height"),
      },
      work: [
        `Height: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(s.box.H)} = ${fmt((p.maxH - PAL.H) / s.box.H)} → **${s.layers} layers**`,
        `Gross: ${s.layers} × ${s.ti} × ${fmt(s.box.wt)} lb + ${PAL.wt} = **${lb(s.gross)} lb**, far under the ${lb(p.maxWt)} lb limit (weight would allow ${s.layersW} layers).`,
        "**Height** controls.",
      ],
    }),
    why: "When height controls, every fraction of an inch of case height matters. That's where packaging engineers look for savings on light products.",
    reveal: (s) => `**${s.layers} layers**, about **${lb(s.gross)} lb**. Height controls.`,
    known: (s) => ({ layers: s.layers, total: s.total, gross: Math.round(s.gross), loadH: s.loadH }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "single",
    title: "Single-stack truck",
    learn: () => [
      "**Cubing out**: the trailer's floor or space is full long before its weight limit.",
      "**Percent of payload used** = (pallets × gross pallet weight) ÷ payload limit × 100.",
      "The builder's **TRUCK** view shows it all: cases on the load, the load weight, and the percent of payload (enter the max payload).",
    ],
    visual: "truck",
    highlight: ["#vtrk", "#trkPayload"],
    story: (p, k) =>
      `One pallet per floor position: **${RULES.truckFloorPositions} positions**, payload limit **${lb(p.payload)} lb**.` +
      (k.gross ? `\n**Your pallet:** ${k.layers} layers, ${k.total} cases, **${lb(k.gross)} lb** gross.` : ""),
    task: () => "How many pallets and cases ship, and what percent of the payload limit is used?",
    inputs: () => [
      { key: "pallets", label: "Pallets per truck", type: "number", step: 1 },
      { key: "cases", label: "Cases per truck", type: "number", step: 1 },
      { key: "pct", label: "Percent of payload used", type: "number", unit: "%", step: 0.1 },
    ],
    grade(a, s) {
      if (num(a.pallets) !== RULES.truckFloorPositions) return { correct: false, hints: [`Multiply your gross pallet weight by ${RULES.truckFloorPositions}. Is that over the payload limit?`] };
      if (num(a.cases) !== s.casesSingle) return { correct: false, hints: ["Pallets × cases per pallet."] };
      if (!near(num(a.pct), s.pct, 1)) return { correct: false, hints: ["(Pallets × gross pallet weight) ÷ payload limit × 100."] };
      return { correct: true };
    },
    solution: (s, p) => ({
      fields: {
        pallets: numField(RULES.truckFloorPositions, String(RULES.truckFloorPositions)),
        cases: numField(s.casesSingle, lb(s.casesSingle)),
        pct: numField(s.pct, `${fmt(s.pct, 1)}%`, 1),
      },
      work: [
        `${RULES.truckFloorPositions} × ${lb(s.gross)} lb = ${lb(RULES.truckFloorPositions * s.gross)} lb, under ${lb(p.payload)} lb, so all **${RULES.truckFloorPositions} positions** fill.`,
        `Cases: ${RULES.truckFloorPositions} × ${s.total} = **${lb(s.casesSingle)}**`,
        `Payload used: ${lb(RULES.truckFloorPositions * s.gross)} ÷ ${lb(p.payload)} × 100 = **${fmt(s.pct, 1)}%**. The truck is full but mostly carrying air.`,
      ],
    }),
    why: "A cubed-out truck is the opposite of a weighed-out one: you're paying for weight you aren't using. Every inch of height is worth money.",
    reveal: (s) => `**${RULES.truckFloorPositions} pallets**, ${lb(s.casesSingle)} cases, **${fmt(s.pct, 1)}%** of payload.`,
    known: () => ({ pallets: RULES.truckFloorPositions }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "double",
    title: "Can we double-stack?",
    learn: (p) => [
      "**Double-stacking** puts a second pallet on top of the first in the trailer. It can double what the truck carries, if it fits and the bottom cases survive.",
      "**Combined height** = 2 × one loaded pallet's height. Each pallet brings its own wooden pallet, so both pallets count.",
      `It fits if the combined height leaves at least **${RULES.lbClearanceIn} in** below the trailer's usable inside height.`,
      `In the **TRUCK** view, choose **Double** under Stacking: it shows the double-stacked height, how much room is left above it, the cases on the load, and the weight on the bottom pallet. The simulation set the trailer to this run's usable height, **${p.usableH} in**.`,
    ],
    visual: "double-stack",
    highlight: ["#vtrk"],
    story: (p, k) =>
      `**Trailer:** usable inside height **${p.usableH} in**; we need at least **${RULES.lbClearanceIn} in** of clearance above a double stack.` +
      (k.loadH ? `\n**Your pallet:** ${k.layers} layers, **${fmt(k.loadH)} in** tall including the pallet.` : ""),
    task: () => "Enter the combined height of two stacked pallets, whether it fits, and the pallets and cases per truck if it does.",
    inputs: () => [
      { key: "combined", label: "Combined height of two pallets", type: "number", unit: "in", step: 0.01 },
      { key: "fits", label: "Does it fit with the clearance?", type: "radio", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
      { key: "pallets", label: "Pallets per truck (double-stacked)", type: "number", step: 1 },
      { key: "cases", label: "Cases per truck", type: "number", step: 1 },
    ],
    grade(a, s) {
      if (!near(num(a.combined), s.combined, 0.1)) return { correct: false, hints: ["One loaded pallet's height is the pallet plus all its layers. Double it."] };
      if (a.fits !== "yes") return { correct: false, hints: ["Compare with the usable inside height minus the clearance."] };
      if (num(a.pallets) !== 2 * RULES.truckFloorPositions) return { correct: false, hints: [`Two pallets on each of the ${RULES.truckFloorPositions} floor positions.`] };
      if (num(a.cases) !== s.casesDouble) return { correct: false, hints: ["Pallets × cases per pallet."] };
      return { correct: true };
    },
    solution: (s, p) => ({
      fields: {
        combined: numField(s.combined, `${fmt(s.combined)} in`, 0.1),
        fits: choiceField("yes", "Yes"),
        pallets: numField(2 * RULES.truckFloorPositions, String(2 * RULES.truckFloorPositions)),
        cases: numField(s.casesDouble, lb(s.casesDouble)),
      },
      work: [
        `One pallet: ${fmt(PAL.H)} + ${s.layers} × ${fmt(s.box.H)} = ${fmt(s.loadH)} in. Two: **${fmt(s.combined)} in**`,
        `Room: ${p.usableH} − ${RULES.lbClearanceIn} = ${p.usableH - RULES.lbClearanceIn} in, so it **fits** with ${fmt(p.usableH - s.combined)} in above.`,
        `Pallets: 2 × ${RULES.truckFloorPositions} = **${2 * RULES.truckFloorPositions}**; cases: ${2 * RULES.truckFloorPositions} × ${s.total} = **${lb(s.casesDouble)}**`,
      ],
    }),
    why: "Double-stacking doubles the cases per truck on light loads, which roughly halves freight cost per case. But fitting isn't the same as surviving.",
    reveal: (s) => `**${fmt(s.combined)} in**, it fits: **${2 * RULES.truckFloorPositions} pallets**, ${lb(s.casesDouble)} cases.`,
    known: (s) => ({ pallets: 2 * RULES.truckFloorPositions }),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "compression",
    title: "Compression check",
    learn: () => [
      "In a double stack, the **bottom case of the bottom pallet** carries every case above it in its column, plus its share of the whole top pallet.",
      "**Load on the bottom case** = (layers − 1) × case weight + (top pallet's gross weight ÷ cases per layer).",
      `**Allowed load** = BCT ÷ ${SF} (the safety factor covers long storage, bumps and humidity). It passes if the load is at or under the allowed load.`,
    ],
    visual: "compression-column",
    highlight: [],
    story: (p, k) =>
      `**Case strength (BCT):** **${lb(p.bct)} lbf**, dry. **Safety factor:** ${SF}×.` +
      (k.layers && k.caseBox ? `\n**Your pallet:** ${k.layers} layers of ${k.ti} cases at ${fmt(k.caseBox.wt)} lb, **${lb(k.gross)} lb** gross. The top pallet is the same.` : ""),
    task: () => "Enter the load on the bottom case, the allowed load, and whether the double stack passes.",
    inputs: () => [
      { key: "load", label: "Load on the bottom case", type: "number", unit: "lb", step: 0.1 },
      { key: "allowed", label: `Allowed load (BCT ÷ ${SF})`, type: "number", unit: "lb", step: 0.1 },
      { key: "pass", label: "Does it pass?", type: "radio", options: [{ value: "yes", label: "Passes" }, { value: "no", label: "Fails" }] },
    ],
    grade(a, s) {
      if (!near(num(a.load), s.load, (s.load * RULES.tolWeightPct) / 100))
        return { correct: false, hints: ["Count the cases above the bottom case in its own pallet, then add the top pallet's weight spread over one layer's worth of cases.", "Did you include the top pallet's wood (it's in its gross weight)?"] };
      if (!near(num(a.allowed), s.allowed, (s.allowed * RULES.tolWeightPct) / 100)) return { correct: false, hints: [`BCT ÷ ${SF}.`] };
      if (a.pass !== "yes") return { correct: false, hints: ["Compare the load with the allowed load."] };
      return { correct: true };
    },
    solution: (s, p) => ({
      fields: {
        load: pctField(s.load, `${fmt(s.load, 1)} lb`),
        allowed: pctField(s.allowed, `${fmt(s.allowed, 1)} lb`),
        pass: choiceField("yes", "Passes"),
      },
      work: [
        `Own pallet: (${s.layers} − 1) × ${fmt(s.box.wt)} = ${fmt((s.layers - 1) * s.box.wt, 1)} lb`,
        `Top pallet: ${lb(s.gross)} lb ÷ ${s.ti} cases per layer = ${fmt(s.gross / s.ti, 1)} lb`,
        `Load: **${fmt(s.load, 1)} lb**. Allowed: ${lb(p.bct)} ÷ ${SF} = **${fmt(s.allowed, 1)} lb**. **Passes** (dry).`,
      ],
    }),
    why: "BCT is measured in a lab in one short test. Real stacks sit for weeks, get bumped, and breathe humid air, which is why engineers divide by a safety factor.",
    reveal: (s) => `Load **${fmt(s.load, 1)} lb**, allowed **${fmt(s.allowed, 1)} lb**: passes.`,
    known: (s) => ({ load: s.load }),
  },

  // 7 ────────────────────────────────────────────────────────────────
  {
    id: "stability",
    title: "Protect the stack: design and test",
    learn: () => [
      "**There's no single right answer.** Our lab runs an **ASTM D4169** sequence: warehouse stacking (compression), vibration and impact, with a second pallet on top.",
      "**Column stack** keeps case corners lined up; **interlock** ties layers but costs a lot of stacking strength. On a pallet carrying another pallet, strength matters most.",
      "The top pallet's **deck boards** press on the cases below in strips. A **load spreader sheet or top cap** spreads that weight evenly.",
      `Column stacks need **tie sheets** at least every ${RULES.lbTieSheetMaxEvery} layers, or corner boards plus a top cap, so the columns don't separate. **Corner boards** add stacking strength too.`,
    ],
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn", "#v3d"],
    submitLabel: "Send to the lab",
    story: (p, k) =>
      "We're double-stacking. Propose how you'd build and protect these pallets, and I'll send them to the lab for an ASTM D4169 test with a second pallet on top." +
      (k.layers ? `\n**Your pallet:** ${k.layers} layers, ${lb(k.gross)} lb. **Case BCT:** ${lb(p.bct)} lbf, ${SF}× safety factor.` : ""),
    task: () => "Choose the stacking and the supplies. The lab test decides if it works.",
    inputs: () => designInputs(),
    grade(a, s, p) {
      return gradeDesign(a, labCfg(s, p));
    },
    solution: (s, p) => {
      const need = s.load * SF, keep = 1 - RULES.interlockStrengthLoss, gain = 1 + RULES.cornerBoardStrengthGain;
      const v = (x) => (x >= need ? "passes" : "fails");
      const designs = [
        ["Column stack + tie sheets every 3 layers + top cap + stretch wrap", { method: "column", supplies: ["tie", "cap", "wrap"], tieEvery: 3 }],
        ["Column stack + corner boards + top cap + stretch wrap", { method: "column", supplies: ["corner", "cap", "wrap"] }],
        ["Interlock + corner boards + top cap + stretch wrap", { method: "interlock", supplies: ["corner", "cap", "wrap"] }],
      ];
      const passing = designs.filter(([, d]) => runLab(d, labCfg(s, p)).pass).map(([n]) => n);
      return {
        fields: {},
        work: [
          `Load on the bottom case (double stack): **${fmt(s.load, 1)} lb**; with ${SF}× it needs **${lb(need)} lbf**.`,
          `Column stack keeps the full ${lb(p.bct)} lbf (**${v(p.bct)}**). Interlock keeps about ${Math.round(keep * 100)}%: ${lb(p.bct * keep)} lbf (**${v(p.bct * keep)}**); with corner boards ${lb(p.bct * keep * gain)} lbf (**${v(p.bct * keep * gain)}**).`,
          "A double stack needs a **top cap or load spreader sheet** on the bottom pallet, or the top pallet's deck boards crush the top layer.",
          `Column stacks need tie sheets every ${RULES.lbTieSheetMaxEvery} layers or less, or corner boards plus the top cap. Every load needs stretch wrap or strapping.`,
          `Designs that pass for your numbers: ${passing.join("; ")}.`,
        ],
      };
    },
    why: "On a double stack, the bottom pallet is a shelf for the top one. Keep the corners lined up, spread the top pallet's weight, and hold the columns together.",
    reveal: () => "**Column stack**, **tie sheets every 3 layers or less**, a **top cap / spreader sheet**, and **stretch wrap**. Corner boards plus the top cap instead of tie sheets also works.",
    known: () => ({}),
  },

  // 8 ────────────────────────────────────────────────────────────────
  {
    id: "humidity",
    title: "Curveball: humid summer",
    learn: () => [
      "Corrugated absorbs moisture from the air and gets weaker. In a humid warehouse, a case can lose a big share of its strength.",
      `**Humid allowed load** = BCT × (1 − strength loss) ÷ ${SF}.`,
      "If the full double stack fails, try fewer layers per pallet: lighter pallets put less weight on the bottom case. Pick the plan that passes and ships the most cases.",
    ],
    visual: "humidity",
    highlight: [],
    story: (p, k) =>
      `The DC is in a coastal city and the warehouse runs humid in summer. **Assume our cases lose ${Math.round(p.humid * 100)}% of their strength.**\n` +
      `**Dry BCT:** ${lb(p.bct)} lbf. **Safety factor:** ${SF}×.` +
      (k.layers ? `\n**Current plan:** double stack, ${k.layers} layers per pallet, ${k.ti} cases per layer${k.caseBox ? `, ${fmt(k.caseBox.wt)} lb per case` : ""}, on a ${PAL.wt} lb pallet.` : "") +
      (k.load ? ` Today the bottom case carries **${fmt(k.load, 1)} lb** (from Step 6).` : ""),
    task: () => "Work out the humid allowed load, then choose: keep the double stack, double-stack with fewer layers, or single-stack in summer. If fewer layers, how many per pallet?",
    inputs: () => [
      { key: "allowed", label: "Humid allowed load per bottom case", type: "number", unit: "lb", step: 0.1 },
      {
        key: "plan",
        label: "Summer plan",
        type: "radio",
        options: [
          { value: "keep", label: "Keep the double stack as is" },
          { value: "fewer", label: "Double-stack with fewer layers" },
          { value: "single", label: "Single-stack in summer" },
        ],
      },
      { key: "layers", label: "Layers per pallet", type: "number", step: 1, showIf: { plan: "fewer" } },
      { key: "why", label: "Why this plan? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["humid", "moist", "strength", "layer", "weaker", "allowed", "load"]);
      if (!near(num(a.allowed), s.allowedHumid, (s.allowedHumid * RULES.tolWeightPct) / 100))
        return { correct: false, keywordHit: kw, hints: [`Reduce the BCT by the strength loss first, then divide by ${SF}.`] };
      if (a.plan === "keep") return { correct: false, keywordHit: kw, hints: ["Compare the load on the bottom case (Step 6) with the humid allowed load."] };
      if (a.plan === "single")
        return { correct: false, keywordHit: kw, hints: [`Single-stacking passes, but ships only ${lb(s.casesSingle)} cases. Can a shorter double stack pass and ship more?`] };
      if (a.plan !== "fewer") return { correct: false, keywordHit: kw, hints: ["Pick a summer plan."] };
      const L = num(a.layers);
      if (L > s.lFew) return { correct: false, keywordHit: kw, hints: ["Work out the bottom-case load for that many layers. Is it under the humid allowed load?"] };
      if (L < s.lFew) return { correct: false, keywordHit: kw, hints: ["That passes, but one more layer might still pass. Try the next number up."] };
      return { correct: true, keywordHit: kw };
    },
    solution: (s, p) => {
      const L = s.lFew, next = L + 1;
      return {
        fields: {
          allowed: pctField(s.allowedHumid, `${fmt(s.allowedHumid, 1)} lb`),
          plan: choiceField("fewer", "Double-stack with fewer layers"),
          layers: numField(L, String(L)),
        },
        work: [
          `Humid allowed load: ${lb(p.bct)} × (1 − ${fmt(p.humid)}) ÷ ${SF} = **${fmt(s.allowedHumid, 1)} lb**`,
          `Full double stack (${s.layers} layers): ${fmt(s.load, 1)} lb on the bottom case, **fails**.`,
          (next < s.layers ? `${next} layers: ${fmt(doubleLoad(next, s.ti, s.box.wt), 1)} lb, fails. ` : "") + `**${L} layers: ${fmt(doubleLoad(L, s.ti, s.box.wt), 1)} lb, passes.**`,
          `Cases per truck: ${lb(s.casesFew)} with ${L}-layer double stacks, vs ${lb(s.casesSingle)} single-stacked. Fewer layers wins.`,
        ],
      };
    },
    why: "Corrugated gets weaker in humid air. A design that passes in winter can fail in August, so engineers check the worst season, not the average day.",
    reveal: (s) => `Humid allowed load **${fmt(s.allowedHumid, 1)} lb**. Double-stack with **${s.lFew} layers** per pallet (${lb(s.casesFew)} cases per truck).`,
    known: () => ({}),
  },
];

function labCfg(s, p) {
  return {
    testName: "ASTM D4169",
    load: s.load,
    bct: p.bct,
    interlockCrushes: false,
    tieMaxEvery: RULES.lbTieSheetMaxEvery,
    tieAlways: false,
    lockAlt: true,
    needSpreader: true,
  };
}
