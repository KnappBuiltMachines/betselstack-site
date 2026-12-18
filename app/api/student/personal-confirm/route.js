// app/api/student/personal-confirm/route.js
// GET ?token=...  The link from the "confirm your personal email" message.
// Marks the student's after-graduation email as confirmed and sends them to
// /account with a status message. Works without being signed in.
import { NextResponse } from "next/server";
import { redeemContactToken } from "@/lib/student-details";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const result = await redeemContactToken(searchParams.get("token"));
  const code = result.ok ? "personal_verified" : `personal_${result.reason}`;
  return NextResponse.redirect(`${origin}/account?student=${encodeURIComponent(code)}`);
}
