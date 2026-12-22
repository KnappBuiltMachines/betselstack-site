"use client";

// A block of ready-to-paste text with a Copy button (/educators).
import { useState } from "react";

export default function CopyBlurb({ text }) {
  const [state, setState] = useState("idle"); // idle | copied | failed

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 3000);
  }

  return (
    <div className="ed-blurb">
      <p>{text}</p>
      <button type="button" className="btn btn--ghost" onClick={copy}>
        {state === "copied" ? "Copied" : "Copy text"}
      </button>
      <span className="ed-blurb__status" role="status">
        {state === "failed" ? "Couldn\u2019t copy. Select the text above instead." : ""}
      </span>
    </div>
  );
}
