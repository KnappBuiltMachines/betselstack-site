"use client";

// components/HolidayBar.js
// Seasonal strip above the site header. It switches itself by date:
//   now            -> Dec 25, 2026   twinkling Christmas lights
//   Dec 26, 2026   -> Dec 31, 2026   New Year's countdown with the ball logo
//   Jan 1, 2027    (that day only)   "Happy New Year 2027"
//   Jan 2, 2027 on                   nothing, the strip is gone
// All times are US Eastern, so every visitor counts to the same midnight.
// Styles: app/holiday.css. Once the season is over this file, holiday.css and
// the two HolidayBar lines in app/layout.js can be deleted.

import { useEffect, useRef, useState } from "react";

const LIGHTS_END = Date.parse("2026-12-26T00:00:00-05:00");
const NEW_YEAR = Date.parse("2027-01-01T00:00:00-05:00");
const ALL_DONE = Date.parse("2027-01-02T00:00:00-05:00");

function phaseAt(t) {
  if (t < LIGHTS_END) return "lights";
  if (t < NEW_YEAR) return "countdown";
  if (t < ALL_DONE) return "newyear";
  return "off";
}

// Same rule as phaseAt, run while the page is still loading so the right strip
// is there on first paint and the page never jumps.
const EARLY_SCRIPT =
  `(function(){var t=Date.now();document.currentScript.parentElement.setAttribute("data-phase",` +
  `t<${LIGHTS_END}?"lights":t<${NEW_YEAR}?"countdown":t<${ALL_DONE}?"newyear":"off")})()`;

/* ---------- Christmas lights ----------
   One 480px tile repeats across any screen width. The wire and unlit bulbs are
   one image; the lit bulbs are split over five layers that fade at different
   speeds, so only five elements are ever animated. */
const TILE_W = 480;
const TILE_H = 44;
const SWAG_W = 160;
const COLORS = ["#ff4d4d", "#3ddc84", "#fdb410", "#4da3ff"];
const GROUP_OF_BULB = [0, 3, 1, 4, 2, 0, 4, 1, 3, 2, 1, 4];
const LAYERS = [0, 1, 2, 3, 4];

const BULBS = GROUP_OF_BULB.map((group, i) => {
  const u = ((i % 4) + 0.5) / 4; // position along its swag, 0 to 1
  return {
    group,
    color: COLORS[i % COLORS.length],
    x: Math.floor(i / 4) * SWAG_W + u * SWAG_W,
    y: 3 + 4 * 12 * u * (1 - u), // sits on the wire's curve
    tilt: (0.5 - u) * 34,
  };
});

const tile = (inner) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}">${inner}</svg>`
  )}")`;

const place = (b, inner) =>
  `<g transform="translate(${b.x} ${b.y.toFixed(1)}) rotate(${b.tilt.toFixed(1)})">${inner}</g>`;

const GLASS = "M-3.6 5C-6.4 9.5-4.2 14 0 18.5C4.2 14 6.4 9.5 3.6 5Z";

const WIRE_IMAGE = tile(
  [0, 1, 2]
    .map((s) => `<path d="M${s * SWAG_W} 3q${SWAG_W / 2} 24 ${SWAG_W} 0" fill="none" stroke="#3f6b4f" stroke-width="1.8"/>`)
    .join("") +
    BULBS.map((b) =>
      place(b, `<rect x="-3" y="-1" width="6" height="6.5" rx="1.2" fill="#2f5540"/><path d="${GLASS}" fill="${b.color}" opacity=".3"/>`)
    ).join("")
);

const LIT_IMAGES = LAYERS.map((g) => {
  const mine = BULBS.filter((b) => b.group === g);
  const glows = COLORS.map(
    (c, i) =>
      `<radialGradient id="g${i}"><stop offset="0" stop-color="${c}" stop-opacity=".6"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`
  ).join("");
  return tile(
    `<defs>${glows}</defs>` +
      mine
        .map((b) =>
          place(
            b,
            `<circle cy="11" r="17" fill="url(#g${COLORS.indexOf(b.color)})"/><path d="${GLASS}" fill="${b.color}"/><ellipse cx="-1.3" cy="9" rx="1.2" ry="2.6" fill="#fff" opacity=".8"/>`
          )
        )
        .join("")
  );
});

