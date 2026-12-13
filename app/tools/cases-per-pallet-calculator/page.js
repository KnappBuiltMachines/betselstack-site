// app/tools/cases-per-pallet-calculator/page.js — Free Cases per Pallet (Ti-Hi) Calculator
// Public, no-login tool. Targets "cases per pallet", "ti hi calculator",
// "free pallet building software" (Search Console, Dec 2026). The calculator is a
// client component (components/tools/CasesPerPalletCalculator.js); everything
// else on this page is server-rendered text so search engines can read it.

import Link from "next/link";
import "../tools.css";
import CasesPerPalletCalculator from "@/components/tools/CasesPerPalletCalculator";

const SITE = "https://www.betselstack.com";
const PATH = "/tools/cases-per-pallet-calculator";

export const metadata = {
  title: { absolute: "Cases per Pallet Calculator (Free Ti-Hi Calculator) | Betsel Stack" },
  description:
    "Free cases per pallet calculator. Enter case and pallet sizes to get cases per layer (Ti), layers (Hi), total cases, load height and weight, with a drawing of the layer. No login.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Free Cases per Pallet (Ti-Hi) Calculator",
    description:
      "How many cases fit on a pallet? Get Ti, Hi, total cases, load height and weight in seconds. Free, no login.",
    url: SITE + PATH,
    type: "website",
  },
};

const FAQ = [
  {
    q: "How do you calculate cases per pallet?",
    a: "Work out how many cases fit in one layer (Ti), then how many layers fit under your height limit (Hi), and multiply: cases per pallet = Ti × Hi. Hi is the allowed stack height (max load height minus pallet height) divided by the case height, rounded down. If there is a weight limit, Hi may need to come down further.",
  },
  {
    q: "What does Ti-Hi mean?",
    a: "Ti (tie) is the number of cases in one layer, or tier, of the pallet. Hi (high) is the number of layers. A Ti-Hi of 10 × 5 means 10 cases per layer, 5 layers high, for 50 cases per pallet.",
  },
  {
    q: "How many cases fit on a 48 × 40 pallet?",
    a: "It depends on the case size and height limit. For example, a 16 × 12 × 10 inch case fits 10 per layer using a two-block layout, and 5 layers under a 60 inch load height on a 5.5 inch pallet, for 50 cases. Enter your own sizes in the calculator above.",
  },
  {
    q: "Why does the same case fit a different number of cases in each orientation?",
    a: "Because the case length and width divide into the pallet length and width differently. Turning cases 90° can leave less wasted space, and splitting the pallet into two blocks with different orientations often fits an extra row.",
  },
  {
    q: "Should I allow overhang?",
    a: "Usually not. Overhang lets cases hang past the pallet edge, which costs compression strength and can damage cases on the edges. Many retailers and shippers prohibit it. If your spec allows a small amount, enter it per side.",
  },
  {
    q: "Is this pallet building software free?",
    a: "Yes. This calculator is free with no login. The full Betsel Stack program adds interlocked and pinwheel patterns, mixed-case pallets, trailer loading, a 3D view and branded PDF reports, with a 7-day free trial.",
  },
];

