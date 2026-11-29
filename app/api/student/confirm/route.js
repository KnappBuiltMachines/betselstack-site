// app/api/student/confirm/route.js
// GET ?token=...  The link from the Student Edition email. Proves the person
// owns the school address, grants a year of Student Edition, and sends them
// to /account with a status message. Works whether or not they're signed in
// on the device they open the email on.
import { NextResponse } from "next/server";
import { redeemStudentToken } from "@/lib/student";
import { sendInternalAlert } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const result = await redeemStudentToken(searchParams.get("token"));

  if (!result.ok) {
    return NextResponse.redirect(`${origin}/account?student=${encodeURIComponent(result.reason)}`);
  }

  await sendInternalAlert({
    subject: "Student Edition confirmed",
    lines: [`User ${result.userId} confirmed a school email for Betsel Stack Student Edition.`],
  });

  return NextResponse.redirect(`${origin}/account?student=verified`);
}
