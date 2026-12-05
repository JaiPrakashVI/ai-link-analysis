-- Citeline initial Supabase Postgres schema
-- Stack: Supabase Auth (auth.users) + Supabase Postgres (500 MB free tier; keep-alive required)

create extension if not exists "pgcrypto";

-- 1. Workspaces (owned by Supabase Auth users)
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  -- Encrypted BYO Gemini key (never logged, encrypted at rest)
  byok_gemini_encrypted text,
  created_at timestamptz not null default now()
);

-- 2. Tracked Domains
create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  hostname text not null,
  canonical_url text not null,
  brand_name text not null,
  competitors jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (workspace_id, hostname)
);

-- 3. Static AI Readiness Audits (zero-LLM-cost scans)
create table if not exists public.audits (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  readiness_score integer not null check (readiness_score between 0 and 100),
  rubric_version text not null default 'v1.0',
  robots_status jsonb not null default '{}'::jsonb,
  schema_types text[] not null default '{}',
  has_llms_txt boolean not null default false,
  findings jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Tracked Buyer Prompts
create table if not exists public.prompts (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  prompt_text text not null,
  normalized_hash text not null,
  intent text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 5. Individual Sampling Runs (never hide single-run variance)
create table if not exists public.runs (
  id uuid primary key default gen_random_uuid(),
  prompt_id uuid not null references public.prompts(id) on delete cascade,
  engine text not null,
  model_id text not null,
  iso_week text not null,
  mentioned boolean not null default false,
  recommended boolean not null default false,
  cited boolean not null default false,
  first_mention_position integer,
  raw_answer text not null,
  extracted_brands jsonb not null default '[]'::jsonb,
  used_byok boolean not null default false,
  created_at timestamptz not null default now()
);

-- 6. Extracted Citations & Source Stack
create table if not exists public.citations (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.runs(id) on delete cascade,
  cited_url text not null,
  cited_domain text not null,
  source_type text not null default 'other', -- forum | review | publisher | docs | social | other
  is_earnable boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Generated Fixes (Action Queue)
create table if not exists public.fixes (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  audit_id uuid references public.audits(id) on delete set null,
  fix_type text not null, -- llms_txt | json_ld | robots_txt | faq_block | intro_rewrite | outreach
  title text not null,
  why_it_matters text not null,
  effort text not null check (effort in ('S', 'M', 'L')),
  snippet text not null,
  status text not null default 'open' check (status in ('open', 'done', 'dismissed')),
  created_at timestamptz not null default now()
);

-- 8. Shipped Events (for Experiment Mode before/after tracking)
create table if not exists public.shipped_events (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  fix_id uuid references public.fixes(id) on delete set null,
  summary text not null,
  shipped_at timestamptz not null default now()
);

-- Indexes for common dashboard queries
create index if not exists idx_runs_prompt_week on public.runs (prompt_id, iso_week);
create index if not exists idx_citations_domain on public.citations (cited_domain);
create index if not exists idx_audits_domain_created on public.audits (domain_id, created_at desc);
