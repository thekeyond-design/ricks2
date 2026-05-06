-- 004: Input gates — add paused/blocked statuses, validation_result, and client_flags table

-- Extend the agent_run_status enum with two new gating states.
-- 'paused'  = skewed input detected, waiting for staff review before proceeding.
-- 'blocked' = fraud signals detected, hard stop — no further processing ever allowed.
alter type agent_run_status add value if not exists 'paused';
alter type agent_run_status add value if not exists 'blocked';

-- Store the full validation result JSON on the run for audit trail and UI display.
alter table agent_runs
  add column if not exists validation_result jsonb default null;

-- Permanent client-level fraud flag table.
-- One row per fraud detection event. Rows are never deleted.
create table if not exists client_flags (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references clients(id) on delete cascade,
  agent_run_id uuid not null references agent_runs(id) on delete cascade,
  flag_type    text not null,       -- 'fraud_detected', 'manual_escalation', etc.
  severity     text not null default 'critical', -- 'medium' | 'high' | 'critical'
  signals      jsonb not null default '[]',
  reasons      jsonb not null default '[]',
  alerted_at   timestamptz not null default now(),
  resolved_at  timestamptz default null,
  resolved_by  uuid references auth.users(id) on delete set null,
  notes        text default null,
  created_at   timestamptz not null default now()
);

alter table client_flags enable row level security;

-- Staff and admin can view all flags
create policy "staff_admin_select_client_flags"
  on client_flags for select
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and p.role in ('staff', 'admin')
    )
  );

-- Staff and admin can insert flags (also covered by service role for the worker)
create policy "staff_admin_insert_client_flags"
  on client_flags for insert
  with check (
    exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and p.role in ('staff', 'admin')
    )
  );

-- Only admin can mark flags resolved
create policy "admin_update_client_flags"
  on client_flags for update
  using (
    exists (
      select 1 from profiles p
      where p.id = auth.uid()
        and p.role = 'admin'
    )
  );

-- Clients can never see flags
-- (no client-role select policy intentional)

create index if not exists client_flags_client_id_idx on client_flags(client_id);
create index if not exists client_flags_agent_run_id_idx on client_flags(agent_run_id);
create index if not exists client_flags_flag_type_idx on client_flags(flag_type);
create index if not exists client_flags_resolved_at_idx on client_flags(resolved_at) where resolved_at is null;
