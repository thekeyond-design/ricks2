-- Phase 2: scheduled transactional / nurture email queue + pre-call capture + quote recovery email

alter table public.onboarding_quotes
  add column if not exists recovery_email text null;

alter table public.onboarding_quotes
  add column if not exists portal_signup_at timestamptz null;

create index if not exists onboarding_quotes_recovery_email_idx
  on public.onboarding_quotes (recovery_email)
  where recovery_email is not null;

create table public.scheduled_emails (
  id                 uuid primary key default gen_random_uuid(),
  template_key       text not null,
  to_email           text not null,
  idempotency_key    text not null unique,
  run_at             timestamptz not null,
  status             text not null default 'pending'
                     check (status in ('pending', 'sent', 'failed', 'cancelled')),
  payload            jsonb not null default '{}'::jsonb,
  last_error         text null,
  sent_at            timestamptz null,
  created_at         timestamptz not null default now()
);

create index scheduled_emails_due_idx
  on public.scheduled_emails (status, run_at asc);

create index scheduled_emails_template_idx
  on public.scheduled_emails (template_key, created_at desc);

alter table public.scheduled_emails enable row level security;

create table public.precall_submissions (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  full_name   text null,
  goals       text not null,
  source      text not null default 'consultation_prep',
  created_at  timestamptz not null default now()
);

create index precall_submissions_created_idx on public.precall_submissions (created_at desc);

alter table public.precall_submissions enable row level security;

create policy "precall_submissions: staff select" on public.precall_submissions
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );
