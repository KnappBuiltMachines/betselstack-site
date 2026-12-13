"use client";
// Wizard step: Complexity-Risk Assessment.
// Every factor shows the definition of the selected option, and the full list of
// options / points / definitions is one click away.

import {
  COMPLEXITY_GROUPS, COMPLEXITY_FACTORS, COMPLEXITY_THRESHOLDS, COMPLEXITY_SCALE_TEXT, fmtPts,
} from "@/lib/qualification/complexity";

const pct = (v, max) => `${Math.min(100, Math.max(0, (v / Math.max(max, 1)) * 100))}%`;

export default function ComplexityStep({ value, onSet, onFillLowest, onClear, assessment, risk, includeDefinitions, onIncludeDefinitions }) {
  const sel = value || {};
  const a = assessment;
  const lvl = risk.level.toLowerCase();
  const byId = Object.fromEntries(a.groups.flatMap((g) => g.factors).map((f) => [f.id, f]));

  return (
    <div className="qp-cx">
      <p className="qp-sub" style={{ marginBottom: 16 }}>
        Rate each factor for this qualification. Points add up to the plan&rsquo;s risk rating &mdash; {COMPLEXITY_SCALE_TEXT}.
        Factors left blank score 0. Open &ldquo;Definitions&rdquo; on any factor to see every option and its points.
      </p>

      <div className={`qp-cx__summary qp-riskcard--${lvl}`}>
        <div>
          <div className="qp-cx__label">Risk rating</div>
          <div className={`qp-cx__lvl qp-cx__lvl--${lvl}`}>{risk.level}</div>
        </div>
        <div className="qp-cx__meter">
          <div className="qp-cx__score">
            <strong>{fmtPts(a.score)}</strong> of {fmtPts(a.max)} pts &middot; {a.answered} of {a.total} factors rated
          </div>
          <div className="qp-cx__bar" aria-hidden="true">
            <i className="qp-cx__band qp-cx__band--low" style={{ width: pct(COMPLEXITY_THRESHOLDS.medium, a.max) }} />
            <i className="qp-cx__band qp-cx__band--medium" style={{ width: `calc(${pct(COMPLEXITY_THRESHOLDS.high, a.max)} - ${pct(COMPLEXITY_THRESHOLDS.medium, a.max)})` }} />
            <i className="qp-cx__band qp-cx__band--high" style={{ flex: 1 }} />
            <b className="qp-cx__mark" style={{ left: pct(a.score, a.max) }} />
          </div>
          <div className="qp-cx__groups">
            {a.groups.map((g) => (
              <span key={g.id}>{g.title}: <strong>{fmtPts(g.score)}</strong> / {fmtPts(g.max)}</span>
            ))}
          </div>
          {risk.overrides.map((o) => <div key={o} className="qp-hint">{o}</div>)}
          {risk.basis === "exposure" && (
            <div className="qp-hint">No factors rated yet — the rating shown comes from distribution exposure.</div>
          )}
          <div className="qp-cx__tools">
            {a.answered < a.total && (
              <button type="button" className="btn btn--ghost" onClick={onFillLowest}>Set unrated factors to the lowest option</button>
            )}
            {a.answered > 0 && (
              <button type="button" className="btn btn--ghost" onClick={onClear}>Clear all</button>
            )}
          </div>
        </div>
      </div>

      {COMPLEXITY_GROUPS.map((g) => {
        const ga = a.groups.find((x) => x.id === g.id);
        return (
          <section className="qp-cx__group" key={g.id}>
            <h3 className="qp-cx__gtitle">
              {g.title}
              <span>{fmtPts(ga.score)} / {fmtPts(ga.max)} pts</span>
            </h3>
            {COMPLEXITY_FACTORS.filter((f) => f.group === g.id).map((f) => {
              const cur = byId[f.id];
              const chosen = f.options.find((o) => o.key === sel[f.id]);
              return (
                <div className={`qp-cx__row ${chosen ? "is-set" : ""}`} key={f.id}>
                  <div className="qp-cx__info">
                    <div className="qp-cx__name">{f.name}</div>
                    <div className="qp-cx__def">
                      {chosen ? (chosen.definition || f.note) : <span className="qp-cx__unset">Not rated</span>}
                    </div>
                    <details className="qp-cx__details">
                      <summary>Definitions</summary>
                      {f.note && <p className="qp-cx__note">{f.note}</p>}
                      <ul>
                        {f.options.map((o) => (
                          <li key={o.key}>
                            <strong>{o.label}</strong> <em>{fmtPts(o.points)} pt{o.points === 1 ? "" : "s"}</em>
                            {o.definition && <> &mdash; {o.definition}</>}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </div>
                  <select className="input" value={sel[f.id] || ""} onChange={(e) => onSet(f.id, e.target.value)} aria-label={f.name}>
                    <option value="">— Select —</option>
                    {f.options.map((o) => (
                      <option key={o.key} value={o.key}>{o.label} ({fmtPts(o.points)})</option>
                    ))}
                  </select>
                  <span className="qp-cx__pts">{fmtPts(cur.points)} / {fmtPts(cur.max)}</span>
                </div>
              );
            })}
          </section>
        );
      })}

      <label className="qp-check" style={{ marginTop: 18 }}>
        <input type="checkbox" checked={includeDefinitions !== false} onChange={(e) => onIncludeDefinitions(e.target.checked)} />
        <span>Include the risk factor definitions as an appendix in the plan document</span>
      </label>
    </div>
  );
}
