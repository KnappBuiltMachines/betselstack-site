// app/new-features/qualification-plans/page.js — New Features › Qualification Plans
// Explains the Packaging Qualification Plans tool (Beta) to packaging engineers.
// Screenshots live in /public/new-features/ and show sample data.

import Link from "next/link";
import "../new-features.css";

export const metadata = {
  title: "Packaging Qualification Plans",
  description:
    "New in Betsel Stack: Packaging Qualification Plans (Beta). Build numbered, searchable qualification plans with risk levels, test recommendations, your own line-trial steps, electronic approvals and branded PDF export — included with your subscription.",
  alternates: { canonical: "/new-features/qualification-plans" },
};

const STEPS = [
  {
    tag: "Organized",
    title: "Every plan numbered and searchable",
    body:
      "Each plan gets a unique number (QP-2026-0001, QP-2026-0002…) and a revision letter the moment it's saved. Find any plan by number, title, customer, product or SKU, and see its risk level and status at a glance.",
    img: "/new-features/qp-list.jpg",
    w: 1662,
    h: 977,
    alt: "Qualification Plans list showing numbered plans with revision, customer, product, risk level and status",
  },
  {
    tag: "Guided",
    title: "Answer a few questions. Get a risk level and a test plan.",
    body:
      "A step-by-step form walks through the product, packaging materials and distribution environment — pick each material from the list, or write in your own. Betsel Stack scores the risk and recommends tests against recognized standards such as ASTM and ISTA, with sample sizes. Keep what fits, uncheck what doesn't, and add your own.",
    why: "The risk score is shown factor by factor, so you can see exactly how it was reached.",
    img: "/new-features/qp-review.jpg",
    w: 1662,
    h: 1502,
    alt: "Risk assessment showing points per factor and a list of recommended tests with ASTM and ISTA standards",
  },
  {
    tag: "Real-world",
    title: "Line trials, not just lab tests",
    body:
      "Qualification doesn't stop at the lab. Lay out your line trials as a list of steps that follow your own process. Name each step, note the line, target speed and run size, and write your own methodology and acceptance criteria. Add, remove or reorder steps as needed. Betsel Stack also suggests trials based on your materials, such as can filling and seaming for aluminum cans, which you can add with one click and then edit.",
    img: "/new-features/qp-line-trials.jpg",
    w: 1662,
    h: 1240,
    alt: "Line trials step of the plan form",
  },
  {
    tag: "Approved",
    title: "Electronic sign-off with date and time",
    body:
      "Submit a plan for approval and each role signs electronically. The name, account and date and time are recorded automatically, and the plan becomes Approved when every role has signed. The approvals table in the document fills itself in — no blank signature lines.",
    img: "/new-features/qp-approvals.jpg",
    w: 1662,
    h: 773,
    alt: "Approved plan showing three electronic signatures with names and timestamps",
  },
  {
    tag: "Closed out",
    title: "Record results and complete the qualification",
    body:
      "Once a plan is approved, record the result of every test and line trial — pass, fail or conditional, with the date, what was measured and who ran it. Finish with a qualification outcome and notes. Need a change later? Start a new revision and the history is kept.",
    img: "/new-features/qp-results.jpg",
    w: 1662,
    h: 1190,
    alt: "Results table for recording pass or fail, date, measurements and tester for each test and line trial",
  },
  {
    tag: "Ready to share",
    title: "A complete plan document with your branding, exported to PDF",
    body:
      "Every plan becomes a clean, numbered document: purpose, scope, background, product, packaging materials, distribution environment, risk assessment, tests, line trials, acceptance criteria, approvals, results and revision history. In Report settings, add your company name, logo, brand color, report title and footer text, and they appear on the document and the PDF. Export it to PDF in one click.",
    img: "/new-features/qp-document.jpg",
    w: 1662,
    h: 1390,
    alt: "Qualification plan document with plan number, revision, purpose, scope and background sections",
  },
];

