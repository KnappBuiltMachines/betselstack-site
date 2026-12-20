// lib/simulation/scenarios/heavy-hitter.js
// Scenario 2: Heavy Hitter. Canned sparkling water in tray-and-shrink packs.
// Lessons: the cans carry the load, a pallet has its own weight rating, and
// when a truck weighs out, a taller pallet doesn't ship more product.
//
// Same shape as salsa-launch.js: generate(rng) -> params, solve(params) ->
// answer key (frozen per run, never sent to the browser), steps[].
import { generateCases } from "@/lib/case-size/calc";
import { RULES } from "@/lib/simulation/rules";
import {
  PAL, near, num, fmt, r2, lb, onEdge, hasWords, dimInputs, dimsMatch, bestPattern,
  numField, pctField, choiceField, designInputs, gradeDesign, runLab,
} from "@/lib/simulation/common";

// The builder shows B-flute as 0.13 in (1/8 rounded to two places) and
// calculates with that shown value, so the simulation does too.
const T_BFLUTE = 0.13;
const CLR = RULES.defaultClearanceIn;
const CAN12 = { dia: 2.6, h: 4.83 };   // standard 12 oz can
const CAN16 = { dia: 2.6, h: 6.2 };    // standard 16 oz can
const PACKS = {
  12: { a: 4, b: 3, label: "4 × 3" },
  18: { a: 6, b: 3, label: "6 × 3" },
  24: { a: 6, b: 4, label: "6 × 4" },
};
const LIMIT_NAMES = { height: "DC height limit", dc: "DC weight limit", rating: "Pallet's rated load" };

/** A tray pack of cans, from the same formulas as the Case Size Calculator. */
function packFor(count, can, canWt) {
  const arr = PACKS[count];
  const list = generateCases({
    pkgType: "cylinder", uL: can.dia, uW: can.dia, uH: can.h, count, maxLayers: 1,
    style: "TRAY", t: T_BFLUTE, clr: CLR, unitWtLbs: canWt,
  });
  const hit = list.find((c) => c.nz === 1 && ((c.a === arr.a && c.b === arr.b) || (c.a === arr.b && c.b === arr.a)));
  if (!hit) return null;
  return { L: Math.max(hit.odL, hit.odW), W: Math.min(hit.odL, hit.odW), H: hit.odH, wt: hit.caseWt, units: r2(count * canWt) };
}

/** Layers allowed by each of the three limits, and which one controls. */
function limitsFor(p, pack, ti) {
  const layerWt = ti * pack.wt;
  const by = {
    height: Math.floor((p.maxH - PAL.H + 1e-9) / pack.H),
    dc: Math.floor((p.maxWt - PAL.wt + 1e-9) / layerWt),
    rating: Math.floor((p.rating + 1e-9) / layerWt),
  };
  const layers = Math.min(by.height, by.dc, by.rating);
  const ctl = Object.keys(by).filter((k) => by[k] === layers);
  const gross = layers * layerWt + PAL.wt;
  const ratios = [(p.maxH - PAL.H) / pack.H, (p.maxWt - PAL.wt) / layerWt, p.rating / layerWt];
  return { by, layers, limit: ctl.length === 1 ? ctl[0] : null, gross, layerWt, total: layers * ti, edgy: ratios.some(onEdge) };
}

export function solve(p) {
  const pack = packFor(p.count, CAN12, p.canWt);
  if (!pack) return null;
  const bp = bestPattern(pack, p.oh);
  if (!bp.ti) return null;
  const ti = bp.ti;
  const lim = limitsFor(p, pack, ti);
  const byWt = Math.floor(p.payload / lim.gross);
  const pallets = Math.min(RULES.truckFloorPositions, byWt);
  const packsFull = pallets * lim.total;
  // Fill the floor: the most layers that let all 26 positions fit the payload.
  let l26 = 0;
  for (let L = lim.layers; L >= 1; L--) {
    if (RULES.truckFloorPositions * (L * lim.layerWt + PAL.wt) <= p.payload) { l26 = L; break; }
  }
  const packs26 = RULES.truckFloorPositions * l26 * ti;
  // Curveball: 16 oz cans
  const pack16 = packFor(p.count, CAN16, p.can16Wt);
  const lim16 = pack16 ? limitsFor(p, pack16, ti) : null;
  const pallets16 = lim16 ? Math.min(RULES.truckFloorPositions, Math.floor(p.payload / lim16.gross)) : 0;
  return { pack, ti, agree: bp.agree, lim, byWt, pallets, packsFull, l26, packs26, pack16, lim16, pallets16 };
}

