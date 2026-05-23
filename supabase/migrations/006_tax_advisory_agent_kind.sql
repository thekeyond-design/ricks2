-- Add tax advisory as a third agent lane.
-- Keep in sync with web/supabase/migrations/014_tax_advisory_agent_kind.sql

do $$
begin
  if not exists (
    select 1
    from pg_enum e
    join pg_type t on t.oid = e.enumtypid
    where t.typname = 'agent_kind'
      and e.enumlabel = 'advisory'
  ) then
    alter type agent_kind add value 'advisory';
  end if;
end
$$;
