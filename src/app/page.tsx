import Link from "next/link";

export default function Landing() {
  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "72px 24px" }}>
      <p style={{ color: "var(--brand)", fontWeight: 600, letterSpacing: 0.2 }}>
        Draftwise
      </p>
      <h1 style={{ fontSize: 44, lineHeight: 1.1, letterSpacing: -1, margin: "12px 0 16px" }}>
        Write. Check. Submit with confidence.
      </h1>
      <p style={{ fontSize: 19, lineHeight: 1.5, opacity: 0.85, maxWidth: 620 }}>
        A Claude-powered writing coach paired with an originality &amp; AI
        self-check. Draftwise helps you improve <em>your own</em> work — research,
        outline, feedback, citations — and check it before you submit.
      </p>

      <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
        <Link
          href="/login"
          style={{
            background: "var(--brand)",
            color: "var(--brand-fg)",
            padding: "12px 22px",
            borderRadius: 10,
            fontWeight: 600,
          }}
        >
          Get started
        </Link>
        <Link
          href="#how"
          style={{
            padding: "12px 22px",
            borderRadius: 10,
            fontWeight: 600,
            border: "1px solid rgba(148,163,184,0.4)",
          }}
        >
          How it works
        </Link>
      </div>

      <p
        style={{
          marginTop: 20,
          fontSize: 13,
          opacity: 0.65,
          maxWidth: 620,
        }}
      >
        Draftwise is an <strong>integrity</strong> product, not a cheating tool.
        The coach teaches and gives feedback — it won&apos;t write a finished,
        submittable assignment — and the checks help you fix real issues, not
        evade detection.
      </p>

      <section id="how" style={{ marginTop: 64, display: "grid", gap: 20 }}>
        {[
          {
            t: "Writing Studio",
            d: "Generate outlines, get feedback on your draft, and format citations — coaching that improves your own thinking.",
          },
          {
            t: "Originality & AI self-check",
            d: "Upload a document and get plagiarism + AI-writing scores with a report, so you can fix issues before submitting.",
          },
          {
            t: "Wallet",
            d: "Top up with M-Pesa and pay per action. Simple credits, clear receipts, honest pricing.",
          },
        ].map((f) => (
          <div
            key={f.t}
            style={{
              padding: 20,
              borderRadius: 14,
              border: "1px solid rgba(148,163,184,0.25)",
            }}
          >
            <h3 style={{ margin: "0 0 6px", fontSize: 18 }}>{f.t}</h3>
            <p style={{ margin: 0, opacity: 0.8, lineHeight: 1.5 }}>{f.d}</p>
          </div>
        ))}
      </section>

      <footer style={{ marginTop: 72, fontSize: 13, opacity: 0.6 }}>
        Built by SMP Developers Ltd.
      </footer>
    </div>
  );
}
