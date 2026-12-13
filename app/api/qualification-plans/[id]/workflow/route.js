import { NextResponse } from "next/server";
import { requireMember, FULL_COLUMNS } from "@/lib/qualification/server";
import { approversOf, resultsApproversOf, buildPlan, RESULT_OPTIONS, OUTCOME_LABELS } from "@/lib/qualification/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bad = (msg, status = 400) => new NextResponse(msg, { status });

/** Merge results, report draft and results approvers sent by the viewer (Approved plans only). */
function mergeResults(plan, body, now) {
  const content = plan.content?.tests ? plan.content : buildPlan(plan.inputs);
  const items = [...(content.tests || []), ...(content.lineTrials || [])];
  const ids = new Set(items.map((t) => t.id));
  const incoming = body.results && typeof body.results === "object" ? body.results : {};
  const tests = { ...(plan.results?.tests || {}) };
  for (const [tid, r] of Object.entries(incoming)) {
    if (!ids.has(tid) || !r || typeof r !== "object") continue;
    tests[tid] = {
      result: RESULT_OPTIONS.includes(r.result) ? r.result : "",
      date: str(r.date, 20),
      value: str(r.value, 1000),
      by: str(r.by, 120),
      updatedAt: now,
    };
  }
  const next = { ...(plan.results || {}), tests };

  if (body.report && typeof body.report === "object") {
    const r = body.report;
    next.report = {
      outcome: OUTCOME_LABELS[r.outcome] ? r.outcome : "",
      summary: str(r.summary, 6000),
      deviations: str(r.deviations, 4000),
      recommendations: str(r.recommendations, 4000),
      preparedBy: str(r.preparedBy, 120),
    };
  }
  if (Array.isArray(body.approvers)) {
    next.approvers = body.approvers
      .filter((a) => a && typeof a.role === "string" && a.role.trim())
      .slice(0, 12)
      .map((a, k) => ({ id: str(a.id, 40) || `ra${k}`, role: str(a.role, 80), name: str(a.name, 120) }))
      .map((a, k, arr) => (arr.findIndex((b) => b.id === a.id) === k ? a : { ...a, id: `${a.id}-${k}` }));
  }
  return { next, items };
}

