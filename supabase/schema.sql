-- OPTIONAL. Only needed if you want Little Ledger counts and reminder sign-ups
-- kept in a Supabase database instead of only in Vercel's function logs.
-- Not applied anywhere. Idempotent: safe to run more than once.
-- api/track.js writes with the service-role key from the server only, so RLS
-- is on with no policies: the public (anon) key can neither read nor write.

create table if not exists public.ll_events (
  id bigserial primary key,
  kind text not null check (kind in ('visit', 'checker_start', 'plan_saved', 'reminder_signup')),
  page text not null default 'little-ledger',
  path text,
  ref text,
  bot boolean not null default false,
  mobile boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ll_events_kind_created on public.ll_events (kind, created_at);
alter table public.ll_events enable row level security;

create table if not exists public.ll_reminders (
  id bigserial primary key,
  email text not null,
  bdate date,
  state text,
  created_at timestamptz not null default now()
);
alter table public.ll_reminders enable row level security;

revoke all on public.ll_events, public.ll_reminders from anon, authenticated;

-- Daily counts, people only:
-- select date_trunc('day', created_at) as day, kind, count(*)
-- from public.ll_events where not bot group by 1, 2 order by 1 desc, 2;

-- Dec 2026 (applied to the WealthRx project): ll_leads (public insert-only sign-ups),
-- ll_codes (2,000 Setup codes, agents only), ll_orders, and ll_take_codes(order, email, n).
-- Agents read and write with the service role through the Supabase connector.
