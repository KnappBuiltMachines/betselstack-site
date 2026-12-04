"use client";

// components/showcase/ViewSlide.js
// Slide 3 of the home showcase: the pattern options in 2D, then the picked
// pattern as a 3D load.
// Auto mode loops: the four ranked pattern options take turns in the 2D top
// view (Dec 4 2026) -> option 1, the best fit, is picked -> camera tilts down
// into 3D -> full orbit around the load -> rises back to the top view.
// Visitors can pick 2D or 3D, pick a pattern option from the strip, and drag
// the 3D view to look from any angle.
// Sample load: see ./sample.js (the real top four patterns from the engine;
// pattern #1 is 28 per layer, 9 high, interlocked).
//
// Timing: while the showcase is auto-playing, the camera follows the shared
// showcase clock (`clock` ref from HomeShowcase.js), read every frame, so the
// tour pauses on hover and always lines up with the progress bar. With no
// clock (the visitor took over and pressed "Auto tour") it loops on its own.

import { useEffect, useRef, useState } from "react";
import { drawScene3D, drawLayer2D } from "./render3d";
import { PATTERNS, LAYER_B, TI, HI } from "./sample";

const N = PATTERNS.length; // 4 options
const OPT_MS = 1300; // each option is shown this long
const S0 = 6500; // 2D part of the tour: 4 options, then #1 is picked and held
export const VIEW_MS = S0 + 10600;

const smooth = (p) => {
  const x = Math.min(1, Math.max(0, p));
  return x * x * (3 - 2 * x);
};
const TOP = 89.4;

// auto camera as a pure function of time in the loop
function autoCam(t) {
  if (t < S0) return { b: 0, yaw: 0, pitch: TOP };
  if (t < S0 + 1600) {
    const p = smooth((t - S0) / 1600);
    return { b: smooth((t - S0) / 500), yaw: -38 * p, pitch: TOP + (28 - TOP) * p };
  }
  if (t < S0 + 8900) {
    const p = (t - S0 - 1600) / 7300;
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    return { b: 1, yaw: -38 - 360 * e, pitch: 28 + 12 * Math.sin(p * Math.PI * 2) };
  }
  const p = smooth((t - S0 - 8900) / 1300);
  return { b: 1 - smooth((t - S0 - 9900) / 500), yaw: -398 + 38 * p, pitch: 28 + (TOP - 28) * p };
}

const FADE = 260;
// Auto tour, 2D part: option 1, 2, 3, 4 in turn, then back to option 1.
// Returns the option drawn underneath (a), the one fading in on top (b), and
// how far the fade has got (mix).
function autoOpt(t) {
  const k = Math.min(N, Math.round(t / OPT_MS));
  if (k === 0) return { a: 0, b: 0, mix: 0 };
  return { a: k - 1, b: k % N, mix: smooth((t - k * OPT_MS + FADE / 2) / FADE) };
}
const autoPicked = (t) => t >= N * OPT_MS;

// Manual 2D on option 1: its two layers (A and the mirrored B) take turns.
const SWAP = 1700;
function cycleMix(c) {
  const p = c % (SWAP * 2);
  return p < SWAP * 2 - FADE ? smooth((p - SWAP + FADE / 2) / FADE) : 1 - smooth((p - SWAP * 2 + FADE) / FADE);
}

function Mini({ cells }) {
  return (
    <svg viewBox="-1 -1 50 42" aria-hidden="true">
      <rect x="0" y="0" width="48" height="40" rx="1" fill="rgba(196,140,62,.3)" stroke="rgba(196,140,62,.8)" strokeWidth=".8" />
      {cells.map(([x, y, w, h], i) => (
        <rect key={i} x={x + 0.35} y={y + 0.35} width={w - 0.7} height={h - 0.7} rx=".6" fill="#3a78d8" stroke="#16294d" strokeWidth=".6" />
      ))}
    </svg>
  );
}

