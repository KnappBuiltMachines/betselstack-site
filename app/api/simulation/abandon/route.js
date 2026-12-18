// POST /api/simulation/abandon { runId } — set an unfinished run aside.
// It stays in the student's history as "abandoned".
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { abandonRun } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const runId = String(body.runId || "");
  if (!/^[0-9a-f-]{36}$/i.test(runId)) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  return NextResponse.json(await abandonRun(user.id, runId));
}
