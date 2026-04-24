-- ============================================================
-- Agent Runs Foundation (admin workflow)
-- ============================================================

create type agent_run_status as enum (
  'draft',
  'queued',
  'running',
  'completed',
  'failed',
  'approved',
  'rejected'
);

create table agent_runs (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients(id) on delete cascade,
  tax_return_id   uuid references tax_returns(id) on delete set null,
  requested_by    uuid not null references profiles(id) on delete restrict,
  status          agent_run_status not null default 'draft',
  input_payload   jsonb not null default '{}'::jsonb,
  output_payload  jsonb,
  error_message   text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index agent_runs_client_id_idx on agent_runs(client_id);
create index agent_runs_status_idx on agent_runs(status);
create index agent_runs_created_at_idx on agent_runs(created_at desc);

alter table agent_runs enable row level security;

-- Staff/admin can fully operate agent runs
create policy "agent_runs: staff all" on agent_runs for all
  using (
    exists (
      select 1
      from profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  )
  with check (
    exists (
      select 1
      from profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );

-- Clients can read only approved runs for their own records
create policy "agent_runs: client read approved own" on agent_runs for select
  using (
    status = 'approved'
    and exists (
      select 1
      from clients c
      where c.id = client_id and c.profile_id = auth.uid()
    )
  );

create trigger agent_runs_updated_at
  before update on agent_runs
  for each row execute procedure set_updated_at();

