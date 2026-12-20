/*
 * Betsel Stack - Student Edition PDF mark.
 *
 * Loaded only for Student Edition accounts: /api/builder injects it into the
 * pallet builder, and the Qualification Plan export loads it on demand.
 *
 * Every PDF made with jsPDF gets, on every page:
 *   - a faint diagonal "STUDENT EDITION" across the middle
 *   - a small footer line "Betsel Stack Student Edition - Not for Commercial Use",
 *     28 pt above the bottom edge by default (clear of the builder report's
 *     footer band); pass { bottomPt } to stamp() to move it
 * Colors are mid-tones so the mark reads on both the dark builder reports
 * and white Report Builder / Qualification Plan pages.
 * The mark is added once, right before the PDF is saved or exported
 * (doc.save / doc.output), so it also covers reports saved to the cloud.
 */
(function () {
  "use strict";
  var FOOTER = "Betsel Stack Student Edition - Not for Commercial Use";
  var DIAGONAL = "STUDENT EDITION";

  function stamp(pdf, opts) {
    var bottomPt = (opts && opts.bottomPt) || 28;
    if (!pdf || pdf.__bsStudentStamped) return;
    pdf.__bsStudentStamped = true;
    try {
      var total = typeof pdf.getNumberOfPages === "function" ? pdf.getNumberOfPages() : pdf.internal.getNumberOfPages();
      var current = typeof pdf.getCurrentPageInfo === "function" ? pdf.getCurrentPageInfo().pageNumber : total;
      var k = pdf.internal.scaleFactor || 1; // points per document unit
      var canFade = typeof pdf.GState === "function" && typeof pdf.setGState === "function";
      var canSave = typeof pdf.saveGraphicsState === "function" && typeof pdf.restoreGraphicsState === "function";

      for (var i = 1; i <= total; i++) {
        pdf.setPage(i);
        var W = pdf.internal.pageSize.getWidth();
        var H = pdf.internal.pageSize.getHeight();
        if (canSave) pdf.saveGraphicsState();

        // Diagonal mark, centered, about 45 degrees.
        if (canFade) pdf.setGState(new pdf.GState({ opacity: 0.14 }));
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(Math.round((Math.min(W, H) * k) / 10));
        pdf.setTextColor(128, 128, 128);
        var tw = pdf.getTextWidth(DIAGONAL);
        var a = Math.PI / 4;
        pdf.text(DIAGONAL, W / 2 - (Math.cos(a) * tw) / 2, H / 2 + (Math.sin(a) * tw) / 2, { angle: 45 });
        if (canFade) pdf.setGState(new pdf.GState({ opacity: 1 }));

        // Footer line.
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(7);
        pdf.setTextColor(214, 64, 64);
        pdf.text(FOOTER, W / 2, H - bottomPt / k, { align: "center" });

        if (canSave) pdf.restoreGraphicsState();
      }
      pdf.setPage(current);
    } catch (e) {
      if (window.console) console.warn("[student-edition] could not mark PDF", e);
    }
  }

  function hook(doc) {
    ["save", "output"].forEach(function (name) {
      var original = doc && doc[name];
      if (typeof original !== "function") return;
      doc[name] = function () {
        stamp(doc);
        return original.apply(doc, arguments);
      };
    });
    return doc;
  }

  // Replace window.jspdf.jsPDF with a wrapper so every new document is marked.
  function patch() {
    var ns = window.jspdf;
    if (!ns || typeof ns.jsPDF !== "function") return false;
    if (ns.jsPDF.__bsStudent) return true;
    var Original = ns.jsPDF;
    var Wrapped = function () {
      var args = [null].concat(Array.prototype.slice.call(arguments));
      var doc = new (Function.prototype.bind.apply(Original, args))();
      return hook(doc);
    };
    Wrapped.prototype = Original.prototype;
    for (var key in Original) {
      try { Wrapped[key] = Original[key]; } catch (e) {}
    }
    Wrapped.API = Original.API;
    Wrapped.__bsStudent = true;
    try { ns.jsPDF = Wrapped; } catch (e) { return false; }
    return ns.jsPDF === Wrapped;
  }

  // "STUDENT VERSION" label next to the builder's title (builder page only).
  function badge() {
    var h1 = document.querySelector("#hdr h1");
    if (!h1 || document.getElementById("bsStudentBadge")) return;
    var b = document.createElement("span");
    b.id = "bsStudentBadge";
    b.textContent = "STUDENT VERSION";
    b.setAttribute("style",
      "display:inline-block;vertical-align:middle;margin-left:14px;padding:3px 10px 2px;" +
      "border:1.5px solid #5ec97a;border-radius:4px;color:#5ec97a;background:rgba(94,201,122,.12);" +
      "font-family:'Share Tech Mono',monospace;font-size:13px;font-weight:400;letter-spacing:2px;" +
      "text-shadow:none;line-height:1.3;white-space:nowrap;position:relative;top:-2px;");
    h1.appendChild(b);
  }

  window.BSStudentEdition = { stamp: stamp, patch: patch };
  window.BS_STUDENT_EDITION = true;
  patch();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", badge);
  else badge();
})();