export default function ViewSlide({ active, still, clock = null, paused = false }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  // starts on the 2D top view of option 1, the first frame of the tour
  const st = useRef({ mode: "auto", t: 0, yaw: 0, pitch: TOP, b: 0, opt: 0, o: { a: 0, b: 0, mix: 0 }, mix: 0, c2d: 0, drag: null, idle: 0 });
  const [mode, setMode] = useState("auto");
  const [is3d, setIs3d] = useState(false);
  const [layer2, setLayer2] = useState(false);
  const [optOn, setOptOn] = useState(0);
  const [picked, setPicked] = useState(false);
  const live = useRef({ clock, paused });
  live.current = { clock, paused };

  // a fresh tour every time this slide becomes the current one
  useEffect(() => {
    if (active) {
      Object.assign(st.current, { mode: "auto", t: 0, mix: 0, c2d: 0, opt: 0, o: { a: 0, b: 0, mix: 0 }, drag: null, ...autoCam(0) });
      setMode("auto");
    }
  }, [active]);

  useEffect(() => {
    const cv = canvas.current;
    const el = wrap.current;
    if (!cv || !el) return;
    const ctx = cv.getContext("2d");
    let raf = 0;
    let last = performance.now();
    let w = 0, h = 0, dpr = 1;

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = el.clientWidth;
      h = el.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    };
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(el);
    size();

    function draw() {
      if (!w || !h) return;
      const s = st.current;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (s.b < 1) {
        const reserve = h * 0.15; // room for the pattern option strip
        if (s.mode === "auto") {
          drawLayer2D(ctx, w, h, { reserve, cells: PATTERNS[s.o.a].cells });
          if (s.o.mix > 0) drawLayer2D(ctx, w, h, { reserve, alpha: s.o.mix, cells: PATTERNS[s.o.b].cells });
        } else if (s.opt === 0) {
          drawLayer2D(ctx, w, h, { reserve, layer: 0 });
          if (s.mix > 0) drawLayer2D(ctx, w, h, { reserve, alpha: s.mix, layer: 1, cells: LAYER_B });
        } else {
          drawLayer2D(ctx, w, h, { reserve, cells: PATTERNS[s.opt].cells });
        }
      }
      if (s.b > 0) drawScene3D(ctx, w, h, { yaw: s.yaw, pitch: s.pitch, alpha: s.b });
    }

    function step(now) {
      const dt = Math.min(64, now - last);
      last = now;
      const s = st.current;
      const { clock: ck, paused: hold } = live.current;
      let on = s.opt;
      if (s.mode === "auto") {
        if (ck) s.t = Math.min(VIEW_MS - 1, Math.max(0, ck.current));
        else if (!hold) s.t = (s.t + dt) % VIEW_MS;
        const c = autoCam(s.t);
        s.b = c.b;
        s.yaw = c.yaw;
        s.pitch = c.pitch;
        s.o = s.t < S0 ? autoOpt(s.t) : { a: 0, b: 0, mix: 0 };
        s.mix = 0;
        on = s.o.mix > 0.5 ? s.o.b : s.o.a;
        const pk = s.t < S0 ? autoPicked(s.t) : true;
        setPicked((prev) => (prev !== pk ? pk : prev));
      } else {
        const want3d = s.mode === "3d";
        const k = Math.min(1, dt / 220);
        s.b += ((want3d ? 1 : 0) - s.b) * Math.min(1, dt / 160);
        if (want3d) {
          if (!s.drag) {
            if (s.pitch > 75) s.pitch += (32 - s.pitch) * k;
            if (now - s.idle > 1800) s.yaw -= dt * 0.02;
          }
        } else {
          s.c2d += dt;
          s.mix = s.opt === 0 ? cycleMix(s.c2d) : 0;
          s.pitch += (TOP - s.pitch) * k;
          const target = Math.round(s.yaw / 360) * 360;
          s.yaw += (target - s.yaw) * k;
        }
      }
      setOptOn((prev) => (prev !== on ? on : prev));
      setIs3d((prev) => (prev !== s.b > 0.5 ? s.b > 0.5 : prev));
      setLayer2((prev) => (prev !== s.mix > 0.5 ? s.mix > 0.5 : prev));
      draw();
      raf = requestAnimationFrame(step);
    }

    if (still) {
      st.current = { ...st.current, b: 1, yaw: -38, pitch: 28 };
      draw();
      setIs3d(true);
    } else if (active) {
      raf = requestAnimationFrame(step);
    } else {
      draw();
    }
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, still]);

  const choose = (m) => {
    if (m === "2d" && st.current.mode !== "2d") st.current.c2d = 0;
    st.current.mode = m;
    if (m === "3d") {
      // 3D always shows the picked pattern, option 1
      st.current.opt = 0;
      if (st.current.b < 0.5) st.current.yaw = Math.round(st.current.yaw / 360) * 360;
    }
    st.current.idle = performance.now();
    setMode(m);
  };
  const pickOpt = (i) => {
    st.current.opt = i;
    st.current.c2d = 0;
    choose("2d");
  };

  const onDown = (e) => {
    if (!active) return;
    const s = st.current;
    if (s.mode === "auto" || s.mode === "2d") choose("3d");
    s.drag = { x: e.clientX, y: e.clientY, yaw: s.yaw, pitch: s.pitch };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const s = st.current;
    if (!s.drag) return;
    s.yaw = s.drag.yaw - (e.clientX - s.drag.x) * 0.45;
    s.pitch = Math.max(8, Math.min(86, s.drag.pitch + (e.clientY - s.drag.y) * 0.35));
    s.idle = performance.now();
  };
  const onUp = () => {
    st.current.drag = null;
    st.current.idle = performance.now();
  };

  const cur = PATTERNS[optOn];
  let hint;
  if (is3d) hint = "Option 1 · interlocked · drag to rotate";
  else if (mode === "auto") hint = picked ? `Best fit · ${TI} cases / layer` : `Option ${optOn + 1} of ${N} · ${cur.ti} cases / layer`;
  else if (optOn === 0) hint = `Option 1 · layer ${layer2 ? 2 : 1} of ${HI} · ${TI} cases`;
  else hint = `Option ${optOn + 1} of ${N} · ${cur.ti} cases / layer`;

  return (
    <div className="bv" ref={wrap}>
      <canvas
        ref={canvas}
        className="bv-canvas"
        role="img"
        aria-label={`Four ranked pallet pattern options for a 9.5 by 7 inch case on a 48 by 40 pallet, shown as top views; the best fit, ${TI} cases per layer, ${HI} layers high and interlocked, is then shown as a rotating 3D load`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <div className="bv-ui">
        <div className="bv-toggle" role="group" aria-label="View">
          <button type="button" className={!is3d ? "is-on" : ""} onClick={() => choose("2d")} aria-pressed={!is3d}>
            2D Layer
          </button>
          <button type="button" className={is3d ? "is-on" : ""} onClick={() => choose("3d")} aria-pressed={is3d}>
            3D View
          </button>
        </div>
        <span className="bv-hint">{hint}</span>
      </div>
      <div className={`bv-opts${is3d ? " is-off" : ""}`} role="group" aria-label="Pattern options">
        {PATTERNS.map((p, i) => (
          <button
            type="button"
            key={p.name}
            className={i === optOn ? "is-on" : ""}
            aria-pressed={i === optOn}
            aria-label={`Option ${i + 1}: ${p.ti} cases per layer`}
            onClick={() => pickOpt(i)}
          >
            {i === 0 && (picked || mode !== "auto") && <em>Best fit</em>}
            <Mini cells={p.cells} />
            <span>
              #{i + 1} · <b>{p.ti}</b>/layer
            </span>
          </button>
        ))}
      </div>
      <div className={`bv-dims${is3d ? " is-on" : ""}`}>48 &times; 40 &times; 50.5 in (L&times;W&times;H)</div>
      {mode !== "auto" && (
        <button type="button" className="bv-auto" onClick={() => choose("auto")}>
          Auto tour
        </button>
      )}
    </div>
  );
}
