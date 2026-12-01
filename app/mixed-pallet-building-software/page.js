// app/mixed-pallet-building-software/page.js
// Search landing page for "mixed pallet building software" / "mixed case pallets"
// (Google queries, Nov 2026).

import SeoLanding from "@/components/SeoLanding";

const PATH = "/mixed-pallet-building-software";

export const metadata = {
  title: { absolute: "Mixed Pallet Building Software — Mixed-Case Pallets | Betsel Stack™" },
  description:
    "Build mixed-case pallets in your browser: combine different case sizes on one pallet, layer by layer, check the load in 3D, and export a PDF report. 7-day free trial.",
  alternates: { canonical: PATH },
  openGraph: {
    title: "Mixed Pallet Building Software — Betsel Stack",
    description:
      "Combine different case sizes on one pallet, check it in 3D, and export a PDF report. 7-day free trial.",
    url: PATH,
    siteName: "Betsel Stack",
    type: "website",
  },
};

const faq = [
  {
    q: "What is a mixed-case pallet?",
    a: "A mixed-case pallet carries more than one case size or SKU on a single unit load, instead of a uniform stack of identical cases. They are common for distribution center replenishment, store orders and retail displays.",
  },
  {
    q: "How does Betsel Stack build a mixed pallet?",
    a: "You enter each case size, then build the load layer by layer on the same pallet. Each layer is shown in 2D, and the whole pallet in 3D, so you can see how the different cases sit together before anything is built on the floor.",
  },
  {
    q: "Can I do uniform pallets too?",
    a: "Yes. The same software generates ranked uniform pallet patterns for a single case size. Use whichever the load calls for.",
  },
  {
    q: "Is there a limit on how many case sizes I can combine?",
    a: "No fixed limit. Pallet dimensions are configurable too — full, half, quarter or custom footprints.",
  },
  {
    q: "How much does it cost?",
    a: "$29 per month, or $279 per year if you pay up front. Every account starts with a 7-day free trial, and no credit card is needed to start.",
  },
];

export default function MixedPalletBuildingSoftwarePage() {
  return (
    <SeoLanding
      path={PATH}
      eyebrow="Mixed pallet building software"
      h1="Mixed pallet building software"
      h1Dim="that keeps it simple."
      lede="When a load needs more than one case size, Betsel Stack lets you build the mixed-case pallet layer by layer, check it in 3D, and export a clean PDF report — all in your browser."
      intro={[
        "Mixed-case pallets are harder to plan than uniform ones: case footprints differ, layers stop repeating, and heavier cases need to sit low. Betsel Stack gives you one place to lay out every layer, see the finished pallet in 3D, and hand off a report the floor and your customer can follow.",
        "Uniform patterns are there too, so you can build whichever kind of pallet the job calls for without switching tools.",
      ]}
      features={[
        { k: "Multiple case sizes, one pallet", v: "Combine different case sizes on the same pallet and build the load one layer at a time." },
        { k: "See every layer", v: "Each layer is drawn in 2D with case positions, so it can be built exactly as planned." },
        { k: "3D load check", v: "Rotate the full mixed pallet in 3D to check height, overhang and how the layers stack." },
        { k: "PDF reports", v: "Export a mixed-load report with layer views and load data, ready to share." },
        { k: "Trailer planning", v: "See how your pallets fill a 53′ reefer, 53′ dry van, 48′ trailer or custom trailer." },
        { k: "Saved to your account", v: "Mixed loads and reports save to the cloud and open on any device you sign in from." },
      ]}
      shots={[
        { src: "/screenshots/mixed-3d.jpg", alt: "3D view of a mixed-case pallet built from more than one case size", caption: "A mixed-case pallet in 3D." },
        { src: "/screenshots/truck-load.jpg", alt: "Trailer load plan for pallets in Betsel Stack", caption: "Fill the trailer, keep it balanced." },
      ]}
      steps={[
        { k: "Enter your case sizes", v: "Add each case's dimensions and weight, and choose the pallet." },
        { k: "Build the layers", v: "Place the cases layer by layer, with each layer shown in 2D." },
        { k: "Check it in 3D", v: "Review the finished mixed pallet and adjust anything that does not sit right." },
        { k: "Export the report", v: "Save it to the cloud and export a PDF ready to share." },
      ]}
      faq={faq}
      related={[
        ["/pallet-stacking-software", "Pallet stacking software"],
        ["/tools/case-size-calculator", "Free case size calculator"],
        ["/faq", "Pallet pattern FAQ"],
      ]}
      finalHeading="Build your first mixed pallet in minutes."
    />
  );
}
