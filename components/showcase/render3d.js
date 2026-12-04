// components/showcase/render3d.js
// Small canvas renderer for the home page showcase.
// Draws the sample load from components/showcase/sample.js:
//   case 9.5 x 7 x 5 in, Full 48 x 40 x 5.5 in pallet,
//   pattern #1 "Split 16/12 (0°/90°) · 90° both sides": 28 per layer,
//   9 layers = 252 cases, interlocked: every second layer is the mirrored
//   layer B and is drawn in a lighter blue so the layers are easy to tell
//   apart. No libraries. Units are inches.
//
//   drawScene3D(ctx, w, h, { yaw, pitch, alpha })   - 3D view, like the app viewport
//   drawLayer2D(ctx, w, h, { alpha, layer, cells })  - single-layer top view
//                                                     (layer 0 = A, 1 = B; pass
//                                                     cells to draw another
//                                                     pattern option instead;
//                                                     reserve keeps px free
//                                                     at the bottom)
//
// Hidden surfaces (Nov 29 2026 rewrite). The interlocking layer has notches
// and slots, so the load is no longer one solid block and simple face
// sorting would flicker as the camera turns. Instead:
//   - The camera is always above the load, so anything lower can never cover
//     anything higher: the pallet (bottom boards, stringers, deck) and then
//     the case layers are painted strictly bottom to top.
//   - Inside one level every box has the same height, so the order comes from
//     a 2D test: box B must be painted before box A when a ray from A heading
//     away from the camera runs into B. These pairs are sorted topologically,
//     which gives a stable, correct order at every angle (no popping).
//   - Each box paints only its camera-facing sides.

import { SAMPLE, LAYER_A, LAYER_B } from "./sample";

const S = SAMPLE;
const CELLS = [LAYER_A, LAYER_B]; // [x, y, w, l] per case
const LOAD_H = S.layers * S.caseH;
const CENTER = [S.palL / 2, S.palW / 2, (S.deck + LOAD_H) / 2 + 2];

/* ------------------------------------------------------------------
   geometry, built once
   box: { x, y, z, dx, dy, dz, kind }
------------------------------------------------------------------- */
const box = (x, y, z, dx, dy, dz, kind) => ({ x, y, z, dx, dy, dz, kind });

// pallet levels, bottom to top
const RH = 3.5; // stringer height
const BOT = 0.75; // bottom board thickness
const PALLET_LEVELS = [
  // bottom boards
  [0, S.palL / 2 - 2.75, S.palL - 5.5].map((x) => box(x, 0, 0, 5.5, S.palW, BOT, "woodDark")),
  // three stringers along the length
  [0, S.palW / 2 - 1.75, S.palW - 3.5].map((y) => box(0, y, BOT, S.palL, 3.5, RH, "wood")),
  // seven top deck boards running across the width
  (() => {
    const n = 7, bw = 5.5;
    const gap = (S.palL - n * bw) / (n - 1);
    const out = [];
    for (let i = 0; i < n; i++) out.push(box(i * (bw + gap), 0, BOT + RH, bw, S.palW, S.deck - BOT - RH, "wood"));
    return out;
  })(),
];

// the two template layers: A (odd layers, darker) and B (even layers, lighter)
const LAYERS = [
  LAYER_A.map(([x, y, w, l]) => box(x, y, 0, w, l, S.caseH, "case")),
  LAYER_B.map(([x, y, w, l]) => box(x, y, 0, w, l, S.caseH, "caseB")),
];

/* ------------------------------------------------------------------
   paint order inside one level
------------------------------------------------------------------- */
// Does a ray from rect a, travelling along v, enter rect b? (open intervals,
// so cases that only touch along an edge or a corner do not count)
function rayHits(a, b, vx, vy) {
  const E = 1e-6;
  const dx0 = b.x - (a.x + a.dx) + E, dx1 = b.x + b.dx - a.x - E;
  const dy0 = b.y - (a.y + a.dy) + E, dy1 = b.y + b.dy - a.y - E;
  if (dx0 >= dx1 || dy0 >= dy1) return false;
  let lo = 0, hi = Infinity;
  const axis = (v, d0, d1) => {
    if (Math.abs(v) < 1e-9) return d0 < 0 && d1 > 0;
    let t0 = d0 / v, t1 = d1 / v;
    if (t0 > t1) [t0, t1] = [t1, t0];
    lo = Math.max(lo, t0);
    hi = Math.min(hi, t1);
    return lo < hi;
  };
  return axis(vx, dx0, dx1) && axis(vy, dy0, dy1) && hi > 0;
}

