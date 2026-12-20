// lib/simulation/scenarios/pallet-switch.js
// Scenario 9: Pallet Switch. Whitewood, pooled or plastic?
// Lessons: a pallet has to carry the load where it will really sit (in a
// rack, not just on the floor); compare pallets on cost per trip, not
// purchase price; and fold failure risk into the cost before you choose.
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, moneyField, money,
  bestPatternOn, checkAll, layersUnder, yesNo, yn,
} from "@/lib/simulation/common";

const TYPES = [
  { key: "ww", name: "Whitewood stringer pallet (bought, one-way)", short: "Whitewood" },
  { key: "pool", name: "Pooled block pallet (rented per trip)", short: "Pooled" },
  { key: "plastic", name: "Rackable plastic pallet (owned, returned)", short: "Plastic" },
];
const FAIL = { pool: 0.004, plastic: 0.002 }; // failure rates per trip (whitewood varies)

export function solve(p, quick = false) {
  const box = { L: p.cL, W: p.cW, H: p.cH, wt: p.cWt };
  const bp = bestPatternOn(box, PAL.L, PAL.W, 0, quick, true);
  const ti = bp.ti;
  const layers = layersUnder(p.maxH, PAL.H, box.H);
  const product = ti * layers * box.wt;
  const rate = { ww: p.wwFail, ...FAIL };
  const rows = TYPES.map((t) => {
    const rating = p.rack[t.key];
    const cost =
      t.key === "ww" ? p.wwPrice + p.wwDisposal
        : t.key === "pool" ? p.poolRent + p.poolFee
          : p.plPrice / p.plLife + p.plReturn + p.plLoss * p.plPrice;
    const risk = cost + rate[t.key] * p.failCost;
    return { ...t, rating, ok: product <= rating, cost, rate: rate[t.key], risk };
  });
  const passing = rows.filter((r) => r.ok);
  const best = passing.length ? passing.reduce((m, r) => (r.risk < m.risk ? r : m), passing[0]) : null;
  const annual = best ? best.risk * p.trips : 0;
  const annualRounded = best ? Math.round(best.risk * 100) / 100 * p.trips : 0;
  return { box, ti, agree: bp.agree, layers, product, rows, passing, best, annual, annualRounded, ratio: (p.maxH - PAL.H) / box.H };
}

function goodSet(s) {
  if (!s.agree || !s.ti || s.layers < 3 || onEdge(s.ratio)) return false;
  if (!s.best || s.passing.length < 2) return false;
  if (s.rows.some((r) => Math.abs(s.product - r.rating) < 0.04 * r.rating)) return false;
  const others = s.passing.filter((r) => r.key !== s.best.key);
  if (others.some((r) => r.risk - s.best.risk < 0.15)) return false;
  // Cost and risk-adjusted cost differ by more than rounding, row by row.
  if (s.rows.some((r) => r.risk - r.cost < 0.05)) return false;
  return true;
}

