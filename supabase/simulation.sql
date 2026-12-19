-- =====================================================================
-- Betsel Stack - Student Simulation Mode: runs, attempts and grades
-- Run once in Supabase -> SQL Editor -> New query -> Run.
-- Safe to re-run (uses IF NOT EXISTS).
--
-- simulation_runs      one row per scenario attempt (a student can retry a
--                      scenario; each retry is a new row with new numbers)
-- simulation_attempts  one row per answer the student submits, right or
--                      wrong, with the points it earned
--
-- Correct answers are NEVER stored here. The server works them out again
-- from the run's seed each time it grades, so a student reading their own
-- rows can't find the answers.
--
-- Both tables are written ONLY by the server (service role). Students can
-- read their own rows (history, grades) but never write them, so nobody
-- can give themselves a grade from the browser.
-- =====================================================================

create table if not exists public.simulation_runs (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  scenario      text not null,                 -- e.g. 'salsa-launch'
  attempt       int  not null default 1,       -- 1st, 2nd, 3rd try at this scenario
  seed          text not null,                 -- makes this run's numbers
  params        jsonb not null,                -- the numbers the student sees
  status        text not null default 'in_progress'
                check (status in ('in_progress', 'completed', 'abandoned')),
  current_step  int  not null default 1,
  score         int  not null default 0,
  max_score     int  not null default 0,
  started_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  completed_at  timestamptz
);

create index if not exists simulation_runs_user_idx
  on public.simulation_runs (user_id, started_at desc);
create unique index if not exists simulation_runs_attempt_idx
  on public.simulation_runs (user_id, scenario, attempt);

alter table public.simulation_runs enable row level security;

drop policy if exists "students read own runs" on public.simulation_runs;
create policy "students read own runs"
  on public.simulation_runs for select
  using (auth.uid() = user_id);

create table if not exists public.simulation_attempts (
  id          uuid primary key default gen_random_uuid(),
  run_id      uuid not null references public.simulation_runs(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  step        int  not null,
  try_no      int  not null,                   -- 1, 2, 3 on that step
  answer      jsonb not null,                  -- exactly what the student entered
  correct     boolean not null,
  points      int  not null default 0,
  revealed    boolean not null default false,  -- true when the answer was shown after the last miss
  keyword_hit boolean,                         -- written answers: did it use the expected ideas
  feedback    text,                            -- what the student was told
  created_at  timestamptz not null default now()
);

create index if not exists simulation_attempts_run_idx
  on public.simulation_attempts (run_id, step, try_no);

alter table public.simulation_attempts enable row level security;

drop policy if exists "students read own attempts" on public.simulation_attempts;
create policy "students read own attempts"
  on public.simulation_attempts for select
  using (auth.uid() = user_id);

-- Handy reports:
--   Scores by scenario:
--     select scenario, count(*) runs, round(avg(score * 100.0 / nullif(max_score, 0)), 1) avg_pct
--     from public.simulation_runs where status = 'completed' group by 1;
--   Hardest steps (most misses):
--     select r.scenario, a.step, count(*) filter (where not a.correct) misses
--     from public.simulation_attempts a join public.simulation_runs r on r.id = a.run_id
--     group by 1, 2 order by 3 desc;

-- ── Added Dec 18 2026: save the student's builder setup with each run ──
-- So leaving and coming back restores the case, pallet, trailer and payload
-- they had in the builder for that scenario.
alter table public.simulation_runs add column if not exists builder_state jsonb;
alter table public.simulation_runs add column if not exists builder_saved_at timestamptz;

-- ── Added Dec 18 2026: each run's answer key, frozen when the run starts ──
-- So a later change to a formula never shifts the numbers of a run in
-- progress. No policies: only the server can read it, never students.
create table if not exists public.simulation_keys (
  run_id      uuid primary key references public.simulation_runs(id) on delete cascade,
  solution    jsonb not null,
  created_at  timestamptz not null default now()
);
alter table public.simulation_keys enable row level security;
