// app/pallet-stacking-software/page.js
// Search landing page for "pallet stacking software" — the site's top Google
// query (Nov 2026) and a phrase no other page used.

import SeoLanding from "@/components/SeoLanding";

const PATH = "/pallet-stacking-software";

export const metadata = {
  title: { absolute: "Pallet Stacking Software for Packaging Engineers | Betsel Stack™" },
  description:
    "Browser-based pallet stacking software. Enter case and pallet sizes, get ranked column-stack and interlock patterns, check the load in 3D, and export PDF reports. 7-day free trial.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Pallet Stacking Software — Betsel Stack",
    description:
      "Ranked pallet stacking patterns, 3D load checks and PDF reports, in your browser. 7-day free trial.",
    url: PATH,
    siteName: "Betsel Stack",
    type: "website",
  },
};

const faq = [
  {
    q: "What is pallet stacking software?",
    a: "Pallet stacking software works out how cases should be arranged on a pallet: how many fit per layer, which orientation each case takes, how many layers high the load can go, and how stable the stack will be. Betsel Stack does this in your browser and ranks the patterns so the best one is first.",
  },
  {
    q: "Does it handle both column stacking and interlocked patterns?",
    a: "Yes. Betsel Stack generates column-stack patterns (with simple names like \"100% Column Stack (0°)\") and interlocked patterns, so you can compare cases per layer and cube efficiency side by side and choose the one that fits your product.",
  },
  {
    q: "What pallet sizes does it support?",
    a: "Full 48 × 40 pallets, half and quarter pallets, and any custom footprint you enter. You can also set allowable overhang and maximum load height.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. Betsel Stack runs in a modern web browser on Windows or Mac, with a mobile companion for viewing saved patterns on the line.",
  },
  {
    q: "Is pallet stacking software the same as pallet building or pallet configuration software?",
    a: "Yes, mostly. Pallet stacking, pallet building, pallet configuration and pallet pattern software all describe tools that work out how cases are arranged on a pallet. \"Palletizing software\" sometimes means the program that runs a robotic palletizer, which is a different product; many engineers design the pattern first and then load it into the palletizer.",
  },
  {
    q: "Can I try it for free?",
    a: "Yes. Every account starts with a 7-day free trial with no credit card. For quick checks, the free Cases per Pallet Calculator gives Ti, Hi and total cases with no login.",
  },
  {
    q: "How much does it cost?",
    a: "$29 per month, or $279 per year if you pay up front. Every account starts with a 7-day free trial, and no credit card is needed to start.",
  },
];

// Long-form, genuinely useful copy for the page (Dec 2026 SEO pass): the page
// ranked ~59 for "pallet stacking software" with ~900 words. These sections
// answer what engineers search around the topic.
const GUIDE = [
  {
    id: "patterns",
    h: "Pallet stacking patterns, explained",
    paras: [
      "Every pallet load is built from a layer pattern repeated up the stack. The pattern decides how many cases fit, how strong the load is in compression, and how well it holds together in transit. Pallet stacking software tries the patterns for you, but it helps to know what each one is for:",
    ],
    list: [
      ["Column stack.", "Every layer is identical and every case sits directly on the case below it, corners aligned. This gives the most compression strength, which matters for tall stacks and long warehouse storage, but the columns can separate in transit unless the load is stretch-wrapped well or tied with tier sheets."],
      ["Interlock (brick).", "Alternate layers are rotated or mirrored so each case bridges the seam between cases below it, like bricks in a wall. The load holds together much better on a truck, at the cost of some compression strength because corners no longer line up."],
      ["Block.", "The layer is split into blocks of cases in different orientations, often to fit an extra row on the pallet. Most high-count layouts on a 48 × 40 pallet are block patterns."],
      ["Pinwheel.", "Cases are arranged around the center in a rotating pattern, often with a gap in the middle. Pinwheels suit square-ish cases and square pallets, and interlock well when alternate layers are mirrored."],
    ],
  },
  {
    id: "choosing",
    h: "Column stack or interlock: how to choose",
    paras: [
      "Start with how the load lives. If pallets will be double-stacked in a warehouse or the cases are weak in compression, column stacking keeps the corners carrying the load. If the load travels a long way, gets handled several times, or the cases are small and light, interlocking keeps the stack together.",
      "Many engineers use a hybrid: column-stack most layers for strength, then interlock the top two layers or use a tier sheet to tie the load together. Betsel Stack shows column-stack and interlock options side by side with cases per layer, cube efficiency, unit load and pallet cube, so the trade-off is easy to see.",
    ],
  },
  {
    id: "checklist",
    h: "What to check before you approve a pattern",
    list: [
      ["Overhang.", "Cases hanging past the pallet edge lose much of their compression strength and get damaged by forklifts. Most retailers prohibit it."],
      ["Underhang.", "Too much empty pallet edge wastes trailer space and lets the load shift. Center the pattern."],
      ["Load height and weight.", "Check the customer's or retailer's maximum height, your racking clearance and the trailer's door height, plus any weight limit."],
      ["Trailer fit.", "A pattern that fits the pallet also has to fit the truck. 48 × 40 pallets load two across in a 53 ft trailer; check how the load height lets you double-stack."],
      ["Labels and orientation.", "Make sure case labels face out where the customer needs to scan them, and that \"this side up\" cases stay upright."],
    ],
  },
  {
    id: "spreadsheets",
    h: "Why not a spreadsheet?",
    paras: [
      "A spreadsheet can do the Ti-Hi arithmetic for one orientation. It cannot easily try every orientation and block split, draw each layer, check the load in 3D, or produce a report a plant or customer will accept. Pallet stacking (or pallet building and pallet configuration) software does all of that in seconds, so you spend your time choosing the right pattern instead of drawing it.",
      "For a quick count, the free Cases per Pallet Calculator gives Ti, Hi and total cases with no login. When you need ranked interlock patterns, mixed-case pallets, 3D and PDF reports, start the 7-day free trial.",
    ],
  },
];

