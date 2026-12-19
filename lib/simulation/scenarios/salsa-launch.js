// lib/simulation/scenarios/salsa-launch.js
// Scenario 1: The Salsa Launch. Glass jars to a grocery distribution center.
// Script: "Betsel Stack student simulation: scenario scripts 1-3" doc.
//
// generate(rng)  -> params: the numbers the student sees (stored on the run)
// solve(params)  -> the correct answers (never stored, never sent to the browser)
// steps[]        -> what the student is asked, and how each answer is graded
//
// Text uses **bold** only. {placeholders} are not used: text is built with
// template strings from params, never from the solution, so prompts can't
// leak answers.
import { generateCases } from "@/lib/case-size/calc";
import { RULES } from "@/lib/simulation/rules";
import { palletPatterns } from "@/lib/simulation/engine";

// The builder's Case Size Calculator shows C-flute as 0.16 in (5/32 rounded to
// two places) and calculates with that shown value, so the simulation does too.
// Otherwise a student's numbers could differ from ours by a few hundredths.
const T_CFLUTE = 0.16;
const COUNT = 12;
const PAL = RULES.pallet;

const near = (a, b, tol) => Number.isFinite(a) && Math.abs(a - b) <= tol + 1e-9;
const num = (v) => (v === "" || v === null || v === undefined ? NaN : Number(v));
const fmt = (v, d = 2) => Number(v).toFixed(d).replace(/\.?0+$/, "");
const r2 = (v) => Math.round(v * 100) / 100;
const lb = (v) => Math.round(v).toLocaleString("en-US");

const ARRANGEMENTS = [
  // Labels read length × width (long side first), like the calculator.
  { value: "3x4", label: "4 × 3, one layer", a: 3, b: 4, nz: 1 },
  { value: "2x6", label: "6 × 2, one layer", a: 2, b: 6, nz: 1 },
  { value: "1x12", label: "12 × 1, one layer", a: 1, b: 12, nz: 1 },
  { value: "2x3x2", label: "3 × 2, two layers", a: 2, b: 3, nz: 2 },
  { value: "1x6x2", label: "6 × 1, two layers", a: 1, b: 6, nz: 2 },
];

function caseFor(p, arrValue, clr, jarH = p.jarH) {
  const arr = ARRANGEMENTS.find((x) => x.value === arrValue);
  const list = generateCases({
    pkgType: "cylinder",
    uL: p.jarDia,
    uW: p.jarDia,
    uH: jarH,
    count: COUNT,
    maxLayers: 2,
    style: "RSC",
    t: T_CFLUTE,
    clr,
    unitWtLbs: p.jarWt,
  });
  const hit = list.find(
    (c) => c.nz === arr.nz && ((c.a === arr.a && c.b === arr.b) || (c.a === arr.b && c.b === arr.a))
  );
  if (!hit) return null;
  return {
    L: Math.max(hit.odL, hit.odW),
    W: Math.min(hit.odL, hit.odW),
    H: hit.odH,
    wt: hit.caseWt,
  };
}

/** Footprint math shared by the main solve and the curveball. */
function palletFor(p, box) {
  // Run the engine exactly as the builder does: the builder's "Full" pallet
  // is w 48 × l 40, and it passes the case as (W, L) from the student's
  // inputs. uh.w / uh.l then match the builder's OH-W / OH-L columns.
  // Students may type the case either way round, so both entries are run.
  const okHang = (u) => u.w <= p.uhMax + 1e-6 && u.l <= p.uhMax + 1e-6 && u.w >= -1e-6 && u.l >= -1e-6;
  const variant = (cw, cl) => {
    const pats = palletPatterns({ caseW: cw, caseL: cl, palW: PAL.L, palL: PAL.W, overhang: 0 });
    if (!pats.length) return null;
    const maxTi = Math.max(...pats.map((x) => x.ti));
    // The DC wants a tight load (no gaps between cases), so underhang is
    // read in the builder's TIGHT layout.
    const compliant = pats.filter((x) => okHang(x.uh.tight));
    const finalTi = compliant.length ? Math.max(...compliant.map((x) => x.ti)) : 0;
    const topCands = pats.filter((x) => x.ti === maxTi).map((x) => ({ w: x.uh.tight.w, l: x.uh.tight.l, ok: okHang(x.uh.tight) }));
    // How close any pattern from the top count down to the accepted count
    // comes to the limit. A pattern at 1.26 in vs a 1.25 in rule is too
    // close to call from a screen showing two decimals.
    const margin = Math.min(
      ...pats.filter((x) => x.ti >= finalTi).flatMap((x) => [Math.abs(x.uh.tight.w - p.uhMax), Math.abs(x.uh.tight.l - p.uhMax)])
    );
    return { maxTi, finalTi, topCands, margin };
  };
  const a = variant(box.W, box.L); // L entered as the long side (the convention)
  const b = variant(box.L, box.W); // entered the other way round
  if (!a || !b) return null;
  // Both ways of typing the case must give the same answers, or the step is ambiguous.
  const agree = a.maxTi === b.maxTi && a.finalTi === b.finalTi;
  return { maxTi: a.maxTi, finalTi: a.finalTi, topCands: [...a.topCands, ...b.topCands], agree, margin: Math.min(a.margin, b.margin) };
}

function stackFor(p, box, ti) {
  const layersH = Math.floor((p.maxH - PAL.H + 1e-9) / box.H);
  const layersW = Math.floor((p.maxWt - PAL.wt + 1e-9) / (ti * box.wt));
  const layers = Math.min(layersH, layersW);
  const total = ti * layers;
  const gross = total * box.wt + PAL.wt;
  const limit = layersW < layersH ? "weight" : "height";
  return { layersH, layersW, layers, total, gross, limit, loadH: PAL.H + layers * box.H };
}

/** Weight on the bottom case of a column, in lb (every case above it). */
function bottomLoad(sol) {
  return (sol.st.layers - 1) * sol.box.wt;
}

/**
 * The simulated ISTA 3E test of a stacking design. Returns
 *   { pass, tests: [{ name, pass, note }], fixes: [text], notes: [text] }
 * "fixes" are other designs that would solve what failed, for the student
 * to choose from: there is more than one right answer.
 */
