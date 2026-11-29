-- =====================================================================
-- Betsel Stack - Free Student Edition (.edu email verification)
-- Run once in Supabase -> SQL Editor -> New query -> Run.
-- Safe to re-run (uses IF NOT EXISTS).
--
-- student_status         one row per verified student; access is valid
--                        until expires_at (one year after each confirmation)
-- student_verifications  one-time email links (only a SHA-256 hash of the
--                        token is stored)
--
-- Both tables are written ONLY by the server (service role). Students can
-- read their own status row but can never write it, so nobody can grant
-- themselves Student Edition from the browser.
-- =====================================================================

create table if not exists public.student_status (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  email            text not null check (email = lower(email)),
  verified_at      timestamptz not null default now(),
  expires_at       timestamptz not null,
  -- Set when the "confirm again" reminder goes out; cleared on each renewal.
  renewal_sent_at  timestamptz,
  created_at       timestamptz not null default now()
);

create index if not exists student_status_expires_idx
  on public.student_status (expires_at);

alter table public.student_status enable row level security;

drop policy if exists "students read own status" on public.student_status;
create policy "students read own status"
  on public.student_status for select
  using (auth.uid() = user_id);

create table if not exists public.student_verifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  email       text not null check (email = lower(email)),
  token_hash  text not null unique,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz
);

create index if not exists student_verifications_user_idx
  on public.student_verifications (user_id, created_at);

-- No policies: only the service role can read or write links.
alter table public.student_verifications enable row level security;
