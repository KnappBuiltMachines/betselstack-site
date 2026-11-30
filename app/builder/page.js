import Link from "next/link";
import BuilderFrame from "@/components/BuilderFrame";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/subscription";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Pallet Pattern Creator",
  description: "The Betsel Stack pallet pattern creator for subscribers.",
  robots: { index: false, follow: false },
};

export default async function BuilderPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/builder");

  const access = await getAccess(supabase, user.id);
  if (!access.allowed) redirect("/pricing");

  const displayName =
    (user.user_metadata?.full_name || user.user_metadata?.name || "").trim() || user.email || "";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 100,
        display: "flex",
        flexDirection: "column",
        background: "var(--ink)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "2px solid var(--amber)",
          padding: "10px 16px",
        }}
      >
        <Link href="/account" style={{ fontFamily: "var(--display)", fontSize: 13, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--amber)" }}>
          &larr; Account
        </Link>
        <span style={{ fontSize: 13, color: "var(--muted)", maxWidth: "50%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {displayName}
        </span>
      </div>

      {access.reason === "past_due" && (
        <div style={{ borderBottom: "1px solid rgba(255,107,107,0.5)", background: "rgba(255,107,107,0.12)", color: "#ff8a8a", textAlign: "center", padding: "8px 16px", fontSize: 14 }}>
          Your last payment didn&rsquo;t go through.{" "}
          <Link href="/account" style={{ fontWeight: 600, textDecoration: "underline" }}>
            Update your card to keep access &rarr;
          </Link>
        </div>
      )}

      {access.reason === "trial" && (
        <div style={{ borderBottom: "1px solid rgba(253,180,16,0.4)", background: "rgba(253,180,16,0.1)", color: "var(--amber)", textAlign: "center", padding: "8px 16px", fontSize: 14 }}>
          Free trial &mdash;{" "}
          <strong>
            {access.trialDaysLeft} day{access.trialDaysLeft === 1 ? "" : "s"} left
          </strong>
          . No card on file yet.{" "}
          <Link href="/pricing" style={{ fontWeight: 600, textDecoration: "underline" }}>
            Subscribe to keep access &rarr;
          </Link>
        </div>
      )}

      {access.reason === "student" && access.studentDaysLeft <= 14 && (
        <div style={{ borderBottom: "1px solid rgba(253,180,16,0.4)", background: "rgba(253,180,16,0.1)", color: "var(--amber)", textAlign: "center", padding: "8px 16px", fontSize: 14 }}>
          Student Edition ends in{" "}
          <strong>
            {access.studentDaysLeft} day{access.studentDaysLeft === 1 ? "" : "s"}
          </strong>
          .{" "}
          <Link href="/account" style={{ fontWeight: 600, textDecoration: "underline" }}>
            Confirm your school email to renew free &rarr;
          </Link>
        </div>
      )}

      <BuilderFrame src="/api/builder" title="Pallet Pattern Creator" />
    </div>
  );
}
