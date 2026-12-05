-- Citeline Prompt 3B migration: Measurement job queue, prompt cache, and user quota usage
-- Reconciles with 0001-0003 without altering applied migrations.
-- Security: RLS enabled on all tables, owner-only policies for authenticated users, NO anon access.
-- Do NOT apply automatically to a live project without owner confirmation.

create table if not exists public.measurement_jobs (
  id text primary key,
  prompt_id text not null references public.measurement_prompts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null default 'model_knowledge',
  target_runs integer not null check (target_runs between 1 and 20),
  completed_runs integer not null default 0,
  status text not null default 'queued', -- queued | running | done | deferred | failed
  reason text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_measurement_jobs_status
  on public.measurement_jobs (status, created_at asc);

create table if not exists public.prompt_cache (
  cache_key text primary key,
  owner_user_id uuid references auth.users(id) on delete cascade, -- NULL when shared public pack
  is_private boolean not null default true,
  text text not null,
  citations jsonb not null default '[]'::jsonb,
  model_id text not null,
  grounded boolean not null default false,
  iso_week text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.user_quota_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  period_type text not null check (period_type in ('day', 'week')),
  period_key text not null,
  requests_used integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, period_type, period_key)
);

-- Enable RLS & revoke anon completely
alter table public.measurement_jobs enable row level security;
alter table public.prompt_cache enable row level security;
alter table public.user_quota_usage enable row level security;

revoke all on public.measurement_jobs, public.prompt_cache, public.user_quota_usage from anon;

create policy "Owner access on measurement_jobs"
  on public.measurement_jobs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner read on prompt_cache"
  on public.prompt_cache for select to authenticated
  using (is_private = false or owner_user_id = auth.uid());

create policy "Owner write on prompt_cache"
  on public.prompt_cache for all to authenticated
  using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

create policy "Owner read on user_quota_usage"
  on public.user_quota_usage for select to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.measurement_jobs, public.prompt_cache, public.user_quota_usage to service_role;
