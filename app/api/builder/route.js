import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { createClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/subscription";
import { canSimulate } from "@/lib/simulation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const access = await getAccess(supabase, user.id);
  if (!access.allowed) return new NextResponse("Subscription required", { status: 403 });

  const filePath = path.join(process.cwd(), "protected", "pallet-builder.html");
  let html = await readFile(filePath, "utf8");

  // Student Edition: mark every exported PDF "Not for Commercial Use".
  // Injected right after jsPDF loads (its <script> tag is in <head>).
  if (access.reason === "student") {
    html = html.replace("</head>", '<script src="/student-edition.js"></script>\n</head>');
  }

  // Student Simulation Mode (Help menu → Simulation Mode). Student Edition
  // accounts, plus testers listed in SIMULATION_TESTERS.
  if (canSimulate(access, user.email)) {
    html = html.replace("</body>", '<script src="/student-simulation.js" defer></script>\n</body>');
  }

  return new NextResponse(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
