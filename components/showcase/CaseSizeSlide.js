"use client";

// components/showcase/CaseSizeSlide.js
// Slide 1 of the home showcase (Dec 4 2026): a faithful recreation of the
// pallet builder's Case Size Calculator (the "📦 CASE SIZE" window).
// The sample is a real run of the app's calculator, not made-up numbers:
//   12 jars, cylinder 3 in DIA x 4.5 in H, 1.25 lb each,
//   max 2 layers in case, RSC, C-flute (0.16 in), 1/8 in clearance,
//   compared on a Full 48 x 40 pallet with a 52 in max height.
// The tables below are what the app returned for that input, and the
// drawings come from the app too (see ./caseSizeArt.js).
// If the sample changes, re-run it in the app and copy the results over.
//
// Drawn on a fixed 760 x 600 design canvas; HomeShowcase scales it to fit.
// t (ms) comes from the showcase clock in HomeShowcase.js.

import {
  UNIT_VIEWBOX,
  UNIT_BODY,
  UNIT_DIMS,
  CASE_VIEWBOX,
  CASE_BACK,
  CASE_UNITS,
  CASE_EDGES,
  CASE_DIMS,
} from "./caseSizeArt";

export const CASE_MS = 11000;
const CH = 70; // ms per typed character

// field typing script: [key, startMs, text]
const TYPE = [
  ["dia", 900, "3"],
  ["h", 1250, "4.5"],
  ["wt", 1750, "1.25"],
];
const T_CYL = 350; // CYLINDER button pressed
const T_COUNT = 2250; // case count field focused (12 is the default)
const T_GEN = 2700; // case configurations appear
const T_CMP = 4700; // COMPARE ON PALLET pressed
const T_CMP_ROWS = 5150;
const T_BEST = 6300; // best rows light up
const T_USE = 7600; // USE -> on the best row

// Case configurations, as the app lists them (smallest footprint first)
const CFG = [
  ["2×3×2", "6.45 × 9.45 × 9.77", "15.51 lbs", "0.51 lbs", "0.34"],
  ["1×6×2", "3.45 × 18.45 × 9.77", "16.01 lbs", "1.01 lbs", "0.36"],
  ["3×4×1", "9.45 × 12.45 × 5.27", "15.63 lbs", "0.63 lbs", "0.36"],
  ["2×6×1", "6.45 × 18.45 × 5.27", "15.96 lbs", "0.96 lbs", "0.36"],
  ["1×12×1", "3.45 × 36.45 × 5.27", "17.68 lbs", "2.68 lbs", "0.38"],
];
// Pallet-level comparison, as the app ranks it (most units per pallet first)
const CMP = [
  ["2×3×2", true, "6.45 × 9.45 × 9.77", 30, 4, 120, 1440, "95.24%"],
  ["3×4×1", true, "9.45 × 12.45 × 5.27", 15, 8, 120, 1440, "91.92%"],
  ["2×6×1", false, "6.45 × 18.45 × 5.27", 14, 8, 112, 1344, "86.77%"],
  ["1×6×2", false, "3.45 × 18.45 × 9.77", 28, 4, 112, 1344, "92.83%"],
  ["1×12×1", false, "3.45 × 36.45 × 5.27", 14, 8, 112, 1344, "91.69%"],
];

function typed(t, key) {
  const row = TYPE.find((r) => r[0] === key);
  if (!row) return "";
  const [, start, text] = row;
  if (t < start) return "";
  return text.slice(0, Math.min(text.length, Math.floor((t - start) / CH) + 1));
}
function activeKey(t) {
  for (const [k, s, text] of TYPE) if (t >= s - 120 && t < s + text.length * CH + 220) return k;
  if (t >= T_COUNT && t < T_COUNT + 380) return "count";
  return null;
}

