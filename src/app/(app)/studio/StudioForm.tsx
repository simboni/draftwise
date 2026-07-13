"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { runCoach, type CoachActionResult } from "./actions";
import { ASSIST_COST, type AssistKind } from "@/lib/credits";

const TABS: { kind: AssistKind; label: string; placeholder: string; hasStyle?: boolean }[] = [
  {
    kind: "outline",
    label: "Outline",
    placeholder: "Describe your assignment: topic, question, length, and any requirements…",
  },
  {
    kind: "feedback",
    label: "Feedback",
    placeholder: "Paste your draft (or a section) and I'll give you actionable feedback…",
  },
  {
    kind: "citation",
    label: "Citations",
    placeholder: "Paste your references or in-text notes to format and check…",
    hasStyle: true,
  },
  {
    kind: "research",
    label: "Research",
    placeholder: "What are you researching? I'll suggest angles, concepts, and sources to find…",
  },
];

export function StudioForm() {
  const router = useRouter();
  const [kind, setKind] = useState<AssistKind>("outline");
  const [input, setInput] = useState("");
  const [style, setStyle] = useState("APA");
  const [result, setResult] = useState<CoachActionResult | null>(null);
  const [loading, setLoading] = useState(false);

  const active = TABS.find((t) => t.kind === kind)!;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const fd = new FormData();
    fd.set("kind", kind);
    fd.set("input", input);
    if (active.hasStyle) fd.set("style", style);
    const res = await runCoach(fd);
    setResult(res);
    setLoading(false);
    if (res.ok) router.refresh(); // update the wallet badge
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button
            key={t.kind}
            onClick={() => {
              setKind(t.kind);
              setResult(null);
            }}
            style={{
              padding: "8px 16px",
              borderRadius: 999,
              border: "1px solid rgba(148,163,184,0.35)",
              background: kind === t.kind ? "var(--brand)" : "transparent",
              color: kind === t.kind ? "var(--brand-fg)" : "inherit",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            {t.label}
            <span style={{ opacity: 0.7, marginLeft: 6, fontWeight: 400 }}>
              {ASSIST_COST[t.kind]}c
            </span>
          </button>
        ))}
      </div>

      <form onSubmit={onSubmit}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={active.placeholder}
          rows={10}
          style={{
            width: "100%",
            padding: 14,
            borderRadius: 12,
            border: "1px solid rgba(148,163,184,0.4)",
            background: "transparent",
            color: "inherit",
            fontSize: 15,
            lineHeight: 1.5,
            resize: "vertical",
            fontFamily: "inherit",
          }}
        />

        {active.hasStyle && (
          <div style={{ marginTop: 10 }}>
            <label style={{ fontSize: 14, opacity: 0.8, marginRight: 8 }}>Style</label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid rgba(148,163,184,0.4)",
                background: "transparent",
                color: "inherit",
              }}
            >
              {["APA", "MLA", "Chicago", "Harvard"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}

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
          {loading ? "Coaching…" : `Run (${ASSIST_COST[kind]} credits)`}
        </button>
      </form>

      {result && !result.ok && (
        <p
          style={{
            marginTop: 16,
            padding: 14,
            borderRadius: 10,
            background: "rgba(239,68,68,0.12)",
            color: "#ef4444",
            fontSize: 14,
          }}
        >
          {result.error}
        </p>
      )}

      {result?.ok && result.output && (
        <div
          style={{
            marginTop: 16,
            padding: 18,
            borderRadius: 12,
            border: "1px solid rgba(148,163,184,0.3)",
            whiteSpace: "pre-wrap",
            lineHeight: 1.6,
            fontSize: 15,
          }}
        >
          {result.output}
        </div>
      )}
    </div>
  );
}
