import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAccess, getActiveSubscription } from "@/lib/subscription";
import BillingButtons from "@/components/BillingButtons";
import TeamMembers from "@/components/TeamMembers";
import StudentVerifyButton from "@/components/StudentVerifyButton";
import { isAcademicEmail, getStudentRecord, STUDENT_RENEW_DAYS_BEFORE } from "@/lib/student";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "My Account",
  description: "Manage your Betsel Stack subscription, team members and account settings.",
  robots: { index: false, follow: false },
};

const amber = { color: "var(--amber)" };

/**
 * Both plan options, side by side, so the yearly discount is visible at the
 * point where someone decides to pay. Shown to trial users and to anyone
 * without an active subscription.
 */
function PlanPicker() {
  return (
    <div style={{ marginTop: 16 }}>
      <div className="plan-option">
        <div className="price-amount" style={{ marginBottom: 6 }}>
          <span className="big" style={{ fontSize: 34 }}>
            $29
          </span>
          <span className="per">/ month</span>
        </div>
        <p className="plan-option__note">
          Billed monthly. Cancel anytime from this page.
        </p>
        <BillingButtons plan="monthly" label="Subscribe monthly" variant="ghost" />
      </div>

      <div className="plan-option plan-option--feature">
        <span className="price-badge" style={{ marginBottom: 12 }}>
          Save 20%
        </span>
        <div className="price-amount" style={{ marginBottom: 6 }}>
          <span className="big" style={{ fontSize: 34 }}>
            $279
          </span>
          <span className="per">/ year</span>
        </div>
        <p className="plan-option__note">
          $23.25 a month, billed once. Renews yearly &mdash; you can turn off
          renewal any time, and the prepaid year is not refundable.
        </p>
        <BillingButtons plan="annual" label="Pay yearly — $279" variant="primary" />
      </div>
    </div>
  );
}

// Messages after clicking a Student Edition email link (?student=...).
const STUDENT_NOTICES = {
  verified: { ok: true, text: "School email confirmed. Student Edition is on \u2014 Betsel Stack is free for you for the next year." },
  expired: { ok: false, text: "That confirmation link has expired. Send yourself a new one below." },
  used: { ok: false, text: "That confirmation link was already used. Send yourself a new one below if you still need it." },
  invalid: { ok: false, text: "That confirmation link isn't valid. Send yourself a new one below." },
  email_changed: { ok: false, text: "Your account email changed after that link was sent, so it can't be used." },
  store_failed: { ok: false, text: "Something went wrong confirming your email. Please try the link again." },
};

/**
 * Student Edition offer, shown to people with a school email address who
 * don't have a paid plan and aren't verified (or whose year has run out).
 */
function StudentOffer({ lapsed }) {
  return (
    <div className="plan-option plan-option--feature" style={{ marginTop: 16 }}>
      <span className="price-badge" style={{ marginBottom: 12 }}>
        Students &amp; educators
      </span>
      <p style={{ margin: "0 0 8px", fontWeight: 600 }}>
        {lapsed ? "Renew your free Student Edition" : "Betsel Stack is free with your school email"}
      </p>
      <p className="plan-option__note">
        {lapsed
          ? "Your Student Edition year has ended. Confirm your school email again for another free year."
          : "Confirm your school email and get a full year free, renewable while you're at school. For coursework, research and teaching. PDF reports are marked Student Edition \u2013 Not for Commercial Use."}
      </p>
      <StudentVerifyButton />
    </div>
  );
}

const STATUS_LABELS = {
  active: "Active",
  trialing: "Active",
  past_due: "Payment failed",
};

