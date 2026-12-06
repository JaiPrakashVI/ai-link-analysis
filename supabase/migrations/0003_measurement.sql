-- Citeline Prompt 3 migration: Measurement engine, quota state, and encrypted BYOK keys
-- Security: RLS enabled on every table, owner-only policies, NO anon access.
-- Do NOT apply automatically to a live project without owner confirmation.

create table if not exists public.measurement_prompts (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  domain text not null,
  brand_name text not null,
  aliases jsonb not null default '[]'::jsonb,
  competitors jsonb not null default '[]'::jsonb,
  prompt_text text not null,
  region text not null default 'Global',
  mode text not null default 'model_knowledge',
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.measurement_runs (
  id text primary key,
  prompt_id text not null references public.measurement_prompts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  engine text not null,
  model_id text not null,
  mode text not null,
  region text not null default 'Global',
  iso_week text not null,
  run_number integer not null,
  raw_answer text not null,
  citations jsonb not null default '[]'::jsonb,
  grounded boolean not null default false,
  reused_from_cache boolean not null default false,
  used_byok boolean not null default false,
  latency_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.run_extractions (
  run_id text primary key references public.measurement_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mentioned boolean not null default false,
  recommended boolean not null default false,
  recommendation_is_heuristic boolean not null default true,
  cited boolean not null default false,
  first_mention_position integer,
  sentiment text not null default 'none',
  sentiment_quote text not null default '',
  matched_aliases jsonb not null default '[]'::jsonb,
  competitor_mentions jsonb not null default '{}'::jsonb,
  cited_domains jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.provider_quota_state (
  provider text not null,
  model_id text not null,
  pacific_day text not null,
  requests_used integer not null default 0,
  exhausted boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (provider, model_id, pacific_day)
);

create table if not exists public.byok_keys (
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider text not null,
  encrypted_key text not null,
  key_hint text not null,
  base_url text not null default '',
  selected_model_id text not null default '',
  updated_at timestamptz not null default now()
);

-- Enable RLS & revoke all anon privileges
alter table public.measurement_prompts enable row level security;
alter table public.measurement_runs enable row level security;
alter table public.run_extractions enable row level security;
alter table public.provider_quota_state enable row level security;
alter table public.byok_keys enable row level security;

revoke all on public.measurement_prompts, public.measurement_runs, public.run_extractions, public.provider_quota_state, public.byok_keys from anon;

create policy "Owner access on measurement_prompts"
  on public.measurement_prompts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner access on measurement_runs"
  on public.measurement_runs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner access on run_extractions"
  on public.run_extractions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner access on byok_keys"
  on public.byok_keys for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- provider_quota_state is backend service_role only
grant select, insert, update, delete on public.provider_quota_state to service_role;
