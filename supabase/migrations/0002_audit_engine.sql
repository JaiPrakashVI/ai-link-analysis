-- Citeline Prompt 2 migration: Public static audit engine & deterministic fix tracking
-- Keeps 0001_initial_schema.sql untouched.
-- Security: RLS enabled; NO anon access (public /r/:id reads are served by FastAPI via service_role).

create table if not exists public.public_audits (
  id text primary key, -- unguessable URL-safe random token (not sequential)
  workspace_id uuid references public.workspaces(id) on delete set null,
  normalized_url text not null,
  final_url text not null,
  domain text not null,
  score integer not null check (score between 0 and 100),
  rubric_version text not null default 'v1.0',
  checks jsonb not null default '[]'::jsonb,
  categories jsonb not null default '[]'::jsonb,
  site_facts jsonb not null default '{}'::jsonb,
  user_facts jsonb not null default '{}'::jsonb,
  fixes jsonb not null default '[]'::jsonb,
  shipped_fixes jsonb not null default '{}'::jsonb,
  previous_audit_id text,
  previous_score integer,
  score_delta integer,
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now()
);

create index if not exists idx_public_audits_normalized_url
  on public.public_audits (normalized_url, created_at desc);

create index if not exists idx_public_audits_workspace
  on public.public_audits (workspace_id, created_at desc);

-- Enable RLS and block anon access completely
alter table public.public_audits enable row level security;

revoke all on public.public_audits from anon;
grant select, insert, update, delete on public.public_audits to service_role;

create policy "Users can read their own workspace public_audits"
  on public.public_audits for select
  to authenticated
  using (
    workspace_id in (
      select id from public.workspaces where owner_id = auth.uid()
    )
  );
