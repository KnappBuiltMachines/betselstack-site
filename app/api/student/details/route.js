// app/api/student/details/route.js
// POST { personalEmail, gradMonth, gradYear }
// Saves a Student Edition user's after-graduation contact details and, when
// the personal email is new or changed, emails it a one-time confirm link.
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAcademicEmail } from "@/lib/student";
import {
  validateDetails,
  saveStudentDetails,
  createContactLink,
  recentContactLinkCount,
  CONTACT_LINK_HOURS,
} from "@/lib/student-details";
import { sendStudentPersonalEmailConfirm, firstNameOf } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIN_GAP_MS = 2 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_PER_DAY = 5;

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in first." }, { status: 401 });

  const schoolEmail = String(user.email || "").trim().toLowerCase();
  if (!isAcademicEmail(schoolEmail)) {
    return NextResponse.json({ error: "These details are for Student Edition accounts." }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const check = validateDetails(body, schoolEmail);
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: 400 });

  const saved = await saveStudentDetails(user.id, schoolEmail, check);
  if (!saved.ok) {
    return NextResponse.json({ error: "Couldn't save your details. Please try again." }, { status: 500 });
  }

  // Same address, already confirmed: only the graduation date changed.
  if (saved.verified) return NextResponse.json({ ok: true, confirmSent: false });

  // New or unconfirmed address: send a confirm link (rate-limited).
  if ((await recentContactLinkCount(user.id, MIN_GAP_MS)) > 0) {
    return NextResponse.json({ ok: true, confirmSent: false, note: "Saved. We just sent a confirmation link, so check that inbox." });
  }
  if ((await recentContactLinkCount(user.id, DAY_MS)) >= MAX_PER_DAY) {
    return NextResponse.json({ ok: true, confirmSent: false, note: "Saved. Too many confirmation emails today; try again tomorrow." });
  }

  const link = await createContactLink(user.id, check.personalEmail);
  if (link.error) return NextResponse.json({ ok: true, confirmSent: false, note: "Saved, but we couldn't send a confirmation link. Try again later." });

  const sent = await sendStudentPersonalEmailConfirm({
    to: check.personalEmail,
    firstName: firstNameOf(user.user_metadata?.full_name || user.user_metadata?.name),
    url: link.url,
    schoolEmail,
    linkHours: CONTACT_LINK_HOURS,
  });

  return NextResponse.json({
    ok: true,
    confirmSent: !!sent.ok,
    personalEmail: check.personalEmail,
    note: sent.ok ? null : "Saved, but the confirmation email didn't send. Try saving again in a few minutes.",
  });
}
