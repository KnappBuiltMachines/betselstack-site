// app/api/cron/indexnow/route.js
//
// Tells Bing (and the other IndexNow engines: Yandex, Seznam, Naver, Yep)
// about new and changed pages so they're crawled within minutes instead of days.
//
// Runs once a day (see vercel.json):
//   • every day   — submits Stack Report articles published in the last 26 hours
//   • on Mondays  — submits every URL in the sitemap
//   • ?all=1      — submits every URL in the sitemap right now
//
// The key below is public by design: IndexNow verifies it by fetching
// https://www.betselstack.com/<key>.txt, which lives in /public.
//
// Environment variables:
//   CRON_SECRET — already set for the other cron jobs; Vercel sends it as a Bearer token

import { NextResponse } from "next/server";
import sitemap from "@/app/sitemap";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HOST = "www.betselstack.com";
const KEY = "96b295606de45de46fa31c9bb368ad2b";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const RECENT_MS = 26 * 60 * 60 * 1000;

export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const all =
    new URL(req.url).searchParams.get("all") === "1" || now.getUTCDay() === 1;

  const entries = sitemap();
  const urls = all
    ? entries.map((e) => e.url)
    : entries
        .filter(
          (e) =>
            e.url.includes("/stack-report/") &&
            now - new Date(e.lastModified) <= RECENT_MS
        )
        .map((e) => e.url);

  if (urls.length === 0) {
    return NextResponse.json({ submitted: 0, mode: "recent" });
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: urls,
    }),
  });

  // 200 = accepted, 202 = accepted (key check pending). Anything else is a problem.
  if (res.status !== 200 && res.status !== 202) {
    const body = await res.text().catch(() => "");
    console.error("[indexnow] submit failed", res.status, body);
    return NextResponse.json(
      { error: "IndexNow rejected the submission", status: res.status },
      { status: 502 }
    );
  }

  return NextResponse.json({
    submitted: urls.length,
    mode: all ? "all" : "recent",
    status: res.status,
  });
}