export default function QualificationPlansFeaturePage() {
  return (
    <div className="nf">
      {/* ---------- intro ---------- */}
      <section className="section nf-hero">
        <div className="container">
          <nav className="nf-crumbs" aria-label="Breadcrumb">
            <Link href="/new-features">New Features</Link> <span aria-hidden="true">/</span> Qualification Plans
          </nav>
          <p className="eyebrow">For packaging engineers</p>
          <h1 className="nf-title">Qualify packaging changes without starting from a blank page.</h1>
          <p className="lead">
            Every new material, supplier or format change needs a qualification plan: what is
            changing, how risky it is, what to test, who signs off and what the results were.
            Betsel Stack writes the plan from your answers and keeps it numbered, approved and on
            record &mdash; so you spend your time on the testing, not the paperwork.
          </p>
          <div className="nf-why">
            <div><strong>Faster</strong><span>A complete draft plan in minutes, with tests and sample sizes already listed.</span></div>
            <div><strong>Consistent</strong><span>Every plan follows the same structure, so reviewers know where to look.</span></div>
            <div><strong>Traceable</strong><span>Plan numbers, revisions, dated sign-offs and recorded results in one place.</span></div>
          </div>
        </div>
      </section>

      {/* ---------- feature: qualification plans ---------- */}
      <section className="nf-feature">
        <div className="container">
          <div className="nf-feature__head">
            <div className="nf-badges">
              <span className="nf-badge nf-badge--beta">Beta</span>
              <span className="nf-badge">Included with your subscription</span>
            </div>
            <h2 className="nf-h2">How Qualification Plans works</h2>
            <p className="nf-sub">
              Create complete, controlled packaging qualification plans in minutes instead of
              starting from a blank document — from scope and risk through testing, line trials,
              sign-off and results.
            </p>
          </div>

          <div className="nf-beta">
            <strong>Now in Beta.</strong> Qualification Plans is ready to use today, and the team is
            actively improving it — expect new options, refinements and more standards over the
            coming months. Have an idea or spot something? Tell us at{" "}
            <a href="mailto:team@betselstack.com">team@betselstack.com</a>.
          </div>

          <div className="nf-included">
            <div>
              <h3>Included with Betsel Stack</h3>
              <p>
                No add-on and no extra charge. Every Betsel Stack subscription — including the
                7-day free trial — includes Qualification Plans alongside the Pallet Pattern
                Creator. Open it from your Account page.
              </p>
            </div>
            <div className="nf-included__btns">
              <Link href="/qualification-plans" className="btn btn--primary">Open Qualification Plans</Link>
              <Link href="/signup" className="btn btn--ghost">Start free trial</Link>
            </div>
          </div>

          <div className="nf-steps">
            {STEPS.map((s, i) => (
              <article key={s.title} className="nf-step">
                <div className="nf-step__text">
                  <p className="nf-step__tag">
                    <span>{String(i + 1).padStart(2, "0")}</span> {s.tag}
                  </p>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                  {s.why && <p className="nf-step__why">{s.why}</p>}
                </div>
                <figure className="nf-shot">
                  <a href={s.img} target="_blank" rel="noopener" aria-label={`Open full-size screenshot: ${s.title}`}>
                    <img src={s.img} width={s.w} height={s.h} alt={s.alt} loading={i < 2 ? "eager" : "lazy"} decoding="async" />
                  </a>
                  <figcaption>Click to enlarge</figcaption>
                </figure>
              </article>
            ))}
          </div>

          <div className="nf-inside">
            <h3>What&rsquo;s in every plan</h3>
            <ul>
              <li>Unique plan number &amp; revision</li>
              <li>Purpose, scope &amp; background</li>
              <li>Product description</li>
              <li>Packaging materials list</li>
              <li>Distribution environment</li>
              <li>Risk assessment</li>
              <li>Recommended tests &amp; sample sizes</li>
              <li>Line-trial steps &amp; methodology</li>
              <li>Acceptance criteria</li>
              <li>Electronic approvals</li>
              <li>Results &amp; conclusion</li>
              <li>Revision history &amp; branded PDF export</li>
            </ul>
          </div>

          <p className="nf-note">Screenshots show sample data.</p>
        </div>
      </section>

      {/* ---------- more coming ---------- */}
      <section className="section">
        <div className="container">
          <div className="cta-band nf-more">
            <p className="eyebrow">Try it on your next change</p>
            <h2>Write your next qualification plan in Betsel Stack.</h2>
            <p>
              Qualification Plans comes with every subscription and with the 7-day free trial.
              No card needed to start.
            </p>
            <div className="nf-included__btns" style={{ justifyContent: "center" }}>
              <Link href="/signup" className="btn btn--primary">Start free trial</Link>
              <Link href="/new-features" className="btn btn--ghost">See all new features</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