function Field({ k, t, act, still, fixed, unit }) {
  const v = fixed ?? (still ? TYPE.find((r) => r[0] === k)?.[2] : typed(t, k));
  const on = act === k;
  return (
    <div className={`bc-in${on ? " is-focus" : ""}`}>
      {v && <span>{v}</span>}
      {on && <i className="bi-caret" />}
      {unit && <em className="bc-sel" />}
    </div>
  );
}

// one <g> per drawing part, so a part fades in once when it is added
const G = ({ html }) => <g dangerouslySetInnerHTML={{ __html: html }} />;

export default function CaseSizeSlide({ t = 0, still }) {
  if (still) t = CASE_MS - 1;
  const act = still ? null : activeKey(t);
  const cyl = t >= T_CYL;
  const press = (a) => !still && t >= a && t < a + 380;
  const diaOn = !!typed(t, "dia") || still;
  const hOn = typed(t, "h") === "4.5" || still;
  const gen = t >= T_GEN;
  const nUnits = still ? 12 : Math.max(0, Math.min(12, Math.floor((t - T_GEN) / 85) + 1));
  const dimsOn = still || t >= T_GEN + 12 * 85 + 150;
  const cmp = t >= T_CMP + 250;
  const best = still || t >= T_BEST;
  const use = still || t >= T_USE;


  return (
    <div className="bc" aria-hidden="true">
      <div className="bc-win">
        <div className="bc-top">
          <b>📦 CASE SIZE CALCULATOR</b>
          <span>PRIMARY PACKAGE → CASE → PALLET</span>
          <i>✕</i>
        </div>

        <div className="bc-body">
          {/* ---------------- left: inputs ---------------- */}
          <div className="bc-left">
            <p className="bc-h">Primary package</p>
            <div className="bc-pkg">
              <span className={!cyl ? "is-on" : ""}>
                ▭ BOX SHAPE<small>cartons · trays</small>
              </span>
              <span className={`${cyl ? "is-on" : ""}${press(T_CYL) ? " is-press" : ""}`}>
                ◎ CYLINDER<small>jars · cans</small>
              </span>
            </div>
            <div className="bc-row">
              <div>
                <p className="bc-lab"><i style={{ background: "#fdb410" }} />DIA (in)</p>
                <Field k="dia" t={t} act={act} still={still} />
              </div>
              <div>
                <p className="bc-lab"><i style={{ background: "#5ec97a" }} />H (in)</p>
                <Field k="h" t={t} act={act} still={still} />
              </div>
            </div>
            <p className="bc-lab">Unit weight (lbs)</p>
            <Field k="wt" t={t} act={act} still={still} />
            <div className="bc-fig bc-fig--unit">
              <svg viewBox={UNIT_VIEWBOX}>
                {diaOn && <G html={UNIT_BODY} />}
                {diaOn && <G html={UNIT_DIMS[0]} />}
                {hOn && <G html={UNIT_DIMS[1]} />}
              </svg>
              <p>ONE UNIT (UPRIGHT)</p>
            </div>

            <p className="bc-h">Case parameters</p>
            <div className="bc-row">
              <div>
                <p className="bc-lab">Case count</p>
                <Field k="count" t={t} act={act} fixed="12" />
              </div>
              <div>
                <p className="bc-lab">Max layers in case</p>
                <Field k="layers" t={t} act={act} fixed="2" unit />
              </div>
            </div>
            <p className="bc-lab">Carton style</p>
            <Field k="style" t={t} act={act} fixed="RSC — Regular Slotted Container" unit />
            <div className="bc-row bc-row--flute">
              <div>
                <p className="bc-lab">Board / flute</p>
                <Field k="flute" t={t} act={act} fixed={'C-Flute (5/32")'} unit />
              </div>
              <div>
                <p className="bc-lab">Thickness (in)</p>
                <Field k="thick" t={t} act={act} fixed="0.16" />
              </div>
            </div>
            <p className="bc-lab">Clearance per dim (in)</p>
            <Field k="clr" t={t} act={act} fixed="0.125" />

            <p className="bc-h">Pallet comparison</p>
            <Field k="pal" t={t} act={act} fixed={'Full (48×40")'} unit />
            <div className={`bc-go${press(T_CMP) ? " is-press" : ""}`}>⚖ COMPARE ON PALLET</div>
          </div>

          {/* ---------------- right: results ---------------- */}
          <div className="bc-right">
            <div className="bc-fig bc-fig--case">
              {gen ? (
                // the case drawing, built up jar by jar
                <svg viewBox={CASE_VIEWBOX}>
                  <G html={CASE_BACK} />
                  {CASE_UNITS.slice(0, nUnits).map((u, i) => (
                    <G key={i} html={u} />
                  ))}
                  {nUnits === 12 && <G html={CASE_EDGES} />}
                  {dimsOn && CASE_DIMS.map((d, i) => <G key={i} html={d} />)}
                </svg>
              ) : (
                <div className="bc-empty">Enter primary package dimensions and a case count to generate configurations.</div>
              )}
              <p>{gen ? "CASE OD · 2 × 3 × 2 = 12 UNITS" : " "}</p>
            </div>

            <p className="bc-h">
              Case configurations <small>{gen ? "— 5 options for count 12" : ""}</small>
            </p>
            <div className="bc-tbl bc-tbl--cfg">
              <div className="bc-tr bc-tr--head">
                <span>✓</span>
                <span>Arrangement</span>
                <span>Case OD (in)</span>
                <span>Case wt</span>
                <span>Board wt</span>
                <span>Cube (ft³)</span>
                <span />
              </div>
              {CFG.map((r, i) => (
                <div
                  key={r[0] + r[1]}
                  className={`bc-tr${still || t > T_GEN + i * 130 ? " is-in" : ""}${i === 0 && gen ? " is-sel" : ""}`}
                >
                  <span><i className="bc-cb" /></span>
                  <span className="bc-arr">{r[0]}</span>
                  <span>{r[1]}</span>
                  <span>{r[2]}</span>
                  <span className="bc-dim">{r[3]}</span>
                  <span className="bc-dim">{r[4]}</span>
                  <span><b className="bc-use">USE →</b></span>
                </div>
              ))}
            </div>

            <p className={`bc-h${cmp ? "" : " is-faint"}`}>
              Pallet-level comparison <small>{cmp ? '— Full (48×40") · max height 52in' : ""}</small>
            </p>
            <div className="bc-tbl bc-tbl--cmp">
              <div className={`bc-tr bc-tr--head${cmp ? "" : " is-faint"}`}>
                <span>Arrangement</span>
                <span>Case OD (in)</span>
                <span>Cases /layer</span>
                <span>Layers</span>
                <span>Cases /pallet</span>
                <span>Units /pallet</span>
                <span>Area eff</span>
                <span />
              </div>
              {CMP.map((r, i) => {
                const top = r[1] && best;
                return (
                  <div
                    key={r[0] + r[2]}
                    className={`bc-tr${still || t > T_CMP_ROWS + i * 150 ? " is-in" : ""}${top ? " is-best" : ""}`}
                  >
                    <span className="bc-arr">
                      {r[0]}
                      {top && <em> ★ BEST</em>}
                    </span>
                    <span>{r[2]}</span>
                    <span>{r[3]}</span>
                    <span>{r[4]}</span>
                    <span>{r[5]}</span>
                    <span className={`bc-units${top ? " is-best" : ""}`}>{r[6]}</span>
                    <span className="bc-dim">{r[7]}</span>
                    <span>
                      <b className={`bc-use${i === 0 && use ? " is-go" : ""}`}>USE →</b>
                    </span>
                  </div>
                );
              })}
            </div>
            <p className={`bc-note${use ? " is-on" : ""}`}>
              USE → sends the case and pallet straight to the pallet pattern builder.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