export function labTest(design, p, sol) {
  const sup = new Set(Array.isArray(design.supplies) ? design.supplies : []);
  const column = design.method !== "interlock";
  const every = Number(design.tieEvery);
  const ties = sup.has("tie") && every >= 1;
  const tests = [];
  const fixes = [];
  const notes = [];

  // 1. Unitized? (wrap or strapping)
  const unitized = sup.has("wrap") || sup.has("strap");

  // 2. Compression (top load)
  const load = bottomLoad(sol);
  let strength = p.bct;
  if (!column) strength *= 1 - RULES.interlockStrengthLoss;
  if (sup.has("corner")) strength *= 1 + RULES.cornerBoardStrengthGain;
  const need = load * RULES.compressionSafetyFactor;
  const compOk = strength >= need;
  tests.push({
    name: "Compression (top load)",
    pass: compOk,
    note: compOk
      ? `Bottom cases held. Margin: ${Math.round((strength / need - 1) * 100)}% above the ${RULES.compressionSafetyFactor}× safety factor.`
      : `Bottom-layer cases buckled. They carry about ${Math.round(load)} lb; with the ${RULES.compressionSafetyFactor}× safety factor they need ${Math.round(need)} lbf, and this design gives about ${Math.round(strength)} lbf.`,
  });
  if (!compOk) {
    if (!column) fixes.push("Switch to a column stack so case corners line up and carry the full BCT.");
    if (!sup.has("corner")) fixes.push(`Add corner boards for extra stacking strength (about +${Math.round(RULES.cornerBoardStrengthGain * 100)}% in this lab).`);
    notes.push("On a real job you could also take a layer off or upgrade the board grade. Both cost money, so engineers try the stacking and supplies first.");
  }

  // 3. Vibration (truck ride)
  let vibOk = unitized;
  let vibNote;
  if (!unitized) vibNote = "The load came apart on the vibration table: nothing holds the cases together as one unit.";
  else if (!column) vibNote = "Layers stayed tied together: interlocking locks each layer into the one below.";
  else {
    const tiedOk = ties && every <= RULES.salsaTieSheetMaxEvery;
    const lockedOk = sup.has("corner") && sup.has("cap");
    vibOk = tiedOk || lockedOk;
    vibNote = vibOk
      ? tiedOk
        ? "Columns stayed together: the tie sheets held the layers."
        : "Columns stayed together: corner boards and the top cap locked them under the wrap."
      : ties
        ? `Columns separated: tie sheets every ${every} layers are too far apart for this load.`
        : "Columns separated and leaned: nothing ties the column stack together between the pallet and the top.";
  }
  tests.push({ name: "Vibration (truck ride)", pass: vibOk, note: vibNote });
  if (!unitized) fixes.push("Unitize the load: stretch wrap, or strapping with corner boards.");
  else if (!vibOk) {
    fixes.push(`Add tie sheets at least every ${RULES.salsaTieSheetMaxEvery} layers.`);
    if (!(sup.has("corner") && sup.has("cap"))) fixes.push("Or add corner boards plus a top cap to lock the columns under the wrap.");
    fixes.push("Or switch to interlock, if the compression results leave enough margin.");
  }

  // 4. Impact (edge drop / incline)
  const strapCut = sup.has("strap") && !sup.has("corner");
  const impOk = unitized && !strapCut;
  tests.push({
    name: "Impact (incline / edge drop)",
    pass: impOk,
    note: !unitized
      ? "Cases slid off the pallet on impact."
      : strapCut
        ? "Straps cut into the top and edge cases on impact."
        : "Load stayed square on the pallet.",
  });
  if (strapCut) fixes.push("Put corner boards under the straps, or use stretch wrap instead.");

  if (sup.has("slip"))
    notes.push("Slip sheet: it didn't change the results. Use one when the customer handles loads with a slip-sheet attachment or wants the bottom layer protected from the deck. It isn't a stability tool.");
  if (sup.has("cap") && !(column && sup.has("corner")))
    notes.push("Top cap: it protects the top layer's edges from the wrap or straps, and spreads load if anything is stacked on top.");

  return { pass: tests.every((t) => t.pass), tests, fixes, notes };
}

export function solve(p) {
  const plain = caseFor(p, "3x4", RULES.defaultClearanceIn);
  if (!plain) return null;
  // Partitions add the supplier's allowance to length and width only.
  const box = {
    L: r2(plain.L + RULES.partitionAddIn),
    W: r2(plain.W + RULES.partitionAddIn),
    H: plain.H,
    wt: r2(plain.wt + RULES.partitionWeightLb),
  };

  const fp = palletFor(p, box);
  if (!fp || !fp.finalTi) return null;
  const st = stackFor(p, box, fp.finalTi);
  const pallets = Math.min(RULES.truckFloorPositions, Math.floor(p.payload / st.gross));
  const truckLimit = Math.floor(p.payload / st.gross) < RULES.truckFloorPositions ? "weight" : "floor";

  // Curveball: the jar is taller, so the case is taller by exactly the same
  // amount. Footprint and weight don't change.
  const newBox = { ...box, H: r2(box.H + p.curveDelta) };
  const st2 = stackFor(p, newBox, fp.finalTi);

  return { plain, box, fp, st, pallets, truckLimit, newBox, st2 };
}

/** Is this set of numbers a good problem? (See "Keep a set only if" in the doc.) */
function goodSet(s, p) {
  if (!s) return false;
  if (!s.fp.agree) return false;                       // same answer whichever way the case is typed
  if (!(s.fp.margin >= 0.06)) return false;            // no pattern within 0.06 in of the underhang rule
  // No layer count right on a whole-number edge (e.g. 8.99 layers), where
  // rounding a displayed value could flip the answer.
  const frac = (v) => v - Math.floor(v);
  const hRatio = (p.maxH - PAL.H) / s.box.H, wRatio = (p.maxWt - PAL.wt) / (s.fp.finalTi * s.box.wt);
  const h2Ratio = (p.maxH - PAL.H) / s.newBox.H;
  if ([hRatio, wRatio, h2Ratio].some((r) => frac(r) < 0.03 || frac(r) > 0.97)) return false;
  if (s.st.limit !== "weight") return false;          // weight must control
  // No ties: height and weight must never allow the same layer count, or
  // "which limit controls?" has no single answer.
  if (s.st.layersH === s.st.layersW || s.st2.layersH === s.st2.layersW) return false;
  if (s.st.layers < 4) return false;
  // Students work with the gross weight rounded to whole pounds; make sure
  // that rounding can't change the truck answer.
  if (Math.floor(s.pallets) !== Math.min(RULES.truckFloorPositions, Math.floor(p.payload / Math.round(s.st.gross)))) return false;
  if (s.truckLimit !== "weight") return false;         // truck weighs out
  if (s.pallets < 14) return false;
  // The curveball must cost a layer: the taller case lets height take over.
  if (!(s.st2.layers < s.st.layers && s.st2.limit === "height")) return false;
  return true;
}

