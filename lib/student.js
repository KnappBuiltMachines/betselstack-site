// lib/student.js
// Free Student Edition: anyone who proves they own a school email address
// (.edu, .ac.uk, .edu.au, ...) gets free access for one year, renewable by
// confirming the address again. Server-only: never import into "use client".
//
// How a student gets access:
//   1. Their account email is an academic address (isAcademicEmail).
//   2. They click a one-time link we email to that address
//      (/api/student/confirm), which proves they own it today.
//   3. A row in public.student_status records it, valid STUDENT_DAYS days.
//   4. ~2 weeks before it runs out, the daily cron emails a fresh link.
//
// Student Edition is for educational, non-commercial use (Terms section 3).
// Its PDF exports carry a "Student Edition - Not for Commercial Use" mark.
//
// Optional environment variables (comma-separated domains):
//   STUDENT_EXTRA_DOMAINS    schools whose email isn't .edu/.ac.xx, e.g.
//                            "tum.de,uni-hamburg.de" (subdomains match too)
//   STUDENT_BLOCKED_DOMAINS  domains to refuse even though they look academic

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export const STUDENT_DAYS = 365;
export const STUDENT_LINK_HOURS = 72;
export const STUDENT_RENEW_DAYS_BEFORE = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

function domainList(envValue) {
  return String(envValue || "")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, "").replace(/^\./, ""))
    .filter(Boolean);
}

/** True if host equals one of the domains or is a subdomain of one. */
function matchesDomain(host, domains) {
  return domains.some((d) => host === d || host.endsWith(`.${d}`));
}

/** The part after @, lowercased, or null. */
export function emailDomain(email) {
  const m = String(email || "").trim().toLowerCase().match(/^[^\s@]+@([a-z0-9.-]+\.[a-z]{2,})$/);
  return m ? m[1] : null;
}

/**
 * Does this look like a school email address?
 *   .edu                 US colleges and universities
 *   .edu.xx              e.g. .edu.au, .edu.cn, .edu.mx, .edu.br
 *   .ac.xx               e.g. .ac.uk, .ac.nz, .ac.jp, .ac.in, .ac.za
 *   STUDENT_EXTRA_DOMAINS  anything else you approve by hand
 * Alumni addresses (alumni.school.edu, school.edu forwarding for graduates on
 * an "alum"/"alumni" subdomain) are refused.
 */
export function isAcademicEmail(email) {
  const host = emailDomain(email);
  if (!host) return false;

  if (matchesDomain(host, domainList(process.env.STUDENT_BLOCKED_DOMAINS))) return false;
  if (/(^|\.)(alumni|alum|alumnae|alumnus|alumniassoc)\./.test(host)) return false;

  if (matchesDomain(host, domainList(process.env.STUDENT_EXTRA_DOMAINS))) return true;

  return /\.edu$/.test(host) || /\.edu\.[a-z]{2}$/.test(host) || /\.ac\.[a-z]{2}$/.test(host);
}

/** Current email on the account (profile first, then auth). Lowercased. */
export async function getUserEmail(admin, userId) {
  const { data: profile } = await admin
    .from("profiles")
    .select("email")
    .eq("id", userId)
    .maybeSingle();
  let email = profile?.email || null;
  if (!email) {
    const { data } = await admin.auth.admin.getUserById(userId);
    email = data?.user?.email || null;
  }
  return email ? email.trim().toLowerCase() : null;
}

/**
 * The user's student record, whether or not it is still valid:
 *   { email, verifiedAt, expiresAt, active, daysLeft }  or null.
 * "active" also requires the account email to still be that same academic
 * address, so changing your email to a gmail address ends Student Edition.
 */
