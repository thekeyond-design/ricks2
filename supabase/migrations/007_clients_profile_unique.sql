-- Enforce one client folder per signed-in profile.
-- Also de-duplicate existing rows by merging references onto the oldest client row.

do $$
declare
  ref record;
begin
  create temporary table tmp_client_merge_map on commit drop as
  with ranked as (
    select
      c.id,
      c.profile_id,
      c.created_at,
      first_value(c.id) over (partition by c.profile_id order by c.created_at asc, c.id asc) as keep_id,
      row_number() over (partition by c.profile_id order by c.created_at asc, c.id asc) as rn
    from public.clients c
  )
  select id as duplicate_id, keep_id
  from ranked
  where rn > 1;

  if exists (select 1 from tmp_client_merge_map) then
    for ref in
      select * from (
        values
          ('tax_returns', 'client_id'),
          ('documents', 'client_id'),
          ('organizer_answers', 'client_id'),
          ('appointments', 'client_id'),
          ('messages', 'client_id'),
          ('audit_log', 'client_id'),
          ('agent_runs', 'client_id'),
          ('import_batches', 'client_id'),
          ('export_artifacts', 'client_id'),
          ('client_flags', 'client_id'),
          ('consents', 'client_id'),
          ('intake_snapshots', 'client_id')
      ) as t(table_name, column_name)
    loop
      if exists (
        select 1
        from information_schema.columns
        where table_schema = 'public'
          and table_name = ref.table_name
          and column_name = ref.column_name
      ) then
        execute format(
          'update public.%I as target
           set %I = map.keep_id
           from tmp_client_merge_map map
           where target.%I = map.duplicate_id',
          ref.table_name,
          ref.column_name,
          ref.column_name
        );
      end if;
    end loop;

    delete from public.clients c
    using tmp_client_merge_map map
    where c.id = map.duplicate_id;
  end if;
end
$$;

create unique index if not exists clients_profile_id_unique_idx
  on public.clients(profile_id);