export function generate(rng) {
  // About half the runs get a best pattern that breaks the underhang limit,
  // so Step 4 is a real decision. If that can't be found, any good set will do.
  const wantBreak = rng.next() < 0.5;
  let fallback = null;
  for (let i = 0; i < 600; i++) {
    const p = {
      jarDia: rng.pick(2.9, 3.4, 0.05),
      jarH: rng.pick(5.0, 6.2, 0.05),
      jarWt: rng.pick(1.15, 1.65, 0.01),
      maxH: rng.pick(54, 60, 1),
      maxWt: 2200,
      uhMax: rng.pick(0.25, 1.5, 0.25),
      payload: rng.pick(42000, 45000, 500),
      curveDelta: 0.5,
    };
    // Build the numbers around the lesson: weight controls by 1-2 layers,
    // and the taller jar makes height take over (costing a layer).
    let sol = solve(p);
    if (!sol) continue;
    const ti = sol.fp.finalTi, wt = sol.box.wt, layersH = sol.st.layersH;
    const layersW = layersH - (rng.next() < 0.6 ? 1 : 2);
    if (layersW < 4) continue;
    p.maxWt = Math.round((PAL.wt + ti * wt * (layersW + 0.15 + rng.next() * 0.7)) / 10) * 10;
    if (p.maxWt < 1700 || p.maxWt > 2600) continue;
    const deltas = [];
    for (let d = 0.25; d <= 1.0001; d += 0.05) {
      const h2 = Math.floor((p.maxH - PAL.H + 1e-9) / (sol.box.H + d));
      if (h2 < layersW && h2 >= 4) deltas.push(Math.round(d * 100) / 100);
    }
    if (!deltas.length) continue;
    p.curveDelta = deltas[Math.floor(rng.next() * Math.min(3, deltas.length))];
    sol = solve(p);
    if (!goodSet(sol, p)) continue;
    // Case compression strength (BCT) for the lab test: enough for a column
    // stack, sometimes enough for interlock. Rounded to 10 lbf.
    const [lo, hi] = RULES.salsaBctRatio;
    const ratio = lo + rng.next() * (hi - lo);
    p.bct = Math.round((bottomLoad(sol) * RULES.compressionSafetyFactor * ratio) / 10) * 10;
    if ((sol.fp.finalTi < sol.fp.maxTi) === wantBreak) return p;
    fallback = fallback || p;
  }
  return fallback;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "salsa-launch",
  number: 1,
  title: "The Salsa Launch",
  level: "Intro",
  minutes: 30,
  summary: "Glass jars to a grocery DC. Size the case, build the pallet, and find out what really limits the load.",
};

/** The spec sheet: shown at the start and any time from the panel. */
export function specSheet(p) {
  return [
    ["Jar", `${fmt(p.jarDia)} in dia × ${fmt(p.jarH)} in tall`],
    ["Filled jar weight", `${fmt(p.jarWt)} lb`],
    ["Jars per case", `${COUNT}`],
    ["Case style", "RSC, C-flute (5/32 in)"],
    ["Pallet", `${PAL.L} × ${PAL.W} in, ${fmt(PAL.H)} in tall, ${PAL.wt} lb`],
    ["DC max load height", `${p.maxH} in, including the pallet`],
    ["DC max load weight", `${lb(p.maxWt)} lb, including the pallet`],
    ["Overhang allowed", "None"],
    ["Max underhang", `${fmt(p.uhMax)} in per side`],
    ...(p.bct ? [["Case compression strength (BCT)", `${lb(p.bct)} lbf, with partitions (lab tested)`]] : []),
    ["Truck", `53 ft dry van, ${RULES.truckFloorPositions} floor positions, single stack`],
    ["Truck payload limit", `${lb(p.payload)} lb`],
  ];
}

/** Builder settings taken straight from the spec sheet (no answers in it). */
export function builderSetup(p) {
  return { pallet: "full", trailer: "53dry", payloadLb: p.payload };
}

export function opening() {
  return "Welcome to your first real project. We're launching a salsa line for a grocery client. Glass jars, 12 to a case, shipping to their distribution center. I've attached the jar spec and their DC's pallet rules. Design the case and the pallet and tell me how many pallets go on a truck. I'll check your work as you go.";
}

export function closing() {
  return "Good work. You sized a case around how it gets handled, not just how it fits, and you found that weight, not height, controls a glass pallet. The truck answer is the one finance cares about: we're paying for space we can't use. Next time, see if a lighter case or a lighter pallet buys back a layer.";
}

const dimInputs = [
  { key: "L", label: "Length", type: "number", unit: "in", step: 0.01 },
  { key: "W", label: "Width", type: "number", unit: "in", step: 0.01 },
  { key: "H", label: "Height", type: "number", unit: "in", step: 0.01 },
];

function dimsMatch(a, box) {
  const L = num(a.L), W = num(a.W), H = num(a.H);
  const hi = Math.max(L, W), lo = Math.min(L, W);
  return near(hi, box.L, RULES.tolCaseDimIn) && near(lo, box.W, RULES.tolCaseDimIn) && near(H, box.H, RULES.tolCaseDimIn);
}

