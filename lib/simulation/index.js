// lib/simulation/index.js
// Student Simulation Mode: starting, resuming and grading scenario runs.
// Server-only: never import into "use client".
//
// What's stored (supabase/simulation.sql): each run's seed and visible
// numbers, plus every answer the student submits. What's NOT stored: the
// correct answers. They're rebuilt from the run's numbers each time we grade.
//
// Who can use it: Student Edition accounts, plus any email listed in
// SIMULATION_TESTERS (comma-separated) so the team can try it.
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { RULES } from "@/lib/simulation/rules";
import { makeRng, newSeed } from "@/lib/simulation/rng";
import * as salsaLaunch from "@/lib/simulation/scenarios/salsa-launch";
import * as heavyHitter from "@/lib/simulation/scenarios/heavy-hitter";
import * as lightAndBulky from "@/lib/simulation/scenarios/light-and-bulky";
import * as goingOverseas from "@/lib/simulation/scenarios/going-overseas";
import * as warehouseClub from "@/lib/simulation/scenarios/warehouse-club";
import * as fieldToCooler from "@/lib/simulation/scenarios/field-to-cooler";
import * as tallAndTippy from "@/lib/simulation/scenarios/tall-and-tippy";
import * as findMeALayer from "@/lib/simulation/scenarios/find-me-a-layer";
import * as palletSwitch from "@/lib/simulation/scenarios/pallet-switch";
import * as damageClaim from "@/lib/simulation/scenarios/damage-claim";

export const SCENARIOS = [
  salsaLaunch, heavyHitter, lightAndBulky, goingOverseas, warehouseClub,
  fieldToCooler, tallAndTippy, findMeALayer, palletSwitch, damageClaim,
];
const byId = Object.fromEntries(SCENARIOS.map((s) => [s.meta.id, s]));

