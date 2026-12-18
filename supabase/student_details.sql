-- =====================================================================
-- Betsel Stack - Student Edition: after-graduation contact details
-- Run once in Supabase -> SQL Editor -> New query -> Run.
-- Safe to re-run (uses IF NOT EXISTS). Run student_access.sql first.
--
-- student_details          one row per student: a personal (non-school)
--                          email that keeps working after graduation, the
--                          expected graduation month, and the school domain
--                          (msu.edu, clemson.edu, ...) for reporting.
-- student_contact_links    one-time links that confirm the personal email
--                          (only a SHA-256 hash of the token is stored).
--
-- Both tables are written ONLY by the server (service role). Students can
-- read their own details row but never write it from the browser.
-- =====================================================================

create table if not exists public.student_details (
  user_id                     uuid primary key references auth.users(id) on delete cascade,
  personal_email              text check (personal_email is null or personal_email = lower(personal_email)),
  personal_email_verified_at  timestamptz,
  grad_month                  date,          -- always the 1st of the expected graduation month
  school_domain               text,          -- e.g. msu.edu (from the school email)
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create index if not exists student_details_grad_idx
  on public.student_details (grad_month);
create index if not exists student_details_school_idx
  on public.student_details (school_domain);

alter table public.student_details enable row level security;

drop policy if exists "students read own details" on public.student_details;
create policy "students read own details"
  on public.student_details for select
  using (auth.uid() = user_id);

create table if not exists public.student_contact_links (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  email       text not null check (email = lower(email)),
  token_hash  text not null unique,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz
);

create index if not exists student_contact_links_user_idx
  on public.student_contact_links (user_id, created_at);

-- No policies: only the service role can read or write links.
alter table public.student_contact_links enable row level security;

-- Handy report: Student Edition signups by school and graduation year.
--   select school_domain, extract(year from grad_month) as grad_year, count(*)
--   from public.student_details group by 1, 2 order by 3 desc;
