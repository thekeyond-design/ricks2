-- Security layer: consents, incidents, document hashing/sensitivity, audit hash chain

-- ── Consents (portal upload / AI disclosure) ─────────────────────────────
create table if not exists consents (
  id               uuid primary key default gen_random_uuid(),
  client_id        uuid not null references clients(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  consent_version  text not null default 'v1',
  consent_text     text not null,
  ip_address       text,
  user_agent       text,
  accepted_at      timestamptz not null default now()
);

create index if not exists consents_client_id_idx on consents(client_id);
create index if not exists consents_user_id_idx on consents(user_id);

alter table consents enable row level security;

create policy "consents: client insert own"
  on consents for insert
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from clients c
      where c.id = client_id and c.profile_id = auth.uid()
    )
  );

create policy "consents: client read own or staff"
  on consents for select
  using (
    user_id = auth.uid()
    or exists (
      select 1 from profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );

-- ── Security incidents (admin-only operational log) ───────────────────────
create table if not exists security_incidents (
  id                   uuid primary key default gen_random_uuid(),
  severity             text not null,
  category             text not null,
  description          text not null,
  status               text not null default 'open',
  affected_client_ids  uuid[],
  detected_at          timestamptz not null default now(),
  resolved_at          timestamptz,
  owner_id             uuid references auth.users(id) on delete set null,
  response_notes       text
);

create index if not exists security_incidents_status_idx on security_incidents(status);
create index if not exists security_incidents_detected_at_idx on security_incidents(detected_at);

alter table security_incidents enable row level security;

create policy "security_incidents: admin only"
  on security_incidents for all
  using (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  )
  with check (
    exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- ── Documents: deduplication hash + data classification ─────────────────
alter table documents
  add column if not exists file_hash text,
  add column if not exists sensitivity_level text not null default 'confidential';

comment on column documents.sensitivity_level is 'PUBLIC | INTERNAL | CONFIDENTIAL | TAX_RESTRICTED | TAX_IDENTITY';

create index if not exists documents_client_file_hash_idx on documents(client_id, file_hash)
  where file_hash is not null;

-- ── Agent audit events: tamper-evident hash chain ──────────────────────────
alter table agent_audit_events
  add column if not exists event_hash text,
  add column if not exists previous_event_hash text;

create index if not exists agent_audit_events_run_created_idx on agent_audit_events(agent_run_id, created_at);