export function isSimulationTester(email) {
  const list = String(process.env.SIMULATION_TESTERS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return !!email && list.includes(String(email).toLowerCase());
}

/** Can this signed-in user use Simulation Mode? */
export function canSimulate(access, email) {
  return access?.reason === "student" || isSimulationTester(email);
}

const maxScore = (sc) => sc.steps.length * RULES.pointsByTry[0];

// ── Answer keys ─────────────────────────────────────────────────────────
// Each run's answer key is worked out once, when the run starts, and stored
// in simulation_keys (which students can't read). Freezing it means a later
// change to a formula can never shift the numbers of a run in progress.
const solCache = new Map();
function remember(runId, sol) {
  if (solCache.size > 500) solCache.clear();
  solCache.set(runId, sol);
  return sol;
}
function solutionFor(run) {
  if (solCache.has(run.id)) return solCache.get(run.id);
  return remember(run.id, stamp(run.scenario, byId[run.scenario].solve(run.params)));
}
/**
 * A scenario's rules version (its keyVersion export, default 1). It goes up
 * when a change alters answers, e.g. the EUR container count going 24 → 23
 * to match the builder. Keys saved under older rules are worked out again
 * from the run's own numbers, so the answers match the builder students use.
 */
const rulesVersion = (scenario) => byId[scenario]?.keyVersion || 1;
function stamp(scenario, sol) {
  if (sol && typeof sol === "object") sol._v = rulesVersion(scenario);
  return sol;
}
/** Loads the run's frozen key; a run from before keys existed gets one now. */
async function loadKey(admin, run) {
  const { data } = await admin.from("simulation_keys").select("solution").eq("run_id", run.id).maybeSingle();
  const want = rulesVersion(run.scenario);
  if (data?.solution && (data.solution._v || 1) === want) return remember(run.id, data.solution);
  const sol = stamp(run.scenario, byId[run.scenario].solve(run.params));
  if (sol) {
    const { error } = data?.solution
      ? await admin.from("simulation_keys").update({ solution: sol }).eq("run_id", run.id)
      : await admin.from("simulation_keys").insert({ run_id: run.id, solution: sol });
    if (error) console.error("[simulation] could not store key", error.message);
  }
  return remember(run.id, sol);
}

/**
 * The worked answer for a finished step, plus (when the student's answer is
 * given) a line-by-line comparison: what they entered vs. the right answer.
 */
function explainStep(st, params, known, sol, answer) {
  if (!st.solution) return null;
  const solved = st.solution(sol, params);
  const fields = solved.fields || {};
  const rows = [];
  if (answer) {
    const inputs = st.inputs(params, known) || [];
    const n = (v) => (v === "" || v == null ? NaN : Number(v));
    const pair = "L" in fields && "W" in fields;
    for (const inp of inputs) {
      const f = fields[inp.key];
      if (!f || inp.type === "text" || inp.type === "checks") continue;
      const raw = answer[inp.key];
      const label = (inp.options || []).find((o) => o.value === raw)?.label;
      const yours = raw === undefined || raw === "" ? "(blank)" : label || `${raw}${inp.unit ? ` ${inp.unit}` : ""}`;
      let ok;
      if (pair && (inp.key === "L" || inp.key === "W")) {
        // Length and width can be entered either way round.
        const mine = [n(answer.L), n(answer.W)].sort((a, b) => b - a);
        const want = [fields.L.val, fields.W.val].sort((a, b) => b - a);
        const i = inp.key === "L" ? 0 : 1;
        ok = Math.abs(mine[i] - want[i]) <= (fields[inp.key].tol || 0) + 1e-9;
      } else if (f.tol != null) ok = Math.abs((f.abs ? Math.abs(n(raw)) : n(raw)) - f.val) <= f.tol + 1e-9;
      else if (f.tolPct != null) ok = Math.abs(n(raw) - f.val) <= (Math.abs(f.val) * f.tolPct) / 100 + 1e-9;
      else ok = String(raw) === String(f.val);
      rows.push({ label: inp.label.replace(/\s*\(.*?\)\s*$/, ""), yours, correct: f.show, ok: !!ok });
    }
  }
  return { work: solved.work || [], compare: rows };
}

/** Values the student has earned so far (correct or revealed answers). */
function knownSoFar(sc, sol, upToStep) {
  let known = {};
  for (let i = 0; i < upToStep - 1 && i < sc.steps.length; i++) {
    const k = sc.steps[i].known ? sc.steps[i].known(sol) : {};
    known = { ...known, ...k };
  }
  return known;
}

function stepView(sc, run, stepNo, known) {
  const st = sc.steps[stepNo - 1];
  return {
    number: stepNo,
    id: st.id,
    title: st.title,
    visual: st.visual,
    highlight: st.highlight || [],
    story: st.story(run.params, known),
    task: st.task(run.params, known),
    inputs: st.inputs(run.params, known),
    learn: st.learn ? st.learn(run.params, known) : [],
    submitLabel: st.submitLabel || null,
  };
}

/**
 * Everything the panel needs to draw a run, with no answers in it.
 * Finished steps show what the student entered, the feedback they got,
 * the "why it matters" note and (if it was revealed) the answer.
 */
function runView(run, attempts) {
  const sc = byId[run.scenario];
  const sol = solutionFor(run);
  const done = run.status === "completed";
  const current = Math.min(run.current_step, sc.steps.length);
  const known = knownSoFar(sc, sol, done ? sc.steps.length + 1 : run.current_step);

  const history = sc.steps.map((st, i) => {
    const n = i + 1;
    const tries = attempts.filter((a) => a.step === n).sort((a, b) => a.try_no - b.try_no);
    const last = tries[tries.length - 1];
    const finished = n < run.current_step || done;
    return {
      number: n,
      title: st.title,
      tries: tries.length,
      points: tries.reduce((s, a) => s + (a.points || 0), 0),
      finished,
      correct: !!last?.correct,
      revealed: !!last?.revealed,
      lastFeedback: last?.feedback || null,
      lastAnswer: last?.answer || null,
      why: finished ? st.why : null,
      reveal: finished && last?.revealed ? st.reveal(sol) : null,
      explain: finished ? explainStep(st, run.params, knownSoFar(sc, sol, n), sol, last?.answer) : null,
    };
  });

  return {
    id: run.id,
    scenario: { ...sc.meta, steps: sc.steps.length },
    attempt: run.attempt,
    status: run.status,
    params: run.params,
    spec: sc.specSheet(run.params),
    opening: sc.opening(run.params),
    builderSetup: sc.builderSetup ? sc.builderSetup(run.params) : null,
    closing: done ? sc.closing(run.params) : null,
    score: run.score,
    maxScore: run.max_score,
    currentStep: done ? null : current,
    triesLeft: done ? 0 : RULES.maxTries - attempts.filter((a) => a.step === current).length,
    step: done ? null : stepView(sc, run, current, known),
    history,
    known,
    builderCases: done ? [] : builderCasesFor(sc, run.params, known, sc.steps[current - 1]),
    startedAt: run.started_at,
    completedAt: run.completed_at,
  };
}

/**
 * The case(s) the builder should hold for the current step, so the panel
 * can warn when the builder has a different case (left over from another
 * run, or typed in wrong). Steps that change the case on purpose
 * (curveballs) are skipped. A scenario can override with builderCases().
 */
function builderCasesFor(sc, params, known, st) {
  try {
    if (!st || /curveball|trim/.test(st.id)) return [];
    if (sc.builderCases) return sc.builderCases(params, known, st) || [];
    if (known.caseBox) return [known.caseBox];
    if (sc.caseInParams && params.cL && params.cW && params.cH) return [{ L: params.cL, W: params.cW, H: params.cH }];
  } catch (e) {}
  return [];
}

async function loadRun(admin, userId, runId) {
  const { data: run } = await admin
    .from("simulation_runs")
    .select("*")
    .eq("id", runId)
    .eq("user_id", userId)
    .maybeSingle();
  if (!run || !byId[run.scenario]) return null;
  const { data: attempts } = await admin
    .from("simulation_attempts")
    .select("step, try_no, answer, correct, points, revealed, feedback, created_at")
    .eq("run_id", run.id)
    .order("created_at", { ascending: true });
  await loadKey(admin, run);
  return { run, attempts: attempts || [] };
}

/** Scenario list, the student's history, and the run in progress (if any). */
export async function overview(userId) {
  const admin = createAdminClient();
  const { data: runs } = await admin
    .from("simulation_runs")
    .select("id, scenario, attempt, status, current_step, score, max_score, started_at, completed_at, updated_at")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(100);
  const list = runs || [];
  const active = list.find((r) => r.status === "in_progress") || null;
  return {
    scenarios: SCENARIOS.map((s) => {
      const mine = list.filter((r) => r.scenario === s.meta.id);
      const done = mine.filter((r) => r.status === "completed");
      return {
        ...s.meta,
        steps: s.steps.length,
        maxScore: maxScore(s),
        attempts: mine.length,
        best: done.length ? Math.max(...done.map((r) => r.score)) : null,
      };
    }),
    runs: list.map((r) => ({
      id: r.id,
      scenario: r.scenario,
      title: byId[r.scenario]?.meta.title || r.scenario,
      attempt: r.attempt,
      status: r.status,
      step: r.current_step,
      score: r.score,
      maxScore: r.max_score,
      startedAt: r.started_at,
      completedAt: r.completed_at,
    })),
    activeRunId: active?.id || null,
  };
}

export async function getRun(userId, runId) {
  const admin = createAdminClient();
  const loaded = await loadRun(admin, userId, runId);
  return loaded ? runView(loaded.run, loaded.attempts) : null;
}

/**
 * Starts a scenario. Only one run is in progress at a time: starting a new
 * one sets any other unfinished run to "abandoned" (it stays in history).
 */
export async function startRun(userId, scenarioId) {
  const sc = byId[scenarioId];
  if (!sc) return { error: "Unknown scenario." };
  const admin = createAdminClient();

  await admin
    .from("simulation_runs")
    .update({ status: "abandoned", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("status", "in_progress");

  const { count } = await admin
    .from("simulation_runs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("scenario", scenarioId);

  // The seed mixes the user, scenario and attempt with fresh randomness, so
  // classmates differ and every retry gets new numbers.
  // A few seeds can't produce a good problem; try fresh ones before giving up.
  let seed = "", params = null;
  for (let i = 0; i < 6 && !params; i++) {
    seed = `${userId}:${scenarioId}:${(count || 0) + 1}:${newSeed()}`;
    params = sc.generate(makeRng(seed));
  }
  if (!params) return { error: "Couldn't set up this scenario. Please try again." };

  const { data: run, error } = await admin
    .from("simulation_runs")
    .insert({
      user_id: userId,
      scenario: scenarioId,
      attempt: (count || 0) + 1,
      seed,
      params,
      max_score: maxScore(sc),
    })
    .select("*")
    .single();
  if (error) {
    console.error("[simulation] start failed", error);
    return { error: "Couldn't start the scenario. Please try again." };
  }
  // Freeze this run's answer key now.
  const sol = stamp(sc.meta.id, sc.solve(params));
  const { error: keyErr } = await admin.from("simulation_keys").insert({ run_id: run.id, solution: sol });
  if (keyErr) console.error("[simulation] could not store key", keyErr.message);
  remember(run.id, sol);
  return { run: runView(run, []) };
}

// ── The student's builder setup, saved with the run ─────────────────────
const MAX_WORKSPACE_BYTES = 300 * 1024;

/** Keeps only the parts of a builder project worth restoring. */
function cleanWorkspace(raw) {
  if (!raw || typeof raw !== "object" || !raw.state) return null;
  const ws = { version: raw.version || 1, state: raw.state, truck: raw.truck || null };
  const size = Buffer.byteLength(JSON.stringify(ws));
  return size <= MAX_WORKSPACE_BYTES ? ws : null;
}

export async function saveWorkspace(userId, runId, raw) {
  const ws = cleanWorkspace(raw);
  if (!ws) return { error: "Nothing to save, or the setup is too large." };
  const admin = createAdminClient();
  const { error } = await admin
    .from("simulation_runs")
    .update({ builder_state: ws, builder_saved_at: new Date().toISOString() })
    .eq("id", runId)
    .eq("user_id", userId);
  if (error) {
    console.error("[simulation] workspace save failed", error);
    return { error: "Couldn't save your builder setup." };
  }
  return { ok: true };
}

export async function getWorkspace(userId, runId) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("simulation_runs")
    .select("builder_state, builder_saved_at")
    .eq("id", runId)
    .eq("user_id", userId)
    .maybeSingle();
  return { workspace: data?.builder_state || null, savedAt: data?.builder_saved_at || null };
}

/** Sets an unfinished run aside (kept in history as "abandoned"). */
export async function abandonRun(userId, runId) {
  const admin = createAdminClient();
  await admin
    .from("simulation_runs")
    .update({ status: "abandoned", updated_at: new Date().toISOString() })
    .eq("id", runId)
    .eq("user_id", userId)
    .eq("status", "in_progress");
  return { ok: true };
}

function cleanAnswer(raw) {
  // Keep only simple values, and cap sizes, before storing what was typed.
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [k, v] of Object.entries(raw).slice(0, 20)) {
    const key = String(k).slice(0, 40);
    if (Array.isArray(v)) out[key] = v.slice(0, 10).map((x) => String(x).slice(0, 40));
    else if (typeof v === "number" || typeof v === "boolean") out[key] = v;
    else if (v !== null && v !== undefined) out[key] = String(v).slice(0, 600);
  }
  return out;
}

/**
 * Grades one answer for the run's current step and records it.
 * Returns { result, run } where result = { correct, points, feedback, why, reveal, revealed }.
 */
export async function submitAnswer(userId, runId, stepNo, rawAnswer) {
  const admin = createAdminClient();
  const loaded = await loadRun(admin, userId, runId);
  if (!loaded) return { error: "Run not found." };
  const { run, attempts } = loaded;
  if (run.status !== "in_progress") return { error: "This run is finished." };
  if (Number(stepNo) !== run.current_step) return { error: "That step is already done. Refresh to continue." };

  const sc = byId[run.scenario];
  const st = sc.steps[run.current_step - 1];
  const sol = solutionFor(run);
  const answer = cleanAnswer(rawAnswer);
  const tryNo = attempts.filter((a) => a.step === run.current_step).length + 1;
  if (tryNo > RULES.maxTries) return { error: "No tries left on this step." };

  let graded;
  try {
    graded = st.grade(answer, sol, run.params) || { correct: false, hints: [] };
  } catch (err) {
    console.error("[simulation] grading error", run.scenario, st.id, err);
    return { error: "Couldn't check that answer. Please try again." };
  }

  // An incomplete answer (e.g. a missing explanation) doesn't use up a try.
  if (graded.retry) {
    return {
      result: {
        correct: false,
        retry: true,
        points: 0,
        tryNo: tryNo - 1,
        triesLeft: RULES.maxTries - tryNo + 1,
        feedback: (graded.hints || [])[0] || "Fill in every part of the answer.",
        advanced: false,
        revealed: false,
        why: null,
        reveal: null,
      },
      run: runView(run, attempts),
    };
  }

  const correct = !!graded.correct;
  const outOfTries = !correct && tryNo >= RULES.maxTries;
  const points = correct ? RULES.pointsByTry[tryNo - 1] || 0 : 0;
  const hints = graded.hints || [];
  const feedback = correct
    ? graded.report
      ? tryNo === 1
        ? "Your first design passed the lab test."
        : `Design ${tryNo} passed the lab test.`
      : tryNo === 1
        ? "Correct."
        : `Correct on try ${tryNo}.`
    : outOfTries
      ? "Out of tries for this step. Here's the answer, so you can carry on."
      : hints[Math.min(tryNo - 1, hints.length - 1)] || "Not quite. Check your work and try again.";
  // Lab-test steps: keep a plain-text copy of the test results with the attempt.
  const reportText = graded.report
    ? graded.report.tests.map((t) => `${t.pass ? "PASS" : "FAIL"} ${t.name}: ${t.note}`).join("\n")
    : "";

  const { error: insErr } = await admin.from("simulation_attempts").insert({
    run_id: run.id,
    user_id: userId,
    step: run.current_step,
    try_no: tryNo,
    answer,
    correct,
    points,
    revealed: outOfTries,
    keyword_hit: typeof graded.keywordHit === "boolean" ? graded.keywordHit : null,
    feedback: reportText ? `${feedback}\n${reportText}` : feedback,
  });
  if (insErr) {
    console.error("[simulation] could not save attempt", insErr);
    return { error: "Couldn't save your answer. Please try again." };
  }

  const advance = correct || outOfTries;
  const now = new Date().toISOString();
  const nextStep = advance ? run.current_step + 1 : run.current_step;
  const finished = advance && nextStep > sc.steps.length;
  const updated = {
    current_step: finished ? sc.steps.length : nextStep,
    score: run.score + points,
    status: finished ? "completed" : "in_progress",
    updated_at: now,
    completed_at: finished ? now : null,
  };
  // Guard on current_step so a double-click can't advance twice.
  await admin.from("simulation_runs").update(updated).eq("id", run.id).eq("current_step", run.current_step);

  const fresh = await loadRun(admin, userId, run.id);
  return {
    result: {
      correct,
      points,
      tryNo,
      triesLeft: advance ? 0 : RULES.maxTries - tryNo,
      feedback,
      advanced: advance,
      revealed: outOfTries,
      why: advance ? st.why : null,
      reveal: outOfTries ? st.reveal(sol) : null,
      report: graded.report || null,
      explain: advance ? explainStep(st, run.params, knownSoFar(sc, sol, run.current_step), sol, answer) : null,
    },
    run: fresh ? runView(fresh.run, fresh.attempts) : null,
  };
}

// ── Grade report (PDF) and verification ─────────────────────────────────
// The PDF carries a short code the professor can check at
// /verify-report, so a report can't be edited to show a better score.

function verifySecret() {
  return process.env.SIMULATION_REPORT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "betsel-sim";
}

export function verifyCode(run) {
  const msg = [run.id, run.scenario, run.attempt, run.score, run.max_score, run.completed_at || ""].join("|");
  return crypto.createHmac("sha256", verifySecret()).update(msg).digest("hex").slice(0, 10).toUpperCase();
}

/** Turns a stored answer into "Label: value" lines using the step's own labels. */
function answerLines(st, params, known, answer) {
  const inputs = st.inputs(params, known) || [];
  const lines = [];
  for (const inp of inputs) {
    if (!(inp.key in (answer || {}))) continue;
    const v = answer[inp.key];
    if (v === "" || v === null || (Array.isArray(v) && !v.length)) continue;
    const opt = (val) => (inp.options || []).find((o) => o.value === val)?.label || val;
    const shown = Array.isArray(v) ? v.map(opt).join(", ") : inp.options ? opt(v) : `${v}${inp.unit ? ` ${inp.unit}` : ""}`;
    lines.push({ label: inp.label.replace(/\s*\(.*?not graded.*?\)\s*$/i, ""), value: String(shown), written: inp.type === "text" });
  }
  return lines;
}

/**
 * Everything the grade report needs, for a run the student owns.
 * Includes their own answers on every try and the lab results, never the
 * answer key (only answers that were already shown to them).
 */
export async function getReport(user, runId) {
  const admin = createAdminClient();
  const loaded = await loadRun(admin, user.id, runId);
  if (!loaded) return { error: "Run not found." };
  const { run, attempts } = loaded;
  if (run.status !== "completed") return { error: "Finish the scenario to get its grade report." };

  const sc = byId[run.scenario];
  const sol = solutionFor(run);
  const view = runView(run, attempts);

  const { data: details } = await admin
    .from("student_details")
    .select("school_domain")
    .eq("user_id", user.id)
    .maybeSingle();
  const email = String(user.email || "");

  const steps = sc.steps.map((st, i) => {
    const n = i + 1;
    const known = knownSoFar(sc, sol, n);
    const tries = attempts
      .filter((a) => a.step === n)
      .sort((a, b) => a.try_no - b.try_no)
      .map((a) => ({
        tryNo: a.try_no,
        correct: a.correct,
        points: a.points,
        revealed: a.revealed,
        answers: answerLines(st, run.params, known, a.answer),
        feedback: a.feedback || "",
      }));
    return {
      number: n,
      title: st.title,
      // The question as the student saw it, so the instructor can follow the work.
      story: st.story(run.params, known),
      task: st.task(run.params, known),
      // The answer key for this run's numbers (the run is finished, and a retry
      // gets new numbers, so showing it here gives nothing away).
      answer: st.reveal(sol),
      answerLabel: st.id === "stability" ? "One design that passes" : "Correct answer",
      explain: explainStep(st, run.params, known, sol, tries.length ? attempts.filter((a) => a.step === n).sort((a, b) => a.try_no - b.try_no).slice(-1)[0].answer : null),
      points: tries.reduce((t, a) => t + (a.points || 0), 0),
      maxPoints: RULES.pointsByTry[0],
      tries,
      revealed: tries.some((t) => t.revealed),
      reveal: tries.some((t) => t.revealed) ? st.reveal(sol) : null,
    };
  });

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://www.betselstack.com";
  const code = verifyCode(run);
  return {
    report: {
      student: {
        name: user.user_metadata?.full_name || user.user_metadata?.name || email,
        email,
        school: details?.school_domain || email.split("@")[1] || "",
      },
      scenario: view.scenario,
      attempt: run.attempt,
      startedAt: run.started_at,
      completedAt: run.completed_at,
      score: run.score,
      maxScore: run.max_score,
      spec: view.spec,
      steps,
      verify: { id: run.id, code, url: `${site}/verify-report?id=${run.id}&code=${code}` },
    },
  };
}

/** Public check of a report's ID and code. Shows only what's on the report. */
export async function verifyReport(runId, code) {
  if (!/^[0-9a-f-]{36}$/i.test(String(runId || "")) || !code) return { valid: false };
  const admin = createAdminClient();
  const { data: run } = await admin
    .from("simulation_runs")
    .select("id, user_id, scenario, attempt, score, max_score, status, completed_at")
    .eq("id", runId)
    .maybeSingle();
  if (!run || run.status !== "completed") return { valid: false };
  const a = Buffer.from(verifyCode(run));
  const b = Buffer.from(String(code).trim().toUpperCase());
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { valid: false };
  const { data: details } = await admin
    .from("student_details")
    .select("school_domain")
    .eq("user_id", run.user_id)
    .maybeSingle();
  return {
    valid: true,
    scenario: byId[run.scenario]?.meta.title || run.scenario,
    attempt: run.attempt,
    score: run.score,
    maxScore: run.max_score,
    completedAt: run.completed_at,
    school: details?.school_domain || null,
  };
}
