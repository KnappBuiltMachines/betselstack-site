"use client";

// components/tools/CasesPerPalletCalculator.js
// Free Cases per Pallet (Ti-Hi) Calculator (public, no login) at
// /tools/cases-per-pallet-calculator. Math lives in lib/pallet/tihi.js.
// Inputs are kept in the units shown on screen and converted to inches / lbs
// before calculating. Reuses the .csc-* styles from app/tools/tools.css.

import { useMemo, useState } from "react";
import Link from "next/link";
import { calcCasesPerPallet, PALLET_PRESETS } from "@/lib/pallet/tihi";

const MM = 25.4;
const KG = 0.453592;
const r1 = (x) => Math.round(x * 10) / 10;
const r2 = (x) => Math.round(x * 100) / 100;
const num = (v) => {
  const n = parseFloat(v);
  return isFinite(n) ? n : 0;
};

// Starting example so the page shows a real result on first load.
const START = {
  caseL: "16", caseW: "12", caseH: "10", caseWt: "20",
  palL: "48", palW: "40", palH: "5.5", overhang: "0", maxH: "60", maxWt: "", palWt: "",
};
const LEN_KEYS = ["caseL", "caseW", "caseH", "palL", "palW", "palH", "overhang", "maxH"];
const WT_KEYS = ["caseWt", "maxWt", "palWt"];

