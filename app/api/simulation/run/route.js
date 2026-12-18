// GET /api/simulation/run?id=... — one run, ready for the panel to draw.
// Contains the student's numbers and their own answers, never the solutions.
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { getRun } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  const run = await getRun(user.id, id);
  if (!run) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  return NextResponse.json({ run }, { headers: { "Cache-Control": "no-store" } });
}
