// app/api/cron/student-renewals/route.js
//
// Runs once a day (see vercel.json). Finds Student Edition accounts that run
// out within STUDENT_RENEW_DAYS_BEFORE days, and emails each one a fresh
// one-click link to their school address. Graduates whose school address no
// longer receives mail simply don't renew, and their access ends on its date.
// Stamps student_status.renewal_sent_at so each student gets one reminder
// per year (a renewal clears it).
//
// Environment variables: CRON_SECRET, NEXT_PUBLIC_SUPABASE_URL,
// SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, EMAIL_FROM, NEXT_PUBLIC_SITE_URL

import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createStudentLink,
  getUserEmail,
  isAcademicEmail,
  STUDENT_LINK_HOURS,
  STUDENT_RENEW_DAYS_BEFORE,
} from "@/lib/student";
import { sendStudentVerifyEmail, firstNameOf } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = Date.now();

  const { data: rows, error } = await admin
    .from("student_status")
    .select("user_id, email, expires_at")
    .is("renewal_sent_at", null)
    .gt("expires_at", new Date(now).toISOString())
    .lte("expires_at", new Date(now + STUDENT_RENEW_DAYS_BEFORE * DAY_MS).toISOString());

  if (error) {
    console.error("[student-cron] query failed", error);
    return NextResponse.json({ error: "Query failed" }, { status: 500 });
  }

  let sent = 0;
  let skipped = 0;

  for (const row of rows || []) {
    const current = await getUserEmail(admin, row.user_id);
    if (!current || current !== row.email || !isAcademicEmail(current)) {
      skipped += 1;
      continue;
    }

    // Stamp first so a failed send can't turn into a daily loop.
    const { error: stampError } = await admin
      .from("student_status")
      .update({ renewal_sent_at: new Date().toISOString() })
      .eq("user_id", row.user_id)
      .is("renewal_sent_at", null);
    if (stampError) {
      console.error("[student-cron] could not stamp", row.user_id, stampError);
      skipped += 1;
      continue;
    }

    const link = await createStudentLink(row.user_id, current);
    if (link.error) {
      skipped += 1;
      continue;
    }

    const { data: profile } = await admin
      .from("profiles")
      .select("full_name")
      .eq("id", row.user_id)
      .maybeSingle();

    const result = await sendStudentVerifyEmail({
      to: current,
      firstName: firstNameOf(profile?.full_name),
      url: link.url,
      kind: "renewal",
      expiresAt: row.expires_at,
      linkHours: STUDENT_LINK_HOURS,
    });
    if (result.ok) sent += 1;
    else console.error("[student-cron] send failed for", current, result.error);
  }

  console.log(`[student-cron] checked ${rows?.length || 0}, sent ${sent}, skipped ${skipped}`);
  return NextResponse.json({ checked: rows?.length || 0, sent, skipped });
}