export default function CasesPerPalletCalculator() {
  const [metric, setMetric] = useState(false);
  const [v, setV] = useState(START);
  const [preset, setPreset] = useState("48x40");
  const [selKey, setSelKey] = useState(null);

  const lenU = metric ? "mm" : "in";
  const wtU = metric ? "kg" : "lbs";
  const toIn = (x) => (metric ? x / MM : x);
  const toLb = (x) => (metric ? x / KG : x);
  const showLen = (inches) => (metric ? Math.round(inches * MM) : r1(inches));
  const showWt = (lbs) => (metric ? Math.round(lbs * KG) : Math.round(lbs));

  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const switchUnits = (toMetric) => {
    if (toMetric === metric) return;
    const conv = (x, f) => (x === "" ? "" : String(toMetric ? Math.round(num(x) * f) : r2(num(x) * f)));
    setV((s) => {
      const n = { ...s };
      LEN_KEYS.forEach((k) => (n[k] = conv(s[k], toMetric ? MM : 1 / MM)));
      WT_KEYS.forEach((k) => (n[k] = conv(s[k], toMetric ? KG : 1 / KG)));
      return n;
    });
    setMetric(toMetric);
  };

  const pickPreset = (id) => {
    setPreset(id);
    const p = PALLET_PRESETS.find((x) => x.id === id);
    if (p && p.L) {
      setV((s) => ({
        ...s,
        palL: String(metric ? Math.round(p.L * MM) : r2(p.L)),
        palW: String(metric ? Math.round(p.W * MM) : r2(p.W)),
      }));
    }
  };

  const results = useMemo(
    () =>
      calcCasesPerPallet({
        caseL: toIn(num(v.caseL)),
        caseW: toIn(num(v.caseW)),
        caseH: toIn(num(v.caseH)),
        caseWt: toLb(num(v.caseWt)),
        palL: toIn(num(v.palL)),
        palW: toIn(num(v.palW)),
        palH: toIn(num(v.palH)),
        overhang: toIn(num(v.overhang)),
        maxH: toIn(num(v.maxH)),
        maxWt: toLb(num(v.maxWt)),
        palWt: toLb(num(v.palWt)),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [v, metric]
  );

  const selected = results.find((r) => r.key === selKey) || results[0] || null;
  const best = results[0] || null;
  const palL = toIn(num(v.palL));
  const palW = toIn(num(v.palW));

  return (
    <div className="csc">
      {/* ─────────── Inputs ─────────── */}
      <div className="csc-panel csc-inputs">
        <div className="csc-row csc-row--between">
          <p className="csc-step">1 &middot; Your case</p>
          <div className="csc-seg" role="group" aria-label="Units">
            <button type="button" className={!metric ? "is-on" : ""} onClick={() => switchUnits(false)}>in / lbs</button>
            <button type="button" className={metric ? "is-on" : ""} onClick={() => switchUnits(true)}>mm / kg</button>
          </div>
        </div>
        <div className="csc-grid3">
          <label><span>Length ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.caseL} onChange={set("caseL")} /></label>
          <label><span>Width ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.caseW} onChange={set("caseW")} /></label>
          <label><span>Height ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.caseH} onChange={set("caseH")} /></label>
        </div>
        <label className="csc-full">
          <span>Case weight ({wtU}) &middot; optional</span>
          <input type="number" inputMode="decimal" min="0" step="any" value={v.caseWt} onChange={set("caseWt")} />
        </label>

        <p className="csc-step">2 &middot; Your pallet</p>
        <label className="csc-full">
          <span>Pallet size</span>
          <select value={preset} onChange={(e) => pickPreset(e.target.value)}>
            {PALLET_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </select>
        </label>
        <div className="csc-grid3">
          <label><span>Length ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.palL} onChange={(e) => { setPreset("custom"); set("palL")(e); }} /></label>
          <label><span>Width ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.palW} onChange={(e) => { setPreset("custom"); set("palW")(e); }} /></label>
          <label><span>Height ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.palH} onChange={set("palH")} /></label>
        </div>

        <p className="csc-step">3 &middot; Limits</p>
        <div className="csc-grid2">
          <label><span>Max load height ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.maxH} onChange={set("maxH")} title="Total height including the pallet" /></label>
          <label><span>Overhang per side ({lenU})</span><input type="number" inputMode="decimal" min="0" step="any" value={v.overhang} onChange={set("overhang")} /></label>
        </div>
        <div className="csc-grid2">
          <label><span>Max case weight on pallet ({wtU})</span><input type="number" inputMode="decimal" min="0" step="any" placeholder="none" value={v.maxWt} onChange={set("maxWt")} /></label>
          <label><span>Pallet weight ({wtU})</span><input type="number" inputMode="decimal" min="0" step="any" placeholder="optional" value={v.palWt} onChange={set("palWt")} /></label>
        </div>
        <p className="csc-fine">Max load height includes the pallet. Cases stay upright (this side up).</p>
      </div>

      {/* ─────────── Results ─────────── */}
      <div className="csc-panel csc-results">
        <div className="csc-row csc-row--between">
          <p className="csc-step">4 &middot; Cases per pallet</p>
          {best ? <p className="csc-count" aria-live="polite">Best: Ti {best.ti} &times; Hi {best.hi} = <strong>{best.total} cases</strong></p> : null}
        </div>

        {!selected ? (
          <p className="csc-empty">Enter your case size, pallet size and max load height to see cases per pallet.</p>
        ) : (
          <>
            <div className="cpp-stats">
              <Stat k="Cases per layer (Ti)" v={selected.ti} />
              <Stat k="Layers (Hi)" v={selected.hi} />
              <Stat k="Cases per pallet" v={selected.total} hl />
              <Stat k="Load height" v={`${showLen(selected.loadH)} ${lenU}`} />
              <Stat k={selected.grossWt !== selected.netWt ? "Gross weight" : "Case weight total"} v={selected.netWt > 0 ? `${showWt(selected.grossWt)} ${wtU}` : "—"} />
              <Stat k="Pallet area used" v={`${r1(selected.areaPct)}%`} />
            </div>

            <LayerDrawing r={selected} palL={palL} palW={palW} />
            <p className="csc-fine" style={{ textAlign: "center", marginTop: -4 }}>
              Top-down view of one layer: {selected.name}
              {selected.hi > 0 ? ` · ${selected.limitedBy === "weight" ? "layers limited by weight" : "layers limited by height"}` : ""}
            </p>

            <div className="csc-tablewrap">
              <table className="csc-table">
                <thead>
                  <tr>
                    <th scope="col"><div className="cpp-th">Layer pattern<span>click to draw</span></div></th>
                    <th scope="col"><div className="cpp-th">Ti<span>per layer</span></div></th>
                    <th scope="col"><div className="cpp-th">Hi<span>layers</span></div></th>
                    <th scope="col"><div className="cpp-th">Total<span>cases</span></div></th>
                    <th scope="col"><div className="cpp-th">Cube<span>efficiency</span></div></th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => {
                    const on = r.key === selected.key;
                    return (
                      <tr
                        key={r.key}
                        className={on ? "is-sel" : ""}
                        onClick={() => setSelKey(r.key)}
                        tabIndex={0}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSelKey(r.key))}
                        aria-selected={on}
                      >
                        <td className="csc-arr">{r.name}</td>
                        <td>{r.ti}</td>
                        <td>{r.hi}</td>
                        <td><strong>{r.total}</strong></td>
                        <td className="csc-dim">{r1(r.cubePct)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="csc-fine">
              This free tool checks column-stack and two-block layouts. Interlocked, pinwheel
              and multi-block patterns can fit more cases or stack more stably, and a real
              load also depends on case strength and how it ships. Treat results as an
              engineering starting point.
            </p>
          </>
        )}

        <div className="csc-next">
          <p className="csc-next__title">Want every pattern, ranked, in 3D?</p>
          <p>
            Betsel Stack generates column-stack and interlock patterns, ranks them, handles
            mixed-case pallets and trailer loads, shows the load in 3D, and exports a branded
            PDF report.
          </p>
          <div className="csc-next__actions">
            <Link href="/signup" className="btn btn--primary">Try it free for 7 days</Link>
            <Link href="/pallet-stacking-software" className="csc-textlink">See the software &rarr;</Link>
          </div>
          <p className="csc-fine">No credit card &middot; then $29/month</p>
        </div>
      </div>
    </div>
  );
}

