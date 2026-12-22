// app/educators/page.js: For Educators
// The page to send professors, lab managers and librarians.
// Scenario facts mirror lib/simulation/scenarios/* (title, level, minutes, steps).
// Points and tries mirror lib/simulation/rules.js.
// Downloads live in /public/educators.

import Link from "next/link";
import CopyBlurb from "@/components/CopyBlurb";
import "../new-features/new-features.css";
import "./educators.css";

const ASSIGNMENT = "/educators/betsel-stack-pallet-lab-assignment.pdf";
const SAMPLE_REPORT = "/educators/betsel-stack-sample-grade-report.pdf";
const EMAIL = "mailto:team@betselstack.com?subject=Betsel%20Stack%20for%20my%20course";

export const metadata = {
  title: "Free Pallet Pattern Lab for Packaging Courses",
  description:
    "Free pallet pattern software and a ready-to-assign lab for packaging courses. Every student gets different numbers and hands in a graded PDF report you can verify.",
  alternates: { canonical: "/educators" },
  openGraph: {
    title: "Free Pallet Pattern Lab for Packaging Courses | Betsel Stack\u2122",
    description:
      "A ready-to-assign pallet lab. Every student gets different numbers and hands in a graded PDF report you can verify.",
    url: "https://www.betselstack.com/educators",
    siteName: "Betsel Stack",
    type: "website",
  },
};

const STEPS = [
  {
    title: "Try a scenario yourself",
    body: "Sign up with your school email, confirm it, and open the pallet builder. Turn on Simulation Mode from the Help menu and start The Salsa Launch.",
  },
  {
    title: "Hand out the assignment",
    body: "Give students the PDF. It covers how to get access, which scenario to run, four written questions and how the work is graded.",
  },
  {
    title: "Collect the reports",
    body: "Each student downloads a PDF grade report and submits it however you normally collect work. The simulation is already scored.",
  },
];

const SCENARIOS = [
  { title: "The Salsa Launch", skills: "Case sizing, partitions, underhang limits, height vs. weight limits, load stability, truck loading", level: "Intro", steps: 8, min: 30 },
  { title: "Heavy Hitter", skills: "Tray packs, product-supported loads, pallet ratings, payload limits, package changes", level: "Intermediate", steps: 8, min: 35 },
  { title: "Light and Bulky", skills: "Carton orientation, cubing out a truck, double-stacking, compression safety factors, humidity", level: "Intermediate to advanced", steps: 8, min: 40 },
  { title: "Going Overseas", skills: "US and EUR pallets, container loading, cost per case, wood packaging rules, moisture risk", level: "Intermediate", steps: 7, min: 35 },
  { title: "Warehouse Club", skills: "Case count comparison, manual lift limits, cost per unit, making a recommendation", level: "Intermediate", steps: 6, min: 35 },
  { title: "Field to Cooler", skills: "Stacking for airflow, refrigerated trailers, cost of a warm dock, risk ranking", level: "Intermediate", steps: 6, min: 35 },
  { title: "Tall and Tippy", skills: "Height-to-base ratio, tip angle, stretch wrap containment force, tip-over risk", level: "Intermediate to advanced", steps: 6, min: 40 },
  { title: "Find Me a Layer", skills: "Case redesign, freight savings, compression checks, payback", level: "Intermediate to advanced", steps: 5, min: 40 },
  { title: "Pallet Switch", skills: "Rack loading, pallet types, cost per trip, pricing the risk of failure", level: "Advanced", steps: 5, min: 40 },
  { title: "Damage Claim", skills: "Warehouse stacking loads, box strength losses, root cause, choosing a fix that pays", level: "Advanced", steps: 5, min: 45 },
];

const BLURB =
  "Betsel Stack Student Edition is pallet pattern software that is free for packaging students and educators with a school email. Students size cases, build pallet patterns, and work through ten graded simulation scenarios, each with their own numbers. https://www.betselstack.com/educators";

