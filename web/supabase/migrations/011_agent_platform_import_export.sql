-- ============================================================
-- Dual-agent platform: bookkeeping vs tax, import lineage, exports, audit trail
-- ============================================================

create type agent_kind as enum ('tax', 'bookkeeping');

alter table agent_runs
  add column if not exists agent_kind agent_kind not null default 'tax';

create index if not exists agent_runs_agent_kind_idx on agent_runs(agent_kind);

-- Batches of raw drag-and-drop / pasted imports (CSV text or future storage paths)
create table import_batches (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients(id) on delete cascade,
  agent_run_id    uuid references agent_runs(id) on delete set null,
  agent_kind      agent_kind not null,
  tax_return_id   uuid references tax_returns(id) on delete set null,
  label           text,
  source_filename text,
  content_hash    text not null,
  raw_csv         text,
  metadata        jsonb not null default '{}'::jsonb,
  created_by      uuid references profiles(id) on delete set null,
  created_at      timestamptz not null default now()
);

create index import_batches_client_id_idx on import_batches(client_id);
create index import_batches_agent_run_id_idx on import_batches(agent_run_id);

create table normalized_transactions (
  id               uuid primary key default gen_random_uuid(),
  import_batch_id  uuid not null references import_batches(id) on delete cascade,
  row_index        int not null,
  posted_on        date,
  description      text,
  amount           numeric(14, 2),
  raw              jsonb not null default '{}'::jsonb,
  created_at       timestamptz not null default now(),
  unique (import_batch_id, row_index)
);

create index normalized_transactions_batch_idx on normalized_transactions(import_batch_id);

create table classification_results (
  id                        uuid primary key default gen_random_uuid(),
  normalized_transaction_id uuid not null references normalized_transactions(id) on delete cascade,
  agent_kind                agent_kind not null,
  suggested_category        text not null,
  confidence                numeric(4, 3) not null,
  rationale                 text,
  risk_level                text not null default 'low',
  evidence_status           text not null default 'supported',
  reviewer_status           text not null default 'pending',
  created_at                timestamptz not null default now()
);

create index classification_results_tx_idx on classification_results(normalized_transaction_id);

-- Export artifacts (CSV / Markdown bundles stored as text for MVP — move to Storage later)
create table export_artifacts (
  id           uuid primary key default gen_random_uuid(),
  client_id    uuid not null references clients(id) on delete cascade,
  agent_run_id uuid not null references agent_runs(id) on delete cascade,
  agent_kind   agent_kind not null,
  format       text not null,
  file_name    text not null,
  content      text not null,
  content_hash text not null,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index export_artifacts_run_idx on export_artifacts(agent_run_id);

-- Immutable agent-level audit events (separate from generic audit_log)
create table agent_audit_events (
  id           uuid primary key default gen_random_uuid(),
  agent_run_id uuid not null references agent_runs(id) on delete cascade,
  event_type   text not null,
  details      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index agent_audit_events_run_idx on agent_audit_events(agent_run_id);

alter table import_batches enable row level security;
alter table normalized_transactions enable row level security;
alter table classification_results enable row level security;
alter table export_artifacts enable row level security;
alter table agent_audit_events enable row level security;

create policy "import_batches: staff all" on import_batches for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));

create policy "normalized_transactions: staff all" on normalized_transactions for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));

create policy "classification_results: staff all" on classification_results for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));

create policy "export_artifacts: staff all" on export_artifacts for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));

create policy "agent_audit_events: staff all" on agent_audit_events for all
  using (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')))
  with check (exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')));