// far-to-near order of boxes for horizontal view direction (vx, vy)
function paintOrder(boxes, vx, vy) {
  const n = boxes.length;
  const before = Array.from({ length: n }, () => []); // before[i]: boxes that must come after i
  const indeg = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      // ray from i away from the camera hits j -> j is farther, paint j first
      if (rayHits(boxes[i], boxes[j], vx, vy)) {
        before[j].push(i);
        indeg[i]++;
      }
    }
  }
  const depth = (b) => (b.x + b.dx / 2) * vx + (b.y + b.dy / 2) * vy;
  const ready = [];
  for (let i = 0; i < n; i++) if (!indeg[i]) ready.push(i);
  const out = [];
  const done = new Array(n).fill(false);
  while (out.length < n) {
    if (!ready.length) {
      // only possible from rounding; fall back to the farthest remaining box
      let k = -1;
      for (let i = 0; i < n; i++) if (!done[i] && (k < 0 || depth(boxes[i]) > depth(boxes[k]))) k = i;
      ready.push(k);
      indeg[k] = 0;
    }
    ready.sort((a, b) => depth(boxes[b]) - depth(boxes[a]));
    const i = ready.shift();
    if (done[i]) continue;
    done[i] = true;
    out.push(boxes[i]);
    for (const k of before[i]) if (--indeg[k] === 0 && !done[k]) ready.push(k);
  }
  return out;
}

// orders only change with the view direction, so cache them
const orderCache = new Map();
function orderFor(key, boxes, vx, vy) {
  const q = `${key}:${Math.round(Math.atan2(vy, vx) * 180)}`; // ~0.3 deg buckets
  let o = orderCache.get(q);
  if (!o) {
    o = paintOrder(boxes, vx, vy);
    if (orderCache.size > 4000) orderCache.clear();
    orderCache.set(q, o);
  }
  return o;
}

/* ------------------------------------------------------------------
   camera
------------------------------------------------------------------- */
const F = 640; // perspective distance (in)

function makeCam(yawDeg, pitchDeg, w, h) {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const scale = Math.min(w / 760, h / 600) * 5.7;
  const ox = w / 2;
  const oy = h / 2 + h * 0.02;
  // world -> camera space [x, up, depth]
  const toCam = (x, y, z) => {
    const px = x - CENTER[0], py = y - CENTER[1], pz = z - CENTER[2];
    const x1 = px * cy - py * sy;
    const y1 = px * sy + py * cy;
    return [x1, pz * cp + y1 * sp, y1 * cp - pz * sp];
  };
  const project = (c) => {
    const s = F / (F + c[2]);
    return [ox + c[0] * s * scale, oy - c[1] * s * scale];
  };
  // camera position in world space (used for back-face culling)
  const eye = [CENTER[0] - F * cp * sy, CENTER[1] - F * cp * cy, CENTER[2] + F * sp];
  // horizontal direction pointing away from the camera
  const hl = Math.hypot(sy, cy) || 1;
  return { toCam, project, eye, vx: sy / hl, vy: cy / hl };
}

const LIGHT = norm([-0.45, -0.6, 0.85]);
function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]);
  return v.map((n) => n / l);
}

const PALETTE = {
  case: [42, 98, 196], // layer A: deeper blue
  caseB: [104, 160, 236], // layer B: lighter blue
  wood: [196, 140, 62],
  woodDark: [150, 104, 44],
};

// pre-shaded fill colors per kind and face direction
const SHADES = {};
for (const kind of Object.keys(PALETTE)) {
  SHADES[kind] = {};
  for (const [name, n] of Object.entries({
    top: [0, 0, 1], xmin: [-1, 0, 0], xmax: [1, 0, 0], ymin: [0, -1, 0], ymax: [0, 1, 0],
  })) {
    const base = PALETTE[kind];
    const d = Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
    const k = 0.62 + 0.42 * d;
    SHADES[kind][name] = `rgb(${Math.min(255, base[0] * k) | 0},${Math.min(255, base[1] * k) | 0},${Math.min(255, base[2] * k) | 0})`;
  }
}

