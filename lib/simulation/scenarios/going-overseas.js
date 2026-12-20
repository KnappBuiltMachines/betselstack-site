// lib/simulation/scenarios/going-overseas.js
// Scenario 4: Going Overseas. A first export order in a 40 ft container.
// Lessons: the pallet footprint changes what fits in a container; freight
// cost per case is the number that matters; ISPM-15 wood rules are not a
// cost decision; ocean freight brings humidity risks a truck doesn't.
import { RULES } from "@/lib/simulation/rules";
import {
  near, num, fmt, lb, onEdge, hasWords, numField, pctField, choiceField, moneyField, money,
  bestPatternOn, checkAll, layersUnder, bottomLoad, yesNo, yn, designInputs, gradeDesign, runLab,
} from "@/lib/simulation/common";

const US = { key: "us", name: "US pallet (48 × 40 in)", L: 48, W: 40, H: 5.5, wt: 50, perBox: 20 };
// perBox: what the builder's TRUCK view shows for a 40' High Cube (inside
// 473 × 92.5 in, 0.5 in loading clearance) with Pallet direction Auto,
// which uses mixed lanes for containers: US 11 turned + 9 standard = 20,
// EUR 14 turned + 9 standard = 23.
const EU = { key: "eur", name: "EUR pallet (1200 × 800 mm)", L: 47.24, W: 31.5, H: 5.67, wt: 55, perBox: 23 };
const MAX_CARGO = 44000;
/** Rules version: 2 = 40' High Cube from the builder (23 EUR pallets, was 24). */
export const keyVersion = 2;
const SF = RULES.compressionSafetyFactor;

function side(p, box, P, quick) {
  const bp = bestPatternOn(box, P.L, P.W, 0, quick, P.key === "us");
  const layers = layersUnder(p.maxH, P.H, box.H);
  const cases = bp.ti * layers;
  const boxCases = cases * P.perBox;
  const cargo = boxCases * box.wt + P.perBox * P.wt;
  const perPallet = P.key === "us" ? p.pUS + p.wrap + p.fee : p.pEU + p.wrap;
  const cost = (p.freight + P.perBox * perPallet) / boxCases;
  return { ti: bp.ti, agree: bp.agree, layers, cases, boxCases, cargo, cost, perBox: P.perBox, palWt: P.wt, ratio: (p.maxH - P.H) / box.H };
}

export function solve(p, quick = false) {
  const box = { L: p.cL, W: p.cW, H: p.cH, wt: p.cWt };
  const us = side(p, box, US, quick), eu = side(p, box, EU, quick);
  const best = us.cost <= eu.cost ? "us" : "eur";
  const pick = best === "us" ? us : eu;
  const P = best === "us" ? US : EU;
  const saving = P.perBox * p.cheap;
  const riskCost = p.holdRate * p.holdCost;
  const load = bottomLoad(pick.layers, box.wt);
  return { box, us, eu, best, pick, P, saving, riskCost, load };
}

function goodSet(s, p) {
  if (!s.us.agree || !s.eu.agree || !s.us.ti || !s.eu.ti) return false;
  if (onEdge(s.us.ratio) || onEdge(s.eu.ratio)) return false;
  if (s.eu.layers < 3 || s.us.layers < 3) return false;
  if (s.us.boxCases === s.eu.boxCases) return false;
  if (Math.abs(s.us.cost - s.eu.cost) < 0.03) return false;
  if (s.us.cargo > MAX_CARGO * 0.95 || s.eu.cargo > MAX_CARGO * 0.95) return false;
  if (Math.abs(s.saving - s.riskCost) < 25) return false;
  return true;
}

