-- Draftwise — initial schema. Run in Supabase SQL Editor.
create extension if not exists "pgcrypto";

-- Profile + honor-code acceptance (integrity gate).
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  honor_code_accepted_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_own" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Credit wallet. Balance is derived from the ledger, but cached here for reads.
create table if not exists public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_credits integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.wallets enable row level security;
create policy "wallets_own_read" on public.wallets for select using (auth.uid() = user_id);
-- Writes to wallets happen via service-role (top-ups from M-Pesa callback, spends
-- from server actions) — never directly by the client.

-- Ledger: every M-Pesa top-up and every spend.
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('topup', 'spend', 'refund', 'bonus')),
  credits integer not null,               -- +topup / -spend
  amount_kes numeric,                     -- for top-ups
  reference text,                         -- M-Pesa ref / internal ref
  note text,
  created_at timestamptz not null default now()
);
alter table public.transactions enable row level security;
create policy "transactions_own_read" on public.transactions for select using (auth.uid() = user_id);
create index if not exists transactions_user_idx on public.transactions (user_id, created_at desc);

-- Uploaded / drafted documents.
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled',
  storage_path text,                      -- Supabase storage key (private bucket)
  word_count integer,
  created_at timestamptz not null default now()
);
alter table public.documents enable row level security;
create policy "documents_own" on public.documents
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Originality / AI checks against a document.
create table if not exists public.checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  provider text not null default 'copyleaks',
  status text not null default 'queued' check (status in ('queued','processing','done','error')),
  ai_score numeric,                       -- 0..100 likely-AI
  plagiarism_score numeric,               -- 0..100 similarity
  report_url text,                        -- generated PDF/report link
  credits_spent integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.checks enable row level security;
create policy "checks_own" on public.checks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists checks_user_idx on public.checks (user_id, created_at desc);

-- Writing-coach interactions (outline / feedback / citations).
create table if not exists public.assist_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  document_id uuid references public.documents(id) on delete set null,
  kind text not null check (kind in ('outline','feedback','citation','research')),
  model text,                             -- e.g. claude-haiku-4-5
  input text,
  output text,
  tokens_in integer,
  tokens_out integer,
  credits_spent integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.assist_sessions enable row level security;
create policy "assist_own" on public.assist_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists assist_user_idx on public.assist_sessions (user_id, created_at desc);

-- Atomic wallet mutation. Applies a signed credit delta to the cached balance,
-- creating the wallet row on first use, and refuses to go negative. Called only
-- by server code via the service-role key (see lib/wallet.ts). Raising
-- 'insufficient_credits' lets the app translate it into a friendly error.
create or replace function public.apply_credit_delta(p_user_id uuid, p_delta integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  insert into public.wallets (user_id, balance_credits)
    values (p_user_id, 0)
    on conflict (user_id) do nothing;

  update public.wallets
    set balance_credits = balance_credits + p_delta,
        updated_at = now()
    where user_id = p_user_id
    returning balance_credits into new_balance;

  if new_balance < 0 then
    raise exception 'insufficient_credits';
  end if;

  return new_balance;
end;
$$;
revoke all on function public.apply_credit_delta(uuid, integer) from public, anon, authenticated;

-- Private bucket for uploaded documents (owner-only; no public read).
insert into storage.buckets (id, name, public) values ('documents','documents', false)
on conflict (id) do nothing;
create policy "documents_owner_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'documents' and auth.uid()::text = (storage.foldername(name))[1]);