function goodSet(s, p) {
  if (!s || !s.agree || !s.lim16) return false;
  const { lim, lim16 } = s;
  if (!lim.limit || lim.limit === "height") return false;          // a weight limit controls
  if (lim.by.height <= lim.layers) return false;                   // height isn't tied with it
  if (lim.edgy || lim16.edgy) return false;
  if (lim.layers < 4) return false;
  if (s.pallets >= RULES.truckFloorPositions) return false;        // truck weighs out
  if (!(s.l26 >= 3 && s.l26 < lim.layers)) return false;           // filling the floor means fewer layers
  // The lesson is "shorter pallets ship about the same": whole layers must
  // land within 3% of the full-height truck.
  if (Math.abs(s.packs26 - s.packsFull) > 0.03 * s.packsFull) return false;
  if (Math.floor(p.payload / Math.round(lim.gross)) !== s.byWt) return false;
  if (!lim16.limit) return false;                                   // no ties after the change
  const ratio = p.payload / lim.gross, ratio16 = p.payload / lim16.gross;
  if (onEdge(ratio) || onEdge(ratio16)) return false;
  return true;
}

export function generate(rng) {
  const wantRating = rng.next() < 0.5; // about half the runs: the pallet's rating controls
  let fallback = null;
  for (let i = 0; i < 600; i++) {
    const count = rng.oneOf([12, 18, 24]);
    const p = {
      count,
      canWt: rng.pick(0.8, 0.88, 0.01),
      can16Wt: rng.pick(1.08, 1.14, 0.01),
      oh: rng.oneOf([0, 0.25, 0.5]),
      maxH: rng.pick(52, 60, 1),
      maxWt: rng.pick(2000, 2600, 50),
      rating: rng.pick(2200, 2800, 100),
      payload: rng.pick(42000, 45000, 500),
    };
    const s = solve(p);
    if (!goodSet(s, p)) continue;
    if ((s.lim.limit === "rating") === wantRating) return p;
    fallback = fallback || p;
  }
  return fallback;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "heavy-hitter",
  number: 2,
  title: "Heavy Hitter",
  level: "Intermediate",
  minutes: 35,
  summary: "Canned sparkling water in tray-and-shrink packs. Find what carries the load, which weight limit wins, and why a taller pallet doesn't ship more.",
};

export function specSheet(p) {
  const arr = PACKS[p.count];
  return [
    ["Can", `12 oz, ${fmt(CAN12.dia)} in dia × ${fmt(CAN12.h)} in tall, ${fmt(p.canWt)} lb filled`],
    ["Pack", `${p.count} cans (${arr.label}) in a corrugated tray, shrink-wrapped`],
    ["Tray", "B-flute (1/8 in), calculator default clearance. Ignore the film's thickness."],
    ["Pallet", `${PAL.L} × ${PAL.W} in, ${fmt(PAL.H)} in tall, ${PAL.wt} lb`],
    ["Pallet rated load", `${lb(p.rating)} lb of product (not counting the pallet itself)`],
    ["DC max load height", `${p.maxH} in, including the pallet`],
    ["DC max load weight", `${lb(p.maxWt)} lb, including the pallet`],
    ["Overhang allowed", p.oh > 0 ? `Up to ${fmt(p.oh)} in per side` : "None"],
    ["Truck", `53 ft dry van, ${RULES.truckFloorPositions} floor positions, single stack`],
    ["Truck payload limit", `${lb(p.payload)} lb`],
  ];
}

export function builderSetup(p) {
  return { pallet: "full", trailer: "53dry", payloadLb: p.payload };
}

export function opening() {
  return "Big account. A sparkling water brand wants us packing their cans in tray-and-shrink packs for a regional grocery chain. These loads are heavy, and heavy loads find every weak spot. Size the pack, build the pallet, and plan the truck. And check the pallet spec sheet: our pallets have a weight rating.";
}

export function closing() {
  return "You found the limit most people miss: the pallet's own rating. And you saw that once a truck weighs out, a taller pallet buys nothing. On heavy loads, your job is managing weight: where it goes, what carries it, and what keeps it from moving.";
}