export default function PalletStackingSoftwarePage() {
  return (
    <SeoLanding
      path={PATH}
      eyebrow="Pallet stacking software"
      h1="Pallet stacking software"
      h1Dim="for packaging engineers."
      lede="Enter your case and pallet, and Betsel Stack lays out ranked stacking patterns in seconds. Check the load in 3D and export a professional PDF report — all in your browser."
      intro={[
        "Working out a pallet stacking pattern by hand or in a spreadsheet takes time, and it is easy to miss a layout that fits more cases or stacks more stably. Betsel Stack does the arranging for you: it tries the orientations, ranks the patterns by cases per layer, and shows each one in 2D and 3D so you can judge it at a glance.",
        "It is built for packaging engineers who need a good pattern quickly — for a new product, a case-size change, a customer spec, or a trailer that has to fill evenly.",
      ]}
      features={[
        { k: "Ranked stacking patterns", v: "Column-stack and interlock patterns ranked by cases per layer, with cube efficiency, unit load and pallet cube shown for each." },
        { k: "Layer-by-layer control", v: "See every layer in 2D, adjust it in the layer editor, and know exactly what will be built." },
        { k: "3D load check", v: "Rotate the finished pallet in 3D to check overhang, height and how the layers sit." },
        { k: "Reports you can hand off", v: "Export a branded PDF report with the pattern, layer views and load data for your team or your customer." },
        { k: "Any pallet, any trailer", v: "Full, half, quarter or custom pallets, and trailer loads for 53′ reefers, 53′ dry vans, 48′ trailers or custom sizes." },
        { k: "Saved to the cloud", v: "Patterns and reports are saved to your account, so they are there on any device you sign in from." },
      ]}
      shots={[
        { src: "/screenshots/builder.jpg", alt: "Ranked pallet stacking patterns in Betsel Stack", caption: "Ranked patterns, best layout first." },
        { src: "/screenshots/layers-2d.jpg", alt: "2D layer view of a pallet stacking pattern", caption: "Every layer, down to the case." },
      ]}
      steps={[
        { k: "Enter the case and pallet", v: "Case length, width, height and weight, plus the pallet size, overhang and height limit." },
        { k: "Compare ranked patterns", v: "Betsel Stack generates the stacking patterns and puts the best one first." },
        { k: "Check it in 3D", v: "Inspect the load, adjust layers, and plan how it fills the trailer." },
        { k: "Export the report", v: "Save it to the cloud and export a PDF ready to share." },
      ]}
      guide={GUIDE}
      faq={faq}
      related={[
        ["/tools/cases-per-pallet-calculator", "Free cases per pallet calculator"],
        ["/compare/best-pallet-pattern-software", "Best pallet pattern software compared"],
        ["/stack-report/pallet-stacking-patterns-explained", "Pallet stacking patterns explained"],
        ["/mixed-pallet-building-software", "Mixed pallet building software"],
        ["/tools/case-size-calculator", "Free case size calculator"],
        ["/faq", "Pallet pattern FAQ"],
      ]}
      finalHeading="Build your first stacking pattern in minutes."
    />
  );
}
