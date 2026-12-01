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
    q: "How much does it cost?",
    a: "$29 per month, or $279 per year if you pay up front. Every account starts with a 7-day free trial, and no credit card is needed to start.",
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
      faq={faq}
      related={[
        ["/mixed-pallet-building-software", "Mixed pallet building software"],
        ["/tools/case-size-calculator", "Free case size calculator"],
        ["/faq", "Pallet pattern FAQ"],
      ]}
      finalHeading="Build your first stacking pattern in minutes."
    />
  );
}
