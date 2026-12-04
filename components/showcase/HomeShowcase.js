"use client";

// components/showcase/HomeShowcase.js
// Home page hero showcase: four animated pieces in a sideways scrolling
// frame, each tied to one brand pillar.
//   1 Case Size   - the Case Size Calculator sizes a case from 12 jars and
//                   compares the options on the pallet (Dec 4 2026)
//   2 Input       - the builder's input panels fill themselves in
//   3 2D / 3D     - the ranked pattern options in 2D, then the picked one
//                   as an orbiting 3D load (drag to rotate)
//   4 PDF Reports - the branded report builds and is toured up close
// Dec 4 2026: the Output slide (ranked pattern table) left the rotation; its
// pattern options now show in the 2D / 3D slide. OutputSlide.js is unused.
//
// Behavior
//   - Swipe / trackpad-scroll sideways, use the arrows, or pick a tab.
//   - Advances on its own; the active tab shows a progress bar.
//     Hovering pauses it. Touching or dragging inside the frame stops it.
//   - Nothing runs while the showcase is off screen or the tab is hidden.
//   - Reduced motion: no auto-advance, every slide shows its finished state.
//
// Timing (Nov 29 2026 flicker fix). ONE clock here drives every slide and the
// progress bar, so they can never drift apart:
//   - Hover, an off-screen showcase, or a hidden tab pause the clock, the bar
//     and the slide together (before, the bar paused but the slides kept
//     looping and restarted mid-slide).
//   - The slide that is leaving keeps its finished frame while it slides out,
//     and the next slide waits on its first frame (no blank flashes).
//   - Scroll events from our own smooth scrolling are ignored, so passing over
//     slides on the way back to slide 1 no longer switches them on and off.
//   - After the visitor takes over, a slide plays once and holds its last frame.
//
// Manual navigation (Nov 29 2026): clicking a tab or an arrow jumps straight
// to that slide (no smooth scroll) and starts it playing at once. Clicking
// counts as taking over, so auto-advance stops and hover no longer pauses
// (hover-pause only applies while the showcase is playing on its own;
// before, the mouse was over the tabs while clicking, so the slide sat still).
//
// Styled by app/showcase.css (sc- / bi- / bo- / bv- / br- classes).

import { useCallback, useEffect, useRef, useState } from "react";
import CaseSizeSlide, { CASE_MS } from "./CaseSizeSlide";
import InputSlide, { INPUT_MS } from "./InputSlide";
import ViewSlide, { VIEW_MS } from "./ViewSlide";
import ReportSlide, { REPORT_MS } from "./ReportSlide";

const SLIDES = [
  {
    tab: "Case Size",
    ms: CASE_MS,
    Comp: CaseSizeSlide,
    n: "01",
    pillar: "Simplify complexity",
    text: "No case yet? Start from your jars, cans, or cartons. The Case Size Calculator sizes the case and shows which one fits the most on a pallet.",
  },
  {
    tab: "Input",
    ms: INPUT_MS,
    Comp: InputSlide,
    n: "02",
    pillar: "Give engineers their time back",
    text: "Enter a case and a pallet. Ranked patterns in seconds, with no repetitive math or spreadsheet rework.",
  },
  {
    tab: "2D / 3D",
    ms: VIEW_MS,
    Comp: ViewSlide,
    canvas: true,
    n: "03",
    pillar: "Built for real-world packaging",
    text: "Compare the pattern options in 2D, then turn the chosen load in 3D. Drag to see it from any angle.",
  },
  {
    tab: "PDF Reports",
    ms: REPORT_MS,
    Comp: ReportSlide,
    n: "04",
    pillar: "Powerful tools, made accessible",
    text: "A professional, branded report your customers and plant floor can use.",
  },
];

const FRAME_MS = 33; // React re-renders at ~30 fps; the 3D canvas reads the clock every frame

