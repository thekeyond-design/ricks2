-- Persisted discovery / intake summaries (marketing + portal). Orphan rows use link_token for one-time claim after signup.

create table public.intake_snapshots (
  id              uuid primary key default gen_random_uuid(),
  profile_id      uuid references public.profiles(id) on delete set null,
  client_id       uuid references public.clients(id) on delete set null,
  situation_keys  text[] not null,
  staff_summary   text not null,
  source          text not null default 'discovery_web',
  link_token      uuid not null default gen_random_uuid(),
  created_at      timestamptz not null default now()
);

create index intake_snapshots_client_id_created_idx on public.intake_snapshots (client_id, created_at desc);
create index intake_snapshots_profile_id_created_idx on public.intake_snapshots (profile_id, created_at desc);

alter table public.intake_snapshots enable row level security;

-- Staff/admin see all
create policy "intake_snapshots: staff select" on public.intake_snapshots
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );

-- Clients see rows tied to them
create policy "intake_snapshots: client select own" on public.intake_snapshots
  for select using (
    profile_id = auth.uid()
    or exists (
      select 1 from public.clients c
      where c.id = intake_snapshots.client_id and c.profile_id = auth.uid()
    )
  );

-- Logged-in client inserts (e.g. from portal re-save)
create policy "intake_snapshots: client insert" on public.intake_snapshots
  for insert with check (
    profile_id = auth.uid()
    and (
      client_id is null
      or exists (select 1 from public.clients c where c.id = client_id and c.profile_id = auth.uid())
    )
  );

-- One-time claim of marketing-created rows (profile_id null) — implemented via RPC below

create or replace function public.claim_intake_snapshot(p_id uuid, p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  update public.intake_snapshots s
  set
    profile_id = auth.uid(),
    client_id = coalesce(
      s.client_id,
      (select c.id from public.clients c where c.profile_id = auth.uid() order by c.created_at asc limit 1)
    )
  where s.id = p_id
    and s.link_token = p_token
    and s.profile_id is null;

  get diagnostics n = row_count;
  return n > 0;
end;
$$;

revoke all on function public.claim_intake_snapshot(uuid, uuid) from public;
grant execute on function public.claim_intake_snapshot(uuid, uuid) to authenticated;
