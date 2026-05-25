-- Add onboarding tax-location context for state-specific filing workflows.
-- Keep in sync with web/supabase/migrations/019_client_tax_location_profile.sql

alter table clients
  add column if not exists filing_states text[] not null default '{}',
  add column if not exists multi_state_filer boolean,
  add column if not exists moved_this_year boolean;
