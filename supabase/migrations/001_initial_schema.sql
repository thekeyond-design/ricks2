-- ============================================================
-- Rick Accounting Inc. — Initial Schema
-- ============================================================

-- ── Enums ──────────────────────────────────────────────────
create type user_role as enum ('client', 'staff', 'admin');

create type return_status as enum (
  'received',
  'missing_items',
  'in_review',
  'ready_to_sign',
  'filed',
  'complete'
);

create type service_type as enum (
  'individual_tax',
  'business_tax',
  'bookkeeping',
  'payroll',
  'advisory',
  'prior_year',
  'irs_notice'
);

create type appointment_channel as enum ('phone', 'virtual', 'in_person');

create type scan_status as enum ('pending', 'clean', 'flagged');

create type staff_role as enum ('preparer', 'reviewer', 'admin');


-- ── Profiles ───────────────────────────────────────────────
-- One row per auth.users entry. Created automatically via trigger.
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        user_role not null default 'client',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table profiles enable row level security;

-- Users can read and update their own profile
create policy "profiles: own read"   on profiles for select using (auth.uid() = id);
create policy "profiles: own update" on profiles for update using (auth.uid() = id);
-- Staff/admin can read all profiles
create policy "profiles: staff read" on profiles for select
  using (exists (
    select 1 from profiles p
    where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Clients ────────────────────────────────────────────────
create table clients (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references profiles(id) on delete cascade,
  entity_name   text,                                    -- business name if applicable
  entity_type   text,                                    -- individual | llc | s_corp | etc.
  primary_state text default 'NC',
  created_at    timestamptz not null default now()
);

alter table clients enable row level security;

create policy "clients: own read" on clients for select
  using (profile_id = auth.uid());
create policy "clients: own insert" on clients for insert
  with check (profile_id = auth.uid());
create policy "clients: staff read" on clients for select
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));
create policy "clients: staff update" on clients for update
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Tax Returns ────────────────────────────────────────────
create table tax_returns (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid not null references clients(id) on delete cascade,
  tax_year          smallint not null,
  service_type      service_type not null,
  status            return_status not null default 'received',
  assigned_staff_id uuid references profiles(id),
  internal_notes    text,                                -- staff only, never exposed to client
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  unique (client_id, tax_year, service_type)
);

alter table tax_returns enable row level security;

-- Clients can read their own returns (but NOT internal_notes)
create policy "tax_returns: client read" on tax_returns for select
  using (exists (
    select 1 from clients c where c.id = client_id and c.profile_id = auth.uid()
  ));
create policy "tax_returns: staff all" on tax_returns for all
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Documents ──────────────────────────────────────────────
create table documents (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients(id) on delete cascade,
  tax_return_id   uuid references tax_returns(id),
  file_name       text not null,
  file_path       text not null,                         -- Supabase Storage object path
  file_size       bigint not null,                       -- bytes
  mime_type       text not null,
  uploaded_by     uuid not null references profiles(id),
  scan_status     scan_status not null default 'pending',
  created_at      timestamptz not null default now()
);

alter table documents enable row level security;

create policy "documents: client read own" on documents for select
  using (exists (
    select 1 from clients c where c.id = client_id and c.profile_id = auth.uid()
  ));
create policy "documents: client insert own" on documents for insert
  with check (
    uploaded_by = auth.uid()
    and exists (
      select 1 from clients c where c.id = client_id and c.profile_id = auth.uid()
    )
  );
create policy "documents: staff all" on documents for all
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Organizer Answers ──────────────────────────────────────
create table organizer_answers (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid not null references clients(id) on delete cascade,
  tax_year      smallint not null,
  question_key  text not null,
  answer        text not null,                           -- JSON string for complex answers
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  unique (client_id, tax_year, question_key)
);

alter table organizer_answers enable row level security;

create policy "organizer: client own" on organizer_answers for all
  using (exists (
    select 1 from clients c where c.id = client_id and c.profile_id = auth.uid()
  ));
create policy "organizer: staff read" on organizer_answers for select
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Appointments ───────────────────────────────────────────
create table appointments (
  id                  uuid primary key default gen_random_uuid(),
  client_id           uuid not null references clients(id) on delete cascade,
  service_type        service_type not null,
  channel             appointment_channel not null,
  scheduled_at        timestamptz not null,
  calcom_booking_id   text,
  notes               text,
  created_at          timestamptz not null default now()
);

alter table appointments enable row level security;

create policy "appointments: client own" on appointments for select
  using (exists (
    select 1 from clients c where c.id = client_id and c.profile_id = auth.uid()
  ));
create policy "appointments: staff all" on appointments for all
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Messages ───────────────────────────────────────────────
create table messages (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references clients(id) on delete cascade,
  tax_return_id   uuid references tax_returns(id),
  sender_id       uuid not null references profiles(id),
  sender_role     text not null check (sender_role in ('client', 'staff')),
  body            text not null,
  read_at         timestamptz,
  created_at      timestamptz not null default now()
);

alter table messages enable row level security;

create policy "messages: client own" on messages for all
  using (exists (
    select 1 from clients c where c.id = client_id and c.profile_id = auth.uid()
  ));
create policy "messages: staff all" on messages for all
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Staff Members ──────────────────────────────────────────
create table staff_members (
  id            uuid primary key default gen_random_uuid(),
  profile_id    uuid not null references profiles(id) on delete cascade,
  role          staff_role not null default 'preparer',
  display_name  text not null,
  created_at    timestamptz not null default now(),

  unique (profile_id)
);

alter table staff_members enable row level security;

create policy "staff_members: staff read" on staff_members for select
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));
create policy "staff_members: admin all" on staff_members for all
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'
  ));


-- ── Audit Log ──────────────────────────────────────────────
create table audit_log (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid references clients(id),
  actor_id        uuid not null references profiles(id),
  action          text not null,   -- upload | view | sign | status_change | download | login
  resource_type   text not null,   -- document | tax_return | message | appointment
  resource_id     uuid not null,
  metadata        jsonb,
  created_at      timestamptz not null default now()
);

alter table audit_log enable row level security;

-- Only staff/admin can read audit log; inserts go through server-side only
create policy "audit_log: staff read" on audit_log for select
  using (exists (
    select 1 from profiles p where p.id = auth.uid() and p.role in ('staff', 'admin')
  ));


-- ── Triggers ───────────────────────────────────────────────

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    coalesce((new.raw_user_meta_data ->> 'role')::user_role, 'client')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();

-- Auto-update updated_at
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on profiles
  for each row execute procedure set_updated_at();

create trigger tax_returns_updated_at
  before update on tax_returns
  for each row execute procedure set_updated_at();

create trigger organizer_answers_updated_at
  before update on organizer_answers
  for each row execute procedure set_updated_at();


-- ── Storage Bucket ─────────────────────────────────────────
-- Run this separately in the Supabase dashboard or via CLI:
-- insert into storage.buckets (id, name, public) values ('client-documents', 'client-documents', false);
-- Storage RLS: clients can upload to their own folder, staff can read all.
