// POST /api/simulation/answer { runId, step, answer } — grade one answer.
// Grading happens here, on the server; the browser only learns right/wrong,
// the points, and the hint.
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { submitAnswer } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const runId = String(body.runId || "");
  if (!/^[0-9a-f-]{36}$/i.test(runId)) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  const out = await submitAnswer(user.id, runId, body.step, body.answer);
  if (out.error) return NextResponse.json({ error: out.error }, { status: 400 });
  return NextResponse.json(out);
}
