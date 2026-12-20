// lib/simulation/common.js
// Helpers shared by the scenarios written after The Salsa Launch.
// (Salsa Launch keeps its own copies so it stays exactly as tested.)
import { RULES } from "@/lib/simulation/rules";
import { palletPatterns } from "@/lib/simulation/engine";

export const PAL = RULES.pallet;
export const near = (a, b, tol) => Number.isFinite(a) && Math.abs(a - b) <= tol + 1e-9;
export const num = (v) => (v === "" || v === null || v === undefined ? NaN : Number(v));
export const fmt = (v, d = 2) => Number(v).toFixed(d).replace(/\.?0+$/, "");
export const r2 = (v) => Math.round(v * 100) / 100;
export const lb = (v) => Math.round(v).toLocaleString("en-US");
export const frac = (v) => v - Math.floor(v);
/** True when a ratio sits right on a whole-number edge (e.g. 7.99 layers). */
export const onEdge = (v) => frac(v) < 0.03 || frac(v) > 0.97;

export const hasWords = (text, words) => {
  const t = String(text || "").toLowerCase();
  return words.some((w) => t.includes(w));
};

export const dimInputs = [
  { key: "L", label: "Length", type: "number", unit: "in", step: 0.01 },
  { key: "W", label: "Width", type: "number", unit: "in", step: 0.01 },
  { key: "H", label: "Height", type: "number", unit: "in", step: 0.01 },
];

/** Case dimensions match (length and width may be entered either way round). */
export function dimsMatch(a, box) {
  const L = num(a.L), W = num(a.W), H = num(a.H);
  const hi = Math.max(L, W), lo = Math.min(L, W);
  return near(hi, box.L, RULES.tolCaseDimIn) && near(lo, box.W, RULES.tolCaseDimIn) && near(H, box.H, RULES.tolCaseDimIn);
}

/**
 * Best cases per layer, run exactly as the builder does (Full pallet is
 * w 48 × l 40; case passed as W, L) and also with the case typed the other
 * way round. `agree` is false when the two disagree (the problem is then
 * ambiguous and gets thrown out).
 */
export function bestPattern(box, overhang = 0) {
  const run = (cw, cl) => {
    const pats = palletPatterns({ caseW: cw, caseL: cl, palW: PAL.L, palL: PAL.W, overhang });
    return pats.length ? Math.max(...pats.map((x) => x.ti)) : 0;
  };
  const a = run(box.W, box.L);
  const b = run(box.L, box.W);
  return { ti: a, agree: a > 0 && a === b };
}

/** One worked-answer field for a number. */
export const numField = (val, show, tol = 0) => ({ val, show, tol });
export const pctField = (val, show, tolPct = RULES.tolWeightPct) => ({ val, show, tolPct });
export const choiceField = (val, show) => ({ val, show });

/**
 * Lab test of a stacking design, shared by the scenarios with a design step.
 *   cfg.testName     shown on the lab report (ISTA 3E, ASTM D4169...)
 *   cfg.load         lb on the bottom case
 *   cfg.bct          case BCT in lbf (null when the product carries the load)
 *   cfg.interlockCrushes  true: interlock fails compression regardless (cans)
 *   cfg.tieMaxEvery  tie sheets needed at least every N layers (column stack)
 *   cfg.tieAlways    true: tie sheets needed for interlock too (slippery film)
 *   cfg.lockAlt      true: corner boards + top cap can replace tie sheets
 *   cfg.needSpreader true: a double stack needs a spreader sheet / top cap
 *   cfg.notes        extra notes, e.g. about slip sheets
 */
