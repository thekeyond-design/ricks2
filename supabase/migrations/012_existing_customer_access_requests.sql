-- Existing clients request portal access; staff approve/deny, then send invite token.

create type existing_customer_access_request_status as enum (
  'pending',
  'approved',
  'denied',
  'invited'
);

create table if not exists public.existing_customer_access_requests (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null,
  full_name text,
  client_note text,
  status existing_customer_access_request_status not null default 'pending',
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  denial_reason text,
  invite_id uuid references public.existing_customer_invites (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists existing_customer_access_requests_status_idx
  on public.existing_customer_access_requests (status);

create index if not exists existing_customer_access_requests_email_idx
  on public.existing_customer_access_requests (email_normalized);

create unique index if not exists existing_customer_access_requests_one_pending_per_email_idx
  on public.existing_customer_access_requests (email_normalized)
  where status = 'pending';

alter table public.existing_customer_access_requests enable row level security;

create policy "existing_customer_access_requests_no_select"
  on public.existing_customer_access_requests for select using (false);

create policy "existing_customer_access_requests_no_insert"
  on public.existing_customer_access_requests for insert with check (false);

create policy "existing_customer_access_requests_no_update"
  on public.existing_customer_access_requests for update using (false);

create policy "existing_customer_access_requests_no_delete"
  on public.existing_customer_access_requests for delete using (false);

comment on table public.existing_customer_access_requests is
  'Self-serve portal access requests from existing clients; reviewed by staff before invite token is sent.';