function Stat({ k, v, hl }) {
  return (
    <div className={`cpp-stat${hl ? " cpp-stat--hl" : ""}`}>
      <span>{k}</span>
      <strong>{v}</strong>
    </div>
  );
}

function LayerDrawing({ r, palL, palW }) {
  // Coordinates: x along pallet length, y along pallet width. The case area
  // (r.AL × r.AW) includes overhang; center the pallet inside it.
  const pad = 2;
  const W = Math.max(r.AL, palL) + pad * 2;
  const H = Math.max(r.AW, palW) + pad * 2;
  const ox = (W - r.AL) / 2;
  const oy = (H - r.AW) / 2;
  // Center the cases within the area they can use.
  const cx = (r.AL - r.usedL) / 2;
  const cy = (r.AW - r.usedW) / 2;
  const px = (W - palL) / 2;
  const py = (H - palW) / 2;
  const sw = Math.max(W, H) / 300;
  return (
    <figure className="iso-fig cpp-fig">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${r.name}: ${r.ti} cases per layer`}>
        <rect x={px} y={py} width={palL} height={palW} rx={sw * 2} fill="#3a2f20" stroke="#7a6240" strokeWidth={sw * 1.5} />
        {r.AL > palL + 0.01 ? (
          <rect x={ox} y={oy} width={r.AL} height={r.AW} fill="none" stroke="#8d9199" strokeDasharray={`${sw * 4} ${sw * 3}`} strokeWidth={sw} />
        ) : null}
        {r.rects.map(([x, y, w, h], i) => (
          <rect
            key={i}
            x={ox + cx + x + sw}
            y={oy + cy + y + sw}
            width={w - sw * 2}
            height={h - sw * 2}
            rx={sw * 1.5}
            fill={w >= h ? "rgba(251,169,15,0.22)" : "rgba(122,200,255,0.20)"}
            stroke={w >= h ? "#fba90f" : "#7ac8ff"}
            strokeWidth={sw * 1.4}
          />
        ))}
      </svg>
    </figure>
  );
}