const JSONLD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      name: "Cases per Pallet Calculator",
      url: SITE + PATH,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web browser",
      isAccessibleForFree: true,
      description:
        "Free cases per pallet (Ti-Hi) calculator: enter case and pallet dimensions to get cases per layer, layers, total cases, load height and weight.",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      publisher: { "@id": `${SITE}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "Free Tools", item: `${SITE}/tools` },
        { "@type": "ListItem", position: 3, name: "Cases per Pallet Calculator", item: SITE + PATH },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
  ],
};

export default function CasesPerPalletPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSONLD) }} />

      <section className="tools-hero">
        <div className="container">
          <nav className="tools-crumbs" aria-label="Breadcrumb">
            <Link href="/tools">Free Tools</Link>{" › "}Cases per Pallet Calculator
          </nav>
          <h1>Cases per pallet calculator</h1>
          <p className="lead">
            How many cases fit on a pallet? Enter your case size, pallet size and height limit to
            get cases per layer (Ti), layers (Hi), total cases, load height and weight, with a
            drawing of the layer. Free, no login.
          </p>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <CasesPerPalletCalculator />
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container tools-prose">
          <h2>How to calculate cases per pallet</h2>
          <p>
            Cases per pallet comes down to two numbers, usually written as <strong>Ti-Hi</strong>:
          </p>
          <p>
            <strong>1. Ti, cases per layer.</strong> Fit as many case footprints (length &times;
            width) onto the pallet footprint as you can. Try the case both ways: lengthwise along
            the pallet length, and turned 90&deg;. Then try splitting the pallet into two blocks, one
            in each orientation. That often fits an extra row. The best count is your Ti.
          </p>
          <p>
            <strong>2. Hi, layers.</strong> Take your maximum load height, subtract the pallet
            height, and divide by the case height. Round down. That is your Hi. If you have a
            weight limit, check that Ti &times; Hi &times; case weight stays under it, and drop a
            layer if it doesn&rsquo;t.
          </p>
          <p>
            <strong>3. Cases per pallet = Ti &times; Hi.</strong>
          </p>

          <h3>Worked example</h3>
          <p>
            A 16 &times; 12 &times; 10 inch case on a 48 &times; 40 inch pallet that is 5.5 inches
            tall, with a 60 inch maximum load height:
          </p>
          <table className="tools-ref">
            <thead>
              <tr><th>Step</th><th>Calculation</th><th>Result</th></tr>
            </thead>
            <tbody>
              <tr><td>Column stack (0&deg;)</td><td>(48 &divide; 16 = 3) &times; (40 &divide; 12 = 3)</td><td>9 per layer</td></tr>
              <tr><td>Column stack (90&deg;)</td><td>(48 &divide; 12 = 4) &times; (40 &divide; 16 = 2)</td><td>8 per layer</td></tr>
              <tr><td>Two-block</td><td>24 in of the width at 0&deg; (3 &times; 2 = 6) + the last 16 in turned 90&deg; (4 &times; 1 = 4)</td><td><strong>10 per layer (Ti)</strong></td></tr>
              <tr><td>Layers</td><td>(60 &minus; 5.5) &divide; 10 = 5.45, round down</td><td><strong>5 layers (Hi)</strong></td></tr>
              <tr><td>Cases per pallet</td><td>10 &times; 5</td><td><strong>50 cases</strong></td></tr>
            </tbody>
          </table>

          <h3>Common pallet sizes</h3>
          <table className="tools-ref">
            <thead>
              <tr><th>Pallet</th><th>Size</th><th>Where it&rsquo;s used</th></tr>
            </thead>
            <tbody>
              <tr><td>GMA</td><td>48 &times; 40 in</td><td>Most common in North America (grocery and retail)</td></tr>
              <tr><td>Square</td><td>42 &times; 42 in / 48 &times; 48 in</td><td>Paint, chemicals, drums</td></tr>
              <tr><td>Half pallet</td><td>48 &times; 20 in</td><td>Club stores and retail displays</td></tr>
              <tr><td>Quarter pallet</td><td>24 &times; 20 in</td><td>Retail displays, endcaps</td></tr>
              <tr><td>EUR / EPAL</td><td>1200 &times; 800 mm</td><td>Europe</td></tr>
              <tr><td>ISO</td><td>1200 &times; 1000 mm</td><td>Europe and Asia</td></tr>
            </tbody>
          </table>

          <h3>Beyond Ti-Hi</h3>
          <p>
            Ti-Hi tells you how many cases ship, not how well they ship. Two layouts with the same
            Ti-Hi can behave very differently on a truck. A column stack keeps case corners lined up
            for compression strength but can split apart in transit. An interlocked pattern ties the
            layers together but costs some compression strength. Read more in{" "}
            <Link href="/faq">the pallet pattern FAQ</Link>, or compare every pattern in{" "}
            <Link href="/pallet-stacking-software">Betsel Stack</Link>.
          </p>
          <p>
            Sizing a new case first? Use the free{" "}
            <Link href="/tools/case-size-calculator">Case Size Calculator</Link>, then bring the
            outside dimensions back here.
          </p>

          <h2 style={{ marginTop: 48 }}>Common questions</h2>
          {FAQ.map((f) => (
            <div key={f.q}>
              <h3>{f.q}</h3>
              <p>{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-band">
            <h2>Need the full pallet pattern?</h2>
            <p>
              Betsel Stack ranks column-stack and interlock patterns, builds mixed-case pallets,
              shows the load in 3D, and exports branded PDF reports.
            </p>
            <div className="cta-actions">
              <Link href="/signup" className="btn btn--primary">Start 7-day free trial</Link>
              <Link href="/tools" className="btn btn--ghost">More free tools</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
