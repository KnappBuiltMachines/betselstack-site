"use client";
// Renders a qualification plan document (from composeDocument) as HTML "paper".
// The PDF exporter draws from the exact same section model.

function RatingBlock({ b }) {
  const max = Math.max(Number(b.max) || 1, 1);
  const [t1, t2] = b.thresholds || [10, 20];
  const pct = (v) => `${Math.min(100, Math.max(0, (v / max) * 100))}%`;
  const lvl = String(b.level || "Low").toLowerCase();
  return (
    <div className={`qp-rating qp-rating--${lvl}`}>
      <div className="qp-rating__badge">
        <span>{b.label || "Risk rating"}</span>
        <strong>{b.level}</strong>
      </div>
      <div className="qp-rating__body">
        <div className="qp-rating__score">
          <strong>{Number(b.score).toString()}</strong> of {Number(b.max).toString()} points
          {b.caption && <em> &middot; {b.caption}</em>}
        </div>
        <div className="qp-rating__bar" aria-hidden="true">
          <i className="qp-rating__band qp-rating__band--low" style={{ width: pct(t1) }} />
          <i className="qp-rating__band qp-rating__band--medium" style={{ width: `calc(${pct(t2)} - ${pct(t1)})` }} />
          <i className="qp-rating__band qp-rating__band--high" style={{ flex: 1 }} />
          <b className="qp-rating__mark" style={{ left: pct(b.score) }} />
        </div>
        {b.scale && <div className="qp-rating__scale">{b.scale}</div>}
      </div>
    </div>
  );
}

function Block({ b, secNum }) {
  if (b.type === "p") return <p className="qp-p">{b.text}</p>;
  if (b.type === "h") return <h3 className="qp-h">{b.text}</h3>;
  if (b.type === "rating") return <RatingBlock b={b} />;
  if (b.type === "note") return <p className="qp-note">{b.text}</p>;
  if (b.type === "list") {
    const Tag = b.ordered ? "ol" : "ul";
    return (
      <Tag className="qp-list">
        {b.items.map((it, k) => (
          <li key={k}>{it}</li>
        ))}
      </Tag>
    );
  }
  if (b.type === "kv") {
    return (
      <table className="qp-kv">
        <tbody>
          {b.rows.map(([k, v]) => (
            <tr key={k}>
              <th>{k}</th>
              <td>{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (b.type === "table") {
    return (
      <div className="qp-table-wrap">
        <table className={`qp-table ${b.signature ? "qp-table--sign" : ""}`}>
          <thead>
            <tr>
              {b.columns.map((c) => (
                <th key={c.label} style={{ width: `${c.w}%` }}>{c.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {b.rows.map((r, k) => (
              <tr key={`${secNum}-${k}`}>
                {r.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return null;
}

export default function DocumentView({ doc, branding }) {
  const { header, sections } = doc;
  const b = branding || {};
  return (
    <article className="qp-paper" style={b.brandColor ? { "--qp-brand": b.brandColor } : undefined}>
      {(b.logoDataUrl || b.companyName) && (
        <div className="qp-paper__brand">
          {b.logoDataUrl && <img className="qp-paper__logo" src={b.logoDataUrl} alt={b.companyName ? `${b.companyName} logo` : "Company logo"} />}
          {b.companyName && <span className="qp-paper__company">{b.companyName}</span>}
        </div>
      )}
      <header className="qp-paper__head">
        <div>
          <div className="qp-paper__eyebrow">{b.reportTitle || "Packaging Qualification Plan"}</div>
          <h1 className="qp-paper__title">{header.title}</h1>
        </div>
        <div className="qp-paper__id">
          <div className="qp-paper__num">{header.planNumber}</div>
          <div>Rev {header.revision} &middot; {header.date}</div>
        </div>
      </header>

      <table className="qp-kv qp-kv--grid">
        <tbody>
          {Array.from({ length: Math.ceil(header.kv.length / 2) }).map((_, r) => (
            <tr key={r}>
              {header.kv.slice(r * 2, r * 2 + 2).map(([k, v]) => (
                <FragmentKV key={k} k={k} v={v} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {sections.map((s) => (
        <section key={s.num} className="qp-sec">
          <h2>
            <span>{s.num}.</span> {s.title}
          </h2>
          {s.blocks.map((b, k) => (
            <Block key={k} b={b} secNum={s.num} />
          ))}
        </section>
      ))}

      <footer className="qp-paper__foot">
        <span>{header.status} &nbsp;|&nbsp; {b.footerText || "Uncontrolled when printed"}</span>
        <span>{header.planNumber} Rev {header.revision}</span>
      </footer>
    </article>
  );
}

function FragmentKV({ k, v }) {
  return (
    <>
      <th>{k}</th>
      <td>{v}</td>
    </>
  );
}