function ChristmasLights() {
  return (
    <div className="hb-lights" aria-hidden="true">
      <span className="hb-layer" style={{ backgroundImage: WIRE_IMAGE }} />
      {LAYERS.map((g) => (
        <span key={g} className={`hb-layer hb-lit hb-lit--${g}`} style={{ backgroundImage: LIT_IMAGES[g] }} />
      ))}
    </div>
  );
}

/* ---------- New Year's ball ---------- */
function BallLogo() {
  return (
    <svg className="hb-ball" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <radialGradient id="hb-ball-fill" cx="36%" cy="30%" r="78%">
          <stop offset="0" stopColor="#fff6da" />
          <stop offset=".38" stopColor="#ffc845" />
          <stop offset="1" stopColor="#a86f00" />
        </radialGradient>
        <clipPath id="hb-ball-clip">
          <circle cx="32" cy="37" r="20" />
        </clipPath>
      </defs>
      {/* pole the ball rides down */}
      <path d="M32 2v60" stroke="#c7ccd2" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M27 17h10" stroke="#c7ccd2" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="32" cy="37" r="20" fill="url(#hb-ball-fill)" />
      {/* triangular crystal panels */}
      <g clipPath="url(#hb-ball-clip)" fill="none" stroke="#5c3c00" strokeOpacity=".6" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M10 27h44M10 37h44M10 47h44" />
        <path d="M14 17l24 40M26 17l24 40M38 17l16 27M10 30l16 27" />
        <path d="M50 17L26 57M38 17L14 57M26 17L10 44M54 30L38 57" />
      </g>
      <g fill="#fff">
        <path className="hb-spark hb-spark--a" d="M23 22l1.7 4.8 4.8 1.7-4.8 1.7L23 35l-1.7-4.8-4.8-1.7 4.8-1.7z" />
        <path className="hb-spark hb-spark--b" d="M42 38l1.3 3.7 3.7 1.3-3.7 1.3L42 48l-1.3-3.7L37 43l3.7-1.3z" />
      </g>
      {/* shine */}
      <g stroke="#fdb410" strokeWidth="2.4" strokeLinecap="round">
        <path d="M7 37H3M61 37h-4M13 18l-3-3M51 18l3-3M13 56l-3 3M51 56l3 3" />
      </g>
    </svg>
  );
}

const two = (n) => String(n).padStart(2, "0");

export default function HolidayBar() {
  const barRef = useRef(null);
  const [left, setLeft] = useState(null); // seconds to midnight; null until running

  useEffect(() => {
    let timer;
    const tick = () => {
      const now = Date.now();
      const phase = phaseAt(now);
      barRef.current?.setAttribute("data-phase", phase);
      if (phase === "countdown") setLeft(Math.ceil((NEW_YEAR - now) / 1000));
      // Keep going until the season ends, so a page left open still switches.
      if (phase !== "off") timer = setTimeout(tick, 1000 - (now % 1000));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  const units = [
    ["days", left === null ? "--" : two(Math.floor(left / 86400))],
    ["hrs", left === null ? "--" : two(Math.floor(left / 3600) % 24)],
    ["min", left === null ? "--" : two(Math.floor(left / 60) % 60)],
    ["sec", left === null ? "--" : two(left % 60)],
  ];

  return (
    <div className="holiday-bar" ref={barRef} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
      <ChristmasLights />
      <div className="hb-newyear">
        <BallLogo />
        <div className="hb-count" role="timer" aria-label="Countdown to New Year 2027, US Eastern time">
          <span className="hb-title">Countdown to 2027</span>
          <span className="hb-units">
            {units.map(([label, value]) => (
              <span className="hb-unit" key={label}>
                <b>{value}</b> {label}
              </span>
            ))}
          </span>
        </div>
        <p className="hb-happy">Happy New Year 2027</p>
      </div>
    </div>
  );
}
