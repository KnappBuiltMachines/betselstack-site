// POST /api/simulation/start { scenario } — start a scenario with fresh numbers.
// Any other unfinished run is set aside as "abandoned" (kept in history).
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { startRun } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const out = await startRun(user.id, String(body.scenario || ""));
  if (out.error) return NextResponse.json({ error: out.error }, { status: 400 });
  return NextResponse.json({ run: out.run });
}