const limitOptions = [
  { value: "height", label: "DC height limit" },
  { value: "dc", label: "DC weight limit" },
  { value: "rating", label: "Pallet's rated load" },
];

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "pack",
    title: "Pack size",
    learn: () => [
      "A **tray-and-shrink pack** is a short corrugated tray holding the cans, wrapped in shrink film. It's cheap, light, and shows the product on the shelf.",
      "In the **Case Size Calculator**: choose **Cylinder**, enter the can, pick **Tray** and **B-flute**, and keep the default clearance.",
      "The calculator's **CASE WT** includes the cans and the tray board.",
    ],
    visual: "can-pack",
    highlight: ["#csBtn"],
    story: (p) => `The pack is **${p.count} cans** in a **${PACKS[p.count].label}** tray. The cans are 12 oz: **${fmt(CAN12.dia)} in** across, **${fmt(CAN12.h)} in** tall, **${fmt(p.canWt)} lb** each filled.`,
    task: (p) => `Use the Case Size Calculator (Cylinder, Tray, B-flute, default clearance, ${p.count} cans) and pick the **${PACKS[p.count].label}** row. Enter the pack's outside dimensions and weight.`,
    inputs: () => [...dimInputs, { key: "wt", label: "Pack weight (the calculator's CASE WT)", type: "number", unit: "lb", step: 0.01 }],
    grade(a, s, p) {
      if (!dimsMatch(a, s.pack))
        return { correct: false, hints: [`Check the settings: Cylinder, Tray (not RSC), B-flute, default clearance, ${p.count} cans. Use the ${PACKS[p.count].label} row's OD.`, "A tray's height is the can height plus clearance plus one board thickness."] };
      if (!near(num(a.wt), s.pack.wt, (s.pack.wt * RULES.tolWeightPct) / 100))
        return { correct: false, hints: ["Right size. Now the weight: the CASE WT for that row (cans plus tray)."] };
      return { correct: true };
    },
    solution: (s, p) => {
      const k = s.pack, arr = PACKS[p.count];
      return {
        fields: {
          L: numField(k.L, `${fmt(k.L)} in`, RULES.tolCaseDimIn),
          W: numField(k.W, `${fmt(k.W)} in`, RULES.tolCaseDimIn),
          H: numField(k.H, `${fmt(k.H)} in`, RULES.tolCaseDimIn),
          wt: pctField(k.wt, `${fmt(k.wt)} lb`),
        },
        work: [
          `Length: ${arr.a} cans × ${fmt(CAN12.dia)} in = ${fmt(arr.a * CAN12.dia)} in, + ${fmt(CLR, 3)} in clearance + 2 × ${fmt(T_BFLUTE)} in board = **${fmt(k.L)} in**`,
          `Width: ${arr.b} cans × ${fmt(CAN12.dia)} in = ${fmt(arr.b * CAN12.dia)} in, + ${fmt(CLR, 3)} + 2 × ${fmt(T_BFLUTE)} = **${fmt(k.W)} in**`,
          `Height: can ${fmt(CAN12.h)} in + ${fmt(CLR, 3)} in + 1 × ${fmt(T_BFLUTE)} in (a tray has a bottom but no top flaps) = **${fmt(k.H)} in**`,
          `Weight: ${p.count} cans × ${fmt(p.canWt)} lb = ${fmt(k.units)} lb, + about ${fmt(k.wt - k.units)} lb of tray = **${fmt(k.wt)} lb**`,
        ],
      };
    },
    why: "Tray packs use far less board than a full case. That works because the cans themselves are strong, which is the next question.",
    reveal: (s) => `**${fmt(s.pack.L)} × ${fmt(s.pack.W)} × ${fmt(s.pack.H)} in**, **${fmt(s.pack.wt)} lb**.`,
    known: (s) => ({ caseBox: s.pack }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "carrier",
    title: "What carries the load?",
    learn: () => [
      "In a corrugated case stack, the **box walls and corners** carry the weight from above.",
      "A tray is only as tall as its short walls. In a tray-and-shrink pack, something else has to carry the stack.",
      "Filled, sealed beverage cans are **pressurized** and very strong straight up and down, as long as each can sits on the can below.",
    ],
    visual: "can-pack",
    highlight: [],
    story: () => "Before we build the pallet: in a column stack of these packs, the bottom layer carries every layer above it. What actually carries that weight?",
    task: () => "Pick what carries most of the weight from the layers above.",
    inputs: () => [
      { key: "carrier", label: "What carries the load?", type: "radio", options: [{ value: "cans", label: "The cans" }, { value: "trays", label: "The corrugated trays" }, { value: "film", label: "The shrink film" }] },
      { key: "why", label: "Why? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a) {
      const kw = hasWords(a.why, ["pressur", "can", "rim", "aluminum", "straight", "column"]);
      if (a.carrier === "cans") return { correct: true, keywordHit: kw };
      return {
        correct: false,
        keywordHit: kw,
        hints: [a.carrier === "trays" ? "The tray walls are only a couple of inches tall. What's standing up the full height of each layer?" : "Shrink film holds the pack together, but it stretches. What's standing up under the load?"],
      };
    },
    solution: () => ({
      fields: { carrier: choiceField("cans", "The cans") },
      work: [
        "**The cans.** Filled, sealed cans are pressurized, which makes them strong in compression when they stand straight on the can below.",
        "The tray is too short to carry the stack, and the film only holds the pack together.",
        "That's why **can-on-can alignment** matters more than box strength on beverage pallets.",
      ],
    }),
    why: "Because the cans carry the load, anything that knocks them out of line (like interlocking the layers) weakens the whole stack.",
    reveal: () => "**The cans.** Pressurized cans standing straight on each other carry the stack.",
    known: () => ({}),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "pattern",
    title: "Best pattern",
    learn: (p) => [
      "The **patterns table** lists every layout the engine finds, best first. **TI** is packs per layer.",
      `**Edge Offset** sets how far packs may go past the pallet edge. This DC allows **${p.oh > 0 ? `${fmt(p.oh)} in` : "none (leave it blank)"}**.`,
      "A little overhang can fit an extra pack per layer, but overhanging packs get crushed by wrap and damaged in handling.",
    ],
    visual: "pallet-footprint",
    highlight: ["#maxOHI", "#tBd"],
    story: (p, k) =>
      `Enter your pack in the builder${k.caseBox ? ` (**${fmt(k.caseBox.L)} × ${fmt(k.caseBox.W)} × ${fmt(k.caseBox.H)} in**, **${fmt(k.caseBox.wt)} lb**)` : ""} on the **Full (${PAL.L}×${PAL.W})** pallet.\n` +
      `**This DC's overhang rule:** ${p.oh > 0 ? `up to **${fmt(p.oh)} in** per side. Set **Edge Offset** to ${fmt(p.oh)}.` : "**none**. Leave Edge Offset blank."}`,
    task: () => "Find the pattern with the most packs per layer. How many packs per layer?",
    inputs: () => [{ key: "ti", label: "Packs per layer", type: "number", step: 1 }],
    grade(a, s, p) {
      const ti = num(a.ti);
      if (ti === s.ti) return { correct: true };
      if (ti > s.ti) return { correct: false, hints: [p.oh > 0 ? `That's more than fits with ${fmt(p.oh)} in of overhang. Check Edge Offset is ${fmt(p.oh)}.` : "That's more than fits with no overhang. Check Edge Offset is blank."] };
      return { correct: false, hints: [p.oh > 0 ? `You're ${s.ti - ti} short. Is Edge Offset set to ${fmt(p.oh)}? The allowed overhang can fit more.` : `You're ${s.ti - ti} short. Try rotating some packs 90°.`, "Sort the patterns table by TI and check the top row."] };
    },
    solution: (s, p) => ({
      fields: { ti: numField(s.ti, String(s.ti)) },
      work: [
        `With the ${fmt(s.pack.L)} × ${fmt(s.pack.W)} in pack on the ${PAL.L} × ${PAL.W} pallet and ${p.oh > 0 ? `${fmt(p.oh)} in of overhang allowed (Edge Offset ${fmt(p.oh)})` : "no overhang"}, the top pattern holds **${s.ti} packs per layer**.`,
      ],
    }),
    why: "Use what the customer allows, and no more. Overhang the DC permits is free space; overhang it doesn't is a rejected load.",
    reveal: (s) => `**${s.ti} packs per layer.**`,
    known: (s) => ({ ti: s.ti }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "limits",
    title: "Three limits",
    learn: () => [
      "This pallet has **three** limits: the DC's height limit, the DC's weight limit (both **include** the pallet), and the pallet's own **rated load** (product only, **not** counting the pallet).",
      "**Layers by height** = (max height − pallet height) ÷ pack height, rounded down.",
      "**Layers by DC weight** = (max weight − pallet weight) ÷ one layer's weight. **Layers by rating** = rated load ÷ one layer's weight. Both rounded down.",
      "The smallest one wins. The builder's **Max Pallet Weight** box (Load Constraints) can check the DC weight limit for you.",
    ],
    visual: "stack-elevation",
    highlight: ["#maxHI", "#palWtI"],
    story: (p, k) =>
      `**DC limits:** max **${p.maxH} in** tall and max **${lb(p.maxWt)} lb**, both including the ${fmt(PAL.H)} in, ${PAL.wt} lb pallet.\n` +
      `**Pallet spec sheet:** rated for **${lb(p.rating)} lb** of product, not counting the pallet itself.\n` +
      (k.ti && k.caseBox ? `**Your pallet:** ${k.ti} packs per layer, ${fmt(k.caseBox.H)} in tall, ${fmt(k.caseBox.wt)} lb each.` : ""),
    task: () => "Enter the layers each limit allows, the final layer count, which limit controls, and the gross pallet weight.",
    inputs: () => [
      { key: "byH", label: "Layers allowed by the DC height limit", type: "number", step: 1 },
      { key: "byD", label: "Layers allowed by the DC weight limit", type: "number", step: 1 },
      { key: "byR", label: "Layers allowed by the pallet's rated load", type: "number", step: 1 },
      { key: "layers", label: "Final layers", type: "number", step: 1 },
      { key: "limit", label: "Which limit controls?", type: "radio", options: limitOptions },
      { key: "gross", label: "Gross pallet weight (incl. pallet)", type: "number", unit: "lb", step: 1 },
    ],
    grade(a, s) {
      const L = s.lim;
      if (num(a.byH) !== L.by.height) return { correct: false, hints: [`Height: take off the pallet's ${fmt(PAL.H)} in, divide by the pack height, round down.`] };
      if (num(a.byD) !== L.by.dc) return { correct: false, hints: [`DC weight: take off the pallet's ${PAL.wt} lb first, then divide by one layer's weight (packs per layer × pack weight).`] };
      if (num(a.byR) !== L.by.rating) return { correct: false, hints: ["Rating: the pallet's rating is for product only, so don't take off the pallet's weight. Divide by one layer's weight."] };
      if (num(a.layers) !== L.layers) return { correct: false, hints: ["The final count can't break any of the three limits."] };
      if (a.limit !== L.limit) return { correct: false, hints: ["Which limit gave you the fewest layers?"] };
      if (!near(num(a.gross), L.gross, (L.gross * RULES.tolWeightPct) / 100)) return { correct: false, hints: [`Final layers × packs per layer × pack weight, plus the ${PAL.wt} lb pallet.`] };
      return { correct: true };
    },
    solution: (s, p) => {
      const L = s.lim;
      return {
        fields: {
          byH: numField(L.by.height, String(L.by.height)),
          byD: numField(L.by.dc, String(L.by.dc)),
          byR: numField(L.by.rating, String(L.by.rating)),
          layers: numField(L.layers, String(L.layers)),
          limit: choiceField(L.limit, LIMIT_NAMES[L.limit]),
          gross: pctField(L.gross, `${lb(L.gross)} lb`),
        },
        work: [
          `One layer: ${s.ti} × ${fmt(s.pack.wt)} lb = **${fmt(L.layerWt)} lb**`,
          `Height: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(s.pack.H)} = ${fmt((p.maxH - PAL.H) / s.pack.H)} → **${L.by.height} layers**`,
          `DC weight: (${lb(p.maxWt)} − ${PAL.wt}) ÷ ${fmt(L.layerWt)} = ${fmt((p.maxWt - PAL.wt) / L.layerWt)} → **${L.by.dc} layers**`,
          `Pallet rating: ${lb(p.rating)} ÷ ${fmt(L.layerWt)} = ${fmt(p.rating / L.layerWt)} → **${L.by.rating} layers** (product only, so no pallet to take off)`,
          `Final: the smallest, **${L.layers} layers**. **${LIMIT_NAMES[L.limit]}** controls.`,
          `Gross: ${L.total} packs × ${fmt(s.pack.wt)} lb + ${PAL.wt} lb = **${lb(L.gross)} lb**`,
        ],
      };
    },
    why: "The tightest limit wins. A pallet loaded past its rating can fail in a rack or on a forklift: a safety problem, not just a damage claim.",
    reveal: (s) => `**${s.lim.layers} layers**, ${s.lim.total} packs, about **${lb(s.lim.gross)} lb**. ${LIMIT_NAMES[s.lim.limit]} controls.`,
    known: (s) => ({ layers: s.lim.layers, total: s.lim.total, gross: Math.round(s.lim.gross) }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "stability",
    title: "Stability: design and test",
    learn: () => [
      "**There's no single right answer here.** Propose a design and our lab runs an **ISTA 3E** sequence: compression, vibration and impact.",
      "**Column stack** keeps every can on the can below. **Interlock** turns alternate layers so packs cross the seams below, which ties layers together but puts cans off the rims below them.",
      "**Shrink film slides on shrink film.** Heavy layers of film-wrapped packs need something between them so they don't slide when the truck brakes.",
      "**Tie sheets** go between layers. **Stretch wrap or strapping** makes the load one unit; strapping needs corner boards under it.",
    ],
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn", "#v3d"],
    submitLabel: "Send to the lab",
    story: (p, k) =>
      "Tray-and-shrink packs have smooth film on top and bottom, and these loads are heavy. Propose how you'd build and stabilize the pallet. I'll send it to the lab for an ISTA 3E test." +
      (k.layers ? `\n**Your pallet:** ${k.layers} layers, about **${lb(k.gross)} lb**.` : ""),
    task: () => "Choose the stacking and the supplies. The lab test decides if it works.",
    inputs: () => designInputs(),
    grade(a) {
      return gradeDesign(a, labCfg());
    },
    solution: () => ({
      fields: {},
      work: [
        "**Compression:** the cans carry the load, so they must sit can-on-can. Column stack passes; interlock puts cans off the rims below and they dent.",
        "**Vibration:** film slides on film, so these heavy layers need a **tie sheet between every layer**.",
        "**Unitizing:** stretch wrap, or strapping with corner boards under it.",
        "A design that passes: column stack, a tie sheet between every layer, and stretch wrap. A top cap is a good extra.",
      ],
    }),
    why: "On beverage loads, the product does the structural work. The packaging's job is to keep every can lined up and every layer from sliding.",
    reveal: () => "**Column stack**, a **tie sheet between every layer**, and **stretch wrap**. A top cap is a good extra.",
    known: () => ({}),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "truck",
    title: "Truck at full height",
    learn: () => [
      "A trailer runs out of either **floor space** (cubes out) or **payload** (weighs out).",
      "**Pallets by weight** = payload limit ÷ gross pallet weight, rounded down.",
      "The builder's **TRUCK** view checks it: enter the **max payload** and use **Fill to payload**. It also shows the packs on the load.",
    ],
    visual: "truck",
    highlight: ["#vtrk", "#trkPayload"],
    story: (p, k) =>
      `The trailer has **${RULES.truckFloorPositions} floor positions**, single stack, and a **${lb(p.payload)} lb** payload limit.` +
      (k.gross ? `\n**Your pallet:** ${k.layers} layers, ${k.total} packs, **${lb(k.gross)} lb** gross.` : ""),
    task: () => "Using your full-height pallet, how many pallets fit on the truck, how many packs ship, and how many floor positions stay empty?",
    inputs: () => [
      { key: "pallets", label: "Pallets per truck", type: "number", step: 1 },
      { key: "packs", label: "Packs per truck", type: "number", step: 1 },
      { key: "empty", label: "Empty floor positions", type: "number", step: 1 },
    ],
    grade(a, s) {
      if (num(a.pallets) === RULES.truckFloorPositions) return { correct: false, hints: [`Multiply your gross pallet weight by ${RULES.truckFloorPositions} and compare it with the payload limit.`] };
      if (num(a.pallets) !== s.pallets) return { correct: false, hints: ["Payload limit ÷ gross pallet weight, rounded down."] };
      if (num(a.packs) !== s.packsFull) return { correct: false, hints: ["Pallets × packs per pallet."] };
      if (num(a.empty) !== RULES.truckFloorPositions - s.pallets) return { correct: false, hints: [`${RULES.truckFloorPositions} positions minus the pallets you load.`] };
      return { correct: true };
    },
    solution: (s, p) => ({
      fields: {
        pallets: numField(s.pallets, String(s.pallets)),
        packs: numField(s.packsFull, lb(s.packsFull)),
        empty: numField(RULES.truckFloorPositions - s.pallets, String(RULES.truckFloorPositions - s.pallets)),
      },
      work: [
        `${lb(p.payload)} ÷ ${lb(s.lim.gross)} = ${fmt(p.payload / s.lim.gross)} → **${s.pallets} pallets** (fewer than ${RULES.truckFloorPositions}: the truck weighs out)`,
        `Packs: ${s.pallets} × ${s.lim.total} = **${lb(s.packsFull)}**`,
        `Empty positions: ${RULES.truckFloorPositions} − ${s.pallets} = **${RULES.truckFloorPositions - s.pallets}**`,
      ],
    }),
    why: "Empty floor space with a full payload is normal for beverages. The question is what to do with it, which is next.",
    reveal: (s) => `**${s.pallets} pallets**, ${lb(s.packsFull)} packs, ${RULES.truckFloorPositions - s.pallets} positions empty.`,
    known: (s) => ({ pallets: s.pallets, packsFull: s.packsFull }),
  },

  // 7 ────────────────────────────────────────────────────────────────
  {
    id: "fill",
    title: "Fill the floor",
    learn: () => [
      "Carriers like weight spread over the whole trailer floor for safe axle loading, rather than heavy pallets in some spots and empty floor in others.",
      `For all ${RULES.truckFloorPositions} positions to fit the payload, each pallet can weigh at most **payload ÷ ${RULES.truckFloorPositions}**, pallet included.`,
      "Remember that each pallet's 50 lb of wood counts against the payload too.",
    ],
    visual: "truck",
    highlight: ["#vtrk", "#trkPayload"],
    story: (p, k) =>
      `The carrier wants the weight spread over **all ${RULES.truckFloorPositions} floor positions**. Payload limit: **${lb(p.payload)} lb**.` +
      (k.ti && k.caseBox ? `\n**Your pallet:** ${k.ti} packs per layer, ${fmt(k.caseBox.wt)} lb per pack, ${PAL.wt} lb pallet.` : ""),
    task: () => `What's the most layers per pallet that lets all ${RULES.truckFloorPositions} pallets fit under the payload limit? How many packs ship per truck then?`,
    inputs: () => [
      { key: "layers", label: `Layers per pallet (all ${RULES.truckFloorPositions} positions)`, type: "number", step: 1 },
      { key: "packs", label: "Packs per truck", type: "number", step: 1 },
    ],
    grade(a, s) {
      if (num(a.layers) !== s.l26) return { correct: false, hints: [`Divide the payload by ${RULES.truckFloorPositions} to get the most one pallet can weigh. Take off the ${PAL.wt} lb pallet, then divide by one layer's weight and round down.`] };
      if (num(a.packs) !== s.packs26) return { correct: false, hints: [`${RULES.truckFloorPositions} pallets × layers × packs per layer.`] };
      return { correct: true };
    },
    solution: (s, p) => {
      const per = p.payload / RULES.truckFloorPositions;
      return {
        fields: { layers: numField(s.l26, String(s.l26)), packs: numField(s.packs26, lb(s.packs26)) },
        work: [
          `Most one pallet can weigh: ${lb(p.payload)} ÷ ${RULES.truckFloorPositions} = **${fmt(per)} lb**`,
          `Product per pallet: ${fmt(per)} − ${PAL.wt} = ${fmt(per - PAL.wt)} lb ÷ ${fmt(s.lim.layerWt)} lb per layer = ${fmt((per - PAL.wt) / s.lim.layerWt)} → **${s.l26} layers**`,
          `Packs: ${RULES.truckFloorPositions} × ${s.l26} × ${s.ti} = **${lb(s.packs26)}**, compared with ${lb(s.packsFull)} at full height (${s.packs26 === s.packsFull ? "the same" : `${lb(Math.abs(s.packs26 - s.packsFull))} ${s.packs26 > s.packsFull ? "more" : "fewer"}, about ${fmt((Math.abs(s.packs26 - s.packsFull) / s.packsFull) * 100, 1)}%`}).`,
          "Weight was the limit either way, so the truck carries about the same product. Any small difference comes from rounding to whole layers and from the extra pallets' wood.",
        ],
      };
    },
    why: "When a truck weighs out, taller pallets don't ship more product. Shorter pallets spread the weight, are more stable, and are easier for the customer to handle.",
    reveal: (s) => `**${s.l26} layers**, ${lb(s.packs26)} packs per truck.`,
    known: () => ({}),
  },

  // 8 ────────────────────────────────────────────────────────────────
  {
    id: "curveball",
    title: "Curveball: 16 oz cans",
    learn: () => [
      "A new product size changes the pack's height and weight, which can change **which limit controls**.",
      "Re-run the Case Size Calculator with the new can, then check all three limits again with the same packs per layer.",
    ],
    visual: "can-change",
    highlight: ["#csBtn", "#palWtI"],
    story: (p, k) =>
      `The brand is adding **16 oz cans**: **${fmt(CAN16.dia)} in** across (same as before), **${fmt(CAN16.h)} in** tall, **${fmt(p.can16Wt)} lb** each. Same pack: ${p.count} cans, ${PACKS[p.count].label}, B-flute tray.\n` +
      `**Limits unchanged:** DC max **${p.maxH} in** and **${lb(p.maxWt)} lb** (both incl. pallet), pallet rated for **${lb(p.rating)} lb** of product, truck payload **${lb(p.payload)} lb**.` +
      (k.ti ? ` The footprint is the same, so it's still **${k.ti} packs per layer**.` : ""),
    task: () => "Enter the new pack height and weight, the final layers, which limit controls now, and pallets per truck (full height).",
    inputs: () => [
      { key: "H", label: "New pack height", type: "number", unit: "in", step: 0.01 },
      { key: "wt", label: "New pack weight", type: "number", unit: "lb", step: 0.01 },
      { key: "layers", label: "Final layers", type: "number", step: 1 },
      { key: "limit", label: "Which limit controls now?", type: "radio", options: limitOptions },
      { key: "pallets", label: "Pallets per truck", type: "number", step: 1 },
      { key: "why", label: "What changed? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s, p) {
      const kw = hasWords(a.why, ["height", "weight", "rating", "layer", "heavier", "taller"]);
      const L = s.lim16;
      if (!near(num(a.H), s.pack16.H, RULES.tolCaseDimIn)) return { correct: false, keywordHit: kw, hints: [`Re-run the calculator with the ${fmt(CAN16.h)} in can (Tray, B-flute, default clearance).`] };
      if (!near(num(a.wt), s.pack16.wt, (s.pack16.wt * RULES.tolWeightPct) / 100)) return { correct: false, keywordHit: kw, hints: [`Pack weight: ${p.count} cans × ${fmt(p.can16Wt)} lb plus the tray (the calculator's CASE WT).`] };
      if (num(a.layers) !== L.layers) return { correct: false, keywordHit: kw, hints: ["Check all three limits again with the new height and weight. The smallest wins."] };
      if (a.limit !== L.limit) return { correct: false, keywordHit: kw, hints: ["Which of the three gave the fewest layers now?"] };
      if (num(a.pallets) !== s.pallets16) return { correct: false, keywordHit: kw, hints: ["New gross pallet weight, then payload ÷ gross, rounded down (and no more than 26)."] };
      return { correct: true, keywordHit: kw };
    },
    solution: (s, p) => {
      const L = s.lim16, k = s.pack16;
      return {
        fields: {
          H: numField(k.H, `${fmt(k.H)} in`, RULES.tolCaseDimIn),
          wt: pctField(k.wt, `${fmt(k.wt)} lb`),
          layers: numField(L.layers, String(L.layers)),
          limit: choiceField(L.limit, LIMIT_NAMES[L.limit]),
          pallets: numField(s.pallets16, String(s.pallets16)),
        },
        work: [
          `Pack: ${fmt(CAN16.h)} + ${fmt(CLR, 3)} + ${fmt(T_BFLUTE)} = **${fmt(k.H)} in** tall; ${p.count} × ${fmt(p.can16Wt)} = ${fmt(k.units)} lb + tray = **${fmt(k.wt)} lb**`,
          `One layer: ${s.ti} × ${fmt(k.wt)} = ${fmt(L.layerWt)} lb`,
          `Height: (${p.maxH} − ${fmt(PAL.H)}) ÷ ${fmt(k.H)} → **${L.by.height}** · DC weight: (${lb(p.maxWt)} − ${PAL.wt}) ÷ ${fmt(L.layerWt)} → **${L.by.dc}** · Rating: ${lb(p.rating)} ÷ ${fmt(L.layerWt)} → **${L.by.rating}**`,
          `Final: **${L.layers} layers**; **${LIMIT_NAMES[L.limit]}** controls (${L.limit === s.lim.limit ? "same as with 12 oz cans" : `with 12 oz cans it was the ${LIMIT_NAMES[s.lim.limit]}`}).`,
          `Gross: ${L.total} × ${fmt(k.wt)} + ${PAL.wt} = ${lb(L.gross)} lb → ${lb(p.payload)} ÷ ${lb(L.gross)} = ${fmt(p.payload / L.gross)} → **${s.pallets16} pallets** per truck`,
        ],
      };
    },
    why: "Every new size needs its own pallet plan. Taller, heavier packs can flip which limit controls, so check all of them every time.",
    reveal: (s) => `Pack **${fmt(s.pack16.H)} in**, **${fmt(s.pack16.wt)} lb**. **${s.lim16.layers} layers**; ${LIMIT_NAMES[s.lim16.limit]} controls; **${s.pallets16} pallets** per truck.`,
    known: () => ({}),
  },
];

function labCfg() {
  return {
    testName: "ISTA 3E",
    interlockCrushes: true,
    tieMaxEvery: RULES.hhTieSheetMaxEvery,
    tieAlways: true,
    lockAlt: false,
    needSpreader: false,
  };
}

// For the step 5 "designs that pass" check in tests.
export function labTest(design) {
  return runLab(design, labCfg());
}
