-- Citeline Prompt 5 migration: Share snapshots, Digest preferences/deliveries, Feedback & Account deletion
-- Keeps 0001-0005 untouched. Do NOT apply to a live database without owner confirmation.

create table if not exists public.share_snapshots (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  hide_competitors boolean not null default false,
  hide_private_prompts boolean not null default true,
  snapshot jsonb not null default '{}'::jsonb,
  expires_at timestamptz,
  revoked boolean not null default false,
  view_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.digest_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  opt_in boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.digest_deliveries (
  user_id uuid not null references auth.users(id) on delete cascade,
  iso_week text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, iso_week)
);

create table if not exists public.feedback_items (
  id text primary key,
  page text not null default '/',
  message text not null,
  created_at timestamptz not null default now()
);

alter table public.share_snapshots enable row level security;
alter table public.digest_preferences enable row level security;
alter table public.digest_deliveries enable row level security;
alter table public.feedback_items enable row level security;

revoke all on public.share_snapshots, public.digest_preferences, public.digest_deliveries, public.feedback_items from anon;

create policy "Owner access on share_snapshots"
  on public.share_snapshots for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner access on digest_preferences"
  on public.digest_preferences for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "Owner read on digest_deliveries"
  on public.digest_deliveries for select to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.share_snapshots, public.digest_preferences, public.digest_deliveries, public.feedback_items to service_role;
