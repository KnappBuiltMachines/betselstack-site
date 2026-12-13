// lib/qualification/server.js — shared helpers for the qualification-plan API routes.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/subscription";
import { buildPlan, emptyInputs } from "@/lib/qualification/engine";
import { sanitizeComplexity } from "@/lib/qualification/complexity";

export const LIST_COLUMNS =
  "id, plan_number, revision, status, title, customer, product_name, sku, risk_level, risk_score, approved_at, completed_at, created_at, updated_at";

export const STATUSES = ["draft", "in_review", "approved", "results_review", "completed", "obsolete"];

export const FULL_COLUMNS = `${LIST_COLUMNS}, inputs, content, rev_history, approvals, results`;

const MAX_INPUT_BYTES = 200_000;

/** Signed-in user with an active subscription or trial, else an error response. */
export async function requireMember() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: new NextResponse("Unauthorized", { status: 401 }) };
  const access = await getAccess(supabase, user.id);
  if (!access.allowed) return { error: new NextResponse("Subscription required", { status: 403 }) };
  return { supabase, user };
}

const str = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Validate wizard inputs and build the row fields (searchable columns + snapshot). */
export function rowFromInputs(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Missing plan inputs");
  if (JSON.stringify(raw).length > MAX_INPUT_BYTES) throw new Error("Plan is too large");

  const inputs = { ...emptyInputs(), ...raw };
  inputs.materials = Array.isArray(inputs.materials)
    ? inputs.materials.slice(0, 60).map((m) => (m && typeof m === "object" ? { ...m, typeOther: str(m.typeOther, 120) } : m))
    : [];
  // v1.2: line trials are one editable list of process steps.
  if (Array.isArray(inputs.lineTrials)) {
    inputs.lineTrials = inputs.lineTrials
      .filter((t) => t && typeof t === "object")
      .slice(0, 40)
      .map((t, k) => ({
        id: str(t.id, 40) || `lt-${k}`,
        name: str(t.name, 160),
        line: str(t.line, 160),
        speed: str(t.speed, 120),
        runQty: str(t.runQty, 120),
        measures: str(t.measures, 2000),
        acceptance: str(t.acceptance, 1000),
      }))
      .map((t, k, arr) => (arr.findIndex((b) => b.id === t.id) === k ? t : { ...t, id: `${t.id}-${k}` }));
    delete inputs.excludedLineTrials;
    delete inputs.lineTrialDetails;
    delete inputs.customLineTrials;
  }
  inputs.customTests = Array.isArray(inputs.customTests) ? inputs.customTests.slice(0, 40) : [];
  if (!Array.isArray(inputs.lineTrials)) {
    // Older client (pre-v1.2 field names) — keep accepting them.
    inputs.customLineTrials = Array.isArray(inputs.customLineTrials) ? inputs.customLineTrials.slice(0, 40) : [];
    inputs.excludedLineTrials = Array.isArray(inputs.excludedLineTrials)
      ? inputs.excludedLineTrials.filter((x) => typeof x === "string").slice(0, 40)
      : [];
    inputs.lineTrialDetails =
      inputs.lineTrialDetails && typeof inputs.lineTrialDetails === "object" && !Array.isArray(inputs.lineTrialDetails)
        ? inputs.lineTrialDetails
        : {};
  }
  inputs.approvers = Array.isArray(inputs.approvers)
    ? inputs.approvers
        .filter((a) => a && typeof a.role === "string" && a.role.trim())
        .slice(0, 12)
        .map((a, k) => ({ id: str(a.id, 40) || `ap${k}`, role: str(a.role, 80), name: str(a.name, 120) }))
        .map((a, k, arr) => (arr.findIndex((b) => b.id === a.id) === k ? a : { ...a, id: `${a.id}-${k}` }))
    : [];
  inputs.excludedTests = Array.isArray(inputs.excludedTests)
    ? inputs.excludedTests.filter((x) => typeof x === "string").slice(0, 60)
    : [];

  inputs.complexity = sanitizeComplexity(inputs.complexity);
  inputs.includeDefinitions = inputs.includeDefinitions !== false;

  const content = buildPlan(inputs);
  const product = str(inputs.productName, 160);
  return {
    title: str(inputs.title, 200) || (product ? `Qualification Plan — ${product}` : "Untitled qualification plan"),
    customer: str(inputs.customer, 160) || null,
    product_name: product || null,
    sku: str(inputs.sku, 120) || null,
    risk_level: content.risk.level,
    // risk_score is an int column; complexity scores step in 0.25s, so the exact
    // score lives in content.risk.score and the list column keeps it rounded.
    risk_score: Math.round(content.risk.score),
    inputs,
    content,
  };
}

/** Escape a user search term for a PostgREST `or=(…ilike…)` filter. */
export function searchFilter(q) {
  const term = q.replace(/[%_\\]/g, (m) => "\\" + m).replace(/[(),"]/g, " ").trim().slice(0, 80);
  if (!term) return null;
  const like = `%${term}%`;
  return ["plan_number", "title", "customer", "product_name", "sku"]
    .map((c) => `${c}.ilike.${like}`)
    .join(",");
}

export function today() {
  return new Date().toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}
