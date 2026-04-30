-- Lead magnet capture records for marketing automation.

create table public.lead_magnet_captures (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  full_name   text null,
  magnet_key  text not null,
  source      text not null default 'homepage',
  consent     boolean not null default true,
  ip_address  text null,
  user_agent  text null,
  created_at  timestamptz not null default now()
);

create index lead_magnet_captures_created_idx on public.lead_magnet_captures (created_at desc);
create index lead_magnet_captures_magnet_idx on public.lead_magnet_captures (magnet_key, created_at desc);
create index lead_magnet_captures_email_idx on public.lead_magnet_captures (email);

alter table public.lead_magnet_captures enable row level security;

-- Staff/admin can review captured leads.
create policy "lead_magnet_captures: staff select" on public.lead_magnet_captures
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );
