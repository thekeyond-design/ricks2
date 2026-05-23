-- Add client-level bookkeeping operating mode.
-- quickbooks_partner: assist existing QuickBooks workflow
-- full_agent: end-to-end bookkeeping agent mode
-- Keep in sync with web/supabase/migrations/015_client_bookkeeping_mode.sql

alter table clients
  add column if not exists bookkeeping_mode text not null default 'full_agent';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'clients_bookkeeping_mode_check'
  ) then
    alter table clients
      add constraint clients_bookkeeping_mode_check
      check (bookkeeping_mode in ('quickbooks_partner', 'full_agent'));
  end if;
end
$$;
