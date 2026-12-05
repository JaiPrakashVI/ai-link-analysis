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

-- ==============================================================================
-- Row Level Security (RLS): Owner-Only Policies (No anon access)
-- Public result pages are served by the FastAPI backend via unguessable IDs.
-- ==============================================================================

alter table public.workspaces enable row level security;
alter table public.domains enable row level security;
alter table public.audits enable row level security;
alter table public.prompts enable row level security;
alter table public.runs enable row level security;
alter table public.citations enable row level security;
alter table public.fixes enable row level security;
alter table public.shipped_events enable row level security;

-- Revoke direct anonymous access across all tables
revoke all on public.workspaces, public.domains, public.audits, public.prompts,
  public.runs, public.citations, public.fixes, public.shipped_events from anon;

-- Workspaces: owner only
create policy "workspaces_owner_all" on public.workspaces
  for all to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- Domains: owner of parent workspace
create policy "domains_owner_all" on public.domains
  for all to authenticated
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = domains.workspace_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = domains.workspace_id and w.owner_id = auth.uid()
    )
  );

-- Audits: owner of parent domain's workspace (no anon access)
create policy "audits_owner_all" on public.audits
  for all to authenticated
  using (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = audits.domain_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = audits.domain_id and w.owner_id = auth.uid()
    )
  );

-- Prompts: owner of parent domain's workspace
create policy "prompts_owner_all" on public.prompts
  for all to authenticated
  using (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = prompts.domain_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = prompts.domain_id and w.owner_id = auth.uid()
    )
  );

-- Runs: owner of parent prompt's workspace
create policy "runs_owner_all" on public.runs
  for all to authenticated
  using (
    exists (
      select 1 from public.prompts p
      join public.domains d on d.id = p.domain_id
      join public.workspaces w on w.id = d.workspace_id
      where p.id = runs.prompt_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.prompts p
      join public.domains d on d.id = p.domain_id
      join public.workspaces w on w.id = d.workspace_id
      where p.id = runs.prompt_id and w.owner_id = auth.uid()
    )
  );

-- Citations: owner of parent run's workspace
create policy "citations_owner_all" on public.citations
  for all to authenticated
  using (
    exists (
      select 1 from public.runs r
      join public.prompts p on p.id = r.prompt_id
      join public.domains d on d.id = p.domain_id
      join public.workspaces w on w.id = d.workspace_id
      where r.id = citations.run_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.runs r
      join public.prompts p on p.id = r.prompt_id
      join public.domains d on d.id = p.domain_id
      join public.workspaces w on w.id = d.workspace_id
      where r.id = citations.run_id and w.owner_id = auth.uid()
    )
  );

-- Fixes: owner of parent domain's workspace
create policy "fixes_owner_all" on public.fixes
  for all to authenticated
  using (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = fixes.domain_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = fixes.domain_id and w.owner_id = auth.uid()
    )
  );

-- Shipped Events: owner of parent domain's workspace
create policy "shipped_events_owner_all" on public.shipped_events
  for all to authenticated
  using (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = shipped_events.domain_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.domains d
      join public.workspaces w on w.id = d.workspace_id
      where d.id = shipped_events.domain_id and w.owner_id = auth.uid()
    )
  );
