// GET /api/simulation/report?id=<runId> — data for the student's grade
// report PDF (their own answers, scores, lab results and a verification code).
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { getReport } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { user, error } = await simulationUser();
  if (error) return error;
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Run not found." }, { status: 404 });
  const out = await getReport(user, id);
  if (out.error) return NextResponse.json({ error: out.error }, { status: 400 });
  return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
}