export default async function AccountPage({ searchParams }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");

  const sub = await getActiveSubscription(supabase, user.id);
  const access = await getAccess(supabase, user.id);

  const params = (await searchParams) || {};
  const studentNotice = STUDENT_NOTICES[params.student] || null;
  const academic = isAcademicEmail(user.email);
  const studentRec = academic && !sub && access.reason !== "team" ? await getStudentRecord(user.id, user.email) : null;
  const showStudentOffer = academic && !sub && access.reason !== "team" && access.reason !== "student";

  return (
    <section className="auth-wrap">
      <div className="auth-card">
        <h1>My account</h1>
        <p className="sub">{user.email}</p>

        {studentNotice && (
          <p
            className="auth-note"
            style={{
              borderStyle: "solid",
              color: studentNotice.ok ? "var(--amber)" : "#ff8a8a",
              borderColor: studentNotice.ok ? "var(--amber)" : "rgba(255,107,107,0.5)",
            }}
          >
            {studentNotice.text}
          </p>
        )}

        {access.allowed && (
          <>
            <Link href="/builder" className="btn btn--primary btn--block" style={{ marginBottom: 10 }}>
              Open the Pallet Builder
            </Link>
            <Link href="/qualification-plans" className="btn btn--ghost btn--block" style={{ marginBottom: 10 }}>
              Qualification Plans
            </Link>
            <Link href="/m" className="btn btn--ghost btn--block" style={{ marginBottom: 18 }}>
              Mobile version &mdash; review saved files
            </Link>
          </>
        )}

        {sub ? (
          <div>
            <p>
              Status:{" "}
              <strong style={sub.status === "past_due" ? { color: "#ff8a8a" } : amber}>
                {STATUS_LABELS[sub.status] || sub.status}
              </strong>
            </p>
            {sub.status === "past_due" && (
              <p style={{ color: "#ff8a8a" }}>
                Your last payment didn&rsquo;t go through. Use Manage billing below to
                update your card. You&rsquo;ll keep access while Stripe retries the charge.
              </p>
            )}
            {sub.plan && (
              <p style={{ color: "var(--muted)" }}>
                Plan: {sub.plan === "annual" ? "Yearly — $279/year" : "Monthly — $29/month"}
              </p>
            )}
            {sub.current_period_end && (
              <p style={{ color: "var(--muted)" }}>
                {sub.cancel_at_period_end ? "Ends" : "Renews"}:{" "}
                {new Date(sub.current_period_end).toLocaleDateString()}
              </p>
            )}
            <div style={{ marginTop: 14 }}>
              <BillingButtons subscribed />
            </div>
            <TeamMembers plan={sub.plan === "annual" ? "annual" : "monthly"} />
          </div>
        ) : access.reason === "team" ? (
          <div>
            <p>Status: <strong style={amber}>Active</strong></p>
            <p style={{ color: "var(--muted)" }}>
              Your access is included in{" "}
              {access.teamOwnerEmail ? <strong>{access.teamOwnerEmail}</strong> : "another member"}
              &rsquo;s Betsel Stack subscription. There&rsquo;s nothing for you to pay.
              Questions about your access go to the account owner.
            </p>
          </div>
        ) : access.reason === "student" ? (
          <div>
            <p>Status: <strong style={amber}>Student Edition &mdash; free</strong></p>
            <p style={{ color: "var(--muted)" }}>
              Confirmed for {studentRec?.email || user.email} through{" "}
              {new Date(access.studentExpiresAt).toLocaleDateString()}. We&rsquo;ll email
              you a one-click renewal link two weeks before then.
            </p>
            <p style={{ color: "var(--muted)" }}>
              Student Edition is for coursework, research and teaching. PDF reports are
              marked &ldquo;Student Edition &ndash; Not for Commercial Use.&rdquo; Using
              Betsel Stack for paid work?{" "}
              <Link href="/subscribe" style={amber}>Subscribe</Link>.
            </p>
            {access.studentDaysLeft <= STUDENT_RENEW_DAYS_BEFORE * 2 && (
              <div style={{ marginTop: 14 }}>
                <StudentVerifyButton label="Renew now — email me a link" variant="ghost" />
              </div>
            )}
          </div>
        ) : access.reason === "trial" ? (
          <div>
            {showStudentOffer && <StudentOffer lapsed={!!studentRec} />}
            <div style={{ marginTop: showStudentOffer ? 22 : 0 }}>
            <p>Status: <strong style={amber}>Free trial</strong></p>
            <p>
              <strong style={amber}>
                {access.trialDaysLeft} day{access.trialDaysLeft === 1 ? "" : "s"} left
              </strong>
              {access.trialEndsAt
                ? ` \u00b7 ends ${new Date(access.trialEndsAt).toLocaleDateString()}`
                : ""}
            </p>
            <p style={{ color: "var(--muted)" }}>
              No card on file yet. Pick a plan below to keep access when your
              trial ends.
            </p>
            <PlanPicker />
            </div>
          </div>
        ) : (
          <div>
            <p>
              {access.reason === "expired"
                ? "Your free trial has ended."
                : "No active membership."}
            </p>
            <p style={{ color: "var(--muted)" }}>
              Pick a plan to unlock the Pallet Pattern Creator.
            </p>
            {showStudentOffer && <StudentOffer lapsed={!!studentRec} />}
            <PlanPicker />
          </div>
        )}

        <form action="/auth/signout" method="post" style={{ marginTop: 22 }}>
          <button className="btn btn--ghost btn--block" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </section>
  );
}
