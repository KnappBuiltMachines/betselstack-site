// /verify-report?id=...&code=... — lets a professor confirm a Student
// Simulation grade report is genuine and unedited. Public, read-only, and
// shows only what's already printed on the report.
import { verifyReport } from "@/lib/simulation";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Verify a Student Simulation Report",
  robots: { index: false, follow: false },
};

function when(iso) {
  return iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
}

export default async function VerifyReportPage({ searchParams }) {
  const sp = await searchParams;
  const id = String(sp?.id || "");
  const code = String(sp?.code || "");
  const r = id && code ? await verifyReport(id, code) : null;

  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "64px 24px 96px", color: "#d6dbe3", lineHeight: 1.7 }}>
      <p style={{ fontSize: 12, letterSpacing: "0.16em", textTransform: "uppercase", color: "var(--amber)", fontWeight: 600, margin: "0 0 10px" }}>
        Student Simulation
      </p>
      <h1 style={{ fontSize: "2rem", lineHeight: 1.2, margin: "0 0 18px", color: "#f5f7fa" }}>Verify a grade report</h1>

      {!r && (
        <form method="get" style={{ display: "grid", gap: 12 }}>
          <p style={{ margin: 0 }}>Enter the Report ID and verification code printed at the bottom of the report.</p>
          <input className="input" name="id" placeholder="Report ID" defaultValue={id} required />
          <input className="input" name="code" placeholder="Verification code" defaultValue={code} required />
          <button className="btn btn--primary" type="submit">Verify</button>
        </form>
      )}

      {r && r.valid && (
        <div style={{ border: "1px solid rgba(94,201,122,.5)", background: "rgba(94,201,122,.08)", borderRadius: 10, padding: "18px 20px" }}>
          <p style={{ margin: "0 0 8px", color: "#5ec97a", fontWeight: 700 }}>✓ This report is genuine.</p>
          <p style={{ margin: 0 }}>
            <strong>{r.scenario}</strong>, attempt {r.attempt}
            <br />
            Score: <strong>{r.score} / {r.maxScore}</strong> ({Math.round((r.score / Math.max(1, r.maxScore)) * 100)}%)
            <br />
            Completed {when(r.completedAt)}
            {r.school ? <><br />School: {r.school}</> : null}
          </p>
          <p style={{ margin: "12px 0 0", fontSize: 14, color: "#aab2bd" }}>
            If the score on the PDF is different from the one above, the PDF was changed after it was downloaded.
          </p>
        </div>
      )}

      {r && !r.valid && (
        <div style={{ border: "1px solid rgba(232,85,85,.5)", background: "rgba(232,85,85,.08)", borderRadius: 10, padding: "18px 20px" }}>
          <p style={{ margin: 0, color: "#ff8a8a", fontWeight: 700 }}>We couldn't verify this report.</p>
          <p style={{ margin: "8px 0 0" }}>Check the Report ID and code, or ask the student to download the report again.</p>
        </div>
      )}
    </div>
  );
}
