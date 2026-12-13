// app/api/cron/weekly-article-email/route.js
//
// Every Monday (see vercel.json) this emails the newest Stack Report article
// to the whole newsletter list: footer subscribers, every account (trial,
// paying or expired) that hasn't unsubscribed. It goes out as a Resend
// Broadcast, so Resend handles unsubscribes and the per-contact unsubscribe link.
//
// What it sends: articles published in the last 7 days (newest one featured).
// If nothing was published that week, it sends nothing.
// It never sends the same article twice (checks Resend's broadcast names).
//
// Manual checks (both need the CRON_SECRET bearer token):
//   ?preview=1  — returns the email HTML for this week, sends nothing
//   ?dry=1      — returns what would be sent, sends nothing
//
// Environment variables:
//   CRON_SECRET                    already set for the other cron jobs
//   RESEND_API_KEY                 already set
//   RESEND_NEWSLETTER_SEGMENT_ID   already set (footer newsletter signup)
//   RESEND_NEWSLETTER_TOPIC_ID     already set
//   NEWSLETTER_FROM   optional, e.g. "The Stack Report <report@send.betselstack.com>"
//                     (must be on a domain verified in Resend; defaults to EMAIL_FROM)
//   NEWSLETTER_REPLY_TO  optional, defaults to team@betselstack.com

import { NextResponse } from "next/server";
import { getPublishedPosts } from "@/lib/stack-report/posts";
import { buildStackReportEmail } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API = "https://api.resend.com";
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

async function resend(path, init = {}) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, body };
}

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const params = new URL(req.url).searchParams;
  const now = Date.now();
  const posts = getPublishedPosts().filter((p) => now - p.publishAt <= WINDOW_MS);

  if (posts.length === 0) {
    return NextResponse.json({ sent: false, reason: "no new article this week" });
  }

  const lead = posts[0];
  const name = `stack-report-${lead.slug}`;
  const { subject, html, text } = buildStackReportEmail(posts);

  if (params.get("preview") === "1") {
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const segmentId = process.env.RESEND_NEWSLETTER_SEGMENT_ID;
  const topicId = process.env.RESEND_NEWSLETTER_TOPIC_ID;
  if (!process.env.RESEND_API_KEY || !segmentId) {
    console.error("[weekly-article-email] RESEND_API_KEY or RESEND_NEWSLETTER_SEGMENT_ID missing");
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  // Never send the same article twice (e.g. if the cron is retried).
  const list = await resend("/broadcasts");
  if (list.ok && Array.isArray(list.body?.data) && list.body.data.some((b) => b.name === name)) {
    return NextResponse.json({ sent: false, reason: "already sent", name });
  }

  if (params.get("dry") === "1") {
    return NextResponse.json({ sent: false, dry: true, name, subject, articles: posts.map((p) => p.slug) });
  }

  const payload = {
    name,
    segment_id: segmentId,
    from: process.env.NEWSLETTER_FROM || process.env.EMAIL_FROM || "Betsel Stack <hello@send.betselstack.com>",
    reply_to: process.env.NEWSLETTER_REPLY_TO || "team@betselstack.com",
    subject,
    html,
    text,
    send: true,
  };
  if (topicId) payload.topic_id = topicId;

  const r = await resend("/broadcasts", { method: "POST", body: JSON.stringify(payload) });
  if (!r.ok) {
    console.error("[weekly-article-email] Resend rejected the broadcast", r.status, r.body);
    return NextResponse.json({ sent: false, error: r.body?.message || `http_${r.status}` }, { status: 502 });
  }

  console.log("[weekly-article-email] sent", name, r.body?.id);
  return NextResponse.json({ sent: true, name, id: r.body?.id, articles: posts.map((p) => p.slug) });
}
