// /api/simulation/workspace — the student's builder setup for a run.
//   GET  ?id=<runId>          -> { workspace, savedAt }
//   POST { runId, state }     -> saves it (case, pallet, trailer, payload...)
// Lets a student leave and come back without losing their builder work.
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { getWorkspace, saveWorkspace } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const isId = (v) => /^[0-9a-f-]{36}$/i.test(String(v || ""));

export async function GET(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id");
  if (!isId(id)) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  return NextResponse.json(await getWorkspace(user.id, id), { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  if (!isId(body.runId)) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  const out = await saveWorkspace(user.id, body.runId, body.state);
  if (out.error) return NextResponse.json({ error: out.error }, { status: 400 });
  return NextResponse.json(out);
}
