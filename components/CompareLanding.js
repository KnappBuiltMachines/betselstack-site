// components/CompareLanding.js
// Shared layout for the comparison pages under /compare/. Each page passes its
// own copy; this file owns the structure, styling (prefixed .bsa-* classes),
// structured data (FAQ + breadcrumbs) and CTAs.
//
// Table: `columns` is the header row after the label column (Betsel Stack is
// always first and highlighted); each row is [label, ...one cell per column].
// `sections` are extra prose blocks: { id?, h, paras: [..], list?: [..] }.

const SITE = "https://www.betselstack.com";

export default function CompareLanding({
  path,
  crumb,
  eyebrow,
  h1,
  h1Hl,
  lede,
  cardsHeading,
  cards,
  tableHeading,
  columns,
  rows,
  sectionsBeforeTable = [],
  sections = [],
  fairHeading,
  fairBody,
  faq,
  related = [],
  finalHeading,
}) {
  const jsonld = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Betsel Stack", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: crumb, item: `${SITE}${path}` },
        ],
      },
    ],
  };

  return (
    <div className="bsa-root">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonld) }} />
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <section className="bsa-hero">
        <div className="bsa-hero-copy">
          <span className="bsa-eyebrow">{eyebrow}</span>
          <h1 className="bsa-h1">
            {h1} {h1Hl ? <span className="bsa-hl">{h1Hl}</span> : null}
          </h1>
          <p className="bsa-lede">{lede}</p>
          <div className="bsa-cta-row">
            <a className="bsa-btn bsa-btn-primary" href="/signup">Start your 7-day free trial</a>
            <a className="bsa-btn bsa-btn-ghost" href="#compare">See the comparison</a>
          </div>
          <p className="bsa-fineprint">$29/month after trial · or $279/year · no credit card · no demo call</p>
        </div>
        <div className="bsa-hero-art" aria-hidden="true">
          <PalletSVG />
        </div>
      </section>

      {sectionsBeforeTable.map((s) => <Prose key={s.h} s={s} />)}

      {cards?.length ? (
        <section className="bsa-section">
          <h2 className="bsa-h2">{cardsHeading}</h2>
          <div className="bsa-grid">
            {cards.map(([k, v]) => (
              <div className="bsa-card" key={k}>
                <h3 className="bsa-card-k">{k}</h3>
                <p className="bsa-card-v">{v}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="bsa-section" id="compare">
        <h2 className="bsa-h2">{tableHeading}</h2>
        <div className="bsa-table-wrap">
          <table className="bsa-table">
            <thead>
              <tr>
                <th className="bsa-th-label"><span className="sr-only">Feature</span></th>
                {columns.map((c, i) => (
                  <th key={c} className={i === 0 ? "bsa-th-us" : undefined}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, ...cells]) => (
                <tr key={label}>
                  <td className="bsa-td-label">{label}</td>
                  {cells.map((c, i) => (
                    <td key={i} className={i === 0 ? "bsa-td-us" : "bsa-td-them"}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="bsa-note">
          Comparison based on publicly available product information as of December 2026.
          Features and pricing change, so check each vendor for current details. All product
          names are trademarks of their respective owners; Betsel Stack is not affiliated with
          or endorsed by them.
        </p>
      </section>

      {sections.map((s) => <Prose key={s.h} s={s} />)}

      {fairHeading ? (
        <section className="bsa-section bsa-fair">
          <h2 className="bsa-h2">{fairHeading}</h2>
          <p className="bsa-body">{fairBody}</p>
        </section>
      ) : null}

      <section className="bsa-section">
        <h2 className="bsa-h2">Common questions</h2>
        <div className="bsa-faq">
          {faq.map((f) => (
            <div className="bsa-faq-item" key={f.q}>
              <h3 className="bsa-faq-q">{f.q}</h3>
              <p className="bsa-faq-a">{f.a}</p>
            </div>
          ))}
        </div>
        {related.length ? (
          <p className="bsa-related">
            Related:{" "}
            {related.map(([href, label], i) => (
              <span key={href}>
                {i ? " · " : ""}
                <a href={href}>{label}</a>
              </span>
            ))}
          </p>
        ) : null}
      </section>

      <section className="bsa-final">
        <h2 className="bsa-final-h">{finalHeading}</h2>
        <a className="bsa-btn bsa-btn-primary bsa-btn-lg" href="/signup">Start your 7-day free trial</a>
      </section>
    </div>
  );
}

function Prose({ s }) {
  return (
    <section className="bsa-section bsa-prose" id={s.id}>
      <h2 className="bsa-h2">{s.h}</h2>
      {s.paras?.map((p, i) => <p key={i}>{p}</p>)}
      {s.list?.length ? (
        <ul>
          {s.list.map((li, i) => (
            <li key={i}>
              {Array.isArray(li) ? (
                <>
                  <strong>{li[0]}</strong> {li[1]}
                </>
              ) : (
                li
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {s.after?.map((p, i) => <p key={`a${i}`}>{p}</p>)}
    </section>
  );
}

function PalletSVG() {
  const cases = [
    [12, 12, 84, 40],
    [100, 12, 40, 84],
    [12, 56, 40, 84],
    [56, 100, 84, 40],
    [96, 56, 44, 40],
    [12, 144, 84, 40],
    [100, 144, 40, 40],
  ];
  return (
    <svg viewBox="0 0 152 200" className="bsa-svg" role="img">
      <rect x="4" y="4" width="144" height="192" rx="6" className="bsa-pallet" />
      {cases.map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="3" className="bsa-case" />
      ))}
    </svg>
  );
}

const CSS = `
.bsa-root{
  --bsa-bg:#0b0c0e; --bsa-panel:#141619; --bsa-panel2:#181a1e;
  --bsa-line:#26282c; --bsa-text:#ededee; --bsa-muted:#8d9199;
  --bsa-accent:#fba90f; --bsa-accent-ink:#0b0c0e;
  background:var(--bsa-bg); color:var(--bsa-text);
  font-family:'Inter',ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;
  line-height:1.6; -webkit-font-smoothing:antialiased;
}
.bsa-root *{box-sizing:border-box;}
.bsa-hero{max-width:1080px;margin:0 auto;padding:80px 24px 40px;display:grid;grid-template-columns:1.25fr 1fr;gap:48px;align-items:center;}
.bsa-eyebrow{display:inline-block;font-size:12px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--bsa-accent);margin-bottom:18px;}
.bsa-h1{font-size:clamp(34px,5vw,52px);line-height:1.05;letter-spacing:-0.02em;font-weight:800;margin:0 0 20px;}
.bsa-hl{color:var(--bsa-accent);}
.bsa-lede{font-size:clamp(16px,1.6vw,19px);color:var(--bsa-muted);max-width:52ch;margin:0 0 28px;}
.bsa-cta-row{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:14px;}
.bsa-btn{display:inline-block;padding:14px 22px;border-radius:10px;font-weight:700;font-size:15px;text-decoration:none;transition:transform .08s ease,filter .15s ease;}
.bsa-btn:focus-visible{outline:3px solid var(--bsa-accent);outline-offset:2px;}
.bsa-btn-primary{background:var(--bsa-accent);color:var(--bsa-accent-ink);}
.bsa-btn-primary:hover{filter:brightness(1.06);transform:translateY(-1px);}
.bsa-btn-ghost{background:transparent;color:var(--bsa-text);border:1px solid var(--bsa-line);}
.bsa-btn-ghost:hover{border-color:var(--bsa-accent);}
.bsa-btn-lg{padding:16px 30px;font-size:17px;}
.bsa-fineprint{font-size:13px;color:var(--bsa-muted);margin:0;}
.bsa-hero-art{display:flex;justify-content:center;}
.bsa-svg{width:min(100%,280px);height:auto;}
.bsa-pallet{fill:var(--bsa-panel);stroke:var(--bsa-line);stroke-width:1.5;}
.bsa-case{fill:none;stroke:var(--bsa-accent);stroke-width:2;opacity:.9;}
.bsa-section{max-width:1080px;margin:0 auto;padding:40px 24px;}
.bsa-h2{font-size:clamp(24px,3vw,34px);letter-spacing:-0.01em;font-weight:800;margin:0 0 24px;}
.bsa-prose p,.bsa-prose li{color:var(--bsa-muted);font-size:17px;max-width:74ch;}
.bsa-prose p{margin:0 0 16px;}
.bsa-prose ul{margin:0 0 16px;padding-left:22px;}
.bsa-prose li{margin:0 0 10px;}
.bsa-prose strong{color:var(--bsa-text);}
.bsa-prose a,.bsa-related a{color:var(--bsa-accent);text-decoration:none;}
.bsa-prose a:hover,.bsa-related a:hover{text-decoration:underline;}
.bsa-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:18px;}
.bsa-card{background:var(--bsa-panel);border:1px solid var(--bsa-line);border-radius:14px;padding:24px;}
.bsa-card-k{font-size:18px;font-weight:700;margin:0 0 8px;color:var(--bsa-text);}
.bsa-card-v{margin:0;color:var(--bsa-muted);font-size:15px;}
.bsa-table-wrap{overflow-x:auto;border:1px solid var(--bsa-line);border-radius:14px;}
.bsa-table{width:100%;border-collapse:collapse;min-width:680px;}
.bsa-table th,.bsa-table td{text-align:left;padding:16px 18px;vertical-align:top;font-size:15px;}
.bsa-table thead th{font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:var(--bsa-muted);border-bottom:1px solid var(--bsa-line);}
.bsa-th-us{color:var(--bsa-accent) !important;}
.bsa-table tbody tr{border-bottom:1px solid var(--bsa-line);}
.bsa-table tbody tr:last-child{border-bottom:none;}
.bsa-td-label{font-weight:700;color:var(--bsa-text);white-space:nowrap;}
.bsa-td-us{color:var(--bsa-text);background:rgba(251,169,15,0.05);}
.bsa-td-them{color:var(--bsa-muted);}
.bsa-note{font-size:12px;color:var(--bsa-muted);margin:14px 2px 0;}
.bsa-fair .bsa-body{color:var(--bsa-muted);font-size:17px;max-width:74ch;margin:0;}
.bsa-faq{display:grid;gap:14px;}
.bsa-faq-item{background:var(--bsa-panel);border:1px solid var(--bsa-line);border-radius:12px;padding:20px 22px;}
.bsa-faq-q{font-size:16px;font-weight:700;margin:0 0 8px;}
.bsa-faq-a{margin:0;color:var(--bsa-muted);font-size:15px;}
.bsa-related{margin:24px 0 0;color:var(--bsa-muted);font-size:15px;}
.bsa-final{max-width:1032px;margin:24px auto 96px;padding:56px 24px;text-align:center;background:var(--bsa-panel2);border:1px solid var(--bsa-line);border-radius:18px;}
.bsa-final-h{font-size:clamp(24px,3.2vw,36px);font-weight:800;letter-spacing:-0.01em;margin:0 0 24px;}
.bsa-root .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0;}
@media (max-width:820px){
  .bsa-hero{grid-template-columns:1fr;padding-top:56px;}
  .bsa-hero-art{display:none;}
  .bsa-grid{grid-template-columns:1fr;}
  .bsa-final{margin-left:24px;margin-right:24px;}
}
@media (prefers-reduced-motion:reduce){.bsa-btn{transition:none;}}
`;
