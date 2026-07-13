"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { startTopup, type TopupResult } from "./actions";
import { kesToCredits } from "@/lib/credits";

const PRESETS = [100, 200, 500, 1000];

export function TopupForm() {
  const router = useRouter();
  const [amount, setAmount] = useState(200);
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<TopupResult | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const fd = new FormData();
    fd.set("amount_kes", String(amount));
    fd.set("phone", phone);
    const res = await startTopup(fd);
    setResult(res);
    setLoading(false);
    if (res.ok) router.refresh();
  }

  return (
    <form onSubmit={onSubmit}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => setAmount(p)}
            style={{
              padding: "8px 16px",
              borderRadius: 999,
              border: "1px solid rgba(148,163,184,0.35)",
              background: amount === p ? "var(--brand)" : "transparent",
              color: amount === p ? "var(--brand-fg)" : "inherit",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            KES {p}
          </button>
        ))}
      </div>

      <label style={{ fontSize: 14, opacity: 0.8, display: "block", marginBottom: 6 }}>
        Amount (KES)
      </label>
      <input
        type="number"
        min={10}
        value={amount}
        onChange={(e) => setAmount(Number(e.target.value))}
        style={inputStyle}
      />

      <label style={{ fontSize: 14, opacity: 0.8, display: "block", margin: "12px 0 6px" }}>
        M-Pesa number
      </label>
      <input
        type="tel"
        placeholder="0712 345 678"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        style={inputStyle}
      />

      <p style={{ fontSize: 13, opacity: 0.65, marginTop: 10 }}>
        You&apos;ll get <strong>{kesToCredits(amount || 0)} credits</strong>.
      </p>

      <button
        type="submit"
        disabled={loading}
        style={{
          marginTop: 8,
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
        {loading ? "Sending STK push…" : "Top up with M-Pesa"}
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
