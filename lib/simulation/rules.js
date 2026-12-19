// lib/simulation/rules.js
// ONE place for every engineering rule and grading setting the Student
// Simulation uses. These are the draft rules from the "scenario scripts"
// doc. Change a value here and every scenario follows it: no other file
// needs to change.

export const RULES = {
  // ── Scoring ─────────────────────────────────────────────────────────
  // Points kept for a correct answer on the 1st, 2nd and 3rd try.
  // After the last try is missed, the answer is shown and the step scores 0.
  pointsByTry: [10, 7, 4],
  maxTries: 3,

  // ── Grading tolerances ──────────────────────────────────────────────
  tolCaseDimIn: 1 / 16,     // case outside dimensions
  tolHangIn: 1 / 8,         // overhang / underhang per side
  tolWeightPct: 1,          // weights, within this percent
  tolCubePts: 2,            // cube efficiency, percentage points

  // ── Written answers ─────────────────────────────────────────────────
  // A written "why" must be at least this long. Whether it uses the
  // expected ideas (keywords) is recorded for professors, not graded.
  minWhyChars: 15,

  // ── Stability lab test (Scenario 1, ISTA 3E) ────────────────────────
  // There is no single right stacking design: the student proposes one and
  // the simulated lab test decides. These rules decide what the test shows.
  //
  // Compression: the bottom case carries every case above it. It passes if
  //   BCT x strength factors >= load on the bottom case x safety factor.
  compressionSafetyFactor: 4,
  interlockStrengthLoss: 0.45,     // interlock keeps 55% of column-stack strength
  cornerBoardStrengthGain: 0.15,   // corner boards add 15% stacking strength
  // The run's case BCT is set to this many times the column-stack need, so
  // column stack always passes and interlock passes only in some runs.
  salsaBctRatio: [1.1, 2.2],
  // Vibration: a column stack holds together if tie sheets are used at
  // least every N layers, OR corner boards + top cap lock the columns.
  salsaTieSheetMaxEvery: 3,
  // Heavy Hitter (cans in tray + shrink film): film slides on film, so tie
  // sheets are needed between EVERY layer, column stack or not.
  hhTieSheetMaxEvery: 1,
  // Light and Bulky: same column-stack rule as Salsa Launch, and a double
  // stack needs a spreader sheet / top cap between the pallets.
  lbTieSheetMaxEvery: 3,
  lbClearanceIn: 2,               // min gap above a double stack in the trailer
  // Every load needs stretch wrap or strapping to count as one unit.
  // Strapping without corner boards cuts into the case edges (impact test).

  // ── Case making (all scenarios) ─────────────────────────────────────
  defaultClearanceIn: 0.125,     // Case Size Calculator default clearance
  // Partitions: the supplier's allowance. They add to the case's length and
  // width only; height doesn't change.
  partitionAddIn: 0.25,          // added to case length AND width
  partitionWeightLb: 0.35,       // chipboard partition set, 12-cell

  // ── Pallet and truck (all scenarios) ────────────────────────────────
  pallet: { L: 48, W: 40, H: 5.5, wt: 50 },   // the builder's "Full (48×40)" pallet
  truckFloorPositions: 26,
};
