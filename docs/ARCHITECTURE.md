# Draftwise — architecture

## Folder map (target)

```
src/
  proxy.ts                  session refresh + auth gate (Next 16 "proxy")
  app/
    page.tsx                marketing landing
    login/                  auth (Supabase magic link)
    auth/callback/          exchange code -> session cookie
    onboarding/             honor-code gate + profile (+ welcome bonus)
    (app)/                  authed area (wrapped in AppShell)
      layout.tsx            AppShell: nav, wallet badge, onboarding gate
      dashboard/            wallet, recent docs/checks/coaching
      studio/               Writing Studio (outline · feedback · citations · research)
        actions.ts          Claude calls (server actions), metered + refunded
      check/                Originality & AI self-check
        actions.ts          upload + Copyleaks submit, metered + refunded
      documents/            library (list, delete)
      wallet/               top-up (M-Pesa), transactions
        actions.ts          STK push
    api/
      kopokopo/callback/    M-Pesa result -> credit wallet (idempotent)
      copyleaks/webhook/[status]/[scanId]/  scan complete -> scores
  lib/
    supabase/               server + client + service-role
    auth.ts                 requireUser / requireOnboardedUser
    claude.ts               Anthropic wrapper (model routing, token accounting)
    copyleaks.ts            login + submit + export scores
    credits.ts              price table + KES conversion
    wallet.ts               spend/guard/credit/refund (service-role, ledgered)
    kopokopo.ts             STK push + callback parse
  components/               AppShell, SignOutButton
supabase/schema.sql         tables + RLS + apply_credit_delta() RPC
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