export function generate(rng) {
  for (let i = 0; i < 800; i++) {
    const p = {
      cL: rng.pick(10.5, 15.5, 0.25),
      cW: rng.pick(7.5, 11, 0.25),
      cH: rng.pick(8, 12, 0.25),
      cWt: rng.pick(14, 26, 0.5),
      maxH: rng.pick(55, 70, 1),
      freight: rng.pick(3500, 6500, 100),
      pUS: rng.pick(16, 24, 0.5),
      pEU: rng.pick(12, 20, 0.5),
      wrap: rng.pick(6, 10, 0.5),
      fee: rng.pick(10, 40, 1),
      cheap: rng.pick(2, 4.5, 0.5),
      holdRate: rng.pick(0.03, 0.1, 0.01),
      holdCost: rng.pick(3000, 9000, 500),
      bct: 0,
    };
    // About half the cases are sized on the European module (400 × 300 mm
    // and its fractions), which tiles a EUR pallet well.
    if (rng.next() < 0.5) {
      const m = rng.oneOf([[15.75, 11.75], [15.75, 7.75], [11.75, 7.75], [15.5, 11.5], [11.5, 7.75]]);
      p.cL = m[0] - rng.pick(0, 0.25, 0.25);
      p.cW = m[1] - rng.pick(0, 0.25, 0.25);
    }
    if (p.cW > p.cL) continue;
    // Cheap checks first: the pattern engine is slow.
    const rU = (p.maxH - US.H) / p.cH, rE = (p.maxH - EU.H) / p.cH;
    if (onEdge(rU) || onEdge(rE) || Math.floor(rE) < 3) continue;
    const q = solve(p, true);
    if (!goodSet(q, p)) continue;
    const s = solve(p);
    if (!goodSet(s, p)) continue;
    p.bct = Math.round((s.load * SF * (1.1 + rng.next() * 0.9)) / 10) * 10;
    return p;
  }
  return null;
}

// ── What the student sees ────────────────────────────────────────────

export const meta = {
  id: "going-overseas",
  number: 4,
  title: "Going Overseas",
  level: "Intermediate",
  minutes: 35,
  summary: "A first export order in a 40 ft container. US or EUR pallets? Work out cost per case, the wood-packaging rules, and the risks of a long ocean trip.",
};

export function specSheet(p) {
  return [
    ["Case (existing)", `${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in, ${fmt(p.cWt)} lb (12 bottles of hot sauce)`],
    ["US pallet", `48 × 40 in, ${fmt(US.H)} in tall, ${US.wt} lb, heat-treated: ${money(p.pUS)} each`],
    ["EUR pallet", `1200 × 800 mm = 47.24 × 31.5 in, 144 mm = ${fmt(EU.H)} in tall, ${EU.wt} lb, heat-treated: ${money(p.pEU)} each`],
    ["Container", `40 ft High Cube: 473 × 92.5 × 105 in inside, single stack. Builder TRUCK view (40' High Cube, Pallet direction Auto): ${US.perBox} US pallets or ${EU.perBox} EUR pallets`],
    ["Max cargo weight", `${lb(MAX_CARGO)} lb (US road limit for the trucking leg)`],
    ["Customer's warehouse", `Max load height ${p.maxH} in, including the pallet. No overhang.`],
    ["Ocean freight", `${money(p.freight, 0)} per container, port to port`],
    ["Stretch wrap + labor", `${money(p.wrap)} per pallet`],
    ["Customer's US-pallet fee", `${money(p.fee, 0)} per pallet to restack US pallets for their EUR racks`],
  ];
}

/** The spec sheet's case (cL × cW × cH) is the case in the builder. */
export const caseInParams = true;

export function builderSetup() {
  // The 40' High Cube container, pallets placed Auto (mixed lanes).
  return { pallet: "full", trailer: "40hc", palOrient: "auto" };
}

export function opening() {
  return "Good news: our hot sauce customer landed a distributor in Rotterdam, and the first order ships in a 40 ft ocean container. Export changes the rules: different pallets, wood-packaging laws, and weeks at sea. I need you to work out how we ship it, what it costs per case, and what could go wrong.";
}

export function closing() {
  return "You compared footprints, priced the container per case, kept us legal on wood packaging, and planned for the ocean. That's the export checklist: fit, cost, compliance, and risk.";
}

const palletOptions = [
  { value: "us", label: "US pallet (48 × 40 in)" },
  { value: "eur", label: "EUR pallet (1200 × 800 mm)" },
];

