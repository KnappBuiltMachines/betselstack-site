// lib/student-details.js
// Student Edition: the details that let us keep in touch after graduation.
// Server-only: never import into "use client".
//
//   personal_email   a non-school address that keeps working after the
//                    .edu mailbox is shut off. Confirmed by a one-time link
//                    (/api/student/personal-confirm) so typos don't stick.
//   grad_month       expected graduation, stored as the 1st of that month.
//   school_domain    taken from the school email (msu.edu, clemson.edu...)
//                    so signups can be counted by school.
//
// Tables: supabase/student_details.sql

import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailDomain, isAcademicEmail } from "@/lib/student";

export const CONTACT_LINK_HOURS = 72;
export const GRAD_YEARS_AHEAD = 7;

const EMAIL_RE = /^[^\s@]+@[a-z0-9.-]+\.[a-z]{2,}$/;
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/**
 * The school part of an academic address: "msu.edu" for
 * "jdoe@egr.msu.edu", "ox.ac.uk" for "a@cs.ox.ac.uk". Good enough to group
 * signups by school.
 */
export function schoolDomainOf(email) {
  const host = emailDomain(email);
  if (!host) return null;
  const parts = host.split(".");
  // .edu.xx / .ac.xx keep three labels, plain .edu keeps two.
  const keep = /\.(edu|ac)\.[a-z]{2}$/.test(host) ? 3 : 2;
  return parts.slice(-keep).join(".");
}

/** Years a student can pick: this year through GRAD_YEARS_AHEAD ahead. */
export function gradYearOptions(now = new Date()) {
  const y = now.getUTCFullYear();
  return Array.from({ length: GRAD_YEARS_AHEAD + 1 }, (_, i) => y + i);
}

/**
 * Checks what the student typed. Returns
 *   { ok: true, personalEmail, gradMonth }   gradMonth = "YYYY-MM-01"
 *   { ok: false, error }                     error is safe to show
 */
export function validateDetails({ personalEmail, gradMonth, gradYear }, schoolEmail) {
  const email = String(personalEmail || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return { ok: false, error: "Enter a valid personal email address." };
  }
  if (isAcademicEmail(email)) {
    return {
      ok: false,
      error: "Use a personal address (like Gmail or Outlook), not a school one. School mailboxes usually close after graduation.",
    };
  }
  if (schoolEmail && email === String(schoolEmail).trim().toLowerCase()) {
    return { ok: false, error: "Use a different address from your school email." };
  }

  const m = Number(gradMonth);
  const y = Number(gradYear);
  const years = gradYearOptions();
  if (!Number.isInteger(m) || m < 1 || m > 12 || !years.includes(y)) {
    return { ok: false, error: "Pick your expected graduation month and year." };
  }
  return { ok: true, personalEmail: email, gradMonth: `${y}-${String(m).padStart(2, "0")}-01` };
}

/** The student's details row, or null. */
export async function getStudentDetails(userId) {
  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return null;
  }
  const { data } = await admin
    .from("student_details")
    .select("personal_email, personal_email_verified_at, grad_month, school_domain")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return null;
  return {
    personalEmail: data.personal_email,
    personalVerified: !!data.personal_email_verified_at,
    gradMonth: data.grad_month,
    schoolDomain: data.school_domain,
  };
}

/**
 * Saves the details. Changing the personal email clears its confirmation,
 * so a new link is needed. Returns { ok, emailChanged, verified } or { ok:false }.
 */
export async function saveStudentDetails(userId, schoolEmail, { personalEmail, gradMonth }) {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("student_details")
    .select("personal_email, personal_email_verified_at")
    .eq("user_id", userId)
    .maybeSingle();

  const emailChanged = !existing || existing.personal_email !== personalEmail;
  const row = {
    user_id: userId,
    personal_email: personalEmail,
    grad_month: gradMonth,
    school_domain: schoolDomainOf(schoolEmail),
    updated_at: new Date().toISOString(),
  };
  if (emailChanged) row.personal_email_verified_at = null;

  const { error } = await admin.from("student_details").upsert(row, { onConflict: "user_id" });
  if (error) {
    console.error("[student-details] save failed", error);
    return { ok: false };
  }
  return {
    ok: true,
    emailChanged,
    verified: !emailChanged && !!existing?.personal_email_verified_at,
  };
}

/** How many personal-email links this user asked for recently. */
export async function recentContactLinkCount(userId, withinMs) {
  const admin = createAdminClient();
  const { count } = await admin
    .from("student_contact_links")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", new Date(Date.now() - withinMs).toISOString());
  return count || 0;
}

/** One-time link that confirms the personal email. Returns { url } or { error }. */
export async function createContactLink(userId, email) {
  const admin = createAdminClient();
  const token = crypto.randomBytes(32).toString("base64url");
  const { error } = await admin.from("student_contact_links").insert({
    user_id: userId,
    email,
    token_hash: hashToken(token),
    expires_at: new Date(Date.now() + CONTACT_LINK_HOURS * 60 * 60 * 1000).toISOString(),
  });
  if (error) {
    console.error("[student-details] could not store link", error);
    return { error: "store_failed" };
  }
  const site = process.env.NEXT_PUBLIC_SITE_URL || "https://www.betselstack.com";
  return { url: `${site}/api/student/personal-confirm?token=${encodeURIComponent(token)}` };
}

/** Redeems a personal-email link. Returns { ok: true } or { ok: false, reason }. */
export async function redeemContactToken(token) {
  if (!token || typeof token !== "string" || token.length > 200) return { ok: false, reason: "invalid" };
  const admin = createAdminClient();

  const { data: link } = await admin
    .from("student_contact_links")
    .select("id, user_id, email, expires_at, used_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!link) return { ok: false, reason: "invalid" };

  const { data: details } = await admin
    .from("student_details")
    .select("personal_email, personal_email_verified_at")
    .eq("user_id", link.user_id)
    .maybeSingle();

  // Mail scanners often open links first; a used link for an address that
  // is already confirmed counts as success.
  if (link.used_at) {
    return details?.personal_email === link.email && details?.personal_email_verified_at
      ? { ok: true }
      : { ok: false, reason: "used" };
  }
  if (new Date(link.expires_at).getTime() < Date.now()) return { ok: false, reason: "expired" };
  if (!details || details.personal_email !== link.email) return { ok: false, reason: "email_changed" };

  const now = new Date().toISOString();
  const { error } = await admin
    .from("student_details")
    .update({ personal_email_verified_at: now, updated_at: now })
    .eq("user_id", link.user_id)
    .eq("personal_email", link.email);
  if (error) {
    console.error("[student-details] could not confirm", error);
    return { ok: false, reason: "store_failed" };
  }
  await admin.from("student_contact_links").update({ used_at: now }).eq("id", link.id);
  return { ok: true };
}
