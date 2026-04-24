-- Quote + payment gate before full signup onboarding.

create table public.onboarding_quotes (
  id                         uuid primary key default gen_random_uuid(),
  quote_token                uuid not null unique default gen_random_uuid(),
  situation_keys             text[] not null,
  staff_summary              text not null,
  entry_path                 text not null check (entry_path in ('deposit', 'consultation')),
  amount_cents               integer not null check (amount_cents > 0),
  currency                   text not null default 'usd',
  status                     text not null default 'checkout_started' check (status in ('checkout_started', 'paid', 'cancelled')),
  agreement_accepted_at      timestamptz not null default now(),
  stripe_checkout_session_id text null,
  stripe_payment_intent_id   text null,
  paid_at                    timestamptz null,
  created_at                 timestamptz not null default now()
);

create index onboarding_quotes_created_idx on public.onboarding_quotes (created_at desc);
create index onboarding_quotes_status_created_idx on public.onboarding_quotes (status, created_at desc);

alter table public.onboarding_quotes enable row level security;

create policy "onboarding_quotes: staff select" on public.onboarding_quotes
  for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('staff', 'admin')
    )
  );