const hasWords = (text, words) => {
  const t = String(text || "").toLowerCase();
  return words.some((w) => t.includes(w));
};
const whyOk = (text) => String(text || "").trim().length >= RULES.minWhyChars;

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "arrangement",
    title: "Case arrangement",
    learn: () => [
      "A case does more than fill a pallet. It runs down conveyors, gets hand-stacked, and sits on a store shelf.",
      "**Squat, near-square** cases are stable and easy to handle. **Long, narrow** cases tip. **Two-layer** cases put product on product and need a pad between layers.",
      "The calculator's **OD** (outside dimensions) are what the pallet builder uses.",
    ],
    visual: "jar-arrangements",
    highlight: ["#csBtn"],
    story: () =>
      "First the case. Twelve jars can sit in a case several ways. Open the **Case Size Calculator**, choose **Cylinder**, and enter the jar from the spec sheet. Use **RSC**, **C-flute** and the calculator's default clearance.",
    task: () => "Pick the arrangement you'd use and enter that case's outside dimensions and weight.",
    inputs: () => [
      { key: "arr", label: "Arrangement", type: "select", options: ARRANGEMENTS.map(({ value, label }) => ({ value, label })) },
      ...dimInputs,
      { key: "wt", label: "Case weight (the calculator's CASE WT, incl. board)", type: "number", unit: "lb", step: 0.01 },
    ],
    grade(a, s, p) {
      if (a.arr === "2x6" || a.arr === "1x12")
        return { correct: false, hints: ["Long, skinny cases of glass tip on conveyors and are hard to hand-stack. Is there a squarer option?"] };
      if (a.arr === "2x3x2" || a.arr === "1x6x2")
        return { correct: false, hints: ["Two layers of glass means glass on glass, plus a pad between them. What does that do to cost and breakage?"] };
      if (a.arr !== "3x4") return { correct: false, hints: ["Pick an arrangement."] };
      if (!dimsMatch(a, s.plain))
        return {
          correct: false,
          hints: [
            "Right arrangement. Check the dimensions: did you use C-flute and the calculator's default clearance?",
            `Use the outside dimensions (OD) from the calculator's 4×3×1 row, with the ${fmt(p.jarDia)} in jar and ${fmt(RULES.defaultClearanceIn, 3)} in clearance.`,
          ],
        };
      if (!near(num(a.wt), s.plain.wt, (s.plain.wt * RULES.tolWeightPct) / 100))
        return { correct: false, hints: ["Right case. Now enter its weight: the CASE WT column for that row in the calculator (jars plus board)."] };
      return { correct: true };
    },
    // The worked answer, shown after the step and on the grade report.
    solution: (s, p) => {
      const c = s.plain, D = p.jarDia, t = T_CFLUTE, clr = RULES.defaultClearanceIn;
      const units = r2(COUNT * p.jarWt);
      return {
        fields: {
          arr: { val: "3x4", show: "4 × 3, one layer" },
          L: { val: c.L, show: `${fmt(c.L)} in`, tol: RULES.tolCaseDimIn },
          W: { val: c.W, show: `${fmt(c.W)} in`, tol: RULES.tolCaseDimIn },
          H: { val: c.H, show: `${fmt(c.H)} in`, tol: RULES.tolCaseDimIn },
          wt: { val: c.wt, show: `${fmt(c.wt)} lb`, tolPct: RULES.tolWeightPct },
        },
        work: [
          "**4 × 3, one layer**: a squat, near-square case that runs well on conveyors and is easy to hand-stack, with no glass-on-glass layers.",
          `Length: 4 jars × ${fmt(D)} in = ${fmt(4 * D)} in, + ${fmt(clr, 3)} in clearance + 2 × ${fmt(t)} in board = **${fmt(c.L)} in**`,
          `Width: 3 jars × ${fmt(D)} in = ${fmt(3 * D)} in, + ${fmt(clr, 3)} in + 2 × ${fmt(t)} in = **${fmt(c.W)} in**`,
          `Height: jar ${fmt(p.jarH)} in + ${fmt(clr, 3)} in + 4 × ${fmt(t)} in (top and bottom flaps) = **${fmt(c.H)} in**`,
          `Weight: 12 jars × ${fmt(p.jarWt)} lb = ${fmt(units)} lb, + about ${fmt(c.wt - units)} lb of board = **${fmt(c.wt)} lb** (the calculator's CASE WT).`,
        ],
      };
    },
    why: "A squat, near-square case is stable on a conveyor and easy to pick in a store. Pallet efficiency isn't the only thing a case has to do well.",
    reveal: (s) => `The single-layer 4 × 3 case: **${fmt(s.plain.L)} × ${fmt(s.plain.W)} × ${fmt(s.plain.H)} in** outside.`,
    known: (s) => ({ plainCase: s.plain }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "partitions",
    title: "Partitions",
    learn: () => [
      "**Partitions** are cardboard dividers that give each item its own cell.",
      "They stop items from hitting each other (critical for glass), and they add some stacking strength to the case.",
      "They take up room inside the case, so the case gets **longer and wider**. They don't change its **height**. They also add weight.",
      `Our partition supplier's allowance: add **${fmt(RULES.partitionAddIn)} in** to the case's length and to its width, and **${fmt(RULES.partitionWeightLb)} lb** to its weight.`,
    ],
    visual: "partitions",
    highlight: ["#csBtn"],
    story: () =>
      "Before you go further: think about what's inside that case. Twelve glass jars, shipping hundreds of miles.",
    task: (p, k) => {
      const c = k.plainCase;
      const start = c ? `Your Step 1 case is **${fmt(c.L)} × ${fmt(c.W)} × ${fmt(c.H)} in**. ` : "";
      return `Does this case need partitions? If yes, work out the new case size **by hand** (no calculator needed): ${start}Add **${fmt(RULES.partitionAddIn)} in** to the length and **${fmt(RULES.partitionAddIn)} in** to the width. The height stays the same. Enter the new outside dimensions.`;
    },
    inputs: () => [
      { key: "need", label: "Partitions needed?", type: "radio", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
      ...dimInputs.map((d) => ({ ...d, showIf: { need: "yes" } })),
      { key: "why", label: "Why? (one sentence, not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["glass", "contact", "break", "scuff", "strength", "rattle", "chip"]);
      if (!whyOk(a.why)) return { correct: false, retry: true, keywordHit: kw, hints: ["Add a sentence on why. It isn't graded, but it goes on your report for your professor."] };
      if (a.need !== "yes") return { correct: false, keywordHit: kw, hints: ["Picture 12 glass jars rattling against each other for 900 miles."] };
      if (!dimsMatch(a, s.box)) {
        const pc = s.plain;
        const hOk = near(num(a.H), s.box.H, RULES.tolCaseDimIn);
        const fix = `Start from your Step 1 case, ${fmt(pc.L)} × ${fmt(pc.W)} × ${fmt(pc.H)} in. Add ${fmt(RULES.partitionAddIn)} in to the length and to the width, and keep the height at ${fmt(pc.H)} in.`;
        return {
          correct: false,
          keywordHit: kw,
          hints: [
            hOk
              ? `"Yes" is right: partitions are needed. Your length or width is off. ${fix}`
              : `"Yes" is right: partitions are needed. Your height changed, but partitions don't make the case taller. ${fix} Do this by hand; don't re-run the calculator.`,
          ],
        };
      }
      return { correct: true, keywordHit: kw };
    },
    solution: (s) => {
      const c = s.plain, b = s.box, add = RULES.partitionAddIn;
      return {
        fields: {
          need: { val: "yes", show: "Yes" },
          L: { val: b.L, show: `${fmt(b.L)} in`, tol: RULES.tolCaseDimIn },
          W: { val: b.W, show: `${fmt(b.W)} in`, tol: RULES.tolCaseDimIn },
          H: { val: b.H, show: `${fmt(b.H)} in`, tol: RULES.tolCaseDimIn },
        },
        work: [
          "**Yes**: twelve glass jars touching each other will chip and break in transit. Partitions give each jar its own cell.",
          `Length: ${fmt(c.L)} + ${fmt(add)} = **${fmt(b.L)} in**`,
          `Width: ${fmt(c.W)} + ${fmt(add)} = **${fmt(b.W)} in**`,
          `Height: stays **${fmt(b.H)} in**. Partitions don't make the case taller.`,
          `Weight: ${fmt(c.wt)} + ${fmt(RULES.partitionWeightLb)} lb of partitions = **${fmt(b.wt)} lb**. This is the case weight for every step after this one.`,
        ],
      };
    },
    why: "Partitions stop glass-on-glass breakage and add stacking strength. They also change the case size, so always size the case with them in.",
    reveal: (s) =>
      `Yes. With partitions the case is **${fmt(s.box.L)} × ${fmt(s.box.W)} × ${fmt(s.box.H)} in** and weighs **${fmt(s.box.wt)} lb**.`,
    known: (s) => ({ caseBox: s.box }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "pattern",
    title: "Best pattern",
    learn: () => [
      "The **patterns table** lists every layout the engine finds, best first. **TI** is cases per layer.",
      "**Edge Offset** sets how far cases may go past the pallet edge. Blank or 0 means flush, no overhang.",
      "Overhang lets cases hang in the air where they get crushed and torn, which is why many customers ban it.",
    ],
    visual: "pallet-footprint",
    highlight: ["#maxOHI", "#tBd"],
    story: (p, k) =>
      `Now the pallet. Enter your partitioned case in the builder: ${k.caseBox ? `**${fmt(k.caseBox.L)} × ${fmt(k.caseBox.W)} × ${fmt(k.caseBox.H)} in**, weighing **${fmt(k.caseBox.wt)} lb** (${k.plainCase ? `${fmt(k.plainCase.wt)} lb from Step 1 + ` : "your Step 1 case weight + "}${fmt(RULES.partitionWeightLb)} lb of partitions)` : "the case from the last step, with its weight including partitions"}, on the **Full (${PAL.L}×${PAL.W})** pallet. No overhang is allowed, so leave **Edge Offset** blank (flush with the pallet edge).`,
    task: () => "Find the pattern with the most cases per layer. How many cases per layer?",
    inputs: () => [{ key: "ti", label: "Cases per layer", type: "number", step: 1 }],
    grade(a, s) {
      const ti = num(a.ti);
      if (ti === s.fp.maxTi) return { correct: true };
      if (ti > s.fp.maxTi)
        return { correct: false, hints: ["That's more than fits with no overhang. Check that Edge Offset is blank or 0."] };
      return {
        correct: false,
        hints: [
          `You're ${s.fp.maxTi - ti} short of the best. Try rotating some of the cases 90°.`,
          "Look at the patterns list sorted by cases per layer. Which ones meet the overhang rule?",
        ],
      };
    },
    solution: (s) => ({
      fields: { ti: { val: s.fp.maxTi, show: String(s.fp.maxTi), tol: 0 } },
      work: [
        `With the ${fmt(s.box.L)} × ${fmt(s.box.W)} in case on the ${PAL.L} × ${PAL.W} pallet and no overhang, the top pattern in the builder's patterns table (sorted by TI) holds **${s.fp.maxTi} cases per layer**.`,
        "Patterns that mix 0° and 90° cases often fit more than straight rows. That's why rotating some cases helps.",
      ],
    }),
    why: "The pattern list ranks every layout the engine finds. Start from the top, then check it against everything else the customer requires.",
    reveal: (s) => `The best pattern fits **${s.fp.maxTi} cases per layer**.`,
    known: (s) => ({ maxTi: s.fp.maxTi }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "underhang",
    title: "Underhang check",
    learn: (p) => [
      "**Underhang** is the gap between the load's edge and the pallet's edge. Too much of it means the pallet's edges carry nothing, stretch wrap pulls the outer cases in, and forklifts can hit the deck.",
      "The builder shows it in the **OH-W** and **OH-L** columns of the patterns list. A **negative** number (like −0.32in) is underhang; a positive one would be overhang.",
      `So the DC's rule, "no more than **${fmt(p.uhMax)} in** of underhang per side", means OH-W and OH-L must both be between **0 and −${fmt(p.uhMax)}**.`,
      "**TIGHT** packs cases together with no gaps, so all the spare room shows up at the edges as underhang.",
      "The pattern with the most cases isn't always the right one: it has to pass the customer's rules too.",
    ],
    visual: "underhang",
    highlight: ["#tightBtn", "#tBd"],
    story: (p) =>
      `The DC wants a **tight load**: no gaps between cases. Turn on **TIGHT** in the builder so the cases pull together.\n` +
      `**The DC's rule:** no more than **${fmt(p.uhMax)} in** of underhang on any side. In the builder that means OH-W and OH-L must both be between 0 and −${fmt(p.uhMax)}.`,
    task: (p, k) =>
      `**Part 1.** Find the pattern with the most cases per layer${k.maxTi ? ` (${k.maxTi}, your Step 3 answer)` : ""}: it's at the top of the patterns list. Enter its **OH-W** and **OH-L**. You can type them as shown (with the minus sign) or without it. If several patterns tie for the top count, use any one of them.\n` +
      `**Part 2.** Does that top pattern meet the DC's ${fmt(p.uhMax)} in rule?\n` +
      `**Part 3.** Now find the pattern the DC will accept: the one with the **most cases per layer** whose OH-W and OH-L are **both** within −${fmt(p.uhMax)}. Enter its cases per layer. (If the top pattern already passes, it's the same number.)`,
    inputs: (p) => [
      { key: "uhW", label: "Part 1: OH-W of the top pattern", type: "number", unit: "in", step: 0.01 },
      { key: "uhL", label: "Part 1: OH-L of the top pattern", type: "number", unit: "in", step: 0.01 },
      { key: "meets", label: `Part 2: Does the top pattern meet the ${fmt(p.uhMax)} in rule?`, type: "radio", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] },
      { key: "finalTi", label: "Part 3: Cases per layer of the best pattern the DC accepts", type: "number", step: 1 },
    ],
    grade(a, s, p) {
      const w = Math.abs(num(a.uhW)), l = Math.abs(num(a.uhL));
      const match = s.fp.topCands.find((c) => near(w, c.w, RULES.tolHangIn) && near(l, c.l, RULES.tolHangIn));
      if (!match)
        return {
          correct: false,
          hints: [
            `Part 1 is off. With TIGHT on, read OH-W and OH-L on a ${s.fp.maxTi}-case row (the top of the patterns list), not the row that's selected.`,
            `Make sure TIGHT is on and the case is entered as it was in Step 3. Then read the OH-W and OH-L columns on a row with ${s.fp.maxTi} in the TI column.`,
          ],
        };
      if ((a.meets === "yes") !== match.ok)
        return { correct: false, hints: [`Part 2 is off. Compare each number with −${fmt(p.uhMax)}: both must be between 0 and −${fmt(p.uhMax)} to pass.`] };
      if (num(a.finalTi) !== s.fp.finalTi)
        return {
          correct: false,
          hints: [
            match.ok
              ? "Part 3 is off. If the top pattern already passes, the DC accepts that count."
              : `Part 3 is off. Go down the patterns list and find the first row where OH-W and OH-L are both between 0 and −${fmt(p.uhMax)}. What's its TI?`,
          ],
        };
      return { correct: true };
    },
    solution: (s, p) => {
      // Show a top pattern that passes if there is one (that's the answer).
      const c = s.fp.topCands.find((x) => x.ok) || s.fp.topCands[0];
      const mixed = s.fp.topCands.some((x) => x.ok) && s.fp.topCands.some((x) => !x.ok);
      const neg = (v) => (v > 0 ? `−${fmt(v)}` : fmt(v));
      return {
        fields: {
          uhW: { val: c.w, show: `${neg(c.w)} in`, tol: RULES.tolHangIn, abs: true },
          uhL: { val: c.l, show: `${neg(c.l)} in`, tol: RULES.tolHangIn, abs: true },
          meets: { val: c.ok ? "yes" : "no", show: c.ok ? "Yes" : "No" },
          finalTi: { val: s.fp.finalTi, show: String(s.fp.finalTi), tol: 0 },
        },
        work: [
          `Part 1: with TIGHT on, ${mixed ? "the best" : "the"} top pattern (${s.fp.maxTi} cases per layer) shows **OH-W ${neg(c.w)} in** and **OH-L ${neg(c.l)} in**.`,
          `Part 2: the DC allows up to ${fmt(p.uhMax)} in of underhang (0 to −${fmt(p.uhMax)}). Both numbers must pass: ${c.ok ? "**it passes**" : "**it fails**"}.`,
          ...(mixed
            ? [`Some other ${s.fp.maxTi}-case patterns show more than ${fmt(p.uhMax)} in on a side. If you read one of those, answering "No" for it was accepted too.`]
            : s.fp.topCands.length > 1
              ? [`Other ${s.fp.maxTi}-case patterns show slightly different numbers; any of them was accepted.`]
              : []),
          s.fp.finalTi === s.fp.maxTi
            ? `Part 3: at least one top pattern passes, so the DC accepts **${s.fp.finalTi} cases per layer**.`
            : `Part 3: go down the list to the first pattern where both OH-W and OH-L are within −${fmt(p.uhMax)}: **${s.fp.finalTi} cases per layer**.`,
        ],
      };
    },
    why: "Customers reject pallets for underhang just like overhang. The highest count only wins if it passes inspection.",
    reveal: (s) =>
      s.fp.finalTi === s.fp.maxTi
        ? `The ${s.fp.maxTi}-case pattern meets the limit, so it stays: **${s.fp.finalTi} cases per layer**.`
        : `The ${s.fp.maxTi}-case pattern leaves too much underhang. The best pattern that passes has **${s.fp.finalTi} cases per layer**.`,
    known: (s) => ({ ti: s.fp.finalTi }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "layers",
    title: "Layers and the limiting factor",
    learn: () => [
      "Every pallet has two limits: **height** and **weight**. Both include the pallet itself.",
      "**Layers by height** = (max height − pallet height) ÷ case height, rounded down.",
      "**Layers by weight** = (max weight − pallet weight) ÷ (cases per layer × case weight), rounded down. The smaller one wins.",
      "Use the pattern the DC accepted in Step 4. If it has fewer cases per layer than the top pattern, each layer weighs less, so more layers may fit by weight.",
    ],
    visual: "stack-elevation",
    highlight: ["#maxHI", "#statsBox"],
    story: (p, k) =>
      `**The DC's two limits:** max **${p.maxH} in** tall and max **${lb(p.maxWt)} lb**, both including the ${fmt(PAL.H)} in, ${PAL.wt} lb pallet.\n` +
      (k.ti ? `**Your pallet:** the **${k.ti}-case pattern** the DC accepted in Step 4` : "**Your pallet:** the pattern the DC accepted in Step 4") +
      (k.caseBox ? `, with **${fmt(k.caseBox.H)} in** tall cases weighing **${fmt(k.caseBox.wt)} lb**${k.plainCase ? ` (${fmt(k.plainCase.wt)} + ${fmt(RULES.partitionWeightLb)} lb of partitions)` : ""}.` : ".") +
      `\nTip: in the builder, enter the height in **Max Stack Height** and the weight in **Max Pallet Weight** (Load Constraints). The weight box works out layers by weight for the pattern you've selected, so make sure that's the ${k.ti || "accepted"}-case pattern.`,
    task: () => "Work out how many layers each limit allows, the final layer count, total cases, and the gross pallet weight. Which limit controls?",
    inputs: () => [
      { key: "layersH", label: "Layers allowed by height", type: "number", step: 1 },
      { key: "layersW", label: "Layers allowed by weight", type: "number", step: 1 },
      { key: "layers", label: "Final layers", type: "number", step: 1 },
      { key: "total", label: "Total cases per pallet", type: "number", step: 1 },
      { key: "gross", label: "Gross pallet weight", type: "number", unit: "lb", step: 1 },
      { key: "limit", label: "Which limit controls?", type: "radio", options: [{ value: "height", label: "Height" }, { value: "weight", label: "Weight" }] },
    ],
    grade(a, s) {
      const st = s.st;
      if (num(a.layersH) !== st.layersH)
        return { correct: false, hints: [`Did you take off the pallet's ${fmt(PAL.H)} in before dividing by the case height?`, "Round down: a partial layer doesn't count."] };
      if (num(a.layersW) !== st.layersW)
        return {
          correct: false,
          hints: [
            `Did you take off the pallet's ${PAL.wt} lb, and use the case weight with partitions (your Step 1 case weight plus ${fmt(RULES.partitionWeightLb)} lb)?`,
            "Work out the weight of one full layer first, then see how many fit under the limit.",
          ],
        };
      if (num(a.layers) !== st.layers) return { correct: false, hints: ["The final count can't break either limit."] };
      if (num(a.total) !== st.total) return { correct: false, hints: ["Cases per layer × layers."] };
      if (!near(num(a.gross), st.gross, (st.gross * RULES.tolWeightPct) / 100))
        return {
          correct: false,
          hints: [
            `Total cases × case weight, plus the ${PAL.wt} lb pallet. Use the case weight with partitions (your Step 1 case weight plus ${fmt(RULES.partitionWeightLb)} lb).`,
          ],
        };
      if (a.limit !== st.limit) return { correct: false, hints: ["Which limit gave you fewer layers?"] };
      return { correct: true };
    },
    solution: (s, p) => {
      const st = s.st, ti = s.fp.finalTi, wt = s.box.wt, layerWt = r2(ti * wt);
      return {
        fields: {
          layersH: { val: st.layersH, show: String(st.layersH), tol: 0 },
          layersW: { val: st.layersW, show: String(st.layersW), tol: 0 },
          layers: { val: st.layers, show: String(st.layers), tol: 0 },
          total: { val: st.total, show: String(st.total), tol: 0 },
          gross: { val: st.gross, show: `${lb(st.gross)} lb`, tolPct: RULES.tolWeightPct },
          limit: { val: st.limit, show: st.limit === "weight" ? "Weight" : "Height" },
        },
        work: [
          `Height: (${p.maxH} − ${fmt(PAL.H)} pallet) ÷ ${fmt(s.box.H)} in = ${fmt((p.maxH - PAL.H) / s.box.H)} → **${st.layersH} layers** (round down)`,
          `Weight: one layer = ${ti} × ${fmt(wt)} lb = ${fmt(layerWt)} lb. (${lb(p.maxWt)} − ${PAL.wt} pallet) ÷ ${fmt(layerWt)} = ${fmt((p.maxWt - PAL.wt) / layerWt)} → **${st.layersW} layers**`,
          `Final: the smaller one, **${st.layers} layers**. **${st.limit === "weight" ? "Weight" : "Height"}** controls.`,
          `Total: ${ti} × ${st.layers} = **${st.total} cases**`,
          `Gross: ${st.total} × ${fmt(wt)} lb + ${PAL.wt} lb pallet = **${lb(st.gross)} lb**`,
        ],
      };
    },
    why: "Dense products like glass, liquids and cans usually hit the weight limit first. Light products hit height first. Knowing which one controls tells you where to look for savings.",
    reveal: (s) =>
      `Height allows **${s.st.layersH}** layers, weight allows **${s.st.layersW}**, so **${s.st.layers} layers**: ${s.st.total} cases, about **${lb(s.st.gross)} lb**. Weight controls.`,
    known: (s) => ({ layers: s.st.layers, total: s.st.total, gross: Math.round(s.st.gross), loadH: s.st.loadH, limit: s.st.limit }),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "stability",
    title: "Stability: design and test",
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn", "#v3d"],
    learn: () => [
      "**There's no single right answer here.** Engineers propose a design, test it, and adjust. Our lab runs an **ISTA 3E** sequence for unitized loads: compression, vibration and impact.",
      "**Column stack**: cases sit straight on top of each other, so the corners carry the load. Strongest in compression, but the columns can separate in transit.",
      "**Interlock**: each layer is turned so cases cross the seams below. Layers tie together, but cases no longer sit corner on corner, so stacking strength drops a lot.",
      "**Tie sheets** go between layers to tie columns together. **Corner boards** stiffen the corners and add some stacking strength. A **top cap** protects the top edges.",
      "**Stretch wrap or strapping** makes the load one unit. **Slip sheets** are for slip-sheet handling or protecting the bottom layer; they don't add stability.",
      `**Compression check**: the bottom case carries every case above it. It should have at least **${RULES.compressionSafetyFactor}×** that weight in BCT strength. Check the spec sheet for this case's BCT.`,
    ],
    story: (p, k) =>
      "Heavy glass, stacked high, riding in a truck that brakes and turns. Look at your pallet in **3D** and try interlock on and off. Then propose how you'd build and stabilize it. I'll send your design to the lab for an ISTA 3E test." +
      (k.layers && k.caseBox
        ? `\n**Your pallet:** ${k.layers} layers of ${fmt(k.caseBox.wt)} lb cases. **Case strength (BCT):** ${lb(p.bct)} lbf, with a ${RULES.compressionSafetyFactor}× safety factor required.`
        : ""),
    task: () => "Choose the stacking, the supplies, and say why. The lab test decides if it works.",
    inputs: () => [
      { key: "method", label: "Stacking", type: "radio", options: [{ value: "column", label: "Column stack" }, { value: "interlock", label: "Interlock" }] },
      {
        key: "supplies",
        label: "Supplies",
        type: "checks",
        options: [
          { value: "tie", label: "Tie sheets between layers" },
          { value: "slip", label: "Slip sheet on the pallet" },
          { value: "corner", label: "Corner boards" },
          { value: "cap", label: "Top cap" },
          { value: "wrap", label: "Stretch wrap" },
          { value: "strap", label: "Strapping" },
        ],
      },
      { key: "tieEvery", label: "Tie sheet every how many layers?", type: "number", step: 1, showIf: { supplies: "tie" } },
      { key: "why", label: "Why this design? (not graded: it goes on your report)", type: "text" },
    ],
    submitLabel: "Send to the lab",
    grade(a, s, p) {
      const kw = hasWords(a.why, ["compress", "strength", "shift", "heavy", "corner", "align", "load", "bct", "separate", "unit"]);
      if (a.method !== "column" && a.method !== "interlock") return { correct: false, retry: true, hints: ["Pick column stack or interlock first."] };
      if (Array.isArray(a.supplies) && a.supplies.includes("tie") && !(Number(a.tieEvery) >= 1))
        return { correct: false, retry: true, hints: ["Say how often the tie sheets go in (every how many layers)."] };
      if (!whyOk(a.why)) return { correct: false, retry: true, hints: ["Add a sentence on why you chose this design. The lab wants your reasoning."] };
      const report = labTest(a, p, s);
      return {
        correct: report.pass,
        keywordHit: kw,
        report,
        hints: [report.pass ? "" : "The lab test found a problem. Read the results, pick a fix, and send a new design."],
      };
    },
    solution: (s, p) => {
      const load = bottomLoad(s), need = load * RULES.compressionSafetyFactor;
      const keep = 1 - RULES.interlockStrengthLoss, gain = 1 + RULES.cornerBoardStrengthGain;
      const verdict = (v) => (v >= need ? "passes" : "fails");
      const designs = [
        ["Column stack + tie sheets every 3 layers + stretch wrap", { method: "column", supplies: ["tie", "wrap"], tieEvery: 3 }],
        ["Column stack + corner boards + top cap + stretch wrap", { method: "column", supplies: ["corner", "cap", "wrap"] }],
        ["Interlock + stretch wrap", { method: "interlock", supplies: ["wrap"] }],
        ["Interlock + corner boards + stretch wrap", { method: "interlock", supplies: ["corner", "wrap"] }],
      ];
      const passing = designs.filter(([, d]) => labTest(d, p, s).pass).map(([n]) => n);
      return {
        fields: {},
        work: [
          `Load on the bottom case: (${s.st.layers} layers − 1) × ${fmt(s.box.wt)} lb = **${fmt(load)} lb**. With the ${RULES.compressionSafetyFactor}× safety factor it needs **${lb(need)} lbf**.`,
          `This case's BCT is ${lb(p.bct)} lbf. Column stack keeps all of it: ${lb(p.bct)} lbf, **${verdict(p.bct)}**.`,
          `Interlock keeps about ${Math.round(keep * 100)}%: ${lb(p.bct * keep)} lbf, **${verdict(p.bct * keep)}**. With corner boards (+${Math.round(RULES.cornerBoardStrengthGain * 100)}%): ${lb(p.bct * keep * gain)} lbf, **${verdict(p.bct * keep * gain)}**.`,
          `Vibration: a column stack needs tie sheets every ${RULES.salsaTieSheetMaxEvery} layers or less, or corner boards plus a top cap. Interlock ties its layers together on its own.`,
          "Every load needs stretch wrap or strapping. Strapping needs corner boards under it.",
          `Designs that pass for your numbers: ${passing.join("; ")}.`,
        ],
      };
    },
    why: "There's usually more than one design that passes. Column stack keeps the corners carrying the load; tie sheets, corner boards and wrap keep the columns together. Testing tells you which combination is enough, and which extras you're paying for without needing.",
    reveal: () =>
      `**Column stack**, **tie sheets every ${RULES.salsaTieSheetMaxEvery} layers or less**, a **top cap** and **stretch wrap**. Corner boards plus a top cap instead of tie sheets also works.`,
    known: () => ({}),
  },

  // 7 ────────────────────────────────────────────────────────────────
  {
    id: "truck",
    title: "The truck",
    learn: () => [
      "A trailer runs out of either **floor space** (cubes out) or **payload** (weighs out).",
      "**Pallets that fit by weight** = payload limit ÷ gross pallet weight, rounded down. Compare that with the floor positions.",
      "The builder can check your math: open the **TRUCK** view, enter the **max payload**, and change **pallets on load** to see the load weight. **Fill to payload** loads as many as the weight allows.",
    ],
    visual: "truck",
    highlight: ["#vtrk", "#trkPayload"],
    story: (p, k) =>
      `Logistics wants to know how many pallets ship per truck. The trailer has **${RULES.truckFloorPositions} floor positions**, single stack, and a **${lb(p.payload)} lb** payload limit.` +
      (k.gross ? `\n**Your pallet:** ${k.layers} layers, ${k.total} cases, **${lb(k.gross)} lb** gross including the pallet (from Step 5).` : ""),
    task: () => "How many pallets fit on the truck, and what stops you?",
    inputs: () => [
      { key: "pallets", label: "Pallets per truck", type: "number", step: 1 },
      { key: "limit", label: "What stops you?", type: "radio", options: [{ value: "floor", label: "Floor positions" }, { value: "weight", label: "Payload limit" }] },
    ],
    grade(a, s) {
      const n = num(a.pallets);
      if (n === RULES.truckFloorPositions && s.pallets < n)
        return { correct: false, hints: [`Multiply your pallet weight by ${RULES.truckFloorPositions}. Compare it to the payload limit.`] };
      if (n !== s.pallets)
        return { correct: false, hints: ["Payload limit ÷ gross pallet weight, rounded down.", "Use the gross pallet weight from step 5, pallet included."] };
      if (a.limit !== s.truckLimit) return { correct: false, hints: ["Are all the floor positions full?"] };
      return { correct: true };
    },
    solution: (s, p) => {
      const byWt = Math.floor(p.payload / s.st.gross);
      return {
        fields: {
          pallets: { val: s.pallets, show: String(s.pallets), tol: 0 },
          limit: { val: s.truckLimit, show: s.truckLimit === "weight" ? "Payload limit" : "Floor positions" },
        },
        work: [
          `By weight: ${lb(p.payload)} lb ÷ ${lb(s.st.gross)} lb per pallet = ${fmt(p.payload / s.st.gross)} → **${byWt} pallets** (round down)`,
          `By floor: the trailer has **${RULES.truckFloorPositions}** positions.`,
          `The smaller one wins: **${s.pallets} pallets**. ${s.truckLimit === "weight" ? `The payload limit stops you, with ${RULES.truckFloorPositions - s.pallets} positions empty.` : "Floor space stops you."}`,
        ],
      };
    },
    why: "A truck that weighs out leaves floor space empty. Freight is paid per truck, so every pound of packaging you save is product you can ship.",
    reveal: (s) =>
      `**${s.pallets} pallets**: ${s.pallets} × ${lb(s.st.gross)} lb stays under the payload limit, so ${RULES.truckFloorPositions - s.pallets} floor positions ride empty. The truck weighs out.`,
    known: (s) => ({ pallets: s.pallets }),
  },

  // 8 ────────────────────────────────────────────────────────────────
  {
    id: "curveball",
    title: "Curveball",
    learn: () => [
      "Small changes to the product ripple through the whole design: case, layers, pallet, truck.",
      "When only the product's height changes, the case gets taller by **the same amount**. Its length, width and weight stay the same.",
      "Check every limit again. The one that controlled before might not control now.",
    ],
    visual: "jar-change",
    highlight: ["#csBtn", "#statsBox"],
    story: (p, k) =>
      `Purchasing switched jar suppliers to save money. The new jar is **${fmt(p.curveDelta)} in taller**: same diameter, same weight. Does anything change?\n\n` +
      `**Before:** jar ${fmt(p.jarH)} in tall${k.caseBox ? `, case ${fmt(k.caseBox.L)} × ${fmt(k.caseBox.W)} × ${fmt(k.caseBox.H)} in, ${fmt(k.caseBox.wt)} lb` : ""}.\n` +
      `**After:** jar ${fmt(p.jarH + p.curveDelta)} in tall. Everything else about the jar and the partitions stays the same.\n` +
      `**The DC's limits haven't changed:** max **${p.maxH} in** tall and max **${lb(p.maxWt)} lb**, both including the ${fmt(PAL.H)} in, ${PAL.wt} lb pallet.` +
      (k.ti ? ` You're still using **${k.ti} cases per layer**.` : ""),
    task: () =>
      "Enter the new case height, then the layers, total cases per pallet, and which limit controls now. Say in a sentence what changed.",
    inputs: () => [
      { key: "H", label: "New case height", type: "number", unit: "in", step: 0.01 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "total", label: "Total cases per pallet", type: "number", step: 1 },
      { key: "limit", label: "Which limit controls?", type: "radio", options: [{ value: "height", label: "Height" }, { value: "weight", label: "Weight" }] },
      { key: "why", label: "What changed? (one sentence, not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["layer", "height", "taller", "fewer", "lost", "controls"]);
      if (!whyOk(a.why)) return { correct: false, retry: true, keywordHit: kw, hints: ["Add a sentence on what changed. It isn't graded, but it goes on your report for your professor."] };
      if (!near(num(a.H), s.newBox.H, RULES.tolCaseDimIn))
        return { correct: false, keywordHit: kw, hints: ["The case gets taller by exactly as much as the jar did. Start from your current case height."] };
      if (num(a.layers) !== s.st2.layers || num(a.total) !== s.st2.total)
        return { correct: false, keywordHit: kw, hints: ["A taller case means taller layers. Check the height limit again, then the weight limit."] };
      if (a.limit !== s.st2.limit) return { correct: false, keywordHit: kw, hints: ["Which limit gives fewer layers now?"] };
      return { correct: true, keywordHit: kw };
    },
    solution: (s, p) => {
      const a = s.st, b = s.st2;
      return {
        fields: {
          H: { val: s.newBox.H, show: `${fmt(s.newBox.H)} in`, tol: RULES.tolCaseDimIn },
          layers: { val: b.layers, show: String(b.layers), tol: 0 },
          total: { val: b.total, show: String(b.total), tol: 0 },
          limit: { val: b.limit, show: b.limit === "weight" ? "Weight" : "Height" },
        },
        work: [
          `Case height: ${fmt(s.box.H)} + ${fmt(p.curveDelta)} = **${fmt(s.newBox.H)} in** (the case grows exactly as much as the jar).`,
          `Height: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(s.newBox.H)} = ${fmt((p.maxH - PAL.H) / s.newBox.H)} → **${b.layersH} layers** (was ${a.layersH})`,
          `Weight: unchanged, still **${b.layersW} layers** (same case weight).`,
          `Final: **${b.layers} layers**, ${s.fp.finalTi} × ${b.layers} = **${b.total} cases**. **Height** now controls.`,
          `The cheaper jar costs ${a.layers - b.layers} layer${a.layers - b.layers === 1 ? "" : "s"} and ${a.total - b.total} cases on every pallet.`,
        ],
      };
    },
    why: "A supplier change that saves a penny a jar can cost a full layer per pallet. Engineers catch this before purchasing signs the contract.",
    reveal: (s) =>
      `The case grows to **${fmt(s.newBox.H)} in** tall. That gives **${s.st2.layers} layers** and **${s.st2.total} cases**, and **${s.st2.limit}** now controls.`,
    known: (s) => ({ newCaseH: s.newBox.H, newLayers: s.st2.layers }),
  },
];