export default function HomeShowcase() {
  const root = useRef(null);
  const track = useRef(null);
  const [idx, setIdx] = useState(0);
  const [t, setT] = useState(0);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const [auto, setAuto] = useState(true);
  const [still, setStill] = useState(false);

  // live values for the animation loop and event handlers
  const idxRef = useRef(0);
  const clock = useRef(0); // ms into the current slide
  const prev = useRef({ i: -1, t: 0 }); // slide that is sliding out, frozen
  const autoRef = useRef(true);
  const pausedRef = useRef(true);
  const programmatic = useRef(null); // { target, timer } while we scroll the track ourselves

  autoRef.current = auto;
  pausedRef.current = !visible || (hover && auto);

  // scale the 760 x 600 design canvas to the frame, watch visibility
  useEffect(() => {
    const el = root.current;
    const tr = track.current;
    if (!el || !tr) return;
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    let lastW = tr.clientWidth;
    el.style.setProperty("--k", String(lastW / 760));
    const ro = new ResizeObserver(() => {
      const w = tr.clientWidth;
      if (!w || w === lastW) return;
      lastW = w;
      el.style.setProperty("--k", String(w / 760));
      // keep the current slide in place when the frame changes size
      holdScroll(idxRef.current);
      tr.scrollTo({ left: idxRef.current * w });
    });
    ro.observe(tr);
    let onScreen = false;
    const io = new IntersectionObserver(
      ([e]) => {
        onScreen = e.isIntersecting;
        setVisible(onScreen && document.visibilityState === "visible");
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    const onVis = () => setVisible(onScreen && document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      clearTimeout(programmatic.current?.timer);
    };
  }, []);

  // ignore scroll events from our own scrolling until it settles
  function holdScroll(target) {
    clearTimeout(programmatic.current?.timer);
    programmatic.current = {
      target,
      timer: setTimeout(() => (programmatic.current = null), 900),
    };
  }

  // make slide n the current one; the old one keeps its last frame
  const select = useCallback((n) => {
    if (n === idxRef.current) return;
    prev.current = { i: idxRef.current, t: clock.current };
    idxRef.current = n;
    clock.current = 0;
    setIdx(n);
    setT(0);
  }, []);

  const go = useCallback(
    (i, instant = false) => {
      const tr = track.current;
      if (!tr) return;
      const n = (i + SLIDES.length) % SLIDES.length;
      holdScroll(n);
      if (instant) tr.scrollLeft = n * tr.clientWidth;
      else tr.scrollTo({ left: n * tr.clientWidth, behavior: "smooth" });
      select(n);
    },
    [select]
  );

  // tab / arrow click: the visitor takes over, jump there and play it now
  const jump = (i) => {
    setAuto(false);
    autoRef.current = false;
    go(i, true);
  };

  const onScroll = () => {
    const tr = track.current;
    if (!tr || !tr.clientWidth) return;
    const p = programmatic.current;
    if (p) {
      // our own scroll: done once it reaches the target
      if (Math.abs(tr.scrollLeft - p.target * tr.clientWidth) < 2) {
        clearTimeout(p.timer);
        programmatic.current = null;
      }
      return;
    }
    const n = Math.round(tr.scrollLeft / tr.clientWidth);
    if (n >= 0 && n < SLIDES.length) select(n);
  };

  // the one clock
  useEffect(() => {
    if (still) return;
    let raf = 0;
    let last = performance.now();
    let lastPaint = 0;
    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!pausedRef.current) {
        const ms = SLIDES[idxRef.current].ms;
        clock.current += dt;
        if (clock.current >= ms) {
          if (autoRef.current) {
            clock.current = ms;
            go(idxRef.current + 1);
          } else {
            clock.current = ms - 1; // visitor is in control: hold the last frame
          }
        }
      }
      if (now - lastPaint >= FRAME_MS) {
        lastPaint = now;
        setT((v) => (v === clock.current ? v : clock.current));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [still, go]);

  const stopAuto = () => setAuto(false);

  const timeFor = (i) => {
    if (still) return SLIDES[i].ms - 1;
    if (i === idx) return t;
    if (i === prev.current.i) return prev.current.t;
    return 0;
  };

  const paused = !visible || (hover && auto);

  return (
    <div
      className={`sc${paused ? " is-paused" : ""}`}
      ref={root}
      aria-roledescription="carousel"
      aria-label="Betsel Stack in four steps: case size, input, 2D and 3D, PDF reports"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <div className="sc-frame">
        <div
          className="sc-track"
          ref={track}
          onScroll={onScroll}
          onPointerDown={stopAuto}
          onWheel={(e) => {
            if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) stopAuto();
          }}
        >
          {SLIDES.map((s, i) => {
            const props = {
              active: i === idx,
              still,
              t: timeFor(i),
              clock: i === idx && !still ? clock : null,
              paused,
            };
            return (
              <section
                key={s.tab}
                className="sc-slide"
                aria-roledescription="slide"
                aria-label={`${i + 1} of ${SLIDES.length}: ${s.tab}`}
                aria-hidden={i !== idx}
              >
                {s.canvas ? (
                  <s.Comp {...props} />
                ) : (
                  <div className="sc-design">
                    <s.Comp {...props} />
                  </div>
                )}
              </section>
            );
          })}
        </div>

        <button
          type="button"
          className="sc-arrow sc-arrow--prev"
          aria-label="Previous"
          onClick={() => jump(idx - 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button
          type="button"
          className="sc-arrow sc-arrow--next"
          aria-label="Next"
          onClick={() => jump(idx + 1)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="sc-cap" aria-live="polite">
        <span className="sc-n">{SLIDES[idx].n}</span>
        <span>
          <b>{SLIDES[idx].pillar}</b>
          <em>{SLIDES[idx].text}</em>
        </span>
      </div>

      <ol className="sc-rail">
        {SLIDES.map((s, i) => (
          <li key={s.tab}>
            <button
              type="button"
              className={i === idx ? "is-on" : i < idx ? "is-done" : ""}
              aria-current={i === idx ? "step" : undefined}
              onClick={() => jump(i)}
            >
              <span className="sc-bar">
                {i === idx && (
                  <i
                    style={{
                      transform: `scaleX(${still ? 1 : Math.min(1, t / s.ms)})`,
                    }}
                  />
                )}
              </span>
              {s.tab}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
