// GET /api/simulation — scenario list, the student's run history, and the
// run in progress (if any). Student Simulation Mode.
import { NextResponse } from "next/server";
import { simulationUser } from "@/lib/simulation/auth";
import { overview } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const { user, error } = await simulationUser();
  if (error) return error;
  return NextResponse.json(await overview(user.id), { headers: { "Cache-Control": "no-store" } });
}