export const steps = [
  // 1 ────────────────────────────────────────────────────────────────
  {
    id: "us",
    title: "On a US pallet",
    learn: (p) => [
      "Start with the pallet we use at home: the **Full (48×40)** pallet in the builder.",
      `**Layers** = (max load height − pallet height) ÷ case height, rounded down. The customer's limit of **${p.maxH} in** includes the pallet.`,
      "No overhang is allowed: leave **Edge Offset** blank.",
    ],
    visual: "pallet-footprint",
    highlight: ["#tBd", "#maxHI"],
    story: (p) =>
      `Enter our case in the builder: **${fmt(p.cL)} × ${fmt(p.cW)} × ${fmt(p.cH)} in**, **${fmt(p.cWt)} lb**, on the **Full (48×40)** pallet.\n` +
      `**Customer's warehouse:** max load height **${p.maxH} in** including the pallet, no overhang.`,
    task: () => "How many cases per layer, how many layers, and how many cases per US pallet?",
    inputs: () => [
      { key: "ti", label: "Cases per layer", type: "number", step: 1 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "cases", label: "Cases per pallet", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "ti", val: s.us.ti, hint: (v) => (num(v) > s.us.ti ? "That's more than fits with no overhang. Check Edge Offset is blank." : "Check the top row of the patterns table (sorted by TI).") },
        { key: "layers", val: s.us.layers, hint: `Take off the US pallet's ${fmt(US.H)} in, divide by the case height, round down.` },
        { key: "cases", val: s.us.cases, hint: "Cases per layer × layers." },
      ]);
    },
    solution: (s, p) => ({
      fields: { ti: numField(s.us.ti, String(s.us.ti)), layers: numField(s.us.layers, String(s.us.layers)), cases: numField(s.us.cases, String(s.us.cases)) },
      work: [
        `Top pattern on 48 × 40 with no overhang: **${s.us.ti} cases per layer**`,
        `Layers: (${p.maxH} − ${fmt(US.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.us.ratio)} → **${s.us.layers}**`,
        `Cases: ${s.us.ti} × ${s.us.layers} = **${s.us.cases}**`,
      ],
    }),
    why: "That's our baseline. Overseas, the 48 × 40 pallet isn't the standard, so we can't assume it's the right choice.",
    reveal: (s) => `**${s.us.ti} per layer × ${s.us.layers} layers = ${s.us.cases} cases.**`,
    known: (s) => ({ us: s.us.cases }),
  },

  // 2 ────────────────────────────────────────────────────────────────
  {
    id: "eur",
    title: "On a EUR pallet",
    learn: () => [
      "Europe runs on the **EUR pallet**: 1200 × 800 mm (**47.24 × 31.5 in**), 144 mm (**5.67 in**) tall. European warehouses and racks are built around it.",
      "In the builder, choose **Custom** under Pallet Size and enter **47.24** and **31.5** for the footprint, **5.67** for the deck height and **55** lb for the tare weight.",
      "A smaller pallet usually holds fewer cases, but more of them fit in a container.",
    ],
    visual: "pallet-footprint-eur",
    highlight: ["#customPalPanel", "#tBd"],
    story: (p) => `Now the same case on a **EUR pallet** (Custom: **47.24 × 31.5 in**, **5.67 in** tall, **55 lb**). Same warehouse limit: **${p.maxH} in** including the pallet.`,
    task: () => "How many cases per layer, how many layers, and how many cases per EUR pallet?",
    inputs: () => [
      { key: "ti", label: "Cases per layer", type: "number", step: 1 },
      { key: "layers", label: "Layers", type: "number", step: 1 },
      { key: "cases", label: "Cases per pallet", type: "number", step: 1 },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "ti", val: s.eu.ti, hint: "Check the Custom pallet is 47.24 × 31.5 in, Edge Offset blank, then read the top pattern." },
        { key: "layers", val: s.eu.layers, hint: `The EUR pallet is ${fmt(EU.H)} in tall, not ${fmt(US.H)}. Take that off, divide by the case height, round down.` },
        { key: "cases", val: s.eu.cases, hint: "Cases per layer × layers." },
      ]);
    },
    solution: (s, p) => ({
      fields: { ti: numField(s.eu.ti, String(s.eu.ti)), layers: numField(s.eu.layers, String(s.eu.layers)), cases: numField(s.eu.cases, String(s.eu.cases)) },
      work: [
        `Top pattern on 47.24 × 31.5 with no overhang: **${s.eu.ti} cases per layer**`,
        `Layers: (${p.maxH} − ${fmt(EU.H)}) ÷ ${fmt(p.cH)} = ${fmt(s.eu.ratio)} → **${s.eu.layers}**`,
        `Cases: ${s.eu.ti} × ${s.eu.layers} = **${s.eu.cases}**`,
      ],
    }),
    why: "Fewer cases per pallet isn't the whole story. What matters is cases per container.",
    reveal: (s) => `**${s.eu.ti} per layer × ${s.eu.layers} layers = ${s.eu.cases} cases.**`,
    known: (s) => ({ eu: s.eu.cases }),
  },

  // 3 ────────────────────────────────────────────────────────────────
  {
    id: "container",
    title: "Cases per container",
    learn: () => [
      "A **40 ft High Cube** container is **473 × 92.5 in** inside (105 in tall). It's narrower than a trailer, so pallets go in **mixed lanes**: one lane turned, one lane the standard way.",
      `**Use the builder:** in the **TRUCK** view choose **40' High Cube** under Ocean Containers, Pallet direction **Auto**. It lays out the floor and shows the pallets and the cases on the load. Check it with the **Full (48×40)** pallet (${US.perBox} pallets), then with your **Custom EUR** pallet (${EU.perBox} pallets).`,
      "**Cases per container** = pallets × cases per pallet.",
      `**Cargo weight** = cases × case weight + pallets × pallet weight. It must stay under **${lb(MAX_CARGO)} lb** for the truck from the plant to the port.`,
    ],
    visual: "container",
    highlight: ["#vtrk", "#trkStackBtns"],
    story: (p, k) =>
      `**Container:** 40 ft High Cube, 473 × 92.5 × 105 in inside, single stack. In the builder's TRUCK view it holds **${US.perBox} US** or **${EU.perBox} EUR** pallets. **Max cargo:** ${lb(MAX_CARGO)} lb.` +
      (k.us && k.eu ? `\n**Your pallets:** ${k.us} cases on a US pallet, ${k.eu} on a EUR pallet. Cases weigh ${fmt(p.cWt)} lb.` : ""),
    task: () => "How many cases fit in the container each way? What does the EUR container's cargo weigh, and is it under the limit?",
    inputs: () => [
      { key: "us", label: "Cases per container (US pallets)", type: "number", step: 1 },
      { key: "eur", label: "Cases per container (EUR pallets)", type: "number", step: 1 },
      { key: "cargo", label: "Cargo weight, EUR container", type: "number", unit: "lb", step: 1 },
      yesNo("under", `Under ${lb(MAX_CARGO)} lb?`),
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "us", val: s.us.boxCases, hint: `${US.perBox} pallets × cases per US pallet.` },
        { key: "eur", val: s.eu.boxCases, hint: `${EU.perBox} pallets × cases per EUR pallet.` },
        { key: "cargo", val: s.eu.cargo, tolPct: RULES.tolWeightPct, hint: `Cases × case weight, plus ${EU.perBox} pallets × ${EU.wt} lb.` },
        { key: "under", val: "yes", choice: true, hint: "Compare your cargo weight with the limit." },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        us: numField(s.us.boxCases, lb(s.us.boxCases)),
        eur: numField(s.eu.boxCases, lb(s.eu.boxCases)),
        cargo: pctField(s.eu.cargo, `${lb(s.eu.cargo)} lb`),
        under: choiceField("yes", "Yes"),
      },
      work: [
        `US: ${s.us.perBox} × ${s.us.cases} = **${lb(s.us.boxCases)} cases**`,
        `EUR: ${s.eu.perBox} × ${s.eu.cases} = **${lb(s.eu.boxCases)} cases**`,
        `EUR cargo: ${lb(s.eu.boxCases)} × ${fmt(p.cWt)} lb + ${s.eu.perBox} × ${s.eu.palWt} lb = **${lb(s.eu.cargo)} lb**, under ${lb(MAX_CARGO)} lb`,
        `${s.eu.boxCases > s.us.boxCases ? "The EUR pallets ship more cases" : "The US pallets ship more cases"} in the same box. Next: which costs less per case?`,
      ],
    }),
    why: "In a container you pay for the box, not the pallet. Cases per container sets the freight cost per case.",
    reveal: (s) => `US: **${lb(s.us.boxCases)}** cases. EUR: **${lb(s.eu.boxCases)}** cases, **${lb(s.eu.cargo)} lb**, under the limit.`,
    known: (s) => ({ usBox: s.us.boxCases, euBox: s.eu.boxCases }),
  },

  // 4 ────────────────────────────────────────────────────────────────
  {
    id: "cost",
    title: "Cost per case",
    learn: () => [
      "**Pallet and freight cost per case** = (container freight + pallets × costs per pallet) ÷ cases in the container.",
      "Costs per pallet: the pallet, wrap and labor, and for US pallets the customer's restacking fee (their racks are built for EUR pallets).",
      "More cases per container spreads the freight. Cheaper or fewer pallets lowers the rest.",
      "Give each cost to the cent.",
    ],
    visual: "cost-bars",
    highlight: [],
    story: (p, k) =>
      `**Costs:** ocean freight **${money(p.freight, 0)}** per container. US pallet **${money(p.pUS)}**, EUR pallet **${money(p.pEU)}**, both heat-treated. Wrap and labor **${money(p.wrap)}** per pallet. The customer charges **${money(p.fee, 0)}** per US pallet to restack it for their EUR racks.` +
      (k.usBox ? `\n**Your container:** ${lb(k.usBox)} cases on ${US.perBox} US pallets, or ${lb(k.euBox)} cases on ${EU.perBox} EUR pallets.` : ""),
    task: () => "Work out the cost per case for each option, and pick the cheaper one.",
    inputs: () => [
      { key: "us", label: "Cost per case, US pallets", type: "number", unit: "$", step: 0.01 },
      { key: "eur", label: "Cost per case, EUR pallets", type: "number", unit: "$", step: 0.01 },
      { key: "best", label: "Cheaper option", type: "radio", options: palletOptions },
    ],
    grade(a, s) {
      return checkAll(a, [
        { key: "us", val: s.us.cost, tol: 0.01, hint: `(Freight + ${US.perBox} × (US pallet price + wrap + restacking fee)) ÷ cases in the US container.` },
        { key: "eur", val: s.eu.cost, tol: 0.01, hint: `(Freight + ${EU.perBox} × (EUR pallet price + wrap)) ÷ cases in the EUR container.` },
        { key: "best", val: s.best, choice: true, hint: "Which cost per case is lower?" },
      ]);
    },
    solution: (s, p) => ({
      fields: {
        us: moneyField(s.us.cost, money(s.us.cost)),
        eur: moneyField(s.eu.cost, money(s.eu.cost)),
        best: choiceField(s.best, s.best === "us" ? "US pallet" : "EUR pallet"),
      },
      work: [
        `US: (${money(p.freight, 0)} + ${s.us.perBox} × (${money(p.pUS)} + ${money(p.wrap)} + ${money(p.fee, 0)} fee)) ÷ ${lb(s.us.boxCases)} = **${money(s.us.cost, 3)}** per case`,
        `EUR: (${money(p.freight, 0)} + ${s.eu.perBox} × (${money(p.pEU)} + ${money(p.wrap)})) ÷ ${lb(s.eu.boxCases)} = **${money(s.eu.cost, 3)}** per case`,
        `**${s.best === "us" ? "US" : "EUR"} pallets** are cheaper by ${money(Math.abs(s.us.cost - s.eu.cost), 3)} per case, about ${money(Math.abs(s.us.cost - s.eu.cost) * s.pick.boxCases, 0)} per container.`,
        s.best === "eur" ? "The EUR pallet also goes straight into the customer's racks." : "Even with the restacking fee, the US pallet wins here because more cases fit in the box. Confirm with the customer before you commit.",
      ],
    }),
    why: "Cost per case, not cost per pallet, is how a buyer compares options. A few cents a case adds up over a year of containers.",
    reveal: (s) => `US **${money(s.us.cost)}**, EUR **${money(s.eu.cost)}** per case. **${s.best === "us" ? "US" : "EUR"} pallets** are cheaper.`,
    known: (s) => ({ best: s.best, pallets: s.P.perBox, layers: s.pick.layers }),
  },

  // 5 ────────────────────────────────────────────────────────────────
  {
    id: "ispm",
    title: "Risk: wood packaging rules",
    learn: () => [
      "**ISPM-15** is the international rule for wood packaging, pallets included. Wood must be **heat-treated (HT)** or fumigated and carry the official **stamp**, so it can't carry insects into another country.",
      "Non-compliant wood can be **refused, fumigated or sent back**, at the shipper's cost, and the container sits at the port collecting fees while that happens.",
      "**Expected cost of a risk** = chance it happens × what it costs when it does. Compare that with what you save by taking the risk.",
    ],
    visual: "risk-matrix",
    highlight: [],
    story: (p, k) =>
      `A pallet supplier offers **untreated** pallets for **${money(p.cheap)} less** each. Our forwarder says customs holds about **${Math.round(p.holdRate * 100)}%** of containers with untreated wood, and a hold costs about **${money(p.holdCost, 0)}** (inspection, fumigation, re-palletizing, port storage).` +
      (k.pallets ? `\n**Your container:** ${k.pallets} pallets.` : ""),
    task: () => "What would untreated pallets save per container, what's the expected cost of the risk per container, and which pallets do we use?",
    inputs: () => [
      { key: "save", label: "Saving per container", type: "number", unit: "$", step: 1 },
      { key: "risk", label: "Expected cost of a hold, per container", type: "number", unit: "$", step: 1 },
      { key: "use", label: "Which pallets do we use?", type: "radio", options: [{ value: "ht", label: "Heat-treated, ISPM-15 stamped" }, { value: "untreated", label: "Untreated, to save money" }] },
      { key: "why", label: "Why? (not graded: it goes on your report)", type: "text" },
    ],
    grade(a, s) {
      const kw = hasWords(a.why, ["ispm", "law", "legal", "rule", "regulat", "stamp", "insect", "pest", "customs"]);
      const g = checkAll(a, [
        { key: "save", val: s.saving, tol: 1, hint: "Pallets per container × the saving per pallet." },
        { key: "risk", val: s.riskCost, tol: 1, hint: "Chance of a hold × the cost of a hold." },
        { key: "use", val: "ht", choice: true, hint: "Look again at what ISPM-15 is. Is this really a cost decision?" },
      ]);
      return { ...g, keywordHit: kw };
    },
    solution: (s, p) => ({
      fields: {
        save: numField(s.saving, money(s.saving, 0), 1),
        risk: numField(s.riskCost, money(s.riskCost, 0), 1),
        use: choiceField("ht", "Heat-treated, ISPM-15 stamped"),
      },
      work: [
        `Saving: ${s.P.perBox} pallets × ${money(p.cheap)} = **${money(s.saving, 0)}** per container`,
        `Expected cost: ${Math.round(p.holdRate * 100)}% × ${money(p.holdCost, 0)} = **${money(s.riskCost, 0)}** per container`,
        s.riskCost > s.saving
          ? `The risk costs more than the saving, so untreated pallets lose money on average.`
          : `On paper the saving is bigger than the expected cost. It doesn't matter:`,
        "**Heat-treated, stamped pallets.** ISPM-15 is a legal requirement, not a cost trade-off. A held container also means a late order and an unhappy new customer, which no average captures.",
      ],
    }),
    why: "Some risks you weigh with numbers. Others are rules you follow. A good engineer knows which is which.",
    reveal: (s) => `Saving **${money(s.saving, 0)}**, expected cost **${money(s.riskCost, 0)}**. Use **heat-treated, ISPM-15 stamped** pallets: it's the law.`,
    known: () => ({}),
  },

  // 6 ────────────────────────────────────────────────────────────────
  {
    id: "stability",
    title: "Stability: design and test",
    learn: () => [
      "**There's no single right answer here.** Propose a design and our lab runs an **ASTM D4169** sequence for this trip: compression, vibration, and impact from handling at both ports.",
      "At sea a container rolls and pitches for weeks. Loads must be tight and unitized, and the cases must carry the stack for the whole trip.",
      "**Column stack** keeps case corners lined up (strongest). **Interlock** ties layers together but costs stacking strength. **Tie sheets**, **corner boards**, a **top cap** and **stretch wrap** all help in different ways.",
    ],
    visual: "column-vs-interlock",
    highlight: ["#interlockBtn", "#v3d"],
    submitLabel: "Send to the lab",
    story: (p, k) =>
      `Build the pallet you picked (${k.best === "eur" ? "EUR" : k.best === "us" ? "US" : "the cheaper one"}${k.layers ? `, ${k.layers} layers` : ""}) for the ocean.\n` +
      `**Case:** ${fmt(p.cWt)} lb, BCT **${lb(p.bct)} lbf**. **Safety factor:** ${SF}× (the bottom case may carry at most BCT ÷ ${SF}).\nPropose a design and I'll send it to the lab.`,
    task: () => "Choose the stacking and the supplies. The lab test decides if it works.",
    inputs: () => designInputs(),
    grade(a, s, p) {
      return gradeDesign(a, labCfg(s, p));
    },
    testAnswer: () => ({ method: "column", supplies: ["tie", "wrap"], tieEvery: 2 }),
    solution: (s, p) => ({
      fields: {},
      work: [
        `**Compression:** the bottom case carries ${lb(s.load)} lb; with the ${SF}× safety factor it needs ${lb(s.load * SF)} lbf. The case's BCT is ${lb(p.bct)} lbf, so a column stack passes${p.bct * (1 - RULES.interlockStrengthLoss) >= s.load * SF ? ", and so does interlock" : "; interlock loses too much strength"}.`,
        `**Vibration:** a column stack needs tie sheets at least every ${RULES.lbTieSheetMaxEvery} layers, or corner boards plus a top cap.`,
        "**Unitizing:** stretch wrap, or strapping with corner boards.",
        "A design that passes: column stack, tie sheets every 2 layers, stretch wrap.",
      ],
    }),
    why: "A container can't be re-stacked at sea. The design has to hold for weeks without anyone touching it.",
    reveal: () => "**Column stack**, **tie sheets every 2–3 layers**, **stretch wrap**.",
    known: () => ({}),
  },

  // 7 ────────────────────────────────────────────────────────────────
  {
    id: "rain",
    title: "Risk: container rain",
    learn: () => [
      "A sealed container crossing climates heats by day and cools at night. Moist air condenses on the cold steel roof and walls and **drips onto the cargo**: \"container rain\".",
      "Wet corrugated loses most of its strength, and wet labels are rejected by customs and retailers.",
      "The usual fixes are **desiccant** bags or strips that absorb moisture, and **dry pallets and packaging** at loading. A kraft paper liner can keep drips off the top layer.",
    ],
    visual: "humidity",
    highlight: [],
    story: () => "The forwarder warns that this route crosses from a cool, damp port into hot weather and back. Last year another shipper's cases arrived soaked and collapsed.",
    task: () => "Which step best protects this load from container rain?",
    inputs: () => [
      {
        key: "fix",
        label: "Best protection",
        type: "radio",
        options: [
          { value: "desiccant", label: "Desiccant in the container, dry pallets, and a kraft liner over the top layer" },
          { value: "wrap", label: "Extra layers of stretch wrap on every pallet" },
          { value: "slip", label: "A slip sheet under every pallet" },
        ],
      },
    ],
    grade(a) {
      return checkAll(a, [{ key: "fix", val: "desiccant", choice: true, hint: "Where does the water come from: the floor, or the air inside the container?" }]);
    },
    solution: () => ({
      fields: { fix: choiceField("desiccant", "Desiccant, dry pallets, and a kraft liner") },
      work: [
        "The water comes from moist air inside the container. **Desiccant** takes that moisture out, **dry pallets** don't add more, and a **liner** keeps drips off the top.",
        "Stretch wrap holds the load together, but it can trap moisture against the cases. A slip sheet does nothing about water from above.",
      ],
    }),
    why: "Export packaging has to survive conditions you'll never see. Ask where the risk comes from before you choose the fix.",
    reveal: () => "**Desiccant**, dry pallets and a kraft liner over the top layer.",
    known: () => ({}),
  },
];

function labCfg(s, p) {
  return {
    testName: "ASTM D4169",
    load: s.load,
    bct: p.bct,
    tieMaxEvery: RULES.lbTieSheetMaxEvery,
    lockAlt: true,
    notes: ["Ocean freight: a column stack keeps the most strength for weeks in a humid container."],
  };
}

export function labTest(design, s, p) {
  return runLab(design, labCfg(s, p));
}
