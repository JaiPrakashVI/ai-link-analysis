-- Citeline Prompt 4 migration: Sources, Paste-Answer, Compare, Facts, Fix Queue, Experiments, Referrals & Drift
-- Keeps 0001-0004 untouched. Do NOT apply to a live database without owner confirmation.

create table if not exists public.source_domains (
  domain text primary key,
  category text not null,
  last_verified date not null default current_date
);

create table if not exists public.source_overrides (
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null,
  category text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, domain)
);

create table if not exists public.pasted_answers (
  id text primary key,
  prompt_id text not null references public.measurement_prompts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  app_name text not null,
  observed_date date not null,
  answer_text text not null,
  cited_urls jsonb not null default '[]'::jsonb,
  provenance text not null default 'user-pasted',
  extraction jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.comparisons (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt_id text,
  your_url text not null,
  competitor_url text not null,
  diffs jsonb not null default '[]'::jsonb,
  your_profile jsonb not null default '{}'::jsonb,
  competitor_profile jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.fact_sheets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  facts jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.fact_findings (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_ref text not null,
  provenance text not null,
  finding_class text not null, -- possible_contradiction | unverified_claim | matches
  quote text not null,
  conflicting_fact text not null default '',
  guidance text not null,
  status text not null default 'open', -- open | confirmed | dismissed
  created_at timestamptz not null default now()
);

create table if not exists public.fix_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source_kind text not null,
  title text not null,
  why text not null,
  evidence text not null,
  steps jsonb not null default '[]'::jsonb,
  snippet text not null default '',
  unified_diff text not null default '',
  severity text not null,
  breadth integer not null default 1,
  effort text not null default 'S',
  priority_score numeric(6,2) not null,
  formula_inputs jsonb not null default '{}'::jsonb,
  expected_effect text not null,
  status text not null default 'todo', -- todo | in_progress | shipped | dismissed
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.fix_events (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  fix_id text references public.fix_items(id) on delete set null,
  title text not null,
  shipped_date date not null,
  target_url text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.experiments (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  fix_event_id text not null references public.fix_events(id) on delete cascade,
  metric text not null default 'mentioned',
  pre_window_days integer not null default 7,
  post_window_days integer not null default 7,
  result jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.site_keys (
  site_key text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null,
  allowed_origins jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.referral_daily (
  site_key text not null references public.site_keys(site_key) on delete cascade,
  day date not null,
  category text not null,
  landing_path text not null,
  visits integer not null default 0,
  primary key (site_key, day, category, landing_path)
);

create table if not exists public.drift_tests (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  prompt_id text not null,
  base_prompt text not null,
  status text not null default 'complete',
  results jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable RLS & revoke anon completely
alter table public.source_domains enable row level security;
alter table public.source_overrides enable row level security;
alter table public.pasted_answers enable row level security;
alter table public.comparisons enable row level security;
alter table public.fact_sheets enable row level security;
alter table public.fact_findings enable row level security;
alter table public.fix_items enable row level security;
alter table public.fix_events enable row level security;
alter table public.experiments enable row level security;
alter table public.site_keys enable row level security;
alter table public.referral_daily enable row level security;
alter table public.drift_tests enable row level security;

revoke all on public.source_domains, public.source_overrides, public.pasted_answers, public.comparisons,
  public.fact_sheets, public.fact_findings, public.fix_items, public.fix_events,
  public.experiments, public.site_keys, public.referral_daily, public.drift_tests from anon;

create policy "Authenticated read on source_domains" on public.source_domains for select to authenticated using (true);
create policy "Owner access on source_overrides" on public.source_overrides for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on pasted_answers" on public.pasted_answers for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on comparisons" on public.comparisons for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on fact_sheets" on public.fact_sheets for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on fact_findings" on public.fact_findings for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on fix_items" on public.fix_items for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on fix_events" on public.fix_events for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on experiments" on public.experiments for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner access on site_keys" on public.site_keys for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "Owner read on referral_daily" on public.referral_daily for select to authenticated
  using (site_key in (select site_key from public.site_keys where user_id = auth.uid()));
create policy "Owner access on drift_tests" on public.drift_tests for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Collector writes ONLY through restricted backend service_role
grant select, insert, update on public.referral_daily to service_role;
