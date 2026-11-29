"use client";

// components/showcase/OutputSlide.js
// Slide 2 of the home showcase: ranked pattern output for the sample case
// (9.5 x 7 x 5 in on a 48 x 40 pallet, 52 in max stack height -> 9 high).
// Headline numbers count up, ranked rows slide in, the top pattern is picked.
// The rows are the real top four from the Betsel Stack engine, see ./sample.js:
//   28: Split 16/12 (0°/90°) · 90° both sides  (interlocking blocks)
//   27: Split 12/15, Split 10/17, Split 11/16
// Cubic Eff% = case footprint / pallet area, as in the app's pattern table.
// t (ms) comes from the showcase clock in HomeShowcase.js.

import { SAMPLE, PATTERNS, BEST, TI, HI, TOTAL } from "./sample";

export const OUTPUT_MS = 9000;

const ROWS = PATTERNS;

const KPIS = [
  { label: "Cases/Layer (TI)", value: TI, dec: 0 },
  { label: "Layers High (HI)", value: HI, dec: 0 },
  { label: "Total Cases", value: TOTAL, dec: 0 },
  { label: "Cubic Eff", value: Number(BEST.eff), dec: 2, suffix: "%" },
];

function Mini({ cells }) {
  return (
    <svg viewBox="-1 -1 50 42" className="bo-mini">
      <rect x="0" y="0" width="48" height="40" rx="1" fill="rgba(196,140,62,.25)" stroke="rgba(196,140,62,.7)" strokeWidth=".8" />
      {cells.map(([x, y, w, h], i) => (
        <rect key={i} x={x + 0.35} y={y + 0.35} width={w - 0.7} height={h - 0.7} rx=".6" fill="#3a78d8" stroke="#16294d" strokeWidth=".6" />
      ))}
    </svg>
  );
}

const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);

export default function OutputSlide({ t = 0, still }) {
  const pick = still || t > 4300;

  return (
    <div className="bo" aria-hidden="true">
      <div className="bo-top">
        <div>
          <p className="bo-kick">Ranked patterns</p>
          <p className="bo-title">12pk Eggs Optimization</p>
        </div>
        <div className="bo-tags">
          <span>Case {SAMPLE.caseL}&times;{SAMPLE.caseW}&times;{SAMPLE.caseH} in</span>
          <span>Pallet 48&times;40</span>
          <span>Max 52 in</span>
        </div>
      </div>

      <div className="bo-kpis">
        {KPIS.map((k, i) => {
          const p = ease((t - 300 - i * 120) / 1300);
          const v = (k.value * p).toFixed(k.dec);
          return (
            <div className="bo-kpi" key={k.label}>
              <p>{k.label}</p>
              <b>
                {v}
                {k.suffix}
              </b>
            </div>
          );
        })}
      </div>

      <div className="bo-table">
        <div className="bo-row bo-row--head">
          <span>#</span>
          <span>Layer</span>
          <span>Pattern</span>
          <span>TI</span>
          <span>HI</span>
          <span>Total</span>
          <span>Cubic Eff%</span>
        </div>
        {ROWS.map((r, i) => {
          const shown = still || t > 1500 + i * 420;
          return (
            <div
              key={r.name}
              className={`bo-row${shown ? " is-in" : ""}${i === 0 && pick ? " is-pick" : ""}`}
            >
              <span className="bo-rank">{i + 1}</span>
              <span>
                <Mini cells={r.cells} />
              </span>
              <span className="bo-name">
                {r.name}
                {i === 0 && <em className="bo-best">Best fit</em>}
              </span>
              <span>{r.ti}</span>
              <span>{HI}</span>
              <span>{r.ti * HI}</span>
              <span className="bo-eff">
                <i style={{ "--p": Number(r.eff) / 100 }} />
                {r.eff}%
              </span>
            </div>
          );
        })}
      </div>

      <div className={`bo-foot${pick ? " is-on" : ""}`}>
        <span>Unit Load+Pallet 48 &times; 40 &times; 50.5 in</span>
        <span>UL+Pallet Cube 56.11 ft&sup3;</span>
        <span>53&apos; Reefer &middot; 26 pallets/truck</span>
      </div>
    </div>
  );
}
