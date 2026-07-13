"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitCheck, type CheckActionResult } from "./actions";

export function CheckForm() {
  const router = useRouter();
  const [result, setResult] = useState<CheckActionResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const fd = new FormData(e.currentTarget);
    const res = await submitCheck(fd);
    setResult(res);
    setLoading(false);
    if (res.ok) {
      (e.target as HTMLFormElement).reset();
      router.refresh();
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label style={{ fontSize: 14, opacity: 0.8, display: "block", marginBottom: 6 }}>
        Title
      </label>
      <input name="title" placeholder="Essay — the causes of inflation" style={inputStyle} />

      <label style={{ fontSize: 14, opacity: 0.8, display: "block", margin: "14px 0 6px" }}>
        Upload a document (.txt / .docx / .pdf)
      </label>
      <input name="file" type="file" accept=".txt,.md,.doc,.docx,.pdf" style={{ fontSize: 14 }} />

      <p style={{ textAlign: "center", opacity: 0.5, fontSize: 13, margin: "12px 0" }}>— or —</p>

      <label style={{ fontSize: 14, opacity: 0.8, display: "block", marginBottom: 6 }}>
        Paste text
      </label>
      <textarea
        name="text"
        rows={8}
        placeholder="Paste the text you want to self-check…"
        style={{ ...inputStyle, resize: "vertical", fontFamily: "inherit", lineHeight: 1.5 }}
      />

      <button
        type="submit"
        disabled={loading}
        style={{
          marginTop: 14,
          padding: "12px 22px",
          borderRadius: 10,
          border: "none",
          background: "var(--brand)",
          color: "var(--brand-fg)",
          fontWeight: 600,
          fontSize: 15,
          cursor: loading ? "wait" : "pointer",
        }}
      >
        {loading ? "Submitting…" : "Run self-check"}
      </button>

      {result && (
        <p
          style={{
            marginTop: 14,
            padding: 14,
            borderRadius: 10,
            fontSize: 14,
            background: result.ok ? "rgba(99,102,241,0.12)" : "rgba(239,68,68,0.12)",
            color: result.ok ? "inherit" : "#ef4444",
          }}
        >
          {result.message}
        </p>
      )}
    </form>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "12px 14px",
  borderRadius: 10,
  border: "1px solid rgba(148,163,184,0.4)",
  background: "transparent",
  color: "inherit",
  fontSize: 15,
};
