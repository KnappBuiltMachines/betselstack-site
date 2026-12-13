// components/SeoLanding.js
// Shared layout for the search landing pages (/pallet-stacking-software,
// /mixed-pallet-building-software). Each page passes its own copy; this file
// owns the structure, styling (site colors), FAQ structured data and CTAs.

const SITE = "https://www.betselstack.com";

export default function SeoLanding({
  path,
  eyebrow,
  h1,
  h1Dim,
  lede,
  intro,
  features,
  shots,
  steps,
  faq,
  related,
  finalHeading,
  guide = [],
}) {
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Betsel Stack", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: eyebrow, item: `${SITE}${path}` },
    ],
  };

  return (
    <div className="bsl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify([faqSchema, crumbs]) }}
      />
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <section className="bsl-hero">
        <div className="bsl-wrap">
          <div className="bsl-eyebrow">{eyebrow}</div>
          <h1>
            {h1} {h1Dim ? <span className="bsl-dim">{h1Dim}</span> : null}
          </h1>
          <p className="bsl-lede">{lede}</p>
          <div className="bsl-cta">
            <a className="bsl-btn bsl-btn-primary" href="/signup">
              Start 7-day free trial →
            </a>
            <a className="bsl-btn bsl-btn-ghost" href="/software">
              See the software
            </a>
          </div>
          <p className="bsl-fine">7 days free · no credit card · then $29/month or $279/year</p>
        </div>
      </section>

      <section className="bsl-sec">
        <div className="bsl-wrap bsl-prose">
          {intro.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      <section className="bsl-sec">
        <div className="bsl-wrap">
          <h2>What you can do with it</h2>
          <div className="bsl-grid">
            {features.map((f) => (
              <div className="bsl-card" key={f.k}>
                <h3>{f.k}</h3>
                <p>{f.v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {guide.map((g) => (
        <section className="bsl-sec" key={g.h} id={g.id}>
          <div className="bsl-wrap bsl-prose">
            <h2>{g.h}</h2>
            {g.paras?.map((p, i) => <p key={i}>{p}</p>)}
            {g.list?.length ? (
              <ul className="bsl-list">
                {g.list.map(([k, v]) => (
                  <li key={k}><strong>{k}</strong> {v}</li>
                ))}
              </ul>
            ) : null}
            {g.after?.map((p, i) => <p key={`a${i}`}>{p}</p>)}
          </div>
        </section>
      ))}

      {shots?.length ? (
        <section className="bsl-sec">
          <div className="bsl-wrap bsl-shots">
            {shots.map((s) => (
              <figure key={s.src}>
                <img src={s.src} alt={s.alt} loading="lazy" />
                <figcaption>{s.caption}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      <section className="bsl-sec">
        <div className="bsl-wrap">
          <h2>How it works</h2>
          <ol className="bsl-steps">
            {steps.map((s, i) => (
              <li key={i}>
                <span className="bsl-num">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{s.k}</h3>
                  <p>{s.v}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bsl-sec">
        <div className="bsl-wrap">
          <h2>Common questions</h2>
          <div className="bsl-faq">
            {faq.map((f) => (
              <div className="bsl-faq-item" key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </div>
          {related?.length ? (
            <p className="bsl-related">
              Related:{" "}
              {related.map(([href, label], i) => (
                <span key={href}>
                  {i ? " · " : ""}
                  <a href={href}>{label}</a>
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </section>

      <section className="bsl-wrap">
        <div className="bsl-final">
          <h2>{finalHeading}</h2>
          <a className="bsl-btn bsl-btn-primary bsl-btn-lg" href="/signup">
            Start your 7-day free trial
          </a>
        </div>
      </section>
    </div>
  );
}

const CSS = `
.bsl{
  --bg:#0b0c0e;--panel:#141619;--line:#26282c;--amber:#fba90f;
  --text:#ededee;--muted:#8d9199;
  background:var(--bg);color:var(--text);line-height:1.6;
  font-family:'Inter',system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;
}
.bsl *{box-sizing:border-box}
.bsl-wrap{max-width:1080px;margin:0 auto;padding:0 24px}
.bsl-hero{padding:88px 0 40px}
.bsl-eyebrow{font-size:12px;letter-spacing:.18em;text-transform:uppercase;font-weight:700;color:var(--amber);margin-bottom:18px}
.bsl h1{font-size:clamp(34px,5vw,56px);line-height:1.05;letter-spacing:-.02em;font-weight:700;margin:0 0 20px;max-width:18ch}
.bsl-dim{color:var(--muted)}
.bsl-lede{font-size:clamp(16px,1.6vw,19px);color:var(--muted);max-width:60ch;margin:0 0 28px}
.bsl-cta{display:flex;flex-wrap:wrap;gap:14px;margin-bottom:14px}
.bsl-btn{display:inline-block;padding:14px 22px;border-radius:10px;font-weight:700;font-size:15px;text-decoration:none;transition:filter .15s ease,transform .08s ease}
.bsl-btn:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.bsl-btn-primary{background:var(--amber);color:#0b0c0e}
.bsl-btn-primary:hover{filter:brightness(1.06);transform:translateY(-1px)}
.bsl-btn-ghost{color:var(--text);border:1px solid var(--line)}
.bsl-btn-ghost:hover{border-color:var(--amber)}
.bsl-btn-lg{padding:16px 30px;font-size:17px}
.bsl-fine{font-size:13px;color:var(--muted);margin:0}
.bsl-sec{padding:40px 0}
.bsl h2{font-size:clamp(24px,3vw,34px);letter-spacing:-.01em;font-weight:700;margin:0 0 24px}
.bsl-prose p{color:var(--muted);font-size:17px;max-width:72ch;margin:0 0 16px}
.bsl-list{margin:0 0 16px;padding-left:22px;max-width:72ch}
.bsl-list li{color:var(--muted);font-size:17px;margin:0 0 10px}
.bsl-list strong,.bsl-prose strong{color:var(--text)}
.bsl-prose h2{margin-top:8px}
.bsl-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}
.bsl-card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:24px}
.bsl-card h3{font-size:18px;margin:0 0 8px}
.bsl-card p{margin:0;color:var(--muted);font-size:15px}
.bsl-shots{display:grid;grid-template-columns:repeat(2,1fr);gap:18px}
.bsl-shots figure{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:14px;overflow:hidden}
.bsl-shots img{display:block;width:100%;aspect-ratio:16/10;object-fit:contain;background:var(--bg)}
.bsl-shots figcaption{padding:12px 16px;font-size:14px;color:var(--muted)}
.bsl-steps{list-style:none;margin:0;padding:0;display:grid;gap:14px}
.bsl-steps li{display:flex;gap:18px;align-items:flex-start;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px 22px}
.bsl-num{font-family:'JetBrains Mono',ui-monospace,Menlo,monospace;color:var(--amber);font-weight:700}
.bsl-steps h3{margin:0 0 4px;font-size:17px}
.bsl-steps p{margin:0;color:var(--muted);font-size:15px}
.bsl-faq{display:grid;gap:14px}
.bsl-faq-item{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:20px 22px}
.bsl-faq-item h3{font-size:16px;margin:0 0 8px}
.bsl-faq-item p{margin:0;color:var(--muted);font-size:15px}
.bsl-related{margin:24px 0 0;color:var(--muted);font-size:15px}
.bsl-related a{color:var(--amber);text-decoration:none}
.bsl-related a:hover{text-decoration:underline}
.bsl-final{margin:24px 0 96px;padding:56px 24px;text-align:center;background:var(--panel);border:1px solid var(--line);border-radius:18px}
@media (max-width:820px){.bsl-grid,.bsl-shots{grid-template-columns:1fr}.bsl-hero{padding-top:56px}}
@media (prefers-reduced-motion:reduce){.bsl-btn{transition:none}}
`;
