// components/showcase/sample.js
// The one sample job every home page showcase slide shows (Nov 29 2026):
//   case 9.5 x 7 x 5 in (L x W x H), Full 48 x 40 x 5.5 in pallet,
//   52 in max stack height -> 9 layers (5.5 + 9 x 5 = 50.5 in).
// The four ranked patterns below are the real top four that the Betsel Stack
// engine (protected/pallet-engine.js) returns for this case with TIGHT off:
// buildPatterns(7, 9.5, 48, 40) followed by _distributePattern().
// Cells are [x, y, w, l] in inches: x along the 48 in side, y along the 40 in side.
// Cubic Eff% = case footprint area / pallet area, the same figure the app's
// pattern table and report show.
// If the sample case changes, regenerate these from the engine; do not hand-edit.

export const SAMPLE = {
  caseL: 9.5,
  caseW: 7,
  caseH: 5,
  palL: 48,
  palW: 40,
  deck: 5.5,
  layers: 9,
};

export const PATTERNS = [
  {
    name: "Split 16/12 (0°/90°) · 90° both sides",
    ti: 28,
    eff: "96.98",
    cells: [
      [0, 0, 9.5, 7],
      [9.5, 0, 9.5, 7],
      [0, 7, 9.5, 7],
      [9.5, 7, 9.5, 7],
      [0, 14, 9.5, 7],
      [9.5, 14, 9.5, 7],
      [20, 0, 7, 9.5],
      [27, 0, 7, 9.5],
      [34, 0, 7, 9.5],
      [41, 0, 7, 9.5],
      [20, 9.5, 7, 9.5],
      [27, 9.5, 7, 9.5],
      [34, 9.5, 7, 9.5],
      [41, 9.5, 7, 9.5],
      [29, 19, 9.5, 7],
      [38.5, 19, 9.5, 7],
      [29, 26, 9.5, 7],
      [38.5, 26, 9.5, 7],
      [29, 33, 9.5, 7],
      [38.5, 33, 9.5, 7],
      [0, 21, 7, 9.5],
      [7, 21, 7, 9.5],
      [14, 21, 7, 9.5],
      [21, 21, 7, 9.5],
      [0, 30.5, 7, 9.5],
      [7, 30.5, 7, 9.5],
      [14, 30.5, 7, 9.5],
      [21, 30.5, 7, 9.5],
    ],
  },
  {
    name: "Split 12/15 (0°/90°) · 0° side",
    ti: 27,
    eff: "93.52",
    cells: [
      [0, 0, 7, 9.5],
      [8.2, 0, 7, 9.5],
      [16.4, 0, 7, 9.5],
      [24.6, 0, 7, 9.5],
      [32.8, 0, 7, 9.5],
      [41, 0, 7, 9.5],
      [0, 9.5, 7, 9.5],
      [8.2, 9.5, 7, 9.5],
      [16.4, 9.5, 7, 9.5],
      [24.6, 9.5, 7, 9.5],
      [32.8, 9.5, 7, 9.5],
      [41, 9.5, 7, 9.5],
      [0, 19, 9.5, 7],
      [9.625, 19, 9.5, 7],
      [19.25, 19, 9.5, 7],
      [28.875, 19, 9.5, 7],
      [38.5, 19, 9.5, 7],
      [0, 26, 9.5, 7],
      [9.625, 26, 9.5, 7],
      [19.25, 26, 9.5, 7],
      [28.875, 26, 9.5, 7],
      [38.5, 26, 9.5, 7],
      [0, 33, 9.5, 7],
      [9.625, 33, 9.5, 7],
      [19.25, 33, 9.5, 7],
      [28.875, 33, 9.5, 7],
      [38.5, 33, 9.5, 7],
    ],
  },
  {
    name: "Split 10/17 (0°/90°) · 0° side",
    ti: 27,
    eff: "93.52",
    cells: [
      [0, 2.5, 9.5, 7],
      [10, 0, 9.5, 7],
      [19.5, 0, 9.5, 7],
      [29, 0, 9.5, 7],
      [38.5, 0, 9.5, 7],
      [0, 9.5, 9.5, 7],
      [10, 7, 9.5, 7],
      [19.5, 7, 9.5, 7],
      [29, 7, 9.5, 7],
      [38.5, 7, 9.5, 7],
      [0, 16.5, 9.5, 7],
      [10, 14, 9.5, 7],
      [19.5, 14, 9.5, 7],
      [29, 14, 9.5, 7],
      [38.5, 14, 9.5, 7],
      [11.25, 21, 7, 9.5],
      [18.25, 21, 7, 9.5],
      [25.25, 21, 7, 9.5],
      [32.25, 21, 7, 9.5],
      [39.25, 21, 7, 9.5],
      [11.25, 30.5, 7, 9.5],
      [18.25, 30.5, 7, 9.5],
      [25.25, 30.5, 7, 9.5],
      [32.25, 30.5, 7, 9.5],
      [39.25, 30.5, 7, 9.5],
      [0, 23.5, 9.5, 7],
      [0, 30.5, 9.5, 7],
    ],
  },
  {
    name: "Split 11/16 (0°/90°) · 0° side",
    ti: 27,
    eff: "93.52",
    cells: [
      [0, 0, 9.5, 7],
      [10, 0, 9.5, 7],
      [19.5, 0, 9.5, 7],
      [29, 0, 9.5, 7],
      [38.5, 0, 9.5, 7],
      [0, 7, 9.5, 7],
      [10, 7, 9.5, 7],
      [19.5, 7, 9.5, 7],
      [29, 7, 9.5, 7],
      [38.5, 7, 9.5, 7],
      [0, 14, 9.5, 7],
      [10, 14, 9.5, 7],
      [19.5, 14, 9.5, 7],
      [29, 14, 9.5, 7],
      [38.5, 14, 9.5, 7],
      [10, 21, 7, 9.5],
      [17, 21, 7, 9.5],
      [24, 21, 7, 9.5],
      [31, 21, 7, 9.5],
      [38, 21, 7, 9.5],
      [10, 30.5, 7, 9.5],
      [17, 30.5, 7, 9.5],
      [24, 30.5, 7, 9.5],
      [31, 30.5, 7, 9.5],
      [38, 30.5, 7, 9.5],
      [2.5, 30.5, 7, 9.5],
      [0, 22.25, 9.5, 7],
    ],
  },
];

// Pattern #1 is the one picked and shown in 2D / 3D and in the report.
export const BEST = PATTERNS[0];

// Interlocked stack: layers 1, 3, 5... use BEST.cells (layer A); layers
// 2, 4, 6... use LAYER_B, the same layer mirrored end to end, so the block
// seams cross from one layer to the next. (Turning this pattern 180 deg, as
// the app's Interlock toggle does, gives back the identical layer, so in the
// builder this mirrored layer is made in the layer editor.)
export const LAYER_A = BEST.cells;
export const LAYER_B = BEST.cells.map(([x, y, w, l]) => [
  Math.round((SAMPLE.palL - x - w) * 1e4) / 1e4,
  y,
  w,
  l,
]);
export const TI = BEST.ti; // 28
export const HI = SAMPLE.layers; // 9
export const TOTAL = TI * HI; // 252