export function generate(rng) {
  const wantWwFail = rng.next() < 0.45;
  for (let i = 0; i < 1200; i++) {
    const p = {
      cL: rng.pick(12, 17, 0.25),
      cW: rng.pick(8, 12, 0.25),
      cH: rng.pick(6, 10, 0.25),
      cWt: rng.pick(20, 35, 0.5),
      maxH: rng.pick(48, 60, 1),
      rack: { ww: rng.pick(1000, 2000, 100), pool: rng.pick(2400, 2800, 100), plastic: rng.pick(1200, 2600, 100) },
      wwPrice: rng.pick(8, 18, 0.5),
      wwDisposal: rng.pick(1.5, 4, 0.5),
      poolRent: rng.pick(4.5, 8, 0.25),
      poolFee: rng.pick(1, 3, 0.25),
      plPrice: rng.pick(70, 140, 5),
      plLife: rng.pick(25, 60, 5),
      plReturn: rng.pick(2, 5, 0.25),
      plLoss: rng.pick(0.02, 0.08, 0.01),
      wwFail: rng.pick(0.005, 0.025, 0.005),
      failCost: rng.pick(200, 1200, 100),
      trips: rng.pick(8000, 30000, 1000),
    };
    if (p.cW > p.cL) continue;
    const r = (p.maxH - PAL.H) / p.cH;
    if (onEdge(r) || Math.floor(r) < 3) continue;
    const q = solve(p, true);
    if (!goodSet(q)) continue;
    if (q.rows[0].ok === wantWwFail && i < 800) continue;
    if (goodSet(solve(p))) return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "pallet-switch",
  number: 9,
  title: "Pallet Switch",
  level: "Advanced",
  minutes: 40,
  summary: "The DC is installing racks. Will our pallets hold up? Compare whitewood, pooled and plastic pallets on rack strength, cost per trip and failure risk.",
};

export function specSheet(p) {
  return [
    ["Case", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in, ${fmt(p.cWt)} lb (canned soup)`],
    ["Load", `48 × 40 footprint, max ${p.maxH} in tall incl. pallet, no overhang`],
    ["Whitewood", `${money(p.wwPrice)} each, used once. DC charges ${money(p.wwDisposal)} to dispose of it. Rack rating ${lb(p.rack.ww)} lb. Fails on ${fmt(p.wwFail * 100, 1)}% of trips.`],
    ["Pooled block", `Rent ${money(p.poolRent)} per trip + ${money(p.poolFee)} issue/transfer fee. Rack rating ${lb(p.rack.pool)} lb. Fails on ${fmt(FAIL.pool * 100, 1)}% of trips.`],
    ["Plastic", `${money(p.plPrice, 0)} each, lasts ${p.plLife} trips. Return freight ${money(p.plReturn)} per trip; ${Math.round(p.plLoss * 100)}% lost per trip (replaced at full price). Rack rating ${lb(p.rack.plastic)} lb. Fails on ${fmt(FAIL.plastic * 100, 1)}% of trips.`],
    ["A pallet failure", `About ${money(p.failCost, 0)} (damaged product, cleanup, labor)`],
    ["Volume", `${lb(p.trips)} pallets a year`],
    ["Rack ratings", "Product weight only, edge-racked (supported on two sides, nothing under the middle)"],
  ];
}

/** The spec sheet's case (cL × cW × cH) is the case in the builder. */
export const caseInParams = true;

export function builderSetup() {
  return { pallet: "full", trailer: "53dry" };
}

export function opening() {
  return "Our soup customer's DC is putting in selective racks. Until now our pallets sat on the floor; soon they'll sit in the air, held only at the edges. We've always bought cheap whitewood pallets. Purchasing has quotes for pooled and plastic pallets too. Work out which pallets can hold our load in a rack, what each really costs per trip, and which one we should use.";
}

export function closing() {
  return "You checked the pallets where they'll really be used, compared them per trip, and priced the risk of failure. The cheapest pallet to buy is rarely the cheapest pallet to use.";
}

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "load",
    title: "What the pallet carries",
    learn: () => [
      "Start with the load. **Product weight** = cases per layer × layers × case weight (the pallet's own weight isn't part of it).",
      "Rack ratings are given for product weight only, so this is the number to compare.",
    ],
    visual: "stack-elevation",
    highlight: ["#tBd", "#maxHI"],
    story: (p) => `Enter the case: **${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in**, **${fmt(p.cWt)} lb**, on the Full (48×40) pallet. Max **${p.maxH} in** including the pallet. No overhang.`,
    task: () => "How many cases per layer and layers, and what does the product on one pallet weigh?",
    inputs: () => [
      { key: "ti", label: "Cases per layer", type: "number", step: 1 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "product", label: "Product weight per pallet", type: "number", unit: "lb", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "ti", val: s.ti, hint: "Edge Offset blank; read the top row of the patterns table." },
        { key: "layers", val: s.layers, hint: `(Max height − ${fmt(PAL.H)} in pallet) ÷ case height, rounded down.` },
        { key: "product", val: s.product, tolPct: RULES.tolWeightPct, hint: "Cases per layer × layers × case weight. Don't add the pallet." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        ti: numField(s.ti, String(s.ti)),
        layers: numField(s.layers, String(s.layers)),
        product: pctField(s.product, `${lb(s.product)} lb`),
      },
      work: [
        `Top pattern, no overhang: **${s.ti} cases per layer**`,
        `Layers: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.ratio)} → **${s.layers}**`,
        `Product: ${s.ti} × ${s.layers} × ${fmt(p.cWt)} = **${lb(s.product)} lb**`,
      ],
    }),
    why: "Canned food is dense: these pallets are heavy for their size. That's exactly when the pallet's strength matters.",
    reveal: (s) => `**${s.ti} × ${s.layers}**, **${lb(s.product)} lb** of product.`,
    known: (s) => ({ product: s.product }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "rack",
    title: "Risk: can it hold in a rack?",
    learn: () => [
      "On the floor, a pallet is supported everywhere. In a selective rack it's **edge-racked**: held on two beams with nothing underneath the middle, so it bends.",
      "A pallet's **rack rating** is far lower than its floor rating. Over the rating, it can sag, crack and drop product from height: a serious safety risk.",
      "The load must be **at or under** the rack rating.",
    ],
    visual: "pallet-types",
    highlight: [],
    story: (p, k) =>
      "**Rack ratings (product weight):**\n" + TYPES.map((t) => `**${t.short}:** ${lb(p.rack[t.key])} lb`).join("\n") + (k.product ? `\n**Your load:** ${lb(k.product)} lb.` : ""),
    task: () => "Which pallets can safely carry our load in the DC's racks?",
    inputs: () => TYPES.map((t) => yesNo(t.key, `${t.short}: OK in the rack?`)),
    grade(a, s) {
      return checkAll(a, s.rows.map((r) => ({ key: r.key, val: yn(r.ok), choice: true, hint: `${r.short}: compare its rack rating with the product weight on the pallet.` })));
    },
    solution: (s) => ({
      fields: Object.fromEntries(s.rows.map((r) => [r.key, choiceField(yn(r.ok), r.ok ? "Yes" : "No")])),
      work: s.rows.map((r) => `${r.short}: rated ${lb(r.rating)} lb vs ${lb(s.product)} lb → **${r.ok ? "OK" : "not safe in the rack"}**`).concat(
        s.rows[0].ok ? [] : ["Our current whitewood pallet **can't** be used once the racks go in. Doing nothing isn't an option."],
      ),
    }),
    why: "A pallet that's fine on the floor can fail in a rack. Ask where the pallet will spend its life before you choose it.",
    reveal: (s) => s.rows.map((r) => `${r.short}: **${r.ok ? "OK" : "no"}**`).join(", ") + ".",
    known: (s) => ({ ok: Object.fromEntries(s.rows.map((r) => [r.key, r.ok])) }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "cost",
    title: "Cost per trip",
    learn: () => [
      "Compare pallets on **cost per trip** (one load out to the customer), not on purchase price.",
      "**Whitewood:** price + disposal. **Pooled:** rent + issue/transfer fee. **Plastic:** price ÷ trips it lasts + return freight + loss rate × price (lost pallets are replaced).",
      "Give each cost to the cent.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p) =>
      `**Whitewood:** ${money(p.wwPrice)} + ${money(p.wwDisposal)} disposal. **Pooled:** ${money(p.poolRent)} rent + ${money(p.poolFee)} fee. **Plastic:** ${money(p.plPrice, 0)}, lasts ${p.plLife} trips, ${money(p.plReturn)} return freight, ${Math.round(p.plLoss * 100)}% lost per trip.`,
    task: () => "What does each pallet cost per trip?",
    inputs: () => TYPES.map((t) => ({ key: t.key, label: `${t.short}, cost per trip`, type: "number", unit: "$", step: 0.01 })),
    grade(a, s) {
      return checkAll(a, s.rows.map((r) => ({ key: r.key, val: r.cost, tol: 0.02, hint: r.key === "ww" ? "Price + disposal." : r.key === "pool" ? "Rent + fee." : "Price ÷ trips it lasts + return freight + loss rate × price." })));
    },
    solution: (s, p) => ({
      fields: Object.fromEntries(s.rows.map((r) => [r.key, moneyField(r.cost, money(r.cost), 0.02)])),
      work: [
        `Whitewood: ${money(p.wwPrice)} + ${money(p.wwDisposal)} = **${money(s.rows[0].cost)}**`,
        `Pooled: ${money(p.poolRent)} + ${money(p.poolFee)} = **${money(s.rows[1].cost)}**`,
        `Plastic: ${money(p.plPrice, 0)} ÷ ${p.plLife} + ${money(p.plReturn)} + ${Math.round(p.plLoss * 100)}% × ${money(p.plPrice, 0)} = ${money(p.plPrice / p.plLife)} + ${money(p.plReturn)} + ${money(p.plLoss * p.plPrice)} = **${money(s.rows[2].cost)}**`,
      ],
    }),
    why: "Plastic looks expensive until you spread it over its life; whitewood looks cheap until you add what happens to it after one trip.",
    reveal: (s) => s.rows.map((r) => `${r.short} **${money(r.cost)}**`).join(", ") + " per trip.",
    known: (s) => ({ cost: Object.fromEntries(s.rows.map((r) => [r.key, r.cost])) }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "risk",
    title: "Add the risk of failure",
    learn: () => [
      "Pallets fail: broken deck boards, cracked stringers, nails through the bottom case. Each failure costs product, cleanup and labor.",
      "**Risk-adjusted cost per trip** = cost per trip + failure rate × cost of a failure.",
      "This puts a price on reliability, so a sturdier pallet can win even if it costs more up front.",
    ],
    visual: "risk-matrix",
    highlight: [],
    story: (p, k) =>
      `**Failure rates per trip:** whitewood **${fmt(p.wwFail * 100, 1)}%**, pooled **${fmt(FAIL.pool * 100, 1)}%**, plastic **${fmt(FAIL.plastic * 100, 1)}%**. A failure costs about **${money(p.failCost, 0)}**.` +
      (k.cost ? `\n**Your cost per trip (Step 3):** ${TYPES.map((t) => `${t.short} ${money(k.cost[t.key])}`).join(", ")}.` : ""),
    task: () => "What's the risk-adjusted cost per trip for each pallet?",
    inputs: () => TYPES.map((t) => ({ key: t.key, label: `${t.short}, risk-adjusted`, type: "number", unit: "$", step: 0.01 })),
    grade(a, s) {
      return checkAll(a, s.rows.map((r) => ({ key: r.key, val: r.risk, tol: 0.03, hint: `${r.short}: cost per trip + failure rate × failure cost.` })));
    },
    solution: (s, p) => ({
      fields: Object.fromEntries(s.rows.map((r) => [r.key, moneyField(r.risk, money(r.risk), 0.03)])),
      work: s.rows.map((r) => `${r.short}: ${money(r.cost)} + ${fmt(r.rate * 100, 1)}% × ${money(p.failCost, 0)} = ${money(r.cost)} + ${money(r.rate * p.failCost)} = **${money(r.risk)}**`),
    }),
    why: "Risk has a cost even when it doesn't show up on an invoice. Put it in the comparison.",
    reveal: (s) => s.rows.map((r) => `${r.short} **${money(r.risk)}**`).join(", ") + ".",
    known: (s) => ({ risk: Object.fromEntries(s.rows.map((r) => [r.key, r.risk])) }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "decide",
    title: "Choose the pallet",
    learn: () => [
      "Only pallets that are **safe in the rack** are options. Among those, choose the lowest **risk-adjusted** cost per trip.",
      "**Annual cost** = risk-adjusted cost per trip × pallets a year. You can use your per-trip cost rounded to the cent.",
    ],
    visual: "pallet-types",
    highlight: [],
    story: (p, k) =>
      `We ship **${lb(p.trips)} pallets a year**.` +
      (k.ok ? `\n**Safe in the rack (Step 2):** ${TYPES.filter((t) => k.ok[t.key]).map((t) => t.short).join(", ")}.` : "") +
      (k.risk ? `\n**Risk-adjusted cost per trip (Step 4):** ${TYPES.map((t) => `${t.short} ${money(k.risk[t.key])}`).join(", ")}.` : ""),
    task: () => "Which pallet do we switch to, and what will it cost a year?",
    inputs: () => [
      { key: "pick", label: "Pallet", type: "radio", options: TYPES.map((t) => ({ value: t.key, label: t.name })) },
      { key: "annual", label: "Annual cost (risk-adjusted)", type: "number", unit: "$", step: 1 },
      { key: "why", label: "How would you explain it to purchasing? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["rack", "rating", "safe", "risk", "fail", "trip", "cost"]);
      const g = checkAll(a, [
        { key: "pick", val: s.best.key, choice: true, hint: (v) => (s.rows.find((r) => r.key === v && !r.ok) ? "That pallet isn't safe in the rack, whatever it costs." : "Among the pallets that are safe in the rack, which has the lowest risk-adjusted cost?") },
        { key: "annual", val: s.annual, tolPct: 1, alt: [s.annualRounded], hint: "Risk-adjusted cost per trip × pallets a year." },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: (s, p) => ({
      fields: {
        pick: choiceField(s.best.key, s.best.name),
        annual: pctField(s.annual, money(s.annual, 0), 1),
      },
      work: [
        `Safe in the rack: ${s.passing.map((r) => `${r.short} (${money(r.risk)})`).join(", ")}.`,
        `Lowest risk-adjusted cost: **${s.best.short}**.`,
        `Annual: ${money(s.best.risk)} × ${lb(p.trips)} = **${money(s.annual, 0)}**`,
        s.rows[0].ok && s.best.key !== "ww"
          ? `Whitewood would still hold in the rack, but at ${money(s.rows[0].risk)} a trip it costs about ${money((s.rows[0].risk - s.best.risk) * p.trips, 0)} more a year once failures are counted.`
          : !s.rows[0].ok
            ? "Whitewood is out on safety, so the switch isn't optional."
            : "Whitewood holds in the rack and is still the cheapest once risk is counted, so keep it.",
      ],
    }),
    why: "Safety first sets the options. Cost, with risk priced in, picks among them.",
    reveal: (s) => `**${s.best.short}**, about **${money(s.annual, 0)}** a year.`,
    known: () => ({}),
  },
];