function poly(ctx, cam, pts) {
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = cam.project(cam.toCam(pts[i][0], pts[i][1], pts[i][2]));
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.closePath();
}

// paints the camera-facing sides of one box, lifted by dz0
function drawBox(ctx, cam, b, dz0, lineW) {
  const x = b.x, y = b.y, z = b.z + dz0;
  const X = x + b.dx, Y = y + b.dy, Z = z + b.dz;
  const [ex, ey, ez] = cam.eye;
  const sh = SHADES[b.kind];
  const stroke = b.kind === "case" || b.kind === "caseB" ? "rgba(12,24,48,.92)" : "rgba(70,44,14,.55)";
  const faces = [];
  if (ex < x) faces.push(["xmin", [[x, y, z], [x, y, Z], [x, Y, Z], [x, Y, z]]]);
  else if (ex > X) faces.push(["xmax", [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]]]);
  if (ey < y) faces.push(["ymin", [[x, y, z], [X, y, z], [X, y, Z], [x, y, Z]]]);
  else if (ey > Y) faces.push(["ymax", [[x, Y, z], [x, Y, Z], [X, Y, Z], [X, Y, z]]]);
  if (ez > Z) faces.push(["top", [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineW;
  for (const [name, pts] of faces) {
    poly(ctx, cam, pts);
    ctx.fillStyle = sh[name];
    ctx.fill();
    ctx.stroke();
  }
}

/* ------------------------------------------------------------------
   3D view (app-style light viewport)
------------------------------------------------------------------- */
export function drawScene3D(ctx, w, h, { yaw = -35, pitch = 30, alpha = 1, background = true } = {}) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const cam = makeCam(yaw, pitch, w, h);
  const k = Math.min(w / 760, h / 600);

  if (background) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#eef1f4");
    g.addColorStop(1, "#dfe3e8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // ground grid
    ctx.strokeStyle = "rgba(120,130,145,.28)";
    ctx.lineWidth = Math.max(0.6, k * 0.9);
    const R = 132, step = 12;
    for (let v = -R; v <= R; v += step) {
      line(ctx, cam, [CENTER[0] + v, CENTER[1] - R, 0], [CENTER[0] + v, CENTER[1] + R, 0]);
      line(ctx, cam, [CENTER[0] - R, CENTER[1] + v, 0], [CENTER[0] + R, CENTER[1] + v, 0]);
    }
  }

  // round shadow disc, like the app
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const [x, y] = cam.project(cam.toCam(CENTER[0] + Math.cos(a) * 40, CENTER[1] + Math.sin(a) * 40, 0));
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.fillStyle = "rgba(90,100,115,.2)";
  ctx.fill();

  const lw = Math.max(0.7, k * 1.15);
  ctx.lineJoin = "round";
  PALLET_LEVELS.forEach((level, i) => {
    for (const b of orderFor(`p${i}`, level, cam.vx, cam.vy)) drawBox(ctx, cam, b, 0, lw * 0.8);
  });
  const orders = [orderFor("loadA", LAYERS[0], cam.vx, cam.vy), orderFor("loadB", LAYERS[1], cam.vx, cam.vy)];
  for (let layer = 0; layer < S.layers; layer++) {
    const z0 = S.deck + layer * S.caseH;
    for (const b of orders[layer % 2]) drawBox(ctx, cam, b, z0, lw);
  }
  ctx.restore();
}

function line(ctx, cam, a, b) {
  const pa = cam.project(cam.toCam(a[0], a[1], a[2]));
  const pb = cam.project(cam.toCam(b[0], b[1], b[2]));
  ctx.beginPath();
  ctx.moveTo(pa[0], pa[1]);
  ctx.lineTo(pb[0], pb[1]);
  ctx.stroke();
}

/* ------------------------------------------------------------------
   2D layer view (matches the report's layer diagram)
------------------------------------------------------------------- */
export function drawLayer2D(ctx, w, h, { alpha = 1, background = true, compact = false, layer = 0, cells = null, reserve = 0 } = {}) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  if (background) {
    ctx.fillStyle = "#f4f6f8";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(120,130,145,.16)";
    ctx.lineWidth = 1;
    const g = Math.max(14, Math.min(w, h) / 22);
    for (let x = (w / 2) % g; x < w; x += g) seg(ctx, x, 0, x, h);
    for (let y = (h / 2) % g; y < h; y += g) seg(ctx, 0, y, w, y);
  }
  // reserve: px kept free at the bottom (for the pattern option strip)
  const ha = h - reserve;
  const pad = compact ? 0.16 : 0.2;
  const sc = Math.min((w * (1 - pad * 2)) / S.palL, (ha * (1 - pad * 2)) / S.palW);
  const PW = S.palL * sc, PH = S.palW * sc;
  const x0 = (w - PW) / 2 + (compact ? sc * 2 : sc * 2.5);
  const y0 = (ha - PH) / 2 + (compact ? sc * 2 : sc * 2.5);

  // pallet outline
  ctx.fillStyle = "rgba(196,140,62,.22)";
  ctx.fillRect(x0, y0, PW, PH);
  ctx.strokeStyle = "rgba(150,104,44,.8)";
  ctx.lineWidth = Math.max(1, sc * 0.2);
  ctx.strokeRect(x0, y0, PW, PH);

  // cases
  const label = `${S.caseL}×${S.caseW}`;
  const fs = Math.max(6, sc * 1.85);
  ctx.font = `700 ${fs}px Inter, system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const top = layer % 2 ? "#78acee" : "#3a6fc4";
  const bot = layer % 2 ? "#5a92dc" : "#26519a";
  for (const [cx, cy, cw0, cl0] of cells || CELLS[layer % 2]) {
    const x = x0 + cx * sc;
    const y = y0 + cy * sc;
    const cw = cw0 * sc, ch = cl0 * sc;
    const g = ctx.createLinearGradient(x, y, x, y + ch);
    g.addColorStop(0, top);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
    ctx.strokeStyle = "#16294d";
    ctx.lineWidth = Math.max(1, sc * 0.18);
    ctx.strokeRect(x + 0.5, y + 0.5, cw - 1, ch - 1);
    ctx.fillStyle = "#fff";
    if (fs >= 7) ctx.fillText(label, x + cw / 2, y + ch / 2 + 0.5);
  }

  // dimension lines
  ctx.strokeStyle = "#3b4350";
  ctx.fillStyle = "#3b4350";
  ctx.lineWidth = Math.max(1, sc * 0.16);
  const off = sc * 2.6;
  dimH(ctx, x0, x0 + PW, y0 - off, sc);
  dimV(ctx, y0, y0 + PH, x0 - off, sc);
  ctx.font = `700 ${Math.max(8, sc * 2.1)}px Inter, system-ui, sans-serif`;
  ctx.textBaseline = "bottom";
  ctx.fillText('L: 48"', x0 + PW / 2, y0 - off - sc * 0.6);
  ctx.save();
  ctx.translate(x0 - off - sc * 0.8, y0 + PH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('W: 40"', 0, 0);
  ctx.restore();
  ctx.restore();
}

function seg(ctx, a, b, c, d) {
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.stroke();
}
function dimH(ctx, xa, xb, y, sc) {
  seg(ctx, xa, y, xb, y);
  arrow(ctx, xa, y, 1, 0, sc);
  arrow(ctx, xb, y, -1, 0, sc);
}
function dimV(ctx, ya, yb, x, sc) {
  seg(ctx, x, ya, x, yb);
  arrow(ctx, x, ya, 0, 1, sc);
  arrow(ctx, x, yb, 0, -1, sc);
}
function arrow(ctx, x, y, dx, dy, sc) {
  const a = sc * 1.1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + dx * a - dy * a * 0.5, y + dy * a - dx * a * 0.5);
  ctx.lineTo(x + dx * a + dy * a * 0.5, y + dy * a + dx * a * 0.5);
  ctx.closePath();
  ctx.fill();
}