export function runLab(design, cfg) {
  const sup = new Set(Array.isArray(design.supplies) ? design.supplies : []);
  const column = design.method !== "interlock";
  const every = Number(design.tieEvery);
  const ties = sup.has("tie") && every >= 1;
  const unitized = sup.has("wrap") || sup.has("strap");
  const tests = [], fixes = [], notes = [];

  // Compression
  let compOk = true, compNote;
  if (cfg.interlockCrushes) {
    compOk = column;
    compNote = column
      ? "Cans stood straight on the cans below and carried the load."
      : "Interlock put cans across pack seams, off the rims of the cans below. Bottom-layer cans dented and buckled.";
    if (!compOk) fixes.push("Switch to a column stack so every can sits on the can below.");
  } else {
    const need = cfg.load * RULES.compressionSafetyFactor;
    let strength = cfg.bct;
    if (!column) strength *= 1 - RULES.interlockStrengthLoss;
    if (sup.has("corner")) strength *= 1 + RULES.cornerBoardStrengthGain;
    compOk = strength >= need;
    compNote = compOk
      ? `Bottom cases held. Margin: ${Math.round((strength / need - 1) * 100)}% above the ${RULES.compressionSafetyFactor}× safety factor.`
      : `Bottom cases buckled. They carry about ${Math.round(cfg.load)} lb; with the ${RULES.compressionSafetyFactor}× safety factor they need ${Math.round(need)} lbf, and this design gives about ${Math.round(strength)} lbf.`;
    if (!compOk) {
      if (!column) fixes.push("Switch to a column stack so case corners line up and carry the full BCT.");
      if (!sup.has("corner")) fixes.push(`Add corner boards for extra stacking strength (about +${Math.round(RULES.cornerBoardStrengthGain * 100)}% in this lab).`);
    }
  }
  if (cfg.needSpreader && !sup.has("cap")) {
    compOk = false;
    compNote += " The top pallet's deck boards pressed into the top layer of the bottom pallet in strips and crushed it.";
    fixes.push("Put a load spreader sheet or top cap on the bottom pallet to spread the top pallet's weight.");
  }
  tests.push({ name: cfg.needSpreader ? "Compression (warehouse stacking)" : "Compression (top load)", pass: compOk, note: compNote });

  // Vibration
  let vibOk = unitized, vibNote;
  const tiedOk = ties && every <= cfg.tieMaxEvery;
  const lockedOk = cfg.lockAlt && sup.has("corner") && sup.has("cap");
  if (!unitized) vibNote = "The load came apart on the vibration table: nothing holds the cases together as one unit.";
  else if (cfg.tieAlways && !tiedOk) {
    vibOk = false;
    vibNote = ties
      ? `Layers slid on each other: tie sheets every ${every} layers aren't enough for film-wrapped packs.`
      : "Layers slid on each other: film-wrapped packs have almost no grip on each other.";
  } else if (!column) vibNote = "Layers stayed tied together: interlocking locks each layer into the one below.";
  else {
    vibOk = tiedOk || lockedOk;
    vibNote = vibOk
      ? tiedOk ? "Columns stayed together: the tie sheets held the layers." : "Columns stayed together: corner boards and the top cap locked them under the wrap."
      : ties ? `Columns separated: tie sheets every ${every} layers are too far apart for this load.` : "Columns separated and leaned: nothing ties the column stack together.";
  }
  tests.push({ name: "Vibration (truck ride)", pass: vibOk, note: vibNote });
  if (!unitized) fixes.push("Unitize the load: stretch wrap, or strapping with corner boards.");
  else if (!vibOk) {
    fixes.push(`Add tie sheets at least every ${cfg.tieMaxEvery === 1 ? "layer" : `${cfg.tieMaxEvery} layers`}.`);
    if (cfg.lockAlt && !cfg.tieAlways && !(sup.has("corner") && sup.has("cap"))) fixes.push("Or add corner boards plus a top cap to lock the columns under the wrap.");
  }

  // Impact
  const strapCut = sup.has("strap") && !sup.has("corner");
  const impOk = unitized && !strapCut;
  tests.push({
    name: "Impact (incline / edge drop)",
    pass: impOk,
    note: !unitized ? "Cases slid off the pallet on impact." : strapCut ? "Straps cut into the top and edge cases on impact." : "Load stayed square on the pallet.",
  });
  if (strapCut) fixes.push("Put corner boards under the straps, or use stretch wrap instead.");

  if (sup.has("slip")) notes.push("Slip sheet: it didn't change the results. Use one for slip-sheet handling or to protect the bottom layer. It isn't a stability tool.");
  (cfg.notes || []).forEach((n) => notes.push(n));

  return { pass: tests.every((t) => t.pass), tests, fixes, notes, testName: cfg.testName };
}

