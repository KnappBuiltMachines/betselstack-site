// lib/simulation/auth.js
// Shared check for the /api/simulation routes: signed in, and allowed to use
// Simulation Mode (Student Edition, or a listed tester).
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/subscription";
import { canSimulate } from "@/lib/simulation";

export async function simulationUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Please log in first." }, { status: 401 }) };
  const access = await getAccess(supabase, user.id);
  if (!access.allowed || !canSimulate(access, user.email)) {
    return { error: NextResponse.json({ error: "Simulation Mode is part of the free Student Edition." }, { status: 403 }) };
  }
  return { user };
}
