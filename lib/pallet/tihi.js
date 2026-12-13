// lib/pallet/tihi.js
// Math for the free Cases per Pallet (Ti-Hi) Calculator at
// /tools/cases-per-pallet-calculator. All lengths in inches, weights in lbs.
//
// Layer options, all upright (case height stays vertical):
//   - 100% Column Stack (0°)  — every case lengthwise along the pallet length
//   - 100% Column Stack (90°) — every case turned 90°
//   - Two-block               — the pallet split into two blocks, one in each
//                               orientation (the classic way to fit an extra row)
// The full Betsel Stack program goes further (interlock, pinwheel, multi-block
// patterns, stability checks, 3D and reports); this free tool stays simple.

const EPS = 1e-6;
const fit = (span, size) => (size > 0 ? Math.floor((span + EPS) / size) : 0);

// Fill a rectangle (x0, y0, w × h) with a grid of a × b cases; return rects.
function grid(x0, y0, w, h, a, b) {
  const nx = fit(w, a);
  const ny = fit(h, b);
  const rects = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) rects.push([x0 + i * a, y0 + j * b, a, b]);
  }
  return rects;
}

// Best two-block layout on an area of AL (x) × AW (y) for case footprint l × w.
function bestTwoBlock(AL, AW, l, w) {
  let best = { count: 0, rects: [] };
  const consider = (rects) => {
    if (rects.length > best.count) best = { count: rects.length, rects };
  };
  // Split along the length (a vertical cut at x), each side one orientation.
  for (const [p, q] of [[l, w], [w, l]]) {
    for (let i = 1; i * p <= AL + EPS; i++) {
      const x = i * p;
      const left = grid(0, 0, x, AW, p, q);
      const right = grid(x, 0, AL - x, AW, q, p);
      if (left.length && right.length) consider([...left, ...right]);
    }
  }
  // Split along the width (a horizontal cut at y).
  for (const [p, q] of [[l, w], [w, l]]) {
    for (let j = 1; j * q <= AW + EPS; j++) {
      const y = j * q;
      const top = grid(0, 0, AL, y, p, q);
      const bottom = grid(0, y, AL, AW - y, q, p);
      if (top.length && bottom.length) consider([...top, ...bottom]);
    }
  }
  return best;
}

/**
 * @param {object} p
 *   caseL, caseW, caseH, caseWt   case outside dimensions (in) and weight (lbs)
 *   palL, palW                     pallet footprint (in)
 *   palH                           pallet height (in)
 *   overhang                       allowed overhang per side (in, may be 0)
 *   maxH                           max load height incl. pallet (in)
 *   maxWt                          optional max weight of cases on the pallet (lbs; 0 = none)
 *   palWt                          optional pallet weight (lbs) for gross weight
 * @returns {Array} options sorted best first, each with
 *   { key, name, ti, hi, total, rects, AL, AW, loadH, netWt, grossWt, areaPct, cubePct, limitedBy }
 */
export function calcCasesPerPallet(p) {
  const { caseL, caseW, caseH, caseWt = 0, palL, palW, palH = 0, overhang = 0, maxH, maxWt = 0, palWt = 0 } = p;
  if (!(caseL > 0 && caseW > 0 && caseH > 0 && palL > 0 && palW > 0 && maxH > 0)) return [];

  const oh = Math.max(0, overhang || 0);
  const AL = palL + 2 * oh;
  const AW = palW + 2 * oh;

  const layouts = [
    { key: "col0", name: "100% Column Stack (0°)", rects: grid(0, 0, AL, AW, caseL, caseW) },
    { key: "col90", name: "100% Column Stack (90°)", rects: grid(0, 0, AL, AW, caseW, caseL) },
  ];
  if (Math.abs(caseL - caseW) > EPS) {
    const tb = bestTwoBlock(AL, AW, caseL, caseW);
    const bestCol = Math.max(layouts[0].rects.length, layouts[1].rects.length);
    if (tb.count > bestCol) layouts.push({ key: "two", name: "Two-Block (mixed orientation)", rects: tb.rects });
  } else {
    layouts.pop(); // square case: 0° and 90° are the same layout
  }

  const stackRoom = maxH - palH;
  let hiByHeight = fit(stackRoom, caseH);

  const out = layouts
    .filter((x) => x.rects.length > 0)
    .map((x) => {
      const ti = x.rects.length;
      let hi = hiByHeight;
      let limitedBy = "height";
      if (maxWt > 0 && caseWt > 0) {
        const hiByWt = Math.floor((maxWt + EPS) / (ti * caseWt));
        if (hiByWt < hi) {
          hi = hiByWt;
          limitedBy = "weight";
        }
      }
      hi = Math.max(0, hi);
      const total = ti * hi;
      const usedL = Math.max(...x.rects.map((r) => r[0] + r[2])) - Math.min(...x.rects.map((r) => r[0]));
      const usedW = Math.max(...x.rects.map((r) => r[1] + r[3])) - Math.min(...x.rects.map((r) => r[1]));
      const caseArea = caseL * caseW;
      const netWt = total * caseWt;
      return {
        key: x.key,
        name: x.name,
        ti,
        hi,
        total,
        rects: x.rects,
        AL,
        AW,
        usedL,
        usedW,
        loadH: palH + hi * caseH,
        netWt,
        grossWt: netWt + (palWt > 0 ? palWt : 0),
        areaPct: (ti * caseArea) / (palL * palW) * 100,
        cubePct: stackRoom > 0 ? (total * caseArea * caseH) / (palL * palW * stackRoom) * 100 : 0,
        limitedBy,
      };
    });

  out.sort((a, b) => b.total - a.total || b.ti - a.ti || a.loadH - b.loadH);
  return out;
}

export const PALLET_PRESETS = [
  { id: "48x40", label: "48 × 40 in (GMA / North America)", L: 48, W: 40 },
  { id: "42x42", label: "42 × 42 in", L: 42, W: 42 },
  { id: "48x48", label: "48 × 48 in", L: 48, W: 48 },
  { id: "48x20", label: "48 × 20 in (half pallet)", L: 48, W: 20 },
  { id: "24x20", label: "24 × 20 in (quarter pallet)", L: 24, W: 20 },
  { id: "1200x800", label: "1200 × 800 mm (EUR / EPAL)", L: 1200 / 25.4, W: 800 / 25.4 },
  { id: "1200x1000", label: "1200 × 1000 mm (ISO)", L: 1200 / 25.4, W: 1000 / 25.4 },
  { id: "custom", label: "Custom size", L: null, W: null },
];
