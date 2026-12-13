-- Betsel Stack — Qualification Plans v3: "Results review" status.
-- Approved -> Results review -> Completed. The packaging engineer submits the results
-- report; the results approvers sign it the same way the plan was approved.
-- Results report, results approvers and their signatures are stored in the existing
-- `results` jsonb column, so only the status check changes.
-- Paste this whole script into Supabase → SQL Editor and click Run. Safe to re-run.

alter table public.qualification_plans
  drop constraint if exists qualification_plans_status_check;
alter table public.qualification_plans
  add constraint qualification_plans_status_check
  check (status in ('draft','in_review','approved','results_review','completed','obsolete'));
