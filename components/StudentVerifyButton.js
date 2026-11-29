"use client";

// "Send my confirmation link" button for Student Edition (/account).
import { useState } from "react";

export default function StudentVerifyButton({ label = "Email me a confirmation link", variant = "primary" }) {
  const [state, setState] = useState("idle"); // idle | sending | sent | error
  const [msg, setMsg] = useState("");

  async function send() {
    setState("sending");
    setMsg("");
    try {
      const res = await fetch("/api/student/request", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setMsg(body.error || "Something went wrong. Please try again.");
        return;
      }
      setState("sent");
      setMsg(`Sent to ${body.email}. Open it and click the link. Check spam or "Other" if you don't see it in a few minutes.`);
    } catch {
      setState("error");
      setMsg("Couldn't reach the server. Check your connection and try again.");
    }
  }

  return (
    <div>
      <button
        type="button"
        className={`btn btn--${variant} btn--block`}
        onClick={send}
        disabled={state === "sending" || state === "sent"}
      >
        {state === "sending" ? "Sending..." : state === "sent" ? "Link sent" : label}
      </button>
      {msg && (
        <p style={{ marginTop: 10, fontSize: 14, color: state === "error" ? "#ff8a8a" : "var(--muted)" }}>{msg}</p>
      )}
    </div>
  );
}
