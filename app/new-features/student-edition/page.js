// app/new-features/student-edition/page.js — New Features › Student Edition
// Explains the free Student Edition (school email) and Student Simulation Mode
// to packaging students and the faculty who teach them.
// Scenario list mirrors lib/simulation/scenarios/* meta (title, level, minutes).

import Link from "next/link";
import "../new-features.css";

export const metadata = {
  title: "Student Edition — Free Pallet Pattern Software for Packaging Students",
  description:
    "Betsel Stack Student Edition is free for students and educators with a school email. Use the full pallet pattern builder and practice with 10 real-world packaging engineering scenarios, graded step by step, with a PDF grade report your professor can verify.",
  alternates: { canonical: "/new-features/student-edition" },
};

const HOW = [
  {
    n: "01",
    title: "Sign up with your school email",
    body: "Use your .edu address (or another academic address such as .ac.uk or .edu.au). No card, no trial clock.",
  },
  {
    n: "02",
    title: "Confirm it with one click",
    body: "We email a link to your school address. Click it and Student Edition is active for a full year.",
  },
  {
    n: "03",
    title: "Renew each year you're in school",
    body: "About two weeks before your year ends, we send a fresh link. Confirm it again and keep going.",
  },
];

const INCLUDED = [
  "The full Pallet Pattern Creator",
  "Uniform and mixed-case patterns",
  "2D layer views and 3D inspection",
  "Case Size Calculator",
  "Truck load view",
  "PDF engineering reports",
  "Cloud saves to your account",
  "Student Simulation Mode",
];

const SCENARIOS = [
  { n: 1, title: "The Salsa Launch", level: "Intro", min: 30, body: "Glass jars to a grocery DC. Size the case, build the pallet, and find out what really limits the load." },
  { n: 2, title: "Heavy Hitter", level: "Intermediate", min: 35, body: "Canned sparkling water in tray-and-shrink packs. Find what carries the load and which weight limit wins." },
  { n: 3, title: "Light and Bulky", level: "Intermediate to advanced", min: 40, body: "Cereal cartons that weigh almost nothing. Cube out the truck, decide whether to double-stack, and survive a humid summer." },
  { n: 4, title: "Going Overseas", level: "Intermediate", min: 35, body: "A first export order in a 40 ft container. US or EUR pallets, cost per case, and wood-packaging rules." },
  { n: 5, title: "Warehouse Club", level: "Intermediate", min: 35, body: "Laundry detergent for a club store. Compare case counts on cost per jug, lift limits and lab results." },
  { n: 6, title: "Field to Cooler", level: "Intermediate", min: 35, body: "Fresh lettuce in a refrigerated trailer. Stack for airflow and price the cost of warm hours on the dock." },
  { n: 7, title: "Tall and Tippy", level: "Intermediate to advanced", min: 40, body: "A half-pallet display for the store floor. Find a safe height, check the tip angle and choose the stretch wrap." },
  { n: 8, title: "Find Me a Layer", level: "Intermediate to advanced", min: 40, body: "A cost-reduction project. Trim the case, gain a layer, cut trucks and prove the savings." },
  { n: 9, title: "Pallet Switch", level: "Advanced", min: 40, body: "The DC is installing racks. Compare whitewood, pooled and plastic pallets on strength, cost and risk." },
  { n: 10, title: "Damage Claim", level: "Advanced", min: 45, body: "A retailer is charging back for crushed cases. Find the cause, pick the cheapest fix that works and prove it pays." },
];

