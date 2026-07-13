# Draftwise

**Write. Check. Submit with confidence.**

Draftwise is an academic **writing + integrity** platform for students. It pairs a
Claude-powered **writing coach** (research, outline, draft feedback, citations)
with an **originality & AI self-check** (Copyleaks) — so students improve *their
own* work and submit it with confidence.

> Draftwise is an *integrity* product, not a cheating tool. The assistant coaches,
> gives feedback, and teaches proper citation/paraphrasing — it does **not**
> produce finished, submittable assignments, and the checks exist to help
> students fix real issues, not to evade detection. This posture keeps us inside
> our AI provider's usage policy and makes the business durable.

---

## Why we win (vs. a bare "report generator")

| | Competitor (report vending) | Draftwise |
| --- | --- | --- |
| **Smarter** | Report only | Writing coach: research · outline · feedback · citations |
| **Bigger** | One transaction | Accounts · wallet · history · referrals → retention |
| **Better** | Turnitin ToS = fragile/revocable | Licensed APIs = durable · mobile-first · honest |

## Stack

- **Next.js 16** (App Router) · **React 19** · **TypeScript** · **Tailwind**
- **Supabase** — auth, Postgres, storage (documents)
- **Vercel** — hosting
- **Anthropic Claude** — writing coach (Haiku 4.5 default, Sonnet 5 for depth)
- **Copyleaks** — originality + AI-writing detection (bundled, resale-friendly)
- **Kopo Kopo (M-Pesa)** — wallet top-ups & billing

## Product surface (MVP)

1. **Originality & AI self-check** — upload a document → queue → report PDF.
2. **Writing Studio** — outline generator · paste-your-draft feedback · citation
   formatter.
3. **Wallet** — M-Pesa top-up (Kopo Kopo), credit metering, receipts, history.
4. **Accounts** — auth, saved documents, honor-code gate.

## Unit economics (target)

- COGS: Claude ~$0.002–0.08 / interaction (mostly Haiku) + detection
  ~$0.09–0.50 / document.
- Charge ~KES 200–400 / session → **~85–93% gross margin**.
- Break-even at a few dozen paid sessions / month.

## Roadmap

- **Phase 1 (Wk 1–3):** self-check + Writing Studio v1 + M-Pesa wallet + accounts.
- **Phase 2 (Wk 4–8):** integrity coach (teach citation), deeper studio, PWA,
  referrals, trust (samples/testimonials).
- **Phase 3 (Mo 3+):** campus ambassadors, honest SEO, B2B (schools).

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in keys
# run supabase/schema.sql in the Supabase SQL editor
npm run dev
```

See `docs/ARCHITECTURE.md` for the folder map, data flow, and provider
integration points.

---
Built by **SMP Developers Ltd**.