// POST /api/qualification-plans/:id/workflow   Body: { action, ... }
//
//   submit                      Draft -> In review (signatures start empty)
//   sign      { approverId, name, confirm: true }
//                               Records an electronic signature with a SERVER
//                               timestamp. When every approver has signed, the
//                               plan becomes Approved automatically.
//   withdraw                    In review -> Draft (clears signatures)
//   results   { results?, report?, approvers? }
//                               Approved plans only. Saves test results, the results
//                               report draft and the results approvers. Status unchanged.
//   submit_results { results?, report?, approvers? }
//                               Approved -> Results review. Needs a result for every
//                               test / trial, an outcome, a summary, the preparer's name
//                               and at least one approver. Locks results and report.
//   sign_results { approverId, name, confirm: true }
//                               Signs the results. When every results approver has
//                               signed, the plan becomes Completed automatically.
//   withdraw_results            Results review -> Approved (clears results signatures)
//   reopen                      Completed -> Approved (clears results signatures)
//   obsolete                    Any -> Obsolete
export async function POST(request, { params }) {
  const { id } = await params;
  const { supabase, user, error } = await requireMember();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return bad("Invalid JSON");
  }

  const { data: plan, error: loadError } = await supabase
    .from("qualification_plans")
    .select(FULL_COLUMNS)
    .eq("id", id)
    .eq("user_id", user.id)
    .single();
  if (loadError) return bad("Not found", 404);

  const now = new Date().toISOString();
  const approvals = Array.isArray(plan.approvals) ? plan.approvals : [];
  let update = null;

  switch (body?.action) {
    case "submit": {
      if (plan.status !== "draft") return bad("Only draft plans can be submitted for approval.", 409);
      update = { status: "in_review", approvals: [], approved_at: null };
      break;
    }

    case "withdraw": {
      if (plan.status !== "in_review") return bad("Only plans in review can be withdrawn.", 409);
      update = { status: "draft", approvals: [] };
      break;
    }

    case "sign": {
      if (plan.status !== "in_review") return bad("Submit the plan for approval before signing.", 409);
      const approvers = approversOf(plan.inputs);
      const approver = approvers.find((a) => a.id === body.approverId);
      if (!approver) return bad("Unknown approver role.");
      if (approvals.some((a) => a.approverId === approver.id)) return bad(`${approver.role} has already signed.`, 409);
      const name = str(body.name, 120);
      if (name.length < 2) return bad("Type your full name to sign.");
      if (body.confirm !== true) return bad("Confirm the approval statement to sign.");

      const next = [
        ...approvals,
        { approverId: approver.id, role: approver.role, name, email: user.email || "", userId: user.id, signedAt: now },
      ];
      const allSigned = approvers.every((a) => next.some((s) => s.approverId === a.id));
      update = { approvals: next, ...(allSigned ? { status: "approved", approved_at: now } : {}) };
      break;
    }

    case "results": {
      if (plan.status !== "approved") return bad("Results can be recorded once the plan is approved.", 409);
      update = { results: mergeResults(plan, body, now).next };
      break;
    }

    case "submit_results": {
      if (plan.status !== "approved") return bad("Only approved plans can have results submitted.", 409);
      const { next, items } = mergeResults(plan, body, now);
      const missing = items.filter((t) => !next.tests?.[t.id]?.result);
      if (missing.length)
        return bad(`Record a result for every test and trial before submitting (use N/A for anything not run). Missing: ${missing.map((t) => t.name).join(", ")}.`);
      const rep = next.report || {};
      if (!OUTCOME_LABELS[rep.outcome]) return bad("Choose a qualification outcome in the results report.");
      if (!rep.summary) return bad("Write a summary in the results report.");
      if ((rep.preparedBy || "").length < 2) return bad("Type your full name as the preparer of the results report.");
      const approvers = resultsApproversOf({ ...plan, results: next });
      if (!approvers.length) return bad("Add at least one results approver.");
      update = {
        status: "results_review",
        results: { ...next, approvers, signatures: [], submittedAt: now, submittedBy: { name: rep.preparedBy, email: user.email || "" } },
      };
      break;
    }

    case "withdraw_results": {
      if (plan.status !== "results_review") return bad("Only results in review can be withdrawn.", 409);
      const { signatures, submittedAt, submittedBy, ...rest } = plan.results || {};
      update = { status: "approved", results: rest };
      break;
    }

    case "sign_results": {
      if (plan.status !== "results_review") return bad("Submit the results for approval before signing.", 409);
      const R = plan.results || {};
      const sigs = Array.isArray(R.signatures) ? R.signatures : [];
      const approvers = resultsApproversOf(plan);
      const approver = approvers.find((a) => a.id === body.approverId);
      if (!approver) return bad("Unknown approver role.");
      if (sigs.some((a) => a.approverId === approver.id)) return bad(`${approver.role} has already signed the results.`, 409);
      const name = str(body.name, 120);
      if (name.length < 2) return bad("Type your full name to sign.");
      if (body.confirm !== true) return bad("Confirm the approval statement to sign.");

      const nextSigs = [
        ...sigs,
        { approverId: approver.id, role: approver.role, name, email: user.email || "", userId: user.id, signedAt: now },
      ];
      const allSigned = approvers.every((a) => nextSigs.some((x) => x.approverId === a.id));
      const rep = R.report || {};
      update = {
        results: {
          ...R,
          signatures: nextSigs,
          ...(allSigned
            ? { conclusion: { outcome: rep.outcome, notes: rep.summary || "", name: rep.preparedBy || "", email: R.submittedBy?.email || "", at: now } }
            : {}),
        },
        ...(allSigned ? { status: "completed", completed_at: now } : {}),
      };
      break;
    }

    case "reopen": {
      if (plan.status !== "completed") return bad("Only completed plans can be reopened.", 409);
      const { conclusion, signatures, submittedAt, submittedBy, ...rest } = plan.results || {};
      update = { status: "approved", completed_at: null, results: rest };
      break;
    }

    case "obsolete": {
      update = { status: "obsolete" };
      break;
    }

    default:
      return bad("Unknown action.");
  }

  const { data, error: dbError } = await supabase
    .from("qualification_plans")
    .update(update)
    .eq("id", id)
    .eq("user_id", user.id)
    .select(FULL_COLUMNS)
    .single();
  if (dbError) return bad(dbError.message, 500);
  return NextResponse.json(data);
}