export default function StudentEditionFeaturePage() {
  return (
    <div className="nf">
      {/* ---------- intro ---------- */}
      <section className="section nf-hero">
        <div className="container">
          <nav className="nf-crumbs" aria-label="Breadcrumb">
            <Link href="/new-features">New Features</Link> <span aria-hidden="true">/</span> Student Edition
          </nav>
          <div className="nf-badges">
            <span className="nf-badge nf-badge--beta">Free</span>
            <span className="nf-badge">For students &amp; educators</span>
          </div>
          <h1 className="nf-title" style={{ marginTop: 16 }}>
            Learn pallet patterns the way packaging engineers use them.
          </h1>
          <p className="lead">
            Betsel Stack Student Edition is free for anyone with a school email. Students get the
            same pallet pattern tools working engineers use, plus a Simulation Mode that walks
            through real packaging problems step by step &mdash; so the first time you size a case
            or build a pallet for a real shipment isn&rsquo;t on the job.
          </p>
          <div className="nf-included__btns" style={{ marginTop: 24 }}>
            <Link href="/signup" className="btn btn--primary">Sign up with your school email</Link>
            <a href="#simulation" className="btn btn--ghost">See the simulation</a>
          </div>
        </div>
      </section>

      {/* ---------- how to get it ---------- */}
      <section className="nf-feature">
        <div className="container">
          <div className="nf-feature__head">
            <h2 className="nf-h2">Free for a year at a time, while you&rsquo;re in school</h2>
            <p className="nf-sub">
              No trial, no card and no catch. Your school email is your proof of enrollment.
            </p>
          </div>
          <div className="nf-cards nf-cards--3">
            {HOW.map((h) => (
              <div key={h.n} className="nf-card">
                <p className="nf-step__tag"><span>{h.n}</span></p>
                <h3>{h.title}</h3>
                <p>{h.body}</p>
              </div>
            ))}
          </div>

          {/* ---------- what's included ---------- */}
          <article className="nf-step">
            <div className="nf-step__text">
              <p className="nf-step__tag"><span>01</span> The real software</p>
              <h3>The same tools as the paid plans</h3>
              <p>
                Student Edition isn&rsquo;t a cut-down demo. Build uniform or mixed-case pallet
                patterns, check overhang and cube efficiency, inspect loads in 3D, size cases and
                export PDF reports &mdash; the same workflow used for real products.
              </p>
              <p className="nf-step__why">
                It&rsquo;s for coursework, research and teaching, so PDF reports carry a
                &ldquo;Student Edition &ndash; Not for Commercial Use&rdquo; mark.
              </p>
            </div>
            <figure className="nf-shot">
              <a href="/screenshots/builder.jpg" target="_blank" rel="noopener" aria-label="Open full-size screenshot of the pallet builder">
                <img src="/screenshots/builder.jpg" alt="Betsel Stack pallet builder showing pattern options for a case on a pallet" loading="eager" decoding="async" />
              </a>
              <figcaption>Click to enlarge</figcaption>
            </figure>
          </article>

          <div className="nf-inside">
            <h3>Included in Student Edition</h3>
            <ul>
              {INCLUDED.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- simulation ---------- */}
      <section className="nf-feature" id="simulation">
        <div className="container">
          <div className="nf-feature__head">
            <div className="nf-badges">
              <span className="nf-badge">Student Simulation Mode</span>
            </div>
            <h2 className="nf-h2">Practice real packaging problems, not textbook ones</h2>
            <p className="nf-sub">
              Turn on Simulation Mode from the Help menu in the pallet builder. A story panel
              opens beside your work and walks you through a scenario a packaging engineer would
              actually face &mdash; one decision at a time.
            </p>
          </div>

          <div className="nf-cards nf-cards--2">
            <div className="nf-card">
              <h3>Your own numbers every time</h3>
              <p>
                Each run gets its own case sizes, weights and limits, so no two students work the
                same problem and answers can&rsquo;t simply be passed around.
              </p>
            </div>
            <div className="nf-card">
              <h3>Feedback at every step</h3>
              <p>
                Check each answer as you go. You get up to three tries with a hint after a miss,
                and once a step is done, a short note on why it matters in the real world.
              </p>
            </div>
            <div className="nf-card">
              <h3>Judgment settled by testing</h3>
              <p>
                Stability calls like interlock vs. column stack, tie sheets or double-stacking
                don&rsquo;t have one textbook answer. You propose a design and a simulated lab test
                (based on ISTA and ASTM methods) shows whether it passes &mdash; and what to try if
                it fails.
              </p>
            </div>
            <div className="nf-card">
              <h3>Nothing gets lost</h3>
              <p>
                Every answer, attempt and score is saved to your account. Close the browser and
                pick up where you left off.
              </p>
            </div>
          </div>

          <h3 className="nf-h3">Ten scenarios, from intro to advanced</h3>
          <div className="nf-scenarios">
            {SCENARIOS.map((s) => (
              <div key={s.n} className="nf-scenario">
                <p className="nf-scenario__meta">
                  <span>{String(s.n).padStart(2, "0")}</span> {s.level} &middot; ~{s.min} min
                </p>
                <h4>{s.title}</h4>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- for educators ---------- */}
      <section className="nf-feature">
        <div className="container">
          <div className="nf-included nf-educators">
            <div>
              <p className="eyebrow">For professors &amp; instructors</p>
              <h3>Assign a scenario. Get a report you can trust.</h3>
              <p>
                When a student finishes a scenario, they export a PDF grade report with every
                answer they submitted and their score. Each report carries a code you can check at{" "}
                <Link href="/verify-report">betselstack.com/verify-report</Link>{" "}to confirm it&rsquo;s
                genuine and unedited. Educators with a school email get Student Edition free too,
                so you can work through the scenarios yourself before assigning them.
              </p>
            </div>
            <div className="nf-included__btns">
              <Link href="/educators" className="btn btn--primary">See the educators page</Link>
              <Link href="/signup" className="btn btn--ghost">Get free access</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- cta ---------- */}
      <section className="section">
        <div className="container">
          <div className="cta-band nf-more">
            <p className="eyebrow">Start this semester</p>
            <h2>Free with your school email.</h2>
            <p>
              Sign up with your .edu address, click the link we send, and you&rsquo;re in.
            </p>
            <div className="nf-included__btns" style={{ justifyContent: "center" }}>
              <Link href="/signup" className="btn btn--primary">Sign up free</Link>
              <Link href="/new-features" className="btn btn--ghost">See all new features</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
