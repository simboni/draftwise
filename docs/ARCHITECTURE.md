# Draftwise — architecture

## Folder map (target)

```
src/
  app/
    (marketing)/            landing, pricing, about
    login/                  auth (Supabase)
    onboarding/             honor-code gate + profile
    dashboard/              wallet, recent docs, quick actions
    studio/                 Writing Studio (outline · feedback · citations)
      actions.ts            Claude calls (server actions), metered
    check/                  Originality & AI self-check
      actions.ts            Copyleaks submit + poll, report generation
    documents/              library (upload, history)
    wallet/                 top-up (M-Pesa), transactions
    api/
      kopokopo/callback/    M-Pesa STK/webhook -> credit wallet
  lib/
    supabase/               server + client + service-role
    claude.ts               Anthropic wrapper (model routing, token accounting)
    copyleaks.ts            auth + submit + status + export
    credits.ts              price table + spend/guard helpers
    kopokopo.ts             STK push + callback verify
  components/               AppShell, WalletBadge, Uploader, ReportView, etc.
supabase/schema.sql
```

## Core data flow

**Top-up:** user requests KES amount -> Kopo Kopo STK push -> M-Pesa callback
(`/api/kopokopo/callback`) verifies and, via service-role, inserts a `topup`
transaction and increments `wallets.balance_credits`.

**Self-check:** upload -> store in private `documents` bucket + `documents` row ->
`check/actions` guards credits, submits to Copyleaks, records a `checks` row
(`queued`), polls/receives webhook -> updates scores + `report_url` -> spends
credits (ledger + wallet). Client shows the report.

**Writing coach:** `studio/actions` guards credits, calls Claude (model routed
by task: Haiku default, Sonnet for depth), records `assist_sessions` with token
counts + credits spent, returns coaching output.

## Credit / pricing model

- One wallet of **credits**; KES top-ups convert at `DRAFTWISE_KES_PER_CREDIT`.
- Each action has a credit price in `lib/credits.ts` sized to COGS + margin:
  - detection self-check: priced from word count (Copyleaks ~1 credit/250 words cost).
  - coaching: priced per interaction (cheap on Haiku).
- **Spend is server-side only**, guarded before the provider call; refunded on
  provider error. Clients never write wallet/ledger rows.

## Integrity guardrails (non-negotiable)

- **Honor-code gate** at onboarding; recorded in `profiles`.
- Coach **system prompts** frame it as feedback/teaching; it declines to produce
  a finished, submittable assignment and instead returns guidance, structure,
  and improvement notes on the student's own text.
- Detection results include **accuracy disclaimers**; the "fix-it" flow teaches
  proper citation/paraphrasing (integrity-positive), never evasion.
- Uploaded documents are **private** (owner-only bucket) with a retention/delete
  policy; never used to train or shared.

## Security / ops

- Service-role key server-only; RLS on every table (own-rows).
- Copyleaks/Kopo Kopo callbacks verified (signatures / idempotency keys).
- Rate-limit coach + check endpoints; log token + credit usage for margin.
