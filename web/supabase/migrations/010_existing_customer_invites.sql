-- Invites for existing paying clients to create a portal account without going through quote checkout.
-- Staff creates rows via service role; tokens are shown once in email (hash stored only).

create table if not exists public.existing_customer_invites (
  id uuid primary key default gen_random_uuid(),
  email_normalized text not null,
  token_hash text not null unique,
  invited_by uuid references auth.users (id) on delete set null,
  note text,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists existing_customer_invites_email_idx
  on public.existing_customer_invites (email_normalized);

alter table public.existing_customer_invites enable row level security;

-- No direct client access; staff flows use service role.
create policy "existing_customer_invites_no_select"
  on public.existing_customer_invites for select
  using (false);

create policy "existing_customer_invites_no_insert"
  on public.existing_customer_invites for insert
  with check (false);

create policy "existing_customer_invites_no_update"
  on public.existing_customer_invites for update
  using (false);

create policy "existing_customer_invites_no_delete"
  on public.existing_customer_invites for delete
  using (false);

comment on table public.existing_customer_invites is
  'One-time signup tokens for established clients; issued by staff, consumed on portal signup.';
