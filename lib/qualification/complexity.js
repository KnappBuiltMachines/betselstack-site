// lib/qualification/complexity.js
// Complexity-Risk Assessment for the Qualification Plan Creator.
//
// 31 factors in four categories (Packaging, Equipment / Line, Trial, Post-Trial).
// Each factor has a fixed set of options; every option carries a point value and a
// plain-language definition. The total score sets the plan's risk rating:
//   Low 0–9.75  |  Medium 10–19.75  |  High 20+
//
// Pure data + pure functions — shared by the wizard, the document and the server.

export const COMPLEXITY_VERSION = "1.0";
export const COMPLEXITY_THRESHOLDS = { medium: 10, high: 20 };
export const COMPLEXITY_SCALE_TEXT = "Low 0–9.75 · Medium 10–19.75 · High 20+";

// Options are [key, label, points, definition].
const YES_NO = (noDef, yesDef, yesPts = 1) => [
  ["no", "No", 0, noDef],
  ["yes", "Yes", yesPts, yesDef],
];

const COUNT_SCALE = (what) => [
  ["one", `1 ${what}`, 0, ""],
  ["two", `2 ${what}s`, 0, ""],
  ["more", `3 or more ${what}s`, 1, ""],
];

export const COMPLEXITY_GROUPS = [
  {
    id: "packaging",
    title: "Packaging",
    factors: [
      {
        id: "pkgLevel", name: "Packaging level impacted",
        options: [
          ["primary", "Primary packaging", 1, "Packaging in direct contact with the product — often called consumer or retail packaging."],
          ["secondary", "Secondary packaging", 0.5, "Non-product-contact packaging that protects and collates individual units through storage, transport and distribution."],
          ["tertiary", "Tertiary packaging", 0.25, "Packaging that protects the secondary and primary packaging — e.g. corrugated shippers, pallets and stretch film."],
          ["multiple", "Multiple levels", 1, "Two or more packaging levels are impacted (e.g. primary and secondary, or primary, secondary and tertiary)."],
        ],
      },
      {
        id: "material", name: "Material",
        options: [
          ["none", "No change", 0, "Material is not changing."],
          ["minor", "Minor change", 0.25, "A slight change in material composition versus current; not expected to affect performance."],
          ["major", "Major change", 0.75, "A significant change in material composition versus current; expected to affect performance."],
          ["new", "New", 1, "A new material / new item."],
        ],
      },
      {
        id: "dimensions", name: "Dimensions",
        options: [
          ["none", "No change", 0, "Dimensions are not changing at any packaging level (primary, secondary or tertiary)."],
          ["minor", "Minor change (< 20%)", 0.25, "A slight dimensional change — under 20% — at one or more packaging levels; not expected to affect performance."],
          ["major", "Major change (> 20%)", 0.75, "A significant dimensional change — over 20% — at one or more packaging levels; expected to affect performance."],
          ["new", "New", 1, "New dimensions or a new item at any packaging level. Includes a different case count or pack size."],
        ],
      },
      {
        id: "palletPattern", name: "Pallet pattern",
        options: [
          ["none", "No change", 0, "The pallet pattern is not changing."],
          ["minor", "Minor change", 0.25, "A slight change to the pallet pattern; not expected to affect load performance."],
          ["major", "Major change", 0.75, "A significant change to the pallet pattern; expected to affect load performance."],
          ["new", "New", 1, "A new pallet pattern."],
        ],
      },
      {
        id: "supplier", name: "Supplier / company",
        options: [
          ["existing", "Existing supplier", 0, "No change in supplier."],
          ["new", "New supplier", 1, "A new supplier. Confirm with procurement and/or supplier quality that the supplier is approved to supply your organization."],
        ],
      },
      {
        id: "supplierLocation", name: "Supplier location",
        options: [
          ["existing", "Existing location", 0, "No change in the supplier's manufacturing location."],
          ["new", "New location", 1, "A new supplier manufacturing location. Confirm with procurement and/or supplier quality that the location is approved to supply your organization."],
        ],
      },
      {
        id: "supplierSites", name: "Number of supplier locations",
        options: [
          ["single", "Single", 0, "Material is supplied from a single supplier manufacturing site."],
          ["multiple", "Multiple", 1, "Material is supplied from more than one supplier manufacturing site."],
        ],
      },
      {
        id: "labTesting", name: "Laboratory testing",
        options: [
          ["none", "No", 0, "No laboratory testing required."],
          ["internal", "Yes — internal lab", 0.5, "Laboratory testing performed in an internal (company) lab."],
          ["external", "Yes — external lab", 0.5, "Laboratory testing performed by an external / third-party lab."],
          ["both", "Yes — both", 1, "Laboratory testing required at both internal and external labs."],
        ],
      },
      {
        id: "customerExp", name: "Design change / customer experience",
        options: [
          ["none", "No change", 0, "Same design as the current packaging. The customer (retailer, distributor) experience is the same."],
          ["minor", "Minor change", 0.25, "A slight design difference from current. Should not affect operations or distribution performance; the customer may notice a slight difference."],
          ["major", "Major change", 0.75, "A significantly different design. Likely to affect operations and/or distribution performance; a major difference for the customer."],
          ["new", "New", 1, "Does not exist today — a completely new design. Will affect operations and/or distribution performance; the customer experience is completely different."],
        ],
      },
      {
        id: "consumerExp", name: "Design change / consumer experience",
        options: [
          ["none", "No change", 0, "Same design as the current packaging. The consumer experience is the same."],
          ["minor", "Minor change", 0.25, "A slight design difference from current. Should not affect operations or distribution performance; the consumer may notice a slight difference."],
          ["major", "Major change", 0.75, "A significantly different design. Likely to affect operations and/or distribution performance; a major difference for the consumer."],
          ["new", "New", 1, "Does not exist today — a completely new design. Will affect operations and/or distribution performance; the consumer experience is completely different."],
        ],
      },
    ],
  },
  {
    id: "equipment",
    title: "Equipment / Machinery / Line",
    factors: [
      {
        id: "lineChange", name: "Line programming & parts",
        options: [
          ["none", "No change", 0, "No new equipment or machinery changes."],
          ["program", "Program change", 0.25, "Programming change only; no parts required (e.g. a new pallet pattern on the palletizer)."],
          ["parts", "Parts change", 0.75, "Equipment / machinery parts changes are required for the trial."],
          ["programParts", "Program & parts change", 1, "Both programming and parts changes are required."],
          ["newLine", "New line", 2, "A new line. Often requires equipment vendor and packaging supplier technical support on site."],
        ],
      },
      {
        id: "centerlines", name: "Centerlines / mechanical line adjustments",
        options: [
          ["none", "No change", 0, "No centerline or mechanical line adjustments required."],
          ["minor", "Minor adjustments", 0.25, "Minor centerline / mechanical adjustments for the trial, as determined by engineering and operations (typically weighing cost and installation time). No vendor support required."],
          ["major", "Major adjustments", 0.75, "Major centerline / mechanical adjustments for the trial, as determined by engineering and operations. Often requires equipment vendors on site and more than 60 minutes of downtime."],
        ],
      },
      {
        id: "lines", name: "Number of lines",
        options: [
          ["none", "None", 0, "No production lines being tested."],
          ["single", "Single", 0.25, "A single line is impacted."],
          ["multiple", "Multiple", 1, "Multiple lines are impacted."],
        ],
      },
      {
        id: "plants", name: "Number of plants",
        options: [
          ["none", "None", 0, "No plants being tested."],
          ["single", "Single", 0.25, "A single plant is impacted."],
          ["multiple", "Multiple", 1, "Multiple plants are impacted."],
        ],
      },
      {
        id: "sites", name: "Internal / external site(s)",
        options: [
          ["internal", "Internal site", 0, "Sites owned and operated by your organization."],
          ["external", "External site", 1, "Sites owned and operated by a third party — e.g. co-manufacturers, co-packers, repackers or third-party warehouses."],
          ["both", "Both", 2, "Both internal and external sites are impacted (e.g. product made at your own plant and repacked by a repacker)."],
        ],
      },
    ],
  },
  {
    id: "trial",
    title: "Trial",
    factors: [
      {
        id: "trialStages", name: "Required trial stages",
        options: [
          ["none", "No trials", 0, "No trials required."],
          ["feasibility", "Feasibility", 0.25, "A smaller trial ahead of formal qualification (CQV) to understand whether the change is viable."],
          ["commission", "(C) Commission", 0.75, "First stage of qualification: establish the capability to run the proposed change with the given material and processing parameters, within the specification for a specific plant / facility, for a pre-determined timeframe."],
          ["qualification", "(Q) Qualification", 0.5, "Second stage of qualification: show the proposed change can run for an extended period — typically longer than 4 hours."],
          ["verification", "(V) Verification", 0.25, "Third stage of qualification: confirm the proposed change has long-term capability."],
          ["combined", "Combined stages", 1, "Stages run at the same time — (C) and (Q), (Q) and (V), or all of (C), (Q) and (V)."],
        ],
      },
      {
        id: "trialDuration", name: "Total trial duration (per line)",
        options: [
          ["none", "No trials", 0, "No trials required."],
          ["short", "Minor (< 4 hours)", 0.25, "A short trial run, under 4 hours per line, to qualify the packaging material."],
          ["long", "Major (> 4 hours)", 0.75, "A significant trial run, over 4 hours per line, to qualify the packaging material."],
        ],
      },
      {
        id: "testVariables", name: "Test variables",
        options: [
          ["single", "Single", 0, "A single test variable in the trial(s)."],
          ["multiple", "Multiple", 1, "Multiple test variables in the trial(s)."],
        ],
      },
      {
        id: "product", name: "Product",
        options: [
          ["none", "No change", 0, "The product is not new to this packaging type."],
          ["minor", "Minor change", 0.25, "A product change that will most likely not affect packaging performance."],
          ["major", "Major change", 0.75, "A product change that could affect packaging performance."],
          ["new", "New product", 1, "A product that is new to this packaging type."],
        ],
      },
      {
        id: "processing", name: "Processing",
        options: [
          ["none", "No change", 0, "No change in processing — same as current, with no potential for a performance difference."],
          ["minor", "Minor change", 0.25, "A minor process change that most likely will not affect packaging performance."],
          ["major", "Major change", 0.75, "A major processing change that could affect packaging performance."],
          ["new", "New process", 1, "A completely different process that will most likely affect packaging performance."],
        ],
      },
      {
        id: "testingIntensity", name: "Testing intensity",
        options: [
          ["none", "No testing", 0, "No testing required."],
          ["minor", "Minor testing", 0.25, "Little effort to run the trial — rarely involves pulling samples, quality checks, close line attention or quick decisions."],
          ["major", "Major testing", 0.75, "Significant effort to run the trial — may include pulling samples, quality checks, close line attention and quick decision-making."],
        ],
      },
      {
        id: "operationalTesting", name: "Operational testing",
        options: YES_NO(
          "Does not require line time — e.g. product repacked into a different configuration and stacked on the pallet by hand, without equipment.",
          "Requires production line time."
        ),
      },
      {
        id: "distributionTesting", name: "Distribution testing",
        options: YES_NO(
          "No distribution (stack / ship) testing required. Typically not needed when dimensions and weights are unchanged and the pallet pattern already exists.",
          "Distribution (stack / ship) testing required. Typically needed when dimensions or weights change or the pallet pattern does not exist today."
        ),
      },
      {
        id: "externalResources", name: "External resources required",
        options: YES_NO(
          "No external resources — equipment vendors, packaging suppliers, consultants or others — are required for the trial(s).",
          "External resources — equipment vendors, packaging suppliers, consultants or others — are required for the trial(s)."
        ),
      },
      {
        id: "trialLabels", name: "Trial (black & white) labels",
        options: YES_NO(
          "Not required — regular production labels are used.",
          "Required — plain trial labels are used in place of regular production labels at the production facility."
        ),
      },
      {
        id: "incubation", name: "Incubation pack",
        options: YES_NO(
          "No incubation hold required for trial product.",
          "Trial product is held for incubation checks before release.",
          0.25
        ),
      },
      {
        id: "qualityHolds", name: "Release suspension / quality holds",
        options: YES_NO(
          "Qualifying the new packaging does not require suspending normal product release. No quality holds required.",
          "Qualifying the new packaging requires suspending normal product release and/or placing quality holds until requalification inspections are complete."
        ),
      },
    ],
  },
  {
    id: "postTrial",
    title: "Post-Trial",
    factors: [
      {
        id: "implementation", name: "Implementation",
        options: [
          ["flow", "Flow-through", 0, "Existing packaging is used up before the change; write-off value is low."],
          ["hardcut", "Hard cut", 1, "The change takes effect on a set date; write-off value can be higher than flow-through."],
        ],
      },
      {
        id: "annualVolume", name: "Annual volume impacted",
        options: [
          ["low", "50,000 cases or less", 0, "Expected to produce 50,000 cases or fewer a year across the network — smaller volume relative to other items."],
          ["high", "More than 50,000 cases", 1, "Expected to produce more than 50,000 cases a year across the network — larger volume relative to other items."],
        ],
      },
      {
        id: "skus", name: "Number of SKUs impacted",
        note: "Number of SKUs impacted by the qualification. More than two scores 1 point.",
        options: COUNT_SCALE("SKU"),
      },
      {
        id: "specs", name: "Number of specifications impacted",
        note: "Number of specifications to be used and managed by the same plant or different plants. More than two scores 1 point.",
        options: COUNT_SCALE("specification"),
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
const toOpt = ([key, label, points, definition]) => ({ key, label, points, definition });

/** Flat list of factors with options as objects and their max points. */
export const COMPLEXITY_FACTORS = COMPLEXITY_GROUPS.flatMap((g) =>
  g.factors.map((f) => {
    const options = f.options.map(toOpt);
    return { ...f, group: g.id, groupTitle: g.title, options, max: Math.max(...options.map((o) => o.points)) };
  })
);

const FACTOR_BY_ID = Object.fromEntries(COMPLEXITY_FACTORS.map((f) => [f.id, f]));

export const COMPLEXITY_MAX = round2(COMPLEXITY_FACTORS.reduce((s, f) => s + f.max, 0));

export function complexityFactor(id) {
  return FACTOR_BY_ID[id] || null;
}

export function round2(n) {
  return Math.round(n * 100) / 100;
}

/** 12.5 -> "12.5", 3 -> "3", 0.25 -> "0.25" */
export function fmtPts(n) {
  return String(round2(Number(n) || 0));
}

export function levelForScore(score) {
  return score >= COMPLEXITY_THRESHOLDS.high ? "High" : score >= COMPLEXITY_THRESHOLDS.medium ? "Medium" : "Low";
}

/** Keep only known factor ids with valid option keys. */
export function sanitizeComplexity(raw) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, key] of Object.entries(raw)) {
    const f = FACTOR_BY_ID[id];
    if (f && typeof key === "string" && f.options.some((o) => o.key === key)) out[id] = key;
  }
  return out;
}

/**
 * Score the assessment.
 * @param {Record<string,string>} sel  factorId -> option key ("" / missing = not assessed, 0 pts)
 */
export function assessComplexity(sel) {
  const s = sanitizeComplexity(sel);
  let answered = 0;
  const groups = COMPLEXITY_GROUPS.map((g) => {
    const factors = COMPLEXITY_FACTORS.filter((f) => f.group === g.id).map((f) => {
      const opt = f.options.find((o) => o.key === s[f.id]) || null;
      if (opt) answered++;
      return {
        id: f.id,
        name: f.name,
        selection: opt ? opt.label : "",
        definition: opt ? opt.definition || f.note || "" : "",
        points: opt ? opt.points : 0,
        max: f.max,
      };
    });
    const score = round2(factors.reduce((t, x) => t + x.points, 0));
    const max = round2(factors.reduce((t, x) => t + x.max, 0));
    return { id: g.id, title: g.title, score, max, factors };
  });
  const score = round2(groups.reduce((t, g) => t + g.score, 0));
  return {
    version: COMPLEXITY_VERSION,
    score,
    max: COMPLEXITY_MAX,
    level: levelForScore(score),
    answered,
    total: COMPLEXITY_FACTORS.length,
    groups,
  };
}
