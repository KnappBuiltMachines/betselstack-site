// app/new-features/page.js — "New Features" tab (hub)
// One card per new tool; each links to its own sub-page:
//   /new-features/qualification-plans   Packaging Qualification Plans (Beta)
//   /new-features/student-edition       Free Student Edition + Simulation Mode

import Link from "next/link";
import "./new-features.css";

export const metadata = {
  title: "New Features",
  description:
    "New in Betsel Stack: Packaging Qualification Plans (Beta), included with every subscription, and a free Student Edition with a graded Simulation Mode for packaging students and educators.",
  alternates: { canonical: "/new-features" },
};

const FEATURES = [
  {
    href: "/new-features/qualification-plans",
    badges: ["Beta", "Included with your subscription"],
    title: "Packaging Qualification Plans",
    body:
      "Answer a few questions about the change, the materials and how it ships. Betsel Stack writes a numbered plan with a risk level, recommended tests, line trials, electronic sign-off and recorded results.",
    points: ["Risk level and test plan in minutes", "Electronic approvals with date and time", "Branded PDF export"],
    img: "/new-features/qp-document.jpg",
    alt: "A Betsel Stack packaging qualification plan document",
    cta: "See how Qualification Plans works",
  },
  {
    href: "/new-features/student-edition",
    badges: ["Free", "Students & educators"],
    title: "Student Edition",
    body:
      "Free with a school email. Students get the full pallet pattern tools plus a Simulation Mode with ten real-world packaging scenarios, graded step by step, with a PDF report professors can verify.",
    points: ["Same tools as the paid plans", "10 graded, story-driven scenarios", "Verifiable PDF grade reports"],
    img: "/screenshots/builder.jpg",
    alt: "Betsel Stack pallet builder",
    cta: "See what students get",
  },
];

export default function NewFeaturesPage() {
  return (
    <div className="nf">
      <section className="section nf-hero">
        <div className="container">
          <p className="eyebrow">New Features</p>
          <h1 className="nf-title">More packaging tools, built for the people who need them.</h1>
          <p className="lead">
            Betsel Stack started with pallet patterns. Now the team is building the next set of
            tools packaging engineers reach for every day &mdash; simple, practical, and ready for
            real-world work. Here&rsquo;s what&rsquo;s new.
          </p>
        </div>
      </section>

      <section className="nf-feature">
        <div className="container">
          <div className="nf-hub">
            {FEATURES.map((f) => (
              <Link key={f.href} href={f.href} className="nf-hub__card">
                <div className="nf-hub__img">
                  <img src={f.img} alt={f.alt} loading="eager" decoding="async" />
                </div>
                <div className="nf-hub__body">
                  <div className="nf-badges">
                    {f.badges.map((b, i) => (
                      <span key={b} className={`nf-badge${i === 0 ? " nf-badge--beta" : ""}`}>{b}</span>
                    ))}
                  </div>
                  <h2>{f.title}</h2>
                  <p>{f.body}</p>
                  <ul>
                    {f.points.map((p) => <li key={p}>{p}</li>)}
                  </ul>
                  <span className="nf-hub__cta">{f.cta} &rarr;</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band nf-more">
            <p className="eyebrow">More on the way</p>
            <h2>These are the first of many.</h2>
            <p>
              The Betsel Stack team is building more tools to make packaging engineering easier,
              faster and more accessible. New features will appear here as they&rsquo;re released.
            </p>
            <div className="nf-included__btns" style={{ justifyContent: "center" }}>
              <Link href="/signup" className="btn btn--primary">Try Betsel Stack free</Link>
              <Link href="/contact" className="btn btn--ghost">Suggest a feature</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