export async function getStudentRecord(userId, knownEmail) {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return null;
  }

  const { data: row } = await admin
    .from("student_status")
    .select("email, verified_at, expires_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return null;

  const email = knownEmail ? knownEmail.trim().toLowerCase() : await getUserEmail(admin, userId);
  const expiresMs = new Date(row.expires_at).getTime();
  const now = Date.now();
  const active = expiresMs > now && email === row.email && isAcademicEmail(email);

  return {
    email: row.email,
    verifiedAt: row.verified_at,
    expiresAt: row.expires_at,
    active,
    daysLeft: active ? Math.max(1, Math.ceil((expiresMs - now) / DAY_MS)) : 0,
  };
}

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/**
 * Creates a one-time confirmation link for this user's academic address.
 * Only the SHA-256 of the token is stored, so a database leak can't be
 * replayed as links. Returns { url, expiresAt } or { error }.
 */
export async function createStudentLink(userId, email) {
  const clean = String(email || "").trim().toLowerCase();
  if (!isAcademicEmail(clean)) return { error: "not_academic" };

  const admin = createAdminClient();
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + STUDENT_LINK_HOURS * 60 * 60 * 1000).toISOString();

  const { error } = await admin.from("student_verifications").insert({
    user_id: userId,
    email: clean,
    token_hash: hashToken(token),
    expires_at: expiresAt,
  });
  if (error) {
    console.error("[student] could not store link", error);
    return { error: "store_failed" };
  }

  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://www.betselstack.com";
  return { url: `${site}/api/student/confirm?token=${encodeURIComponent(token)}`, expiresAt };
}

/**
 * How many links this user asked for recently. Used to rate-limit the
 * "Send my link" button so it can't be used to spam a school inbox.
 */
export async function recentLinkCount(userId, withinMs) {
  const admin = createAdminClient();
  const since = new Date(Date.now() - withinMs).toISOString();
  const { count } = await admin
    .from("student_verifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", since);
  return count || 0;
}

/**
 * Redeems a link. On success grants (or renews) a full STUDENT_DAYS from now.
 * Returns { ok: true, userId } or { ok: false, reason }.
 */
export async function redeemStudentToken(token) {
  if (!token || typeof token !== "string" || token.length > 200) return { ok: false, reason: "invalid" };
  const admin = createAdminClient();

  const { data: link } = await admin
    .from("student_verifications")
    .select("id, user_id, email, expires_at, used_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!link) return { ok: false, reason: "invalid" };

  // Mail scanners (Outlook Safe Links, campus filters) often open links
  // before the student does. If this link was already used and the student
  // is active, treat the click as a success rather than an error.
  if (link.used_at) {
    const rec = await getStudentRecord(link.user_id);
    return rec?.active ? { ok: true, userId: link.user_id } : { ok: false, reason: "used" };
  }
  if (new Date(link.expires_at).getTime() < Date.now()) return { ok: false, reason: "expired" };

  // The account email must still be the address the link was sent to.
  const current = await getUserEmail(admin, link.user_id);
  if (!current || current !== link.email || !isAcademicEmail(current)) {
    return { ok: false, reason: "email_changed" };
  }

  // Renewing early never loses days: the new year starts when the current
  // one ends (if it hasn't ended yet).
  const now = new Date();
  const { data: existing } = await admin
    .from("student_status")
    .select("expires_at")
    .eq("user_id", link.user_id)
    .maybeSingle();
  const startMs = Math.max(now.getTime(), existing ? new Date(existing.expires_at).getTime() : 0);

  const { error: upsertError } = await admin.from("student_status").upsert(
    {
      user_id: link.user_id,
      email: link.email,
      verified_at: now.toISOString(),
      expires_at: new Date(startMs + STUDENT_DAYS * DAY_MS).toISOString(),
      renewal_sent_at: null,
    },
    { onConflict: "user_id" }
  );
  if (upsertError) {
    console.error("[student] could not save status", upsertError);
    return { ok: false, reason: "store_failed" };
  }

  await admin.from("student_verifications").update({ used_at: now.toISOString() }).eq("id", link.id);
  return { ok: true, userId: link.user_id };
}
