-- Capture post-payment onboarding decisions for bookkeeping flow.
-- Keep in sync with web/supabase/migrations/018_client_onboarding_profile.sql

alter table clients
  add column if not exists needs_bookkeeping boolean,
  add column if not exists uses_quickbooks boolean,
  add column if not exists onboarding_completed_at timestamptz;
