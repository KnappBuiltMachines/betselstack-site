"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  composeDocument,
  buildPlan,
  approversOf,
  resultsApproversOf,
  fmtDateTime,
  STATUS_LABELS,
  RESULT_OPTIONS,
  OUTCOME_LABELS,
} from "@/lib/qualification/engine";
import DocumentView from "@/components/qualification/DocumentView";
import { exportPlanPdf } from "@/components/qualification/exportPdf";
import { useBranding } from "@/components/qualification/branding";
import BrandingSettings from "@/components/qualification/BrandingSettings";

const STATUS_HELP = {
  draft: "Edit freely. Submit for approval when the plan is ready.",
  in_review: "Waiting for signatures. The plan becomes Approved when every role has signed.",
  approved: "Approved and locked. Record the lab, distribution and line-trial results, write the results report, confirm who approves the results, then submit the results for approval.",
  results_review: "Results submitted. Waiting for results signatures — the qualification is Completed when every role has signed.",
  completed: "Qualification complete — results approved and signed. To change the plan, create a new revision.",
  obsolete: "Obsolete — kept for the record. Create a new revision to reuse it.",
};

export default function PlanViewer({ initialPlan, studentEdition = false }) {
  const router = useRouter();
  const [plan, setPlan] = useState(initialPlan);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [signing, setSigning] = useState(null); // { approver, kind: "plan" | "results" }
  const [sigName, setSigName] = useState("");
  const [sigOk, setSigOk] = useState(false);
  const [results, setResults] = useState(() => ({ ...(initialPlan.results?.tests || {}) }));
  const [dirty, setDirty] = useState(false);
  const initReport = (p) => ({
    outcome: "qualified", summary: "", deviations: "", recommendations: "",
    preparedBy: p.inputs?.preparedBy || "",
    ...(p.results?.report || {}),
  });
  const [report, setReport] = useState(() => initReport(initialPlan));
  const [rApprovers, setRApprovers] = useState(() => resultsApproversOf(initialPlan));
  const { branding, save: saveBranding } = useBranding();
  const [brandOpen, setBrandOpen] = useState(false);

  // Dates/times are shown in the viewer's own time zone, so render after mount
  // (avoids a server/browser time-zone mismatch on first paint).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const doc = useMemo(() => composeDocument(plan), [plan]);
  const content = useMemo(() => (plan.content?.tests ? plan.content : buildPlan(plan.inputs)), [plan]);
  const items = useMemo(
    () => [
      ...content.tests.map((t) => ({ ...t, kind: "Test" })),
      ...(content.lineTrials || []).map((t) => ({ ...t, kind: "Line trial", standard: t.line })),
    ],
    [content]
  );
  const approvers = approversOf(plan.inputs);
  const approvals = Array.isArray(plan.approvals) ? plan.approvals : [];

  async function workflow(action, extra = {}, tag = action) {
    setBusy(tag);
    setErr("");
    try {
      const res = await fetch(`/api/qualification-plans/${plan.id}/workflow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extra }),
      });
      if (!res.ok) throw new Error((await res.text()) || "Something went wrong");
      const next = await res.json();
      setPlan(next);
      setResults({ ...(next.results?.tests || {}) });
      setReport(initReport(next));
      setRApprovers(resultsApproversOf(next));
      setBusy("");
      return true;
    } catch (e) {
      setErr(e.message);
      setBusy("");
      return false;
    }
  }

  async function sign() {
    const action = signing.kind === "results" ? "sign_results" : "sign";
    const ok = await workflow(action, { approverId: signing.approver.id, name: sigName, confirm: sigOk }, "sign");
    if (ok) {
      setSigning(null);
      setSigName("");
      setSigOk(false);
    }
  }

  const draft = () => ({ results, report, approvers: rApprovers });

  async function saveResults() {
    if (await workflow("results", draft(), "results")) setDirty(false);
  }

  async function submitResults() {
    if (!window.confirm(`Submit the results for ${plan.plan_number} Rev ${plan.revision} for approval as "${OUTCOME_LABELS[report.outcome]}"? Results and the report are locked while in review.`)) return;
    if (await workflow("submit_results", draft(), "submit_results")) setDirty(false);
  }

  const setRep = (k) => (e) => {
    setDirty(true);
    setReport((r) => ({ ...r, [k]: e.target.value }));
  };
  const setRA = (idx, k, v) => {
    setDirty(true);
    setRApprovers((list) => list.map((a, j) => (j === idx ? { ...a, [k]: v } : a)));
  };
  const addRA = () => {
    setDirty(true);
    setRApprovers((list) => [...list, { id: `ra${Date.now().toString(36)}`, role: "", name: "" }]);
  };
  const delRA = (idx) => {
    setDirty(true);
    setRApprovers((list) => list.filter((_, j) => j !== idx));
  };
  const resetRA = () => {
    setDirty(true);
    setRApprovers(approversOf(plan.inputs).map((a) => ({ ...a })));
  };

  const setR = (id, k, v) => {
    setDirty(true);
    setResults((s) => ({ ...s, [id]: { ...(s[id] || {}), [k]: v } }));
  };

  async function exportPdf() {
    setBusy("pdf");
    setErr("");
    try {
      const safe = (plan.title || "").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "_").slice(0, 60);
      await exportPlanPdf(doc, `${plan.plan_number}_Rev${plan.revision}${safe ? "_" + safe : ""}.pdf`, branding, { studentEdition });
    } catch (e) {
      setErr(e.message);
    }
    setBusy("");
  }

  async function remove() {
    if (!window.confirm(`Delete ${plan.plan_number}? This can't be undone.`)) return;
    setBusy("delete");
    const res = await fetch(`/api/qualification-plans/${plan.id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/qualification-plans");
      router.refresh();
    } else {
      setErr((await res.text()) || "Delete failed");
      setBusy("");
    }
  }

  const locked = ["approved", "results_review", "completed", "obsolete"].includes(plan.status);
  const resultSigs = Array.isArray(plan.results?.signatures) ? plan.results.signatures : [];
  const resultApprovers = resultsApproversOf(plan);
  const resultSignedCount = resultApprovers.filter((a) => resultSigs.some((s) => s.approverId === a.id)).length;
  const canSubmitResults = report.outcome && report.summary.trim() && report.preparedBy.trim().length >= 2 && rApprovers.some((a) => a.role.trim());
  const signedCount = approvers.filter((a) => approvals.some((s) => s.approverId === a.id)).length;
  const recordedCount = items.filter((t) => results[t.id]?.result).length;

  if (!mounted) {
    return (
      <div className="qp-shell">
        <p className="qp-sub">Loading {plan.plan_number}…</p>
      </div>
    );
  }

  return (
    <div className="qp-shell">
      <div className="qp-topbar">
        <div>
          <Link href="/qualification-plans" className="qp-back">&larr; All qualification plans</Link>
          <h1 className="qp-h1">{plan.plan_number} <span className="qp-rev">Rev {plan.revision}</span></h1>
          <p className="qp-sub">{plan.title}</p>
        </div>
        <div className="qp-actions">
          <button type="button" className="btn btn--ghost" onClick={() => setBrandOpen(true)}>Report settings</button>
          <Link href={`/qualification-plans/${plan.id}/edit`} className="btn btn--ghost">
            {locked ? "New revision" : "Edit"}
          </Link>
          <button type="button" className="btn btn--primary" disabled={!!busy} onClick={exportPdf}>
            {busy === "pdf" ? "Building PDF…" : "Export PDF"}
          </button>
        </div>
      </div>

      {err && <p className="qp-err">{err}</p>}

      {/* ---------- workflow status ---------- */}
      <div className="form-panel qp-flow">
        <ol className="qp-flow__track">
          {["draft", "in_review", "approved", "results_review", "completed"].map((s) => {
            const order = ["draft", "in_review", "approved", "results_review", "completed"];
            const cur = order.indexOf(plan.status);
            const idx = order.indexOf(s);
            return (
              <li key={s} className={plan.status === s ? "is-current" : cur > idx ? "is-done" : ""}>
                {STATUS_LABELS[s]}
              </li>
            );
          })}
          {plan.status === "obsolete" && <li className="is-current">Obsolete</li>}
        </ol>
        <p className="qp-sub">{STATUS_HELP[plan.status]}</p>

        <div className="qp-flow__btns">
          {plan.status === "draft" && (
            <button className="btn btn--primary" disabled={!!busy} onClick={() => workflow("submit")}>
              Submit for approval
            </button>
          )}
          {plan.status === "in_review" && (
            <button className="btn btn--ghost" disabled={!!busy} onClick={() => workflow("withdraw")}>
              Withdraw to draft
            </button>
          )}
          {plan.status === "results_review" && (
            <button className="btn btn--ghost" disabled={!!busy} onClick={() => workflow("withdraw_results")}>
              Withdraw results to Approved
            </button>
          )}
          {plan.status === "completed" && (
            <button
              className="btn btn--ghost"
              disabled={!!busy}
              onClick={() => window.confirm("Reopen the results? This clears the results signatures; the results must be submitted and signed again.") && workflow("reopen")}
            >
              Reopen to edit results
            </button>
          )}
          {plan.status !== "obsolete" && (
            <button
              className="qp-danger"
              disabled={!!busy}
              onClick={() => window.confirm(`Mark ${plan.plan_number} Rev ${plan.revision} obsolete?`) && workflow("obsolete")}
            >
              Mark obsolete
            </button>
          )}
        </div>

        {/* ---------- approvals ---------- */}
        {plan.status !== "draft" && (
          <>
            <h3 className="qp-h3">Plan approvals &middot; {signedCount} of {approvers.length} signed</h3>
            <div className="qp-sigs">
              {approvers.map((a) => {
                const s = approvals.find((x) => x.approverId === a.id);
                return (
                  <div key={a.id} className={`qp-sig ${s ? "is-signed" : ""}`}>
                    <div className="qp-sig__role">{a.role}</div>
                    {s ? (
                      <div className="qp-sig__done">
                        <strong>&#10003; {s.name}</strong>
                        <span>{fmtDateTime(s.signedAt)}</span>
                        {s.email && <span>{s.email}</span>}
                      </div>
                    ) : plan.status === "in_review" ? (
                      <button
                        className="btn btn--ghost"
                        onClick={() => {
                          setSigning({ approver: a, kind: "plan" });
                          setSigName(a.name || "");
                          setSigOk(false);
                        }}
                      >
                        Sign{a.name ? ` as ${a.name}` : ""}
                      </button>
                    ) : (
                      <span className="qp-hint">Not signed</span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* ---------- results ---------- */}
      {["approved", "results_review", "completed"].includes(plan.status) && (
        <div className="form-panel qp-flow">
          <h3 className="qp-h3" style={{ marginTop: 0 }}>
            Results &middot; {recordedCount} of {items.length} recorded
          </h3>
          <div className="qp-table-wrap">
            <table className="qp-results">
              <thead>
                <tr>
                  <th>#</th><th>Test / trial</th><th>Result</th><th>Date</th><th>Measured / observed</th><th>By</th>
                </tr>
              </thead>
              <tbody>
                {items.map((t, k) => {
                  const r = results[t.id] || {};
                  const ro = plan.status !== "approved";
                  return (
                    <tr key={t.id}>
                      <td className="qp-muted">{k + 1}</td>
                      <td>
                        <div className="qp-test__name">{t.name}</div>
                        <div className="qp-hint">{t.kind}{t.standard ? ` · ${t.standard}` : ""}</div>
                      </td>
                      <td>
                        <select className={`input qp-res qp-res--${(r.result || "").toLowerCase().replace("/", "")}`} value={r.result || ""} disabled={ro} onChange={(e) => setR(t.id, "result", e.target.value)}>
                          <option value="">Pending</option>
                          {RESULT_OPTIONS.map((o) => <option key={o}>{o}</option>)}
                        </select>
                      </td>
                      <td><input className="input" type="date" value={r.date || ""} disabled={ro} onChange={(e) => setR(t.id, "date", e.target.value)} /></td>
                      <td>
                        <textarea className="input qp-obs" rows={1} value={r.value || ""} disabled={ro} onChange={(e) => setR(t.id, "value", e.target.value)}
                          placeholder={t.kind === "Line trial" ? "e.g. 118 units/min avg, 2 stoppages, all checks in spec" : "e.g. BCT 742 lbf mean, no damage"} />
                      </td>
                      <td><input className="input" value={r.by || ""} disabled={ro} onChange={(e) => setR(t.id, "by", e.target.value)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* ---------- results report ---------- */}
          <h3 className="qp-h3">Results report</h3>
          {plan.status === "approved" ? (
            <div className="qp-grid">
              <div className="field">
                <label>Qualification outcome</label>
                <select className="input" value={report.outcome} onChange={setRep("outcome")}>
                  {Object.entries(OUTCOME_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Prepared by (your full name)</label>
                <input className="input" value={report.preparedBy} onChange={setRep("preparedBy")} />
              </div>
              <div className="field qp-wide">
                <label>Summary</label>
                <textarea className="textarea" style={{ minHeight: 110 }} value={report.summary} onChange={setRep("summary")}
                  placeholder="What was tested, how the packaging performed against the acceptance criteria, and the basis for the outcome. Blank lines start new paragraphs." />
              </div>
              <div className="field qp-wide">
                <label>Deviations from the plan (one per line)</label>
                <textarea className="textarea" style={{ minHeight: 70 }} value={report.deviations} onChange={setRep("deviations")}
                  placeholder="e.g. Line 2 trial ran 3 h instead of 4 h due to a product changeover" />
              </div>
              <div className="field qp-wide">
                <label>Recommendations &amp; follow-up actions (one per line)</label>
                <textarea className="textarea" style={{ minHeight: 70 }} value={report.recommendations} onChange={setRep("recommendations")}
                  placeholder="e.g. Update tray spec to 44 ECT before launch" />
              </div>
            </div>
          ) : (
            <p className="qp-sub">
              {OUTCOME_LABELS[plan.results?.report?.outcome] || "—"}
              {plan.results?.report?.preparedBy ? ` · prepared by ${plan.results.report.preparedBy}` : ""}
              {plan.results?.submittedAt ? ` · submitted ${fmtDateTime(plan.results.submittedAt)}` : ""}. The full report is in the document below.
            </p>
          )}

          {/* ---------- results approvers ---------- */}
          {plan.status === "approved" ? (
            <>
              <h3 className="qp-h3">Results approvers</h3>
              <p className="qp-sub" style={{ marginBottom: 10 }}>
                Each role signs the results the same way the plan was approved. Starts with the plan&rsquo;s approvers &mdash; add, remove or change roles as needed.
              </p>
              {rApprovers.map((a, k) => (
                <div className="qp-approver-row" key={a.id}>
                  <input className="input" value={a.role} onChange={(e) => setRA(k, "role", e.target.value)} placeholder="Role (e.g. Quality Assurance)" />
                  <input className="input" value={a.name} onChange={(e) => setRA(k, "name", e.target.value)} placeholder="Name (optional)" />
                  <button type="button" className="qp-x" onClick={() => delRA(k)} disabled={rApprovers.length <= 1} aria-label="Remove approver">&times;</button>
                </div>
              ))}
              <div className="qp-flow__btns">
                <button type="button" className="btn btn--ghost" onClick={addRA}>+ Add approver</button>
                <button type="button" className="btn btn--ghost" onClick={resetRA}>Reset to plan approvers</button>
              </div>

              <div className="qp-flow__btns" style={{ marginTop: 22 }}>
                <button className="btn btn--ghost" disabled={!!busy || !dirty} onClick={saveResults}>
                  {busy === "results" ? "Saving…" : dirty ? "Save draft" : "Draft saved"}
                </button>
                <button className="btn btn--primary" disabled={!!busy || !canSubmitResults} onClick={submitResults}>
                  {busy === "submit_results" ? "Submitting…" : "Submit results for approval"}
                </button>
              </div>
              <p className="qp-hint">Every test and trial needs a result (use N/A for anything not run), plus an outcome, a summary and your name.</p>
            </>
          ) : (
            <>
              <h3 className="qp-h3">Results approvals &middot; {resultSignedCount} of {resultApprovers.length} signed</h3>
              <div className="qp-sigs">
                {resultApprovers.map((a) => {
                  const sg = resultSigs.find((x) => x.approverId === a.id);
                  return (
                    <div key={a.id} className={`qp-sig ${sg ? "is-signed" : ""}`}>
                      <div className="qp-sig__role">{a.role}</div>
                      {sg ? (
                        <div className="qp-sig__done">
                          <strong>&#10003; {sg.name}</strong>
                          <span>{fmtDateTime(sg.signedAt)}</span>
                          {sg.email && <span>{sg.email}</span>}
                        </div>
                      ) : plan.status === "results_review" ? (
                        <button
                          className="btn btn--ghost"
                          onClick={() => {
                            setSigning({ approver: a, kind: "results" });
                            setSigName(a.name || "");
                            setSigOk(false);
                          }}
                        >
                          Sign{a.name ? ` as ${a.name}` : ""}
                        </button>
                      ) : (
                        <span className="qp-hint">Not signed</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      <DocumentView doc={doc} branding={branding} />

      {brandOpen && <BrandingSettings branding={branding} save={saveBranding} onClose={() => setBrandOpen(false)} />}

      <div className="qp-foot">
        <button type="button" className="qp-danger" disabled={!!busy} onClick={remove}>Delete this plan</button>
      </div>

      {/* ---------- signature dialog ---------- */}
      {signing && (
        <div className="qp-modal" onClick={() => setSigning(null)}>
          <div className="qp-modal__inner qp-signbox form-panel" onClick={(e) => e.stopPropagation()}>
            <h3 className="qp-h3" style={{ marginTop: 0 }}>
              {signing.kind === "results" ? "Sign results" : "Sign"} as {signing.approver.role}
            </h3>
            <p className="qp-sub" style={{ marginBottom: 16 }}>
              {plan.plan_number} Rev {plan.revision} &mdash; {plan.title}
            </p>
            <div className="field">
              <label>Type your full name</label>
              <input className="input" autoFocus value={sigName} onChange={(e) => setSigName(e.target.value)} />
            </div>
            <label className="qp-check" style={{ alignItems: "flex-start" }}>
              <input type="checkbox" checked={sigOk} onChange={(e) => setSigOk(e.target.checked)} />
              {signing.kind === "results" ? (
                <span>
                  I have reviewed the results and results report for {plan.plan_number} Rev {plan.revision} and approve the
                  qualification outcome &ldquo;{OUTCOME_LABELS[plan.results?.report?.outcome] || "—"}&rdquo; as {signing.approver.role}. I understand
                  this electronic signature is recorded with my name, account and the date and time.
                </span>
              ) : (
                <span>
                  I have reviewed {plan.plan_number} Rev {plan.revision} and approve it as {signing.approver.role}. I understand this
                  electronic signature is recorded with my name, account and the date and time.
                </span>
              )}
            </label>
            {err && <p className="qp-err">{err}</p>}
            <div className="qp-nav">
              <button className="btn btn--ghost" onClick={() => setSigning(null)}>Cancel</button>
              <button className="btn btn--primary" disabled={!!busy || !sigOk || sigName.trim().length < 2} onClick={sign}>
                {busy === "sign" ? "Signing…" : signing.kind === "results" ? "Sign and approve results" : "Sign and approve"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