export default function EducatorsPage() {
  return (
    <div className="nf">
      {/* ---------- intro ---------- */}
      <section className="section nf-hero">
        <div className="container ed-hero">
          <div>
            <h1 className="nf-title">A free pallet pattern lab for your packaging course</h1>
            <p className="lead">
              Students design a case, build the pallet, test the load and fill the truck. Every
              student gets different numbers, and you get a graded report you can verify.
            </p>
            <div className="ed-hero__btns">
              <a href={ASSIGNMENT} className="btn btn--primary" target="_blank" rel="noopener">
                Get the assignment (PDF)
              </a>
              <Link href="/signup" className="btn btn--ghost">Create a free account</Link>
            </div>
            <p className="ed-hero__note">Free for students and educators with a school email. No card needed.</p>
          </div>
          <figure className="ed-report">
            <a href={SAMPLE_REPORT} target="_blank" rel="noopener">
              <img
                src="/educators/sample-grade-report.jpg"
                alt="First page of a sample grade report for The Salsa Launch, showing a score of 74 out of 80 and the points earned on each of eight steps"
                width="1000"
                height="1294"
              />
            </a>
            <figcaption>What a student hands in. Select it to open the full sample report.</figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- how it runs ---------- */}
      <section className="nf-feature">
        <div className="container">
          <h2 className="nf-h2">How to use it in your class</h2>
          <div className="nf-cards nf-cards--3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="nf-card">
                <h3>{i + 1}. {s.title}</h3>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- the assignment ---------- */}
      <section className="nf-feature" id="assignment">
        <div className="container">
          <div className="ed-split">
            <div>
              <h2 className="nf-h2" style={{ marginTop: 0 }}>The ready-made assignment</h2>
              <p>
                Students run The Salsa Launch: glass jars, twelve to a case, shipping to a grocery
                distribution center. They size the case, choose a pallet pattern the customer will
                accept, find what limits the load, and design it to survive the trip.
              </p>
              <p>
                Then they answer four short questions using their own numbers. Plan on about an
                hour, plus a few minutes the first time to set up an account.
              </p>
              <a href={ASSIGNMENT} className="btn btn--primary" target="_blank" rel="noopener">
                Get the assignment (PDF)
              </a>
            </div>
            <table className="ed-table">
              <thead>
                <tr><th scope="col">How it&rsquo;s graded</th><th scope="col">Points</th></tr>
              </thead>
              <tbody>
                <tr><td>Simulation: 8 steps, scored automatically</td><td className="ed-num">80</td></tr>
                <tr><td>Four written questions, 5 points each, graded by you</td><td className="ed-num">20</td></tr>
                <tr><td>Total</td><td className="ed-num">100</td></tr>
              </tbody>
            </table>
          </div>

          <details className="ed-guide">
            <summary>What to look for in the written answers</summary>
            <ol>
              <li>
                <strong>The limiting factor.</strong>{" "}Both layer counts are worked out from the
                student&rsquo;s own numbers, with the pallet&rsquo;s height and weight taken off
                first. Weight controls in every run of this scenario.
              </li>
              <li>
                <strong>The stability design.</strong> The answer ties each supply to a test. Without
                stretch wrap or strapping, the load fails vibration and impact. A column stack also
                needs tie sheets, or corner boards with a top cap, to pass vibration.
              </li>
              <li>
                <strong>The empty floor space.</strong> The truck reaches its weight limit before the
                floor is full, so a good answer cuts packaging or pallet weight. It also names what
                that change could put at risk, such as box strength or breakage.
              </li>
              <li>
                <strong>The taller jar.</strong> Every pallet loses a layer, but the pallets are also
                lighter, so more may fit on the truck. When we ran 400 sets of numbers, the truck
                carried fewer cases about 7 times in 10 and more cases about 2 times in 10. Grade the
                reasoning, not the direction.
              </li>
            </ol>
          </details>
        </div>
      </section>

      {/* ---------- grading ---------- */}
      <section className="nf-feature" id="grading">
        <div className="container">
          <h2 className="nf-h2">Grading and checking the work</h2>
          <div className="nf-cards nf-cards--2">
            <div className="nf-card">
              <h3>Scored step by step</h3>
              <p>
                Students get three tries per step, worth 10, 7 or 4 points. After a third miss, the
                step scores zero and the answer is shown so they can keep going.
              </p>
            </div>
            <div className="nf-card">
              <h3>An answer key for every student</h3>
              <p>
                The report shows each question, every answer the student tried, and the correct
                answer worked out with that student&rsquo;s numbers.
              </p>
            </div>
            <div className="nf-card">
              <h3>A code to check the score</h3>
              <p>
                Enter the report&rsquo;s ID and code at{" "}
                <Link href="/verify-report" style={{ color: "var(--amber)", textDecoration: "underline" }}>betselstack.com/verify-report</Link>{" "}
                to see the real scenario, attempt, score, date and school. It doesn&rsquo;t show a
                name, so also check that no two students hand in the same report ID.
              </p>
            </div>
            <div className="nf-card">
              <h3>Retries get new numbers</h3>
              <p>
                Students can run a scenario again, and the report shows which attempt it was. Tell
                them up front whether you&rsquo;ll count the first score or the best one.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- scenarios ---------- */}
      <section className="nf-feature" id="scenarios">
        <div className="container">
          <h2 className="nf-h2">Ten scenarios to match your syllabus</h2>
          <p className="nf-sub" style={{ maxWidth: "62ch" }}>
            The handout covers the first one. You can assign any of them, and each ends with the
            same kind of grade report.
          </p>
          <table className="ed-table ed-scenarios">
            <thead>
              <tr>
                <th scope="col">Scenario</th>
                <th scope="col">What students practice</th>
                <th scope="col">Level</th>
                <th scope="col">Length</th>
              </tr>
            </thead>
            <tbody>
              {SCENARIOS.map((s) => (
                <tr key={s.title}>
                  <td>{s.title}</td>
                  <td>{s.skills}</td>
                  <td>{s.level}</td>
                  <td className="ed-num">{s.steps} steps, about {s.min} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- blurb ---------- */}
      <section className="nf-feature" id="share">
        <div className="container">
          <h2 className="nf-h2">Add it to a syllabus or library guide</h2>
          <p className="nf-sub">Copy this description and link.</p>
          <CopyBlurb text={BLURB} />
        </div>
      </section>

      {/* ---------- questions ---------- */}
      <section className="nf-feature">
        <div className="container">
          <h2 className="nf-h2">Common questions</h2>
          <dl className="ed-faq">
            <dt>What does it cost?</dt>
            <dd>
              Nothing for you or your students. Access lasts a year at a time and renews when you
              confirm your school email again. Student Edition is for coursework, research and
              teaching, and its PDFs are marked &ldquo;Not for Commercial Use.&rdquo;
            </dd>
            <dt>What do students need?</dt>
            <dd>A school email and a laptop or desktop with a web browser. There is nothing to install.</dd>
            <dt>What information do students give you?</dt>
            <dd>
              Their name, school email, a personal email and an expected graduation date. New accounts
              also get our weekly packaging article by email, and every one has an unsubscribe link.
              See our <Link href="/privacy">Privacy Policy</Link>.
            </dd>
            <dt>I&rsquo;m faculty. Why am I asked for a graduation date?</dt>
            <dd>
              The account form was written for students. Choose any future date and it won&rsquo;t
              affect your access.
            </dd>
            <dt>Does it connect to our learning management system?</dt>
            <dd>No. Students download the PDF report and upload it like any other assignment.</dd>
            <dt>Are the lab tests real ISTA or ASTM tests?</dt>
            <dd>
              No. They are simplified simulations based on those methods, meant to teach the reasoning.
              They don&rsquo;t replace physical testing.
            </dd>
          </dl>
        </div>
      </section>

      {/* ---------- contact ---------- */}
      <section className="section">
        <div className="container">
          <div className="cta-band nf-more">
            <h2>Using this in a course?</h2>
            <p>
              Tell us which course and what you&rsquo;d change. You can also ask us anything before
              you assign it.
            </p>
            <div className="nf-included__btns" style={{ justifyContent: "center" }}>
              <a href={EMAIL} className="btn btn--primary">Email team@betselstack.com</a>
              <Link href="/new-features/student-edition" className="btn btn--ghost">See the student page</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