export const designInputs = (extraSupplies = []) => [
  { key: "method", label: "Stacking", type: "radio", options: [{ value: "column", label: "Column stack" }, { value: "interlock", label: "Interlock" }] },
  {
    key: "supplies",
    label: "Supplies",
    type: "checks",
    options: [
      { value: "tie", label: "Tie sheets between layers" },
      { value: "slip", label: "Slip sheet on the pallet" },
      { value: "corner", label: "Corner boards" },
      { value: "cap", label: "Top cap / load spreader sheet" },
      { value: "wrap", label: "Stretch wrap" },
      { value: "strap", label: "Strapping" },
      ...extraSupplies,
    ],
  },
  { key: "tieEvery", label: "Tie sheet every how many layers?", type: "number", step: 1, showIf: { supplies: "tie" } },
  { key: "why", label: "Why this design? (not graded: it goes on your report)", type: "text" },
];

/** Grade a design step: incomplete answers don't use a try; the lab decides. */
export function gradeDesign(a, cfg) {
  const kw = hasWords(a.why, ["compress", "strength", "shift", "slide", "corner", "align", "load", "bct", "separate", "unit", "spread"]);
  if (a.method !== "column" && a.method !== "interlock") return { correct: false, retry: true, hints: ["Pick column stack or interlock first."] };
  if (Array.isArray(a.supplies) && a.supplies.includes("tie") && !(Number(a.tieEvery) >= 1))
    return { correct: false, retry: true, hints: ["Say how often the tie sheets go in (every how many layers)."] };
  const report = runLab(a, cfg);
  return { correct: report.pass, keywordHit: kw, report, hints: [report.pass ? "" : "The lab test found a problem. Read the results, pick a fix, and send a new design."] };
}

// ── Added for Scenarios 4–10 ────────────────────────────────────────

/** $1,234.56 (or more decimals for per-unit costs). */
export const money = (v, d = 2) =>
  (v < 0 ? "−$" : "$") + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

/** Within `tol` dollars (default: one cent). */
export const moneyField = (val, show, tol = 0.01) => ({ val, show, tol });

/**
 * Best cases per layer on any pallet footprint, run the way the builder
 * runs it, with the case and the pallet each typed either way round.
 * `agree` is false if any of those disagree (ambiguous problem: thrown out).
 */
export function bestPatternOn(box, palA, palB, overhang = 0, quick = false, fixedPallet = false) {
  const run = (cw, cl, pw, pl) => {
    const pats = palletPatterns({ caseW: cw, caseL: cl, palW: pw, palL: pl, overhang });
    return pats.length ? Math.max(...pats.map((x) => x.ti)) : 0;
  };
  // quick: one engine run, for screening numbers before the full check.
  if (quick) { const ti = run(box.W, box.L, palA, palB); return { ti, agree: ti > 0 }; }
  // fixedPallet: a builder preset (the student can't type it the other way round).
  const all = fixedPallet
    ? [run(box.W, box.L, palA, palB), run(box.L, box.W, palA, palB)]
    : [run(box.W, box.L, palA, palB), run(box.L, box.W, palA, palB), run(box.W, box.L, palB, palA), run(box.L, box.W, palB, palA)];
  return { ti: all[0], agree: all[0] > 0 && all.every((v) => v === all[0]) };
}

/**
 * Check answers in order and stop at the first wrong one.
 * Each check: { key, val, tol | tolPct | choice: true, hint } where hint
 * may be a function of the entered value. `alt` lists other accepted values
 * (e.g. a result worked from rounded numbers).
 */
export function checkAll(a, list) {
  for (const c of list) {
    let ok;
    if (c.choice) ok = a[c.key] === c.val;
    else {
      const v = num(a[c.key]);
      const one = (want) => (c.tolPct != null ? near(v, want, (Math.abs(want) * c.tolPct) / 100) : near(v, want, c.tol || 0));
      ok = one(c.val) || (c.alt || []).some(one);
    }
    if (!ok) return { correct: false, hints: [typeof c.hint === "function" ? c.hint(a[c.key]) : c.hint] };
  }
  return { correct: true };
}

/** Layers that fit under a height limit that includes the pallet. */
export const layersUnder = (maxH, palH, caseH) => Math.floor((maxH - palH + 1e-9) / caseH);

/** Load on the bottom case of a single pallet: every case above it. */
export const bottomLoad = (layers, caseWt) => (layers - 1) * caseWt;

/** Yes / No radio input. */
export const yesNo = (key, label) => ({ key, label, type: "radio", options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] });
export const yn = (b) => (b ? "yes" : "no");
