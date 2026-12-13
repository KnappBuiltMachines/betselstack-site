---
title: Box Compression Strength and the McKee Formula, Explained
date: 2027-01-11
summary: How to estimate the stacking strength of a corrugated case with the McKee formula, how much load the bottom case really carries, and why you need a safety factor.
tags: Case Design, Load Stability
---

Every pallet pattern ends with the same question: will the bottom cases hold?
The case at the bottom of the stack carries the weight of everything above it,
for as long as the load sits in a warehouse. Getting that wrong means crushed
cases, leaning loads and damaged product.

Box compression strength (BCT, from the box compression test) is how much
top-to-bottom load a case can take before it buckles. Here is how to estimate
it, and how to check it against your pallet.

## The McKee formula

The most widely used estimate for a regular slotted container (RSC) is the
simplified **McKee formula**:

> BCT = 5.87 × ECT × √(caliper × perimeter)

Where:

- **ECT** is the edge crush test value of the board, in pounds per inch (for
  example, 32 ECT board is 32 lb/in)
- **Caliper** is the board thickness, in inches
- **Perimeter** is the box perimeter, 2 × (length + width), in inches
- **BCT** comes out in pounds

It's an estimate for a well-made RSC with no handholes or vents. Real cases
vary, so treat it as a design starting point and confirm with your box
supplier or a lab compression test (ASTM D642).

## A worked example

Take a 16 × 12 inch case made from 32 ECT C-flute board, about 0.16 inches
thick.

1. Perimeter = 2 × (16 + 12) = **56 inches**
2. Caliper × perimeter = 0.16 × 56 = 8.96
3. √8.96 ≈ **2.99**
4. BCT ≈ 5.87 × 32 × 2.99 ≈ **562 pounds**

## How much load does the bottom case carry?

Now check the pallet. Say each case weighs 20 pounds and the pallet is 5
layers high. The bottom case carries the 4 cases stacked above it:

- 4 × 20 = **80 pounds** on one pallet

If the pallets are double-stacked in the warehouse, the bottom case also
carries the whole pallet above it, spread over the cases in its column. With
another 5 cases plus a share of the upper pallet's weight, the load on that
bottom case climbs past **180 pounds**.

## Why you need a safety factor

The lab BCT is measured on a new, dry case, loaded for a few minutes. Real life
is harder on it. Common reasons a case delivers only a fraction of its lab
strength:

- **Time.** Corrugated slowly creeps under constant load. A case stored for
  months holds far less than its lab value.
- **Humidity.** Paper absorbs moisture. A humid warehouse or a cold, damp
  cooler can cut strength substantially.
- **Stacking pattern.** Interlocking puts case corners over the middle of the
  cases below, which costs strength compared with a column stack.
- **Overhang and pallet gaps.** Unsupported edges and corners lose strength.
- **Handling.** Drops, impacts and vibration in transit all weaken the case.

That's why engineers multiply the load by a **safety factor**, commonly
somewhere around 3 to 5 depending on storage time, humidity and stacking. In
the example above, 180 pounds × 4 = 720 pounds of required BCT. The 562 pound
case falls short, so this design needs stronger board, a different case shape,
fewer layers, no double-stacking, or added support like corner boards.

## Ways to get more stacking strength

- **Column stack** instead of interlocking, where stability allows
- **Stronger board** (higher ECT or double wall)
- **A larger perimeter**, since BCT grows with the square root of perimeter
- **Product support:** a product that carries some of the load itself (cans,
  bottles) changes the math
- **Corner boards** to carry load at the corners
- **Fewer layers** or no double stacking

## Bring it back to the pallet

Compression is one reason the "most cases per pallet" pattern isn't always the
right one. Betsel Stack shows the unit load and pallet cube for every pattern
next to cases per layer, so you can weigh count against load. Size the case
first with the free [Case Size Calculator](/tools/case-size-calculator), then
check the pallet in [Betsel Stack](/pallet-stacking-software).
