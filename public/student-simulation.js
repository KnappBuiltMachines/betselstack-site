/*
 * Betsel Stack - Student Simulation Mode (the panel inside the pallet builder)
 *
 * Loaded only for Student Edition accounts (and listed testers): /api/builder
 * adds it to the builder page. Adds "Simulation Mode ON/OFF" to the Help menu
 * and a story panel docked on the right of the builder.
 *
 * The panel never sees correct answers. It sends what the student typed to
 * /api/simulation/answer and shows what comes back: right or wrong, points,
 * a hint, and (after the step is done) why it matters. Every answer, grade
 * and attempt is saved on the server, so nothing is lost between visits.
 *
 * Scenario text and grading live on the server (lib/simulation). This file
 * only draws.
 */
(function () {
  "use strict";
  if (window.__bsSim) return;
  window.__bsSim = true;

  var PANEL_W = 400;
  var LS_ON = "bsSimOn";
  var LS_MIN = "bsSimMin";
  var S = { on: false, min: false, view: "home", overview: null, run: null, busy: false, lastResult: null, err: "", draft: {} };

  // ── tiny helpers ─────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function rich(s) {
    return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function fmt(v, d) {
    var n = Number(v);
    if (!isFinite(n)) return "";
    return n.toFixed(d == null ? 2 : d).replace(/\.?0+$/, "");
  }
  function when(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }
  function api(path, body) {
    var opt = { credentials: "same-origin", headers: { "Content-Type": "application/json" } };
    if (body) { opt.method = "POST"; opt.body = JSON.stringify(body); }
    return fetch(path, opt).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
        return j;
      });
    });
  }

  // ── styles ───────────────────────────────────────────────────────────
  var css = [
    "#bsSim{position:fixed;top:0;right:0;width:" + PANEL_W + "px;height:100vh;z-index:5100;background:#1d1f22;border-left:1px solid #484848;color:#f0f0f0;display:flex;flex-direction:column;font:14px/1.5 -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;box-shadow:-8px 0 24px rgba(0,0,0,.35)}",
    "#bsSim *{box-sizing:border-box}",
    "#bsSim .h{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #3a3a3a;background:#26282c;font-family:'Share Tech Mono',monospace;letter-spacing:1px;font-size:12px}",
    "#bsSim .h .t{flex:1;color:#f5a623;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    "#bsSim .ib{background:none;border:1px solid #484848;color:#ccc;border-radius:4px;padding:2px 8px;cursor:pointer;font:12px 'Share Tech Mono',monospace}",
    "#bsSim .ib:hover{border-color:#f5a623;color:#f5a623}",
    "#bsSim .b{flex:1;overflow:auto;padding:14px 14px 28px}",
    "#bsSim .lbl{font:11px 'Share Tech Mono',monospace;letter-spacing:1.5px;color:#aaa;text-transform:uppercase;margin:16px 0 6px}",
    "#bsSim .card{background:#26282c;border:1px solid #3a3a3a;border-radius:8px;padding:12px;margin:10px 0}",
    "#bsSim .dana{display:flex;gap:10px;align-items:flex-start}",
    "#bsSim .dana .msg{flex:1;background:#2c2f34;border:1px solid #3d4148;border-radius:0 10px 10px 10px;padding:10px 12px}",
    "#bsSim .dana .who{font:11px 'Share Tech Mono',monospace;color:#f5a623;letter-spacing:1px;margin-bottom:3px}",
    "#bsSim .task{border-left:3px solid #f5a623;padding:8px 10px;background:#262a2f;border-radius:0 6px 6px 0;margin:12px 0}",
    "#bsSim .btn{display:block;width:100%;background:#f5a623;color:#1a1a1a;border:none;border-radius:6px;padding:10px 12px;font:600 14px -apple-system,'Segoe UI',Helvetica,Arial,sans-serif;cursor:pointer;margin-top:10px}",
    "#bsSim .btn:disabled{opacity:.5;cursor:default}",
    "#bsSim .btn.g{background:none;border:1px solid #555;color:#ddd}",
    "#bsSim .btn.g:hover{border-color:#f5a623;color:#f5a623}",
    "#bsSim .row{display:flex;gap:8px}",
    "#bsSim .f{margin:10px 0}",
    "#bsSim .f>label,#bsSim .f>.fl{display:block;font-size:13px;color:#cfcfcf;margin-bottom:4px}",
    "#bsSim input[type=number],#bsSim select,#bsSim textarea{width:100%;background:#15171a;border:1px solid #4a4d52;border-radius:5px;color:#f0f0f0;padding:7px 9px;font:14px -apple-system,'Segoe UI',Helvetica,Arial,sans-serif}",
    "#bsSim input:focus,#bsSim select:focus,#bsSim textarea:focus{outline:none;border-color:#f5a623}",
    "#bsSim textarea{min-height:58px;resize:vertical}",
    "#bsSim .unit{position:relative}#bsSim .unit span{position:absolute;right:9px;top:8px;color:#888;font-size:13px;pointer-events:none}",
    "#bsSim .f>label.opt,#bsSim .opt{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #3d4148;border-radius:5px;margin:4px 0;cursor:pointer;font-size:13px}",
    "#bsSim .opt:hover{border-color:#777}#bsSim .opt input{accent-color:#f5a623}",
    "#bsSim .fb{border-radius:6px;padding:10px 12px;margin:12px 0;font-size:14px}",
    "#bsSim .fb.ok{background:rgba(94,201,122,.12);border:1px solid rgba(94,201,122,.5)}",
    "#bsSim .fb.no{background:rgba(232,85,85,.10);border:1px solid rgba(232,85,85,.45)}",
    "#bsSim .fb.rv{background:rgba(245,166,35,.10);border:1px solid rgba(245,166,35,.5)}",
    "#bsSim .why{font-size:13px;color:#d7d7d7;margin-top:6px}",
    "#bsSim .dots{display:flex;gap:4px;margin:2px 0 10px}",
    "#bsSim .dots i{flex:1;height:5px;border-radius:3px;background:#3a3a3a}",
    "#bsSim .dots i.ok{background:#5ec97a}#bsSim .dots i.rv{background:#c8831a}#bsSim .dots i.cur{background:#f5a623}",
    "#bsSim .meta{display:flex;justify-content:space-between;font:12px 'Share Tech Mono',monospace;color:#aaa}",
    "#bsSim table.spec{width:100%;border-collapse:collapse;font-size:13px}",
    "#bsSim table.spec td{padding:4px 6px;border-bottom:1px solid #34373c;vertical-align:top}",
    "#bsSim table.spec td:first-child{color:#aaa;width:44%}",
    "#bsSim details>summary{cursor:pointer;color:#f5a623;font-size:13px;margin:6px 0}",
    "#bsSim .vis{background:#16181b;border:1px solid #34373c;border-radius:8px;padding:6px;margin:10px 0}",
    "#bsSim .vis svg{display:block;width:100%;height:auto}",
    "#bsSim .sc{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #3a3a3a;border-radius:8px;margin:8px 0;background:#26282c}",
    "#bsSim .sc .n{font:20px 'Share Tech Mono',monospace;color:#f5a623;width:28px;text-align:center}",
    "#bsSim .sc .x{flex:1}#bsSim .sc .x b{display:block}#bsSim .sc .x small{color:#aaa}",
    "#bsSim .hist{width:100%;border-collapse:collapse;font-size:12px}",
    "#bsSim .hist th{text-align:left;color:#aaa;font-weight:400;font-family:'Share Tech Mono',monospace;padding:4px;border-bottom:1px solid #3a3a3a}",
    "#bsSim .hist td{padding:5px 4px;border-bottom:1px solid #2f3236}",
    "#bsSim .pill{display:inline-block;font:11px 'Share Tech Mono',monospace;padding:1px 6px;border-radius:9px;border:1px solid #555;color:#bbb}",
    "#bsSim .pill.ok{border-color:#5ec97a;color:#5ec97a}#bsSim .pill.ip{border-color:#f5a623;color:#f5a623}",
    "#bsSim .err{color:#ff8a8a;font-size:13px;margin:8px 0}",
    "#bsSim .steps li{margin:4px 0;font-size:13px}",
    "#bsSim .notes{background:#202a33;border:1px solid #2f4456;border-radius:8px;padding:4px 12px 8px;margin:10px 0}",
    "#bsSim .notes summary{color:#7ac8ff;font:12px 'Share Tech Mono',monospace;letter-spacing:1px}",
    "#bsSim .notes p{margin:6px 0;font-size:13px;color:#d7dde3}",
    "#bsSim .lab{border:1px solid #3a3a3a;border-radius:8px;margin:12px 0;overflow:hidden}",
    "#bsSim .lab .lh{background:#26282c;padding:8px 12px;font:12px 'Share Tech Mono',monospace;letter-spacing:1px;display:flex;justify-content:space-between}",
    "#bsSim .lab .tr{display:flex;gap:10px;padding:8px 12px;border-top:1px solid #2f3236;font-size:13px}",
    "#bsSim .lab .tr .ic{flex:none;width:44px;font:700 11px 'Share Tech Mono',monospace;text-align:center;border-radius:4px;padding:2px 0;height:20px}",
    "#bsSim .lab .ic.p{background:rgba(94,201,122,.15);color:#5ec97a}#bsSim .lab .ic.f{background:rgba(232,85,85,.15);color:#ff8a8a}",
    "#bsSim .lab .fx{padding:8px 12px 10px;border-top:1px solid #2f3236;background:#22252a;font-size:13px}",
    "#bsSim .lab .fx ul{margin:4px 0 0;padding-left:18px}#bsSim .lab .fx li{margin:3px 0}",
    "#bsSim .fb.nt{background:#262a2f;border:1px solid #4a4d52}",
    "#bsSim table.cmp{width:100%;border-collapse:collapse;font-size:12.5px;margin:6px 0}",
    "#bsSim table.cmp th{text-align:left;color:#aaa;font-weight:400;font-family:'Share Tech Mono',monospace;font-size:11px;padding:4px;border-bottom:1px solid #3a3a3a}",
    "#bsSim table.cmp td,#bsSim table.cmp th,#bsSim table.hist td,#bsSim table.spec td{white-space:normal;overflow:visible;text-overflow:clip;max-width:none}",
    "#bsSim table.cmp td{padding:5px 4px;border-bottom:1px solid #2f3236;vertical-align:top}",
    "#bsSim table.cmp td.ok{color:#5ec97a}#bsSim table.cmp td.no{color:#ff8a8a}",
    "#bsSim .work{background:#1f2328;border:1px solid #34373c;border-radius:8px;padding:6px 12px 8px;margin:10px 0}",
    "#bsSim .work summary{color:#f5a623;font:12px 'Share Tech Mono',monospace;letter-spacing:1px}",
    "#bsSim .work ol{margin:6px 0 0;padding-left:18px}#bsSim .work li{margin:4px 0;font-size:13px}",
    "#bsSimTab{position:fixed;right:0;top:120px;z-index:5100;background:#f5a623;color:#1a1a1a;border:none;border-radius:6px 0 0 6px;padding:10px 8px;cursor:pointer;font:600 12px 'Share Tech Mono',monospace;writing-mode:vertical-rl;letter-spacing:1px;box-shadow:-4px 0 12px rgba(0,0,0,.4)}",
    ".bsSimHi{position:fixed;z-index:5090;border:3px solid #f5a623;border-radius:6px;pointer-events:none;box-shadow:0 0 0 4000px rgba(0,0,0,.25),0 0 18px #f5a623;animation:bsSimP 1s ease-in-out 3}",
    "@keyframes bsSimP{50%{box-shadow:0 0 0 4000px rgba(0,0,0,.25),0 0 4px #f5a623}}",
  ].join("\n");
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  // ── visuals (SVG) ───────────────────────────────────────────────────
  var GOLD = "#f5a623", INK = "#16181b", LINE = "#5b6068", TXT = "#d9d9d9", GN = "#5ec97a", RD = "#e85555", WOOD = "#8a6a43", BOX = "#c9a36b";
  function svg(w, h, inner) {
    return '<svg viewBox="0 0 ' + w + " " + h + '" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Segoe UI,Helvetica,Arial,sans-serif">' + inner + "</svg>";
  }
  function t(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" fill="' + (o.c || TXT) + '" font-size="' + (o.s || 11) + '" text-anchor="' + (o.a || "middle") + '"' + (o.b ? ' font-weight="700"' : "") + ">" + esc(s) + "</text>";
  }
  function jarGrid(x, y, cols, rows, d, layers) {
    var out = "", pad = 4;
    var w = cols * d + pad * 2, h = rows * d + pad * 2;
    // a second layer shows as a box offset behind the first
    if (layers > 1) out += '<rect x="' + (x + 5) + '" y="' + (y - 5) + '" width="' + w + '" height="' + h + '" rx="3" fill="' + BOX + '" fill-opacity=".10" stroke="' + BOX + '" stroke-dasharray="3 2"/>';
    out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + INK + '" stroke="' + BOX + '"/>' +
      '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="3" fill="' + BOX + '" fill-opacity=".18"/>';
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
      out += '<circle cx="' + (x + pad + d / 2 + i * d) + '" cy="' + (y + pad + d / 2 + j * d) + '" r="' + (d / 2 - 1) + '" fill="#9fc7d9" fill-opacity=".55" stroke="#cfe6f0"/>';
    }
    return { svg: out, w: w, h: h };
  }
  function pallet(x, y, w, h) {
    var out = '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + WOOD + '" fill-opacity=".35" stroke="' + WOOD + '"/>';
    for (var i = 0; i < 7; i++) {
      var bx = x + (i * (w - 10)) / 6;
      out += '<rect x="' + bx + '" y="' + y + '" width="10" height="' + h + '" fill="' + WOOD + '" fill-opacity=".55"/>';
    }
    return out;
  }
  function sideStack(x, yBase, w, layerH, n, opt) {
    opt = opt || {};
    var out = "";
    for (var k = 0; k < n; k++) {
      var y = yBase - (k + 1) * layerH;
      var cols = opt.cols || 4, cw = w / cols;
      var shift = opt.interlock && k % 2 ? cw / 2 : 0;
      for (var c = 0; c < cols + (shift ? 1 : 0); c++) {
        var cx = x - shift + c * cw, x0 = Math.max(x, cx), x1 = Math.min(x + w, cx + cw);
        if (x1 - x0 < 2) continue;
        out += '<rect x="' + x0 + '" y="' + y + '" width="' + (x1 - x0) + '" height="' + layerH + '" fill="' + BOX + '" fill-opacity=".35" stroke="' + BOX + '"/>';
      }
      if (opt.tie && (k + 1) % opt.tie === 0 && k < n - 1) out += '<line x1="' + (x - 3) + '" y1="' + y + '" x2="' + (x + w + 3) + '" y2="' + y + '" stroke="' + GOLD + '" stroke-width="2"/>';
    }
    return out;
  }

  var VIS = {
    "jar-arrangements": function (p) {
      var d = 11, top = 40, labelY = top + 3 * d + 34, out = "";
      // [cols, rows, layers, label] centred in four equal columns
      [[4, 3, 1, "4 × 3"], [6, 2, 1, "6 × 2"], [3, 2, 2, "3 × 2 × 2"], [6, 1, 2, "6 × 1 × 2"]].forEach(function (o, i) {
        var cx = 42 + i * 79, w = o[0] * d + 8;
        out += jarGrid(cx - w / 2, top, o[0], o[1], d, o[2]).svg + t(cx, labelY, o[3], { b: 1 });
        out += t(cx, labelY + 14, o[2] > 1 ? "two layers" : "one layer", { c: "#999", s: 10 });
      });
      return svg(320, labelY + 24, t(160, 18, "Top view of 12 jars, " + fmt(p.jarDia) + " in diameter", { s: 12 }) + out);
    },
    partitions: function () {
      var d = 22, x = 70, y = 26, g = jarGrid(x, y, 4, 3, d, 1), out = g.svg;
      for (var i = 1; i < 4; i++) out += '<line x1="' + (x + 4 + i * d) + '" y1="' + (y + 2) + '" x2="' + (x + 4 + i * d) + '" y2="' + (y + g.h - 2) + '" stroke="' + GOLD + '" stroke-width="2"/>';
      for (var j = 1; j < 3; j++) out += '<line x1="' + (x + 2) + '" y1="' + (y + 4 + j * d) + '" x2="' + (x + g.w - 2) + '" y2="' + (y + 4 + j * d) + '" stroke="' + GOLD + '" stroke-width="2"/>';
      return svg(320, 130, t(160, 16, "Chipboard partitions keep glass off glass", { s: 12 }) + out +
        t(x + g.w + 14, y + 30, "partition", { a: "start", c: GOLD }) + t(x + g.w + 14, y + 46, "walls", { a: "start", c: GOLD }) +
        t(160, 122, "Partitions take space: the case gets bigger", { c: "#aaa" }));
    },
    "pallet-footprint": function (p, k, done, dims) {
      dims = dims || [48, 40];
      var s = Math.min(4.2, 200 / dims[0], 170 / dims[1]), w = dims[0] * s, h = dims[1] * s, x = (320 - w) / 2 + 10, y = 30;
      var cb = k.caseBox || (p.cL ? { L: p.cL, W: p.cW, H: p.cH } : null);
      var out = pallet(x, y, w, h) + '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="none" stroke="' + GN + '" stroke-dasharray="5 4" stroke-width="2"/>';
      if (cb) {
        out += '<rect x="' + (x + 8) + '" y="' + (y + 8) + '" width="' + cb.L * s + '" height="' + cb.W * s + '" fill="#c9a56a" stroke="' + BOX + '" stroke-width="1.5"/>';
        out += t(x + 8 + (cb.L * s) / 2, y + 12 + (cb.W * s) / 2, "1 case", { c: "#111", s: 11, b: 1 });
      }
      out += t(x + w / 2, y + h + 16, fmt(dims[0]) + " in") + t(x - 8, y + h / 2 + 4, fmt(dims[1]) + " in", { a: "end" });
      return svg(320, y + h + 52, t(160, 18, "Fill the deck. Nothing past the green line.", { s: 12 }) + out + t(160, y + h + 40, "How many cases fit per layer?", { c: GOLD, s: 12 }));
    },
    underhang: function (p) {
      var x = 40, y = 34, w = 240, h = 150, ins = 22;
      var out = pallet(x, y, w, h) +
        '<rect x="' + (x + ins) + '" y="' + (y + ins) + '" width="' + (w - 2 * ins) + '" height="' + (h - 2 * ins) + '" fill="' + BOX + '" fill-opacity=".45" stroke="' + BOX + '"/>' +
        '<line x1="' + x + '" y1="' + (y + h / 2) + '" x2="' + (x + ins) + '" y2="' + (y + h / 2) + '" stroke="' + GOLD + '" stroke-width="2"/>' +
        '<line x1="' + (x + w / 2) + '" y1="' + y + '" x2="' + (x + w / 2) + '" y2="' + (y + ins) + '" stroke="' + GOLD + '" stroke-width="2"/>' +
        t(x + w / 2, y + h / 2 + 4, "load (TIGHT)", { c: "#111", b: 1 });
      return svg(320, 220, t(160, 18, "Underhang = pallet edge to load edge", { s: 12 }) + out +
        t(160, 206, "DC limit: " + fmt(p.uhMax) + " in per side", { c: GOLD, s: 12, b: 1 }));
    },
    "stack-elevation": function (p, k) {
      var x = 70, base = 200, w = 150, top = 40, maxH = p.maxH || p.dcH || 60;
      var scale = (base - top) / maxH;
      var palH = 5.5 * scale, caseH = k.caseBox ? k.caseBox.H * scale : p.cH ? p.cH * scale : 18;
      var out = '<rect x="' + x + '" y="' + (base - palH) + '" width="' + w + '" height="' + palH + '" fill="' + WOOD + '" fill-opacity=".6"/>';
      out += sideStack(x, base - palH, w, caseH, 3, { cols: 4 });
      out += t(x + w / 2, base - palH - 3 * caseH - 14, "?", { c: GOLD, s: 22, b: 1 });
      out += '<line x1="40" y1="' + (base - maxH * scale) + '" x2="' + (x + w + 20) + '" y2="' + (base - maxH * scale) + '" stroke="' + RD + '" stroke-dasharray="6 4" stroke-width="2"/>';
      out += t(42, base - maxH * scale - 6, "max " + maxH + " in", { a: "start", c: RD });
      if (p.maxWt) {
        out += '<rect x="262" y="60" width="26" height="130" rx="4" fill="none" stroke="' + LINE + '"/>';
        out += '<rect x="264" y="62" width="22" height="126" rx="3" fill="' + RD + '" fill-opacity=".25"/>';
        out += t(275, 52, Number(p.maxWt).toLocaleString() + " lb", { s: 10 }) + t(275, 206, "weight", { s: 10, c: "#aaa" });
      }
      return svg(320, 220, t(160, 16, p.maxWt ? "Two limits. Which one stops you first?" : "How many layers fit under the limit?", { s: 12 }) + out);
    },
    "column-vs-interlock": function () {
      var base = 170, out = "";
      out += '<rect x="20" y="' + base + '" width="130" height="8" fill="' + WOOD + '" fill-opacity=".6"/>' + sideStack(20, base, 130, 18, 6, { cols: 4, tie: 3 });
      out += '<rect x="170" y="' + base + '" width="130" height="8" fill="' + WOOD + '" fill-opacity=".6"/>' + sideStack(170, base, 130, 18, 6, { cols: 4, interlock: true });
      out += t(85, 196, "Column stack", { b: 1 }) + t(85, 210, "corners line up", { c: "#aaa", s: 10 });
      out += t(235, 196, "Interlock", { b: 1 }) + t(235, 210, "layers tie together", { c: "#aaa", s: 10 });
      out += t(160, 52, "gold line = tie sheet", { c: GOLD, s: 10 });
      return svg(320, 220, t(160, 18, "Side view: two ways to stack", { s: 12 }) + out);
    },
    truck: function (p, k, done) {
      var n = 26, filled = done && k.pallets ? k.pallets : 0, out = "";
      var x = 22, y = 40, cw = 20.5, ch = 46;
      out += '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="' + (13 * cw + 8) + '" height="' + (2 * ch + 8) + '" rx="4" fill="none" stroke="' + LINE + '" stroke-width="2"/>';
      for (var i = 0; i < n; i++) {
        var c = Math.floor(i / 2), r = i % 2, on = i < filled;
        out += '<rect x="' + (x + c * cw + 1) + '" y="' + (y + r * ch + 1) + '" width="' + (cw - 2) + '" height="' + (ch - 2) + '" rx="2" fill="' + (on ? BOX : "none") + '" fill-opacity=".55" stroke="' + (on ? BOX : "#4a4d52") + '"' + (on ? "" : ' stroke-dasharray="3 3"') + "/>";
      }
      out += '<rect x="' + (x + 13 * cw + 6) + '" y="' + (y + 20) + '" width="18" height="' + (2 * ch - 40) + '" fill="' + LINE + '"/>';
      var cap = filled ? filled + " pallets, " + (n - filled) + " empty positions" : "26 floor positions" + (p.payload ? " · payload " + Number(p.payload).toLocaleString() + " lb" : "");
      return svg(320, 170, t(160, 18, "53 ft trailer, top view", { s: 12 }) + out + t(160, 158, cap, { c: GOLD }));
    },
    "jar-change": function (p) {
      var base = 170, s = 18, d = p.jarDia * s, h1 = p.jarH * s * 0.9, h2 = (p.jarH + p.curveDelta) * s * 0.9;
      function jar(x, h, label, c) {
        return '<rect x="' + x + '" y="' + (base - h) + '" width="' + d + '" height="' + h + '" rx="6" fill="#9fc7d9" fill-opacity=".35" stroke="' + c + '"/>' +
          '<rect x="' + (x - 2) + '" y="' + (base - h - 8) + '" width="' + (d + 4) + '" height="10" rx="2" fill="' + c + '"/>' + t(x + d / 2, base + 16, label);
      }
      return svg(320, 200, t(160, 16, "New jar: +" + fmt(p.curveDelta) + " in taller", { s: 12 }) +
        jar(80, h1, "current", "#cfe6f0") + jar(180, h2, "new supplier", GOLD) +
        '<line x1="' + (80 + d + 6) + '" y1="' + (base - h1 - 8) + '" x2="' + (180 + d + 20) + '" y2="' + (base - h1 - 8) + '" stroke="' + RD + '" stroke-dasharray="4 3"/>');
    },
  };
  // ── visuals for Heavy Hitter and Light and Bulky ──
  VIS["can-pack"] = function (p) {
    var map = { 12: [4, 3], 18: [6, 3], 24: [6, 4] }, g = map[p.count] || [6, 4];
    var d = Math.min(30, 240 / g[0]), w = g[0] * d + 10, h = g[1] * d + 10, x = (320 - w) / 2, y = 34, out = "";
    out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="' + BOX + '" fill-opacity=".25" stroke="' + BOX + '" stroke-width="2"/>';
    for (var i = 0; i < g[0]; i++) for (var j = 0; j < g[1]; j++) {
      var cx = x + 5 + d / 2 + i * d, cy = y + 5 + d / 2 + j * d;
      out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (d / 2 - 1.5) + '" fill="#b9c4cc" stroke="#e5edf2"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (d / 5) + '" fill="none" stroke="#8a969e"/>';
    }
    out += '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" rx="8" fill="none" stroke="#7ac8ff" stroke-dasharray="5 4"/>';
    return svg(320, y + h + 40, t(160, 18, (p.count || "") + " cans in a tray, shrink-wrapped (top view)", { s: 12 }) + out +
      t(160, y + h + 26, "tray = gold   ·   shrink film = blue dashes", { c: "#aaa", s: 10 }));
  };
  VIS["can-change"] = function () {
    var base = 170, s2 = 20;
    function can(x, h, label, c) {
      var w = 2.6 * s2;
      return '<rect x="' + x + '" y="' + (base - h) + '" width="' + w + '" height="' + h + '" rx="5" fill="#b9c4cc" fill-opacity=".35" stroke="' + c + '"/>' +
        '<rect x="' + (x + 3) + '" y="' + (base - h - 4) + '" width="' + (w - 6) + '" height="5" rx="2" fill="' + c + '"/>' + t(x + w / 2, base + 16, label);
    }
    return svg(320, 196, t(160, 16, "Same diameter, taller and heavier", { s: 12 }) + can(70, 4.83 * s2, "12 oz · 4.83 in", "#cfe6f0") + can(190, 6.2 * s2, "16 oz · 6.2 in", GOLD));
  };
  VIS["carton-orient"] = function (p) {
    var sc = 9, L = (p.cL || 7.6) * sc, W = (p.cW || 2.5) * sc, H = (p.cH || 11) * sc, base = 150, out = "";
    out += '<rect x="40" y="' + (base - H) + '" width="' + L + '" height="' + H + '" fill="' + BOX + '" fill-opacity=".45" stroke="' + BOX + '"/>' + t(40 + L / 2, base + 16, "Upright", { b: 1 });
    out += '<path d="M' + (40 + L / 2) + " " + (base - H - 14) + " v10 m-5 -5 l5 5 l5 -5" + '" stroke="' + GN + '" fill="none" stroke-width="2"/>';
    out += '<rect x="190" y="' + (base - W) + '" width="' + H + '" height="' + W + '" fill="' + BOX + '" fill-opacity=".45" stroke="' + BOX + '"/>' + t(190 + H / 2, base + 16, "Lying flat", { b: 1 });
    out += t(160, base + 34, "Which way do the panels carry the stack?", { c: GOLD, s: 11 });
    return svg(320, base + 44, t(160, 16, "Cereal carton, two ways", { s: 12 }) + out);
  };
  VIS["double-stack"] = function (p, k) {
    var top = 30, bot = 190, scale = (bot - top) / ((p.usableH || 110) + 4), out = "";
    var ph = k.loadH ? k.loadH * scale : 70;
    out += '<rect x="60" y="' + top + '" width="200" height="' + (bot - top) + '" fill="none" stroke="' + LINE + '" stroke-width="2"/>';
    var clrY = bot - ((p.usableH || 110) - 2) * scale;
    out += '<line x1="60" y1="' + clrY + '" x2="260" y2="' + clrY + '" stroke="' + RD + '" stroke-dasharray="5 4"/>' + t(262, clrY + 4, "2 in", { a: "start", c: RD, s: 10 });
    for (var i = 0; i < 2; i++) {
      var y0 = bot - (i + 1) * ph;
      out += '<rect x="110" y="' + (y0 + ph - 6) + '" width="100" height="6" fill="' + WOOD + '" fill-opacity=".7"/>';
      out += '<rect x="112" y="' + y0 + '" width="96" height="' + (ph - 6) + '" fill="' + BOX + '" fill-opacity=".35" stroke="' + BOX + '"/>';
    }
    out += t(160, top - 8, "Trailer: usable inside height " + (p.usableH || "") + " in", { s: 11 });
    return svg(320, 206, out + t(40, (top + bot) / 2, "?", { c: GOLD, s: 22, b: 1 }));
  };
  VIS["compression-column"] = function () {
    var out = "", x = 120, w = 80, h = 22, base = 196;
    out += '<rect x="' + x + '" y="20" width="' + w + '" height="40" fill="#7ac8ff" fill-opacity=".18" stroke="#7ac8ff"/>' + t(x + w / 2, 44, "top pallet", { c: "#7ac8ff" });
    out += '<rect x="' + (x - 6) + '" y="60" width="' + (w + 12) + '" height="6" fill="' + WOOD + '" fill-opacity=".7"/>';
    for (var i = 0; i < 5; i++) {
      var y = base - (i + 1) * h, bottom = i === 0;
      out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h - 2) + '" fill="' + (bottom ? RD : BOX) + '" fill-opacity="' + (bottom ? ".35" : ".3") + '" stroke="' + (bottom ? RD : BOX) + '"/>';
    }
    for (var a = 0; a < 3; a++) out += '<path d="M' + (x + 14 + a * 26) + ' 72 v' + (base - 2 * h - 76) + ' m-5 -6 l5 6 l5 -6" stroke="' + GOLD + '" fill="none" stroke-width="2"/>';
    out += t(x + w + 10, base - h / 2 + 4, "bottom case", { a: "start", c: RD });
    return svg(320, 206, out);
  };
  VIS["humidity"] = function (p) {
    var loss = p.humid || (p.rh ? { 70: 0.2, 80: 0.35, 90: 0.55 }[p.rh] : 0) || 0.4, full = 220, out = "";
    out += '<rect x="50" y="50" width="' + full + '" height="26" rx="4" fill="' + GN + '" fill-opacity=".35" stroke="' + GN + '"/>' + t(55, 68, "Dry strength (BCT)", { a: "start", s: 11 });
    out += '<rect x="50" y="100" width="' + full * (1 - loss) + '" height="26" rx="4" fill="' + RD + '" fill-opacity=".35" stroke="' + RD + '"/>' + t(55, 118, "Humid summer: −" + Math.round(loss * 100) + "%", { a: "start", s: 11 });
    return svg(320, 150, t(160, 24, "Corrugated loses strength in humid air", { s: 12 }) + out);
  };


  // ── visuals for Scenarios 4–10 ──
  VIS["pallet-footprint-eur"] = function (p, k, d) { return VIS["pallet-footprint"](p, k, d, [47.24, 31.5]); };
  VIS["pallet-footprint-half"] = function (p, k, d) { return VIS["pallet-footprint"](p, k, d, [48, 20]); };
  // 40' High Cube, to scale: one turned lane + one standard lane, laid out
  // the same way the builder's TRUCK view does it (0.5 in loading clearance).
  VIS["container"] = function () {
    var L = 473, W = 92.5, gap = 0.5, sc = 288 / L, x = 16, out = "";
    function load(y0, a, b, label, col) {
      var long = Math.max(a, b), short = Math.min(a, b);
      var lanes = [{ across: long, along: short }, { across: short, along: long }];
      var o = '<rect x="' + x + '" y="' + y0 + '" width="' + L * sc + '" height="' + W * sc + '" rx="2" fill="none" stroke="' + LINE + '" stroke-width="2"/>';
      var yy = (W - long - short) / 2, total = 0;
      lanes.forEach(function (ln) {
        var n = Math.floor((L + gap) / (ln.along + gap)), len = n * ln.along + (n - 1) * gap, x0 = (L - len) / 2;
        for (var i = 0; i < n; i++)
          o += '<rect x="' + (x + (x0 + i * (ln.along + gap)) * sc + 0.5) + '" y="' + (y0 + yy * sc + 0.5) + '" width="' + (ln.along * sc - 1) + '" height="' + (ln.across * sc - 1) + '" rx="1.5" fill="' + col + '" fill-opacity=".45" stroke="' + col + '"/>';
        total += n; yy += ln.across;
      });
      return o + t(160, y0 + W * sc + 15, total + " " + label, { c: "#bbb", s: 11 });
    }
    var h = W * sc;
    out += load(40, 48, 40, "US pallets (48 × 40): 1 lane turned + 1 standard", BOX);
    out += load(40 + h + 32, 47.24, 31.5, "EUR pallets (1200 × 800 mm): mixed the same way", "#7ac8ff");
    return svg(320, 40 + 2 * h + 52, t(160, 20, "40 ft High Cube, top view (473 × 92.5 in)", { s: 12 }) + out);
  };
  VIS["cost-bars"] = function () {
    // Bars stack upward from the base; the base sits low enough that the
    // stack (164 px) stays clear of the title.
    var out = "", base = 210, items = [["freight", 70, BOX], ["pallets", 34, WOOD], ["wrap", 22, "#7ac8ff"], ["packaging", 38, GN]];
    var y = base, x = 120;
    items.forEach(function (it) { y -= it[1]; out += '<rect x="' + x + '" y="' + y + '" width="80" height="' + it[1] + '" fill="' + it[2] + '" fill-opacity=".45" stroke="' + it[2] + '"/>' + t(x + 90, y + it[1] / 2 + 4, it[0], { a: "start", s: 11 }); });
    out += '<line x1="100" y1="' + base + '" x2="230" y2="' + base + '" stroke="' + LINE + '" stroke-width="2"/>';
    out += t(160, base + 20, "÷ units shipped = cost per unit", { c: GOLD, s: 12, b: 1 });
    return svg(320, base + 32, t(160, 18, "Add up the costs, then divide", { s: 12 }) + out);
  };
  VIS["risk-matrix"] = function () {
    var x = 70, y = 30, c = 34, out = "";
    for (var i = 0; i < 5; i++) for (var j = 0; j < 5; j++) {
      var sc = (i + 1) * (5 - j), col = sc >= 15 ? RD : sc >= 8 ? GOLD : GN;
      out += '<rect x="' + (x + i * c) + '" y="' + (y + j * c) + '" width="' + (c - 2) + '" height="' + (c - 2) + '" rx="3" fill="' + col + '" fill-opacity=".3"/>' + t(x + i * c + c / 2 - 1, y + j * c + c / 2 + 3, String(sc), { s: 10, c: "#ddd" });
    }
    out += t(x + 2.5 * c, y + 5 * c + 16, "likelihood →", { c: "#aaa", s: 11 });
    out += '<text x="' + (x - 14) + '" y="' + (y + 2.5 * c) + '" fill="#aaa" font-size="11" text-anchor="middle" transform="rotate(-90 ' + (x - 14) + " " + (y + 2.5 * c) + ')">impact →</text>';
    return svg(320, y + 5 * c + 26, out);
  };
  VIS["case-compare"] = function () {
    var out = "", base = 150;
    out += '<rect x="50" y="' + (base - 70) + '" width="80" height="70" fill="' + BOX + '" fill-opacity=".45" stroke="' + BOX + '"/>' + t(90, base + 16, "4-count", { b: 1 });
    out += '<rect x="170" y="' + (base - 70) + '" width="110" height="70" fill="' + BOX + '" fill-opacity=".45" stroke="' + BOX + '"/>' + t(225, base + 16, "6-count", { b: 1 });
    out += t(160, 40, "Fewer boxes, or easier lifting?", { c: GOLD, s: 12 });
    return svg(320, base + 28, t(160, 18, "Two case options", { s: 12 }) + out);
  };
  VIS["reefer-air"] = function (p) {
    var x = 30, y = 40, w = 260, h = 120, out = "";
    out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="4" fill="none" stroke="' + LINE + '" stroke-width="2"/>';
    out += '<rect x="' + (x - 18) + '" y="' + (y + 6) + '" width="18" height="40" fill="#7ac8ff" fill-opacity=".5"/>' + t(x - 9, y - 4, "unit", { s: 9, c: "#7ac8ff" });
    for (var i = 0; i < 6; i++) out += '<rect x="' + (x + 8 + i * 42) + '" y="' + (y + 34) + '" width="36" height="' + (h - 40) + '" fill="' + BOX + '" fill-opacity=".4" stroke="' + BOX + '"/>';
    out += '<path d="M' + (x + 4) + " " + (y + 16) + " H" + (x + w - 10) + " V" + (y + h - 6) + " H" + (x + 6) + '" fill="none" stroke="#7ac8ff" stroke-width="2" stroke-dasharray="6 4"/>';
    out += t(x + w / 2, y + 26, "cold air along the ceiling" + (p.gap ? " (" + p.gap + " in gap)" : ""), { c: "#7ac8ff", s: 11 });
    return svg(320, y + h + 24, t(160, 20, "Reefer side view: air needs a path", { s: 12 }) + out);
  };
  VIS["half-tip"] = function () {
    var base = 190, out = "";
    out += '<g transform="rotate(-14 210 ' + base + ')"><rect x="150" y="' + (base - 8) + '" width="60" height="8" fill="' + WOOD + '" fill-opacity=".7"/><rect x="152" y="' + (base - 150) + '" width="56" height="142" fill="' + BOX + '" fill-opacity=".4" stroke="' + BOX + '"/><circle cx="180" cy="' + (base - 70) + '" r="5" fill="' + RD + '"/></g>';
    out += '<line x1="210" y1="' + base + '" x2="210" y2="' + (base - 120) + '" stroke="' + LINE + '" stroke-dasharray="4 4"/>';
    out += t(80, base - 70, "CG", { c: RD, b: 1 }) + t(80, base - 52, "tips when it passes", { s: 10, c: "#aaa" }) + t(80, base - 37, "the base edge", { s: 10, c: "#aaa" });
    out += '<line x1="20" y1="' + base + '" x2="300" y2="' + base + '" stroke="' + LINE + '" stroke-width="2"/>';
    return svg(320, base + 14, t(160, 18, "Narrow base, tall load", { s: 12 }) + out);
  };
  VIS["case-trim"] = function (p) {
    var base = 170, out = "", h1 = 110, trim = Math.max(10, Math.min(30, (p.trim || 0.5) * 24));
    out += '<rect x="60" y="' + (base - h1) + '" width="80" height="' + h1 + '" fill="' + BOX + '" fill-opacity=".35" stroke="' + BOX + '"/>';
    out += '<rect x="64" y="' + (base - h1 + 26) + '" width="72" height="' + (h1 - 30) + '" fill="#e8c27a" fill-opacity=".35"/>' + t(100, base - h1 + 16, "air", { c: "#aaa", s: 11 });
    out += '<rect x="190" y="' + (base - h1 + trim) + '" width="80" height="' + (h1 - trim) + '" fill="' + BOX + '" fill-opacity=".35" stroke="' + GOLD + '"/>';
    out += '<rect x="194" y="' + (base - h1 + 26) + '" width="72" height="' + (h1 - 30) + '" fill="#e8c27a" fill-opacity=".35"/>';
    out += t(100, base + 16, "today") + t(230, base + 16, "trimmed", { c: GOLD });
    return svg(320, base + 28, t(160, 18, "Use the headspace", { s: 12 }) + out);
  };
  // Damage Claim: lab BCT shrinking condition by condition (same multipliers as the scenario).
  VIS["strength-steps"] = function (p) {
    var st = { 10: 0.75, 30: 0.65, 60: 0.58, 90: 0.5 }[p.days], hu = { 70: 0.8, 80: 0.65, 90: 0.45 }[p.rh], ol = { 0.5: 0.85, 1: 0.65 }[p.oh];
    if (!st || !hu || !ol) return "";
    var rows = [["Lab BCT", 1, ""], ["Storage", st, p.days + " days"], ["Humidity", hu, p.rh + "% RH"], ["Interlock", 0.55, "stacking"], ["Overhang", ol, p.oh + " in"]];
    var x = 84, full = 160, y = 34, h = 22, gap = 8, v = 1, out = "";
    rows.forEach(function (r, i) {
      v *= r[1];
      var w = Math.max(3, full * v), yy = y + i * (h + gap);
      out += t(x - 8, yy + 15, r[0], { a: "end", s: 11 });
      out += '<rect x="' + x + '" y="' + yy + '" width="' + w + '" height="' + h + '" rx="3" fill="' + (i ? GOLD : GN) + '" fill-opacity="' + (i ? ".35" : ".45") + '" stroke="' + (i ? GOLD : GN) + '"/>';
      out += t(x + w + 6, yy + 15, (i ? "×" + r[1] + " → " : "") + Math.round(v * 100) + "%", { a: "start", s: 11, c: i ? "#ddd" : "#aaa" });
    });
    var yb = y + rows.length * (h + gap) + 12;
    return svg(320, yb + 8, t(160, 18, "Strength left after each condition", { s: 12 }) + out + t(160, yb, "Multiply them in turn, starting from the lab BCT", { c: GOLD, s: 11 }));
  };
  VIS["pallet-types"] = function () {
    var out = "", y = 120;
    function beam(x) { return '<rect x="' + x + '" y="' + (y + 8) + '" width="14" height="40" fill="' + LINE + '"/>'; }
    out += beam(30) + beam(276);
    out += '<path d="M40 ' + y + ' Q160 ' + (y + 26) + ' 280 ' + y + '" fill="none" stroke="' + WOOD + '" stroke-width="8"/>';
    out += '<rect x="60" y="' + (y - 70) + '" width="200" height="' + 62 + '" fill="' + BOX + '" fill-opacity=".35" stroke="' + BOX + '"/>';
    out += t(160, y + 46, "edge-racked: nothing under the middle", { c: GOLD, s: 11 });
    return svg(320, y + 60, t(160, 20, "A pallet in a rack bends", { s: 12 }) + out);
  };

  function visual(key, p, k, done) {
    try { return VIS[key] ? '<div class="vis">' + VIS[key](p, k || {}, done) + "</div>" : ""; } catch (e) { return ""; }
  }
  function ring(score, max) {
    var pct = max ? score / max : 0, r = 46, c = 2 * Math.PI * r;
    return '<div class="vis" style="text-align:center">' + svg(320, 142,
      '<circle cx="160" cy="62" r="' + r + '" fill="none" stroke="#33363b" stroke-width="12"/>' +
      '<circle cx="160" cy="62" r="' + r + '" fill="none" stroke="' + GOLD + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c * pct + " " + c + '" transform="rotate(-90 160 62)"/>' +
      t(160, 68, score + " / " + max, { s: 18, b: 1, c: "#fff" }) + t(160, 136, Math.round(pct * 100) + "%", { c: GOLD, s: 13 })) + "</div>";
  }
  var AVATAR = svg(40, 40, '<circle cx="20" cy="20" r="19" fill="#2c2f34" stroke="' + GOLD + '" stroke-width="2"/><circle cx="20" cy="15" r="6.5" fill="' + GOLD + '"/><path d="M8 33c2-7 7-10 12-10s10 3 12 10" fill="' + GOLD + '"/>');
  function dana(text, name) {
    return '<div class="dana"><div style="width:40px;flex:none">' + AVATAR + '</div><div class="msg"><div class="who">' + esc(name || "DANA REYES · SENIOR PACKAGING ENGINEER") + "</div>" + rich(text) + "</div></div>";
  }

  function notesCard(lines) {
    if (!lines || !lines.length) return "";
    return '<details class="notes" open><summary>DANA\'S NOTES · WHAT YOU NEED TO KNOW</summary>' + lines.map(function (l) { return "<p>" + rich(l) + "</p>"; }).join("") + "</details>";
  }
  function explainCard(ex, open, showCmp) {
    if (!ex) return "";
    var h = "";
    if (showCmp && ex.compare && ex.compare.length) {
      h += '<table class="cmp"><tr><th>Question</th><th>Yours</th><th>Correct</th></tr>' + ex.compare.map(function (r) {
        return "<tr><td>" + esc(r.label) + '</td><td class="' + (r.ok ? "ok" : "no") + '">' + (r.ok ? "✓ " : "✗ ") + esc(r.yours) + "</td><td>" + esc(r.correct) + "</td></tr>";
      }).join("") + "</table>";
    }
    if (ex.work && ex.work.length) {
      h += '<details class="work"' + (open ? " open" : "") + '><summary>HOW IT\'S WORKED OUT</summary><ol>' + ex.work.map(function (w) { return "<li>" + rich(w) + "</li>"; }).join("") + "</ol></details>";
    }
    return h;
  }
  function labReport(r, test) {
    if (!r) return "";
    var h = '<div class="lab"><div class="lh"><span>LAB REPORT · ' + esc(r.testName || test || "ISTA 3E") + '</span><span style="color:' + (r.pass ? GN : RD) + '">' + (r.pass ? "PASSED" : "FAILED") + "</span></div>";
    h += r.tests.map(function (t) {
      return '<div class="tr"><span class="ic ' + (t.pass ? "p" : "f") + '">' + (t.pass ? "PASS" : "FAIL") + "</span><div><b>" + esc(t.name) + "</b><br>" + esc(t.note) + "</div></div>";
    }).join("");
    if (r.fixes && r.fixes.length) h += '<div class="fx"><b>Ways to fix it</b> (pick one, combine them, or try your own idea):<ul>' + r.fixes.map(function (f) { return "<li>" + rich(f) + "</li>"; }).join("") + "</ul></div>";
    if (r.notes && r.notes.length) h += '<div class="fx">' + r.notes.map(function (n) { return '<div style="margin:4px 0">' + rich(n) + "</div>"; }).join("") + "</div>";
    return h + "</div>";
  }

  // ── grade report PDF (for the student to hand in) ──────────────────────
  function pdfText(v) {
    return String(v == null ? "" : v).replace(/\*\*/g, "").replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/→/g, "->").replace(/\u2212/g, "-")
      .replace(/[✓✔]/g, "").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF\u2013\u2014\u2022\u2026]/g, "");
  }
  function downloadReport(runId) {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) { alert("The PDF tool hasn't loaded yet. Please try again in a moment."); return; }
    S.err = ""; S.busyPdf = true; render(true);
    api("/api/simulation/report?id=" + encodeURIComponent(runId)).then(function (j) {
      buildPdf(J, j.report);
      S.busyPdf = false; render(true);
    }).catch(function (e) { S.busyPdf = false; S.err = e.message; render(true); });
  }
  function buildPdf(J, r) {
    var doc = new J({ unit: "pt", format: "letter" });
    var W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 48, y = M;
    var AMB = [214, 140, 20], INKC = [30, 33, 38], GREY = [110, 116, 124], LINEC = [220, 222, 226];
    function need(h) { if (y + h > H - 60) { doc.addPage(); y = M; } }
    function txt(t, x, o) {
      o = o || {};
      doc.setFont("helvetica", o.b ? "bold" : o.i ? "italic" : "normal");
      doc.setFontSize(o.s || 10);
      doc.setTextColor.apply(doc, o.c || INKC);
      var lines = doc.splitTextToSize(pdfText(t), o.w || W - x - M);
      var lh = (o.s || 10) * 1.35;
      lines.forEach(function (ln) { need(lh); doc.text(ln, x, y); y += lh; });
    }
    function rule() { need(10); doc.setDrawColor.apply(doc, LINEC); doc.setLineWidth(0.6); doc.line(M, y, W - M, y); y += 12; }

    // Header
    doc.setFillColor.apply(doc, AMB); doc.rect(0, 0, W, 6, "F");
    y = M; txt("STUDENT SIMULATION · GRADE REPORT", M, { s: 9, b: 1, c: AMB });
    y += 14; txt(r.scenario.title, M, { s: 20, b: 1 });
    txt("Betsel Stack Student Edition · Not for Commercial Use", M, { s: 9, c: GREY });
    y += 6;

    // Student + score
    var top = y, pct = Math.round((r.score / Math.max(1, r.maxScore)) * 100);
    var rows = [["Student", r.student.name], ["Email", r.student.email], ["School", r.student.school], ["Scenario", r.scenario.title + " (" + r.scenario.level + ")"], ["Attempt", String(r.attempt)],
      ["Started", new Date(r.startedAt).toLocaleString()], ["Completed", new Date(r.completedAt).toLocaleString()]];
    rows.forEach(function (rw) { txt(rw[0], M, { s: 9, c: GREY }); y -= 12.15; txt(rw[1], M + 70, { s: 10, w: 270 }); });
    var bx = W - M - 150;
    doc.setDrawColor.apply(doc, AMB); doc.setLineWidth(1.5); doc.roundedRect(bx, top, 150, 92, 6, 6, "S");
    doc.setFont("helvetica", "bold"); doc.setFontSize(28); doc.setTextColor.apply(doc, INKC);
    doc.text(r.score + " / " + r.maxScore, bx + 75, top + 44, { align: "center" });
    doc.setFontSize(12); doc.setTextColor.apply(doc, AMB); doc.text(pct + "%", bx + 75, top + 66, { align: "center" });
    doc.setFontSize(8); doc.setTextColor.apply(doc, GREY); doc.text("SCORE", bx + 75, top + 82, { align: "center" });
    y = Math.max(y, top + 104); rule();

    // Summary table
    txt("SUMMARY", M, { s: 9, b: 1, c: AMB }); y += 2;
    var cx = [M, M + 28, W - M - 190, W - M - 120, W - M - 60];
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor.apply(doc, GREY);
    ["#", "Step", "Tries", "Points", "Result"].forEach(function (h, i) { doc.text(h, cx[i], y); }); y += 6; rule(); y += 1;
    r.steps.forEach(function (st) {
      need(16);
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor.apply(doc, INKC);
      doc.text(String(st.number), cx[0], y); doc.text(pdfText(st.title), cx[1], y);
      doc.text(String(st.tries.length), cx[2], y); doc.text(st.points + " / " + st.maxPoints, cx[3], y);
      var last = st.tries[st.tries.length - 1];
      doc.setTextColor.apply(doc, st.revealed ? [176, 110, 10] : [40, 140, 70]);
      doc.text(st.revealed ? "Answer shown" : last && last.correct ? (last.tryNo === 1 ? "Correct" : "Correct, try " + last.tryNo) : "—", cx[4], y);
      y += 16;
    });
    y += 4; rule();

    // The student's numbers
    txt("THIS RUN'S NUMBERS (EVERY STUDENT GETS DIFFERENT ONES)", M, { s: 9, b: 1, c: AMB }); y += 2;
    r.spec.forEach(function (rw) { txt(rw[0], M, { s: 9, c: GREY, w: 170 }); y -= 12.15; txt(rw[1], M + 175, { s: 9.5 }); });
    y += 4; rule();

    // Step by step
    txt("STEP BY STEP: EVERY ANSWER SUBMITTED", M, { s: 9, b: 1, c: AMB }); y += 4;
    r.steps.forEach(function (st) {
      need(90);
      txt(st.number + ". " + st.title + "   (" + st.points + " / " + st.maxPoints + " pts)", M, { s: 11.5, b: 1 });
      // The question, as the student saw it
      if (st.story || st.task) {
        y += 2;
        var qTop = y - 9;
        txt("QUESTION", M + 10, { s: 7.5, b: 1, c: GREY });
        if (st.story) String(st.story).split("\n").forEach(function (ln) { if (ln.trim()) txt(ln, M + 10, { s: 9.5, w: W - 2 * M - 20 }); });
        if (st.task) txt("Task: " + st.task, M + 10, { s: 9.5, b: 1, w: W - 2 * M - 20 });
        doc.setDrawColor.apply(doc, AMB); doc.setLineWidth(1.2);
        if (y > qTop) doc.line(M + 2, Math.max(qTop, M - 10), M + 2, y - 8);
        y += 4;
        txt("STUDENT'S ANSWERS", M + 10, { s: 7.5, b: 1, c: GREY });
      }
      st.tries.forEach(function (t) {
        var res = t.correct ? "correct, +" + t.points : t.revealed ? "missed; answer shown" : "not correct";
        txt("Try " + t.tryNo + ": " + res, M + 10, { s: 9.5, b: 1, c: t.correct ? [40, 140, 70] : [176, 60, 50] });
        t.answers.forEach(function (a) {
          var sep = /[?:]$/.test(a.label) ? " " : ": ";
          if (a.written) txt(a.label + sep + '"' + a.value + '"', M + 20, { s: 9.5, i: 1 });
          else txt(a.label + sep + a.value, M + 20, { s: 9.5 });
        });
        var fb = String(t.feedback || "").split("\n").slice(t.correct ? 1 : 0).join("\n");
        if (fb && !t.correct) txt("Feedback: " + fb, M + 20, { s: 8.5, c: GREY });
        else if (fb) txt(fb, M + 20, { s: 8.5, c: GREY });
        y += 2;
      });
      if (st.answer) {
        y += 2;
        txt((st.answerLabel || "Correct answer") + (st.revealed ? " (shown to the student after 3 misses)" : "") + ": " + st.answer, M + 10, { s: 9, c: st.revealed ? [176, 110, 10] : [40, 120, 70] });
      }
      if (st.explain && st.explain.compare && st.explain.compare.some(function (x) { return !x.ok; })) {
        txt("Final answer vs. correct:", M + 10, { s: 8.5, b: 1, c: GREY });
        st.explain.compare.forEach(function (c) {
          txt((c.ok ? "OK   " : "X    ") + c.label + ": " + c.yours + (c.ok ? "" : "   (correct: " + c.correct + ")"), M + 20, { s: 8.5, c: c.ok ? GREY : [176, 60, 50] });
        });
      }
      if (st.explain && st.explain.work && st.explain.work.length) {
        txt("How it's worked out:", M + 10, { s: 8.5, b: 1, c: GREY });
        st.explain.work.forEach(function (w, i) { txt((i + 1) + ". " + w, M + 20, { s: 8.5, c: GREY }); });
      }
      y += 4; rule();
    });
    rule();
    txt("Written answers are not graded automatically. They are included for the instructor to review.", M, { s: 9, i: 1, c: GREY });

    // Footer on every page
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); doc.setTextColor.apply(doc, GREY);
      doc.text("Report ID " + r.verify.id + "   ·   Verification code " + r.verify.code + "   ·   Verify at " + r.verify.url.replace(/^https?:\/\//, "").split("?")[0], M, H - 42);
      doc.text("Page " + i + " of " + n, W - M, H - 42, { align: "right" });
    }
    var safe = (r.student.name || "student").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
    doc.save("Betsel-Stack-Simulation-" + r.scenario.title.replace(/[^A-Za-z0-9]+/g, "-") + "-" + safe + "-attempt-" + r.attempt + ".pdf");
  }

  // ── highlight builder elements ("Show me where") ────────────────────
  function highlight(sels) {
    clearHi();
    (sels || []).forEach(function (sel) {
      var el = document.querySelector(sel);
      if (!el) return;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      var d = document.createElement("div");
      d.className = "bsSimHi";
      d.style.left = r.left - 4 + "px"; d.style.top = r.top - 4 + "px";
      d.style.width = r.width + 8 + "px"; d.style.height = r.height + 8 + "px";
      document.body.appendChild(d);
    });
    setTimeout(clearHi, 3200);
  }
  function clearHi() { Array.prototype.forEach.call(document.querySelectorAll(".bsSimHi"), function (n) { n.remove(); }); }

  // ── the student's builder setup, saved with the run ──────────────────
  // So leaving and coming back doesn't lose the case, pallet and trailer.
  var WS = { last: "", timer: null };
  function builderHasWork() {
    try { return typeof ST !== "undefined" && ST.cases && ST.cases.some(function (c) { return parseFloat(c.w) > 0 && parseFloat(c.l) > 0 && parseFloat(c.h) > 0; }); } catch (e) { return false; }
  }
  function snapshot() {
    try {
      if (typeof _buildKBM !== "function") return null;
      var b = _buildKBM();
      return { version: b.version, state: b.state, truck: b.truck };
    } catch (e) { return null; }
  }
  function saveWorkspace(useBeacon) {
    if (!S.run || S.run.status !== "in_progress") return;
    var snap = snapshot();
    if (!snap || !builderHasWork()) return;
    var json = JSON.stringify(snap);
    if (json === WS.last) return;
    WS.last = json;
    var body = JSON.stringify({ runId: S.run.id, state: snap });
    try {
      fetch("/api/simulation/workspace", { method: "POST", credentials: "same-origin", keepalive: !!useBeacon, headers: { "Content-Type": "application/json" }, body: body }).catch(function () { WS.last = ""; });
    } catch (e) { WS.last = ""; }
  }
  function applyWorkspace(ws) {
    try {
      if (typeof _restoreKBM !== "function") return false;
      _restoreKBM(ws);
      // Workspaces saved before the pallet-direction setting existed: load
      // pallets the standard way, as the scenarios assume (26 positions).
      if (!(ws.truck && ws.truck.palOrient) && typeof trkSetOrient === "function")
        trkSetOrient((S.run && S.run.builderSetup && S.run.builderSetup.palOrient) || "straight");
      WS.last = JSON.stringify(ws);
      return true;
    } catch (e) { return false; }
  }
  function applySetup(set) {
    if (!set) return;
    try {
      if (set.pallet && typeof selPal === "function" && ST.palletKey !== set.pallet) selPal(set.pallet);
      if (set.trailer && typeof trkSelectType === "function") {
        if (set.trailer === "custom" && set.trailerDims) {
          [["trkCustL", "L"], ["trkCustW", "W"], ["trkCustH", "H"]].forEach(function (f) {
            var el = document.getElementById(f[0]); if (el) el.value = set.trailerDims[f[1]];
          });
        }
        var r = document.querySelector('input[name="trkType"][value="' + set.trailer + '"]');
        if (r) r.checked = true;
        trkSelectType(set.trailer);
      }
      // Scenarios load pallets the standard way: long side along the trailer.
      if (typeof trkSetOrient === "function") trkSetOrient(set.palOrient || "straight");
      if (set.payloadLb && typeof TRK !== "undefined") { TRK.payloadLb = set.payloadLb; if (typeof trkPayloadUpdate === "function") trkPayloadUpdate(); }
    } catch (e) {}
  }
  function note(msg) { if (typeof _showNotification === "function") _showNotification(msg, false); }
  function restoreForRun(run, isNew) {
    S.wsOffer = null;
    if (isNew) { applySetup(run.builderSetup); note("Simulation: pallet, trailer and payload set from the spec sheet."); return; }
    if (run.status !== "in_progress") return;
    // Give the builder a moment to finish starting up before restoring into it.
    setTimeout(function () { restoreLater(run); }, 1200);
  }
  function restoreLater(run) {
    api("/api/simulation/workspace?id=" + encodeURIComponent(run.id)).then(function (w) {
      // File → New reloads the builder with ?new=…: the student asked for a
      // clean builder, so offer the saved setup instead of loading it.
      var freshStart = /[?&]new=/.test(location.search);
      if (w.workspace) {
        if (freshStart) { S.wsOffer = w.workspace; render(true); }
        else if (!builderHasWork()) { if (applyWorkspace(w.workspace)) note("Simulation: restored your builder setup for this scenario."); }
        else if (JSON.stringify(w.workspace) !== JSON.stringify(snapshot())) { S.wsOffer = w.workspace; render(true); }
        else WS.last = JSON.stringify(w.workspace);
      } else if (!builderHasWork() && !freshStart) applySetup(run.builderSetup);
    }).catch(function () {});
  }
  setInterval(function () { if (S.on) saveWorkspace(false); }, 15000);

  // ── "wrong case in the builder" check ───────────────────────────────
  // If the builder holds a case that isn't this scenario's (left over from
  // another run, or typed in wrong), its numbers won't match the questions.
  function builderCase() {
    try {
      if (typeof ST === "undefined" || !ST.cases) return null;
      var conv = typeof cv === "function" ? cv : function (v) { return parseFloat(v); };
      var c = ST.cases.find(function (c) { return conv(c.w) > 0 && conv(c.l) > 0 && conv(c.h) > 0; });
      return c ? { L: conv(c.l), W: conv(c.w), H: conv(c.h) } : null;
    } catch (e) { return null; }
  }
  function sameCase(a, b) {
    var x = [a.L, a.W].sort(function (p, q) { return q - p; }), y = [b.L, b.W].sort(function (p, q) { return q - p; });
    return Math.abs(x[0] - y[0]) < 0.07 && Math.abs(x[1] - y[1]) < 0.07 && Math.abs(a.H - b.H) < 0.07;
  }
  function caseWarnUpdate() {
    var el = document.getElementById("simCaseWarn");
    if (!el) return;
    var want = (S.run && S.run.status === "in_progress" && S.run.builderCases) || [];
    var have = builderCase();
    var html = "";
    if (want.length && have && !want.some(function (w) { return sameCase(have, w); })) {
      html = '<div class="err" style="border-color:#f5a623;color:#f5d08a">Heads up: the case in the builder is <b>' +
        fmt(have.L) + " × " + fmt(have.W) + " × " + fmt(have.H) + " in</b>, but this scenario uses <b>" +
        want.map(function (w) { return fmt(w.L) + " × " + fmt(w.W) + " × " + fmt(w.H) + " in"; }).join("</b> or <b>") +
        "</b>. The builder's numbers won't match the questions until you enter this scenario's case.</div>";
    }
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  setInterval(function () { if (S.on) caseWarnUpdate(); }, 1500);
  window.addEventListener("pagehide", function () { saveWorkspace(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") saveWorkspace(true); });

  // ── layout: make room for the panel ─────────────────────────────────
  function layout() {
    var open = S.on && !S.min;
    document.body.style.paddingRight = open ? PANEL_W + "px" : "";
    try { window.dispatchEvent(new Event("resize")); } catch (e) {}
  }

  // ── Help menu item ──────────────────────────────────────────────────
  function addMenu() {
    var help = document.getElementById("mnuHelp");
    if (!help || document.getElementById("mnuSimState")) return;
    var item = document.createElement("div");
    item.className = "mnu-sub";
    item.innerHTML = 'Simulation Mode <span id="mnuSimState">OFF</span>';
    item.onclick = function () { if (typeof mnuClose === "function") mnuClose(); toggle(); };
    var sep = help.querySelector(".mnu-sep");
    help.insertBefore(item, sep || null);
  }
  function syncMenu() {
    var s = document.getElementById("mnuSimState");
    if (s) s.textContent = S.on ? "ON" : "OFF";
  }

  // ── panel shell ─────────────────────────────────────────────────────
  var panel = null, tab = null;
  function ensurePanel() {
    if (panel) return;
    panel = document.createElement("div");
    panel.id = "bsSim";
    panel.innerHTML = '<div class="h"><span class="t">SIMULATION</span><button class="ib" data-a="home" title="Scenarios and history">☰</button><button class="ib" data-a="min" title="Hide the panel (keeps your place)">—</button><button class="ib" data-a="off" title="Turn Simulation Mode off">✕</button></div><div class="b"></div>';
    document.body.appendChild(panel);
    panel.querySelector(".h").addEventListener("click", function (e) {
      var a = e.target.getAttribute("data-a");
      if (a === "home") goHome();
      if (a === "min") minimize(true);
      if (a === "off") toggle(false);
    });
    panel.addEventListener("click", onClick);
    panel.addEventListener("input", onInput);
    panel.addEventListener("change", onInput);
    tab = document.createElement("button");
    tab.id = "bsSimTab";
    tab.textContent = "SIMULATION";
    tab.title = "Show the simulation panel";
    tab.onclick = function () { minimize(false); };
    document.body.appendChild(tab);
  }
  function show() {
    ensurePanel();
    panel.style.display = S.on && !S.min ? "flex" : "none";
    tab.style.display = S.on && S.min ? "block" : "none";
    layout();
  }
  function minimize(v) { S.min = v; lsSet(LS_MIN, v ? "1" : "0"); show(); }
  function toggle(force) {
    S.on = typeof force === "boolean" ? force : !S.on;
    lsSet(LS_ON, S.on ? "1" : "0");
    if (S.on) { S.min = false; lsSet(LS_MIN, "0"); }
    syncMenu(); show();
    if (S.on && !S.overview) load();
    if (!S.on && typeof _showNotification === "function") _showNotification("Simulation Mode off. Your progress is saved — turn it back on from Help → Simulation Mode.", false);
  }
  function body() { return panel.querySelector(".b"); }
  function title(s) { panel.querySelector(".h .t").textContent = s; }

  // ── data ────────────────────────────────────────────────────────────
  function load() {
    S.err = ""; renderLoading();
    api("/api/simulation").then(function (o) {
      S.overview = o;
      if (o.activeRunId) return openRun(o.activeRunId);
      S.view = "home"; render();
    }).catch(function (e) { S.err = e.message; S.view = "home"; render(); });
  }
  function openRun(id) {
    renderLoading();
    return api("/api/simulation/run?id=" + encodeURIComponent(id)).then(function (j) {
      S.err = ""; S.run = j.run; S.lastResult = null; S.draft = {}; S.view = "run"; render();
      restoreForRun(j.run, false);
    }).catch(function (e) { S.err = e.message; S.view = "home"; render(); });
  }
  function goHome() {
    S.view = "home"; S.err = "";
    renderLoading();
    api("/api/simulation").then(function (o) { S.overview = o; render(); }).catch(function (e) { S.err = e.message; render(); });
  }
  function start(id) {
    if (S.run && S.run.status === "in_progress" && S.run.scenario.id !== id) {
      if (!confirm("Start a new scenario? Your unfinished run will be saved in your history as not finished.")) return;
    }
    renderLoading();
    saveWorkspace(false);
    api("/api/simulation/start", { scenario: id }).then(function (j) {
      S.err = ""; S.run = j.run; S.lastResult = null; S.draft = {}; S.view = "run"; render();
      WS.last = ""; restoreForRun(j.run, true);
    }).catch(function (e) { S.err = e.message; S.view = "home"; render(); });
  }
  function submit() {
    if (S.busy || !S.run || !S.run.step) return;
    S.busy = true; S.err = ""; render();
    saveWorkspace(false);
    api("/api/simulation/answer", { runId: S.run.id, step: S.run.step.number, answer: S.draft }).then(function (j) {
      S.busy = false;
      S.lastResult = j.result;
      S.lastStep = S.run.step;
      if (j.result.advanced) { S.pending = j.run; S.view = "result"; }
      else { S.run = j.run || S.run; }
      render();
      // Bring the result into view: the retry note sits by the button, a
      // wrong answer's feedback above the form, a finished step at the top.
      try {
        var el = j.result.retry ? document.getElementById("bsSimRetry") : j.result.advanced ? null : panel.querySelector(".fb.no, .lab");
        if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); else body().scrollTop = 0;
      } catch (e) {}
    }).catch(function (e) { S.busy = false; S.err = e.message; render(); });
  }

  // ── events ──────────────────────────────────────────────────────────
  function onClick(e) {
    var b = e.target.closest("[data-do]");
    if (!b) return;
    var d = b.getAttribute("data-do"), v = b.getAttribute("data-v");
    if (d === "start") start(v);
    if (d === "resume") openRun(v);
    if (d === "submit") submit();
    if (d === "next") { S.run = S.pending || S.run; S.pending = null; S.lastResult = null; S.draft = {}; S.view = "run"; render(); body().scrollTop = 0; }
    if (d === "hi") highlight((S.run && S.run.step && S.run.step.highlight) || []);
    if (d === "home") goHome();
    if (d === "review") { S.view = "run"; render(); }
    if (d === "pdf" && S.run) downloadReport(S.run.id);
    if (d === "wsrestore" && S.wsOffer) { if (applyWorkspace(S.wsOffer)) note("Simulation: restored your builder setup for this scenario."); S.wsOffer = null; render(true); }
    if (d === "wskeep") { S.wsOffer = null; saveWorkspace(false); render(true); }
  }
  function onInput(e) {
    var el = e.target, k = el.getAttribute("data-k");
    if (!k) return;
    if (el.type === "checkbox") {
      var arr = Array.isArray(S.draft[k]) ? S.draft[k].slice() : [];
      var i = arr.indexOf(el.value);
      if (el.checked && i < 0) arr.push(el.value);
      if (!el.checked && i >= 0) arr.splice(i, 1);
      S.draft[k] = arr;
    } else S.draft[k] = el.value;
    if (e.type === "change" && (el.type === "radio" || el.type === "checkbox" || el.tagName === "SELECT")) render(true);
  }

  // ── rendering ───────────────────────────────────────────────────────
  function renderLoading() { ensurePanel(); body().innerHTML = '<p style="color:#aaa">Loading…</p>'; }
  function render(keepScroll) {
    if (!panel) return;
    var sc = body().scrollTop;
    var html = S.view === "run" ? viewRun() : S.view === "result" ? viewResult() : viewHome();
    body().innerHTML = html;
    if (keepScroll) body().scrollTop = sc;
    try { if (S.view === "run") caseWarnUpdate(); } catch (e) {}
  }

  function viewHome() {
    title("SIMULATION · SCENARIOS");
    var o = S.overview || { scenarios: [], runs: [] };
    var h = dana("You're the new packaging engineer at **Harborline Co-Packing**. I'm Dana. I'll hand you real jobs, check your work, and tell you how you did. Every job has its own numbers, so nobody's answers match yours. Your progress saves as you go.");
    if (S.err) h += '<div class="err">' + esc(S.err) + "</div>";
    var active = (o.runs || []).find(function (r) { return r.status === "in_progress"; });
    if (active) {
      h += '<div class="card"><b>Pick up where you left off</b><div style="color:#aaa;font-size:13px">' + esc(active.title) + " · attempt " + active.attempt + " · step " + active.step + "</div>" +
        '<button class="btn" data-do="resume" data-v="' + esc(active.id) + '">Resume</button></div>';
    }
    h += '<div class="lbl">Scenarios</div>';
    (o.scenarios || []).forEach(function (s) {
      h += '<div class="sc"><div class="n">' + s.number + '</div><div class="x"><b>' + esc(s.title) + "</b><small>" + esc(s.level) + " · " + s.steps + " steps · about " + s.minutes + " min</small>" +
        '<div style="font-size:13px;margin-top:4px">' + esc(s.summary) + "</div>" +
        '<small>' + (s.attempts ? "Attempts: " + s.attempts + (s.best != null ? " · best " + s.best + "/" + s.maxScore : "") : "Not started") + "</small></div></div>" +
        '<button class="btn' + (s.attempts ? " g" : "") + '" style="margin-top:-2px" data-do="start" data-v="' + esc(s.id) + '">' + (s.attempts ? "Start again with new numbers" : "Start") + "</button>";
    });
    h += '<div class="card" style="color:#aaa;font-size:13px">Every scenario has its own story, and new numbers every time you start.</div>';
    if ((o.runs || []).length) {
      h += '<div class="lbl">Your history</div><table class="hist"><tr><th>Scenario</th><th>Date</th><th>Score</th><th></th></tr>';
      o.runs.forEach(function (r) {
        var pill = r.status === "completed" ? '<span class="pill ok">done</span>' : r.status === "in_progress" ? '<span class="pill ip">in progress</span>' : '<span class="pill">not finished</span>';
        h += "<tr><td>" + esc(r.title) + ' <span style="color:#888">#' + r.attempt + "</span></td><td>" + when(r.startedAt) + "</td><td>" + r.score + "/" + r.maxScore + '</td><td><a href="#" data-do="resume" data-v="' + esc(r.id) + '" style="color:#f5a623">' + (r.status === "in_progress" ? "resume" : "view") + "</a> " + pill + "</td></tr>";
      });
      h += "</table>";
    }
    return h;
  }

  function dots(run) {
    return '<div class="dots">' + run.history.map(function (s) {
      var c = s.finished ? (s.revealed ? "rv" : "ok") : s.number === run.currentStep ? "cur" : "";
      return '<i class="' + c + '" title="Step ' + s.number + ": " + esc(s.title) + '"></i>';
    }).join("") + "</div>";
  }
  function spec(run) {
    return '<details><summary>Spec sheet</summary><table class="spec">' + run.spec.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("") + "</table></details>";
  }
  function shown(inp) {
    if (!inp.showIf) return true;
    return Object.keys(inp.showIf).every(function (k) {
      var want = inp.showIf[k], have = S.draft[k];
      return Array.isArray(have) ? have.indexOf(want) >= 0 : have === want;
    });
  }
  function field(inp) {
    if (!shown(inp)) return "";
    var k = inp.key, v = S.draft[k], h = '<div class="f">';
    if (inp.type === "number") {
      h += '<label>' + esc(inp.label) + '</label><div class="unit"><input type="number" inputmode="decimal" data-k="' + k + '" step="' + (inp.step || "any") + '" value="' + esc(v == null ? "" : v) + '"/>' + (inp.unit ? "<span>" + esc(inp.unit) + "</span>" : "") + "</div>";
    } else if (inp.type === "select") {
      h += '<label>' + esc(inp.label) + '</label><select data-k="' + k + '"><option value="">Choose…</option>' + inp.options.map(function (o) { return '<option value="' + esc(o.value) + '"' + (v === o.value ? " selected" : "") + ">" + esc(o.label) + "</option>"; }).join("") + "</select>";
    } else if (inp.type === "radio" || inp.type === "checks") {
      var multi = inp.type === "checks", arr = Array.isArray(v) ? v : [];
      h += '<div class="fl">' + esc(inp.label) + "</div>" + inp.options.map(function (o) {
        var on = multi ? arr.indexOf(o.value) >= 0 : v === o.value;
        return '<label class="opt"><input type="' + (multi ? "checkbox" : "radio") + '" name="bs_' + k + '" data-k="' + k + '" value="' + esc(o.value) + '"' + (on ? " checked" : "") + "/>" + esc(o.label) + "</label>";
      }).join("");
    } else if (inp.type === "text") {
      h += '<label>' + esc(inp.label) + '</label><textarea data-k="' + k + '" maxlength="600">' + esc(v || "") + "</textarea>";
    }
    return h + "</div>";
  }
  function prefill(run) {
    // Keep what the student typed last time on this step (after a miss or a reload).
    if (Object.keys(S.draft).length) return;
    var h = run.history[run.currentStep - 1];
    if (h && h.lastAnswer) S.draft = JSON.parse(JSON.stringify(h.lastAnswer));
  }

  function viewRun() {
    var run = S.run;
    if (!run) return viewHome();
    title(run.scenario.title.toUpperCase());
    var h = '<div class="meta"><span>ATTEMPT ' + run.attempt + "</span><span>SCORE " + run.score + " / " + run.maxScore + "</span></div>" + dots(run);
    if (run.status === "completed") return h + viewDone(run);
    if (run.status === "abandoned") {
      return h + '<div class="card">This run wasn\'t finished. It stays in your history.</div>' + reviewList(run) +
        '<button class="btn" data-do="start" data-v="' + esc(run.scenario.id) + '">Start again with new numbers</button><button class="btn g" data-do="home">Back to scenarios</button>';
    }
    prefill(run);
    if (S.wsOffer) {
      h += '<div class="card"><b>Your builder setup for this scenario is saved.</b><div style="font-size:13px;color:#bbb;margin-top:4px">Load the case, pallet, limits and trailer you were using in this run?</div>' +
        '<div class="row"><button class="btn" data-do="wsrestore">Restore my setup</button><button class="btn g" data-do="wskeep">Keep what\'s open</button></div></div>';
    }
    var s = run.step;
    if (s.number === 1 && run.history[0].tries === 0) h += dana(run.opening);
    h += spec(run);
    h += '<div class="lbl">Step ' + s.number + " of " + run.scenario.steps + " · " + esc(s.title) + "</div>";
    h += '<div id="simCaseWarn"></div>';
    h += dana(s.story);
    h += visual(s.visual, run.params, run.known, false);
    h += notesCard(s.learn);
    h += '<div class="task">' + rich(s.task) + "</div>";
    if (s.highlight && s.highlight.length) h += '<button class="btn g" data-do="hi">Show me where in the builder</button>';
    var lr = S.lastResult, left = function (n) { return '<div class="why">' + n + " " + (n === 1 ? "try" : "tries") + " left on this step.</div>"; };
    if (lr && lr.retry) {
      // shown next to the button instead
    } else if (lr && !lr.correct && !lr.advanced) {
      if (lr.report) h += labReport(lr.report) + '<div class="fb no">' + rich(lr.feedback) + left(lr.triesLeft) + "</div>";
      else h += '<div class="fb no"><b>Not quite.</b> ' + rich(lr.feedback) + left(lr.triesLeft) + "</div>";
    } else if (!lr) {
      // After a reload: show the last result for this step, if there was one.
      var hs = run.history[run.currentStep - 1];
      if (hs && hs.tries > 0 && hs.lastFeedback) h += '<div class="fb no" style="white-space:pre-line">' + esc(hs.lastFeedback) + left(run.triesLeft) + "</div>";
    }
    h += s.inputs.map(field).join("");
    if (S.err) h += '<div class="err">' + esc(S.err) + "</div>";
    h += '<button class="btn" data-do="submit"' + (S.busy ? " disabled" : "") + ">" + (S.busy ? "Checking…" : esc(s.submitLabel || "Check my answer")) + "</button>";
    if (lr && lr.retry) h += '<div class="fb nt" id="bsSimRetry" style="margin-top:8px">' + rich(lr.feedback) + '<div class="why">This didn\'t use up a try.</div></div>';
    h += '<div style="color:#888;font-size:12px;margin-top:8px">' + (s.submitLabel ? "Points: 10 if your first design passes, 7 on the second, 4 on the third." : "Points this step: 10 on the first try, 7 on the second, 4 on the third.") + "</div>";
    if (run.currentStep > 1) h += '<div class="lbl">Earlier steps</div>' + reviewList(run);
    return h;
  }

  function viewResult() {
    var r = S.lastResult, s = S.lastStep, next = S.pending;
    var h = '<div class="lbl">Step ' + s.number + " · " + esc(s.title) + "</div>";
    if (r.report) h += labReport(r.report);
    if (r.correct) h += '<div class="fb ok"><b>' + esc(r.feedback) + "</b> +" + r.points + " points</div>";
    else h += '<div class="fb rv"><b>' + esc(r.feedback) + "</b><div class=\"why\">" + rich(r.reveal || "") + "</div></div>";
    if (r.explain) {
      var anyWrong = r.explain.compare && r.explain.compare.some(function (x) { return !x.ok; });
      h += explainCard(r.explain, r.revealed || !r.correct || anyWrong, r.revealed || anyWrong);
    }
    if (r.why) h += dana(r.why);
    if (next && next.status === "completed") h += '<button class="btn" data-do="next">See how you did</button>';
    else h += '<button class="btn" data-do="next">Next step</button>';
    return h;
  }

  function reviewList(run) {
    return '<ol class="steps" style="padding-left:18px">' + run.history.filter(function (s) { return s.finished; }).map(function (s) {
      return "<li><b>" + esc(s.title) + "</b> · " + s.points + " pts" + (s.revealed ? ' · <span style="color:#c8831a">answer shown</span>' : s.tries > 1 ? " · " + s.tries + " tries" : "") +
        (s.reveal ? '<div class="why">' + rich(s.reveal) + "</div>" : "") + explainCard(s.explain, false, s.revealed) + "</li>";
    }).join("") + "</ol>";
  }

  function viewDone(run) {
    var h = ring(run.score, run.maxScore);
    h += dana(run.closing || "");
    h += visual("truck", run.params, run.known, true);
    h += '<div class="lbl">Step by step</div><table class="hist"><tr><th>Step</th><th>Tries</th><th>Points</th></tr>' + run.history.map(function (s) {
      return "<tr><td>" + s.number + ". " + esc(s.title) + "</td><td>" + s.tries + (s.revealed ? " (shown)" : "") + "</td><td>" + s.points + "</td></tr>";
    }).join("") + "</table>";
    if (run.history.some(function (s) { return s.reveal; })) {
      h += '<div class="lbl">Answers you were shown</div><ol class="steps" style="padding-left:18px">' + run.history.filter(function (s) { return s.reveal; }).map(function (s) {
        return "<li><b>" + esc(s.title) + '</b><div class="why">' + rich(s.reveal) + "</div></li>";
      }).join("") + "</ol>";
    }
    if (S.err) h += '<div class="err">' + esc(S.err) + "</div>";
    h += '<button class="btn" data-do="pdf"' + (S.busyPdf ? " disabled" : "") + ">" + (S.busyPdf ? "Building your report…" : "Download grade report (PDF)") + "</button>";
    h += '<div style="color:#888;font-size:12px;margin-top:6px">Includes every answer you submitted and a code your professor can check at betselstack.com/verify-report.</div>';
    h += '<button class="btn g" data-do="start" data-v="' + esc(run.scenario.id) + '">Try again with new numbers</button><button class="btn g" data-do="home">Back to scenarios</button>';
    return h;
  }

  // ── boot ────────────────────────────────────────────────────────────
  function boot() {
    addMenu();
    S.on = lsGet(LS_ON) === "1";
    S.min = lsGet(LS_MIN) === "1";
    syncMenu();
    if (S.on) { show(); load(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
