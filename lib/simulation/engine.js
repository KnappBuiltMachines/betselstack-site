// lib/simulation/engine.js
// Runs the real Betsel Stack pattern engine (protected/pallet-engine.js) on
// the server, so the simulation grades against exactly what students see in
// the builder. The engine is a browser script that expects a few globals;
// it is loaded once into a sandbox that provides them.
import fs from "fs";
import path from "path";
import vm from "vm";

let ctx = null;

function load() {
  if (ctx) return ctx;
  const src = fs.readFileSync(path.join(process.cwd(), "protected", "pallet-engine.js"), "utf8");
  const sandbox = {
    ST: { maxOverhang: "0", isMetric: false, tightMode: false },
    r2: (v) => Math.round(v * 100) / 100,
    KBM_SETTINGS: {},
    console: { log() {}, warn() {}, error() {} },
    Math,
  };
  vm.createContext(sandbox);
  vm.runInContext(
    `${src}\n;this.__bp = buildPatterns; this.__dist = _distributePattern;`,
    sandbox,
    { filename: "pallet-engine.js" }
  );
  ctx = sandbox;
  return ctx;
}

const cache = new Map();

/**
 * Every pattern the builder would list for this case on this pallet.
 * caseW <= caseL is not required. Returns
 *   [{ ti, name, uh: { spread: {w, l}, tight: {w, l} } }]
 * where uh.*.w / .l are underhang per side (positive = inset, negative =
 * overhang) on the pallet's short (W) and long (L) sides, in inches, for
 * the builder's SPREAD (default) and TIGHT layouts.
 */
export function palletPatterns({ caseL, caseW, palL, palW, overhang = 0 }) {
  const key = [caseL, caseW, palL, palW, overhang].join("|");
  if (cache.has(key)) return cache.get(key);

  const c = load();
  const r = (v) => Math.round(v * 1000) / 1000;
  const out = [];
  try {
    c.ST.maxOverhang = String(overhang);
    const pats = c.__bp(caseW, caseL, palW, palL) || [];
    for (const p of pats) {
      if (!p || !p.placements || !p.placements.length) continue;
      c.ST.tightMode = false;
      const s = c.__dist(p, palW, palL);
      c.ST.tightMode = true;
      const t = c.__dist(p, palW, palL);
      out.push({
        ti: p.placements.length,
        name: p.name,
        uh: {
          spread: { w: r(-s.ohW), l: r(-s.ohL) },
          tight: { w: r(-t.ohW), l: r(-t.ohL) },
        },
      });
    }
  } finally {
    c.ST.maxOverhang = "0";
    c.ST.tightMode = false;
  }
  if (cache.size > 200) cache.clear();
  cache.set(key, out);
  return out;
}
