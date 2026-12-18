// app/api/student/request/route.js
// POST: email the signed-in user a one-time link that confirms their school
// address and turns on (or renews) the free Student Edition.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getActiveSubscription } from "@/lib/subscription";
import {
  isAcademicEmail,
  createStudentLink,
  recentLinkCount,
  getStudentRecord,
  STUDENT_LINK_HOURS,
  STUDENT_RENEW_DAYS_BEFORE,
} from "@/lib/student";
import { getStudentDetails } from "@/lib/student-details";
import { sendStudentVerifyEmail, firstNameOf } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_GAP_MS = 2 * 60 * 1000; // one link per 2 minutes
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PER_DAY = 5;

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const email = String(user.email || "").trim().toLowerCase();
  if (!isAcademicEmail(email)) {
    return NextResponse.json(
      { error: "Student Edition needs a school email address (for example, one ending in .edu)." },
      { status: 400 }
    );
  }

  if (await getActiveSubscription(supabase, user.id)) {
    return NextResponse.json({ error: "You already have a paid subscription." }, { status: 400 });
  }

  // Already verified with plenty of time left: nothing to send yet.
  const rec = await getStudentRecord(user.id, email);

  // First-time students add an after-graduation email and graduation date
  // before we send the school confirmation link (see /account).
  if (!rec) {
    const details = await getStudentDetails(user.id);
    if (!details?.personalEmail || !details?.gradMonth) {
      return NextResponse.json(
        { error: "Add your personal email and graduation date first.", code: "details_required" },
        { status: 400 }
      );
    }
  }
  if (rec?.active && rec.daysLeft > STUDENT_RENEW_DAYS_BEFORE * 2) {
    return NextResponse.json({ error: "Your Student Edition is already active." }, { status: 400 });
  }

  if ((await recentLinkCount(user.id, MIN_GAP_MS)) > 0) {
    return NextResponse.json(
      { error: "We just sent a link. Give it a couple of minutes, and check your spam folder." },
      { status: 429 }
    );
  }
  if ((await recentLinkCount(user.id, DAY_MS)) >= MAX_PER_DAY) {
    return NextResponse.json(
      { error: "Too many links today. Try again tomorrow, or email team@betselstack.com." },
      { status: 429 }
    );
  }

  const link = await createStudentLink(user.id, email);
  if (link.error) {
    return NextResponse.json({ error: "Couldn't create a link. Please try again." }, { status: 500 });
  }

  const sent = await sendStudentVerifyEmail({
    to: email,
    firstName: firstNameOf(user.user_metadata?.full_name || user.user_metadata?.name),
    url: link.url,
    kind: rec ? "renewal" : "request",
    expiresAt: rec?.expiresAt,
    linkHours: STUDENT_LINK_HOURS,
  });
  if (!sent.ok) {
    return NextResponse.json({ error: "Couldn't send the email. Please try again." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, email });
}
