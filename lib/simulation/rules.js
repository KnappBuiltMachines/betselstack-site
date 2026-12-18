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

  // ── Stability (Scenario 1: glass, column stack) ─────────────────────
  // Tie sheets are correct if used at least every N layers.
  salsaTieSheetMaxEvery: 3,

  // ── Case making (all scenarios) ─────────────────────────────────────
  defaultClearanceIn: 0.125,     // Case Size Calculator default clearance
  partitionClearanceIn: 0.375,   // clearance to enter when the case has partitions
  partitionWeightLb: 0.35,       // chipboard partition set, 12-cell

  // ── Pallet and truck (all scenarios) ────────────────────────────────
  pallet: { L: 48, W: 40, H: 5.5, wt: 50 },   // the builder's "Full (48×40)" pallet
  truckFloorPositions: 26,
};
