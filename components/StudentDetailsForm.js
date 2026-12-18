"use client";

// Student Edition: personal email + expected graduation date (/account).
//
//   mode="gate"  first-time students: saving also emails the school
//                confirmation link that turns Student Edition on.
//   mode="edit"  students who are already set up: add or update details.
import { useState } from "react";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default function StudentDetailsForm({ mode = "edit", years, initialEmail = "", initialGradMonth = null }) {
  const [initYear, initMonth] = initialGradMonth ? initialGradMonth.split("-") : ["", ""];
  const [personalEmail, setPersonalEmail] = useState(initialEmail || "");
  const [gradMonth, setGradMonth] = useState(initMonth ? String(Number(initMonth)) : "5");
  const [gradYear, setGradYear] = useState(initYear || "");
  const [state, setState] = useState("idle"); // idle | saving | done | error
  const [msg, setMsg] = useState("");

  async function submit(e) {
    e.preventDefault();
    setState("saving");
    setMsg("");
    try {
      const res = await fetch("/api/student/details", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ personalEmail, gradMonth, gradYear }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setMsg(body.error || "Something went wrong. Please try again.");
        return;
      }

      const parts = [];
      if (body.confirmSent) parts.push(`We sent a link to ${body.personalEmail} to confirm it.`);
      else if (body.note) parts.push(body.note);
      else parts.push("Saved.");

      if (mode === "gate") {
        const r = await fetch("/api/student/request", { method: "POST" });
        const rb = await r.json().catch(() => ({}));
        if (!r.ok) {
          setState("error");
          setMsg(`${parts.join(" ")} ${rb.error || "We couldn't send your school confirmation link. Please try again."}`);
          return;
        }
        parts.unshift(`Check ${rb.email} for the link that turns on Student Edition.`);
        parts.push(`Check spam or "Other" if you don't see them in a few minutes.`);
      }

      setState("done");
      setMsg(parts.join(" "));
    } catch {
      setState("error");
      setMsg("Couldn't reach the server. Check your connection and try again.");
    }
  }

  const busy = state === "saving";
  const lockGate = mode === "gate" && state === "done";

  return (
    <form onSubmit={submit} style={{ textAlign: "left", marginTop: 14 }}>
      <div className="field">
        <label htmlFor="sd-email">Personal email</label>
        <input
          id="sd-email"
          type="email"
          className="input"
          required
          autoComplete="email"
          placeholder="you@gmail.com"
          value={personalEmail}
          onChange={(e) => setPersonalEmail(e.target.value)}
        />
        <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--muted)" }}>
          Not your school address. School mailboxes usually close after graduation, and this
          keeps your account reachable.
        </p>
      </div>

      <div className="field">
        <label htmlFor="sd-month">Expected graduation</label>
        <div style={{ display: "flex", gap: 10 }}>
          <select id="sd-month" className="input" aria-label="Graduation month" value={gradMonth} onChange={(e) => setGradMonth(e.target.value)} required>
            {MONTHS.map((m, i) => (
              <option key={m} value={String(i + 1)}>{m}</option>
            ))}
          </select>
          <select className="input" aria-label="Graduation year" value={gradYear} onChange={(e) => setGradYear(e.target.value)} required>
            <option value="" disabled>Year</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        className={`btn btn--${mode === "gate" ? "primary" : "ghost"} btn--block`}
        disabled={busy || lockGate}
      >
        {busy ? "Saving..." : mode === "gate" ? (lockGate ? "Links sent" : "Save and email my confirmation link") : "Save"}
      </button>

      {msg && (
        <p style={{ marginTop: 10, fontSize: 14, color: state === "error" ? "#ff8a8a" : "var(--muted)" }}>{msg}</p>
      )}
    </form>
  );
}
