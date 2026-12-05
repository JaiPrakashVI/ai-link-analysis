-- RLS & anon isolation verification script for Supabase / Postgres tests
-- Run inside a transaction rolled back after assertions:
--   psql "$DATABASE_URL_TEST" -v ON_ERROR_STOP=1 -f tests/sql/rls_isolation_test.sql

begin;

-- 1. Confirm anon has NO SELECT privilege on sensitive measurement tables
do $$
begin
  if has_table_privilege('anon', 'public.byok_keys', 'SELECT') then
    raise exception 'SECURITY VIOLATION: anon has SELECT on byok_keys';
  end if;
  if has_table_privilege('anon', 'public.measurement_prompts', 'SELECT') then
    raise exception 'SECURITY VIOLATION: anon has SELECT on measurement_prompts';
  end if;
  if has_table_privilege('anon', 'public.measurement_runs', 'SELECT') then
    raise exception 'SECURITY VIOLATION: anon has SELECT on measurement_runs';
  end if;
  if has_table_privilege('anon', 'public.measurement_jobs', 'SELECT') then
    raise exception 'SECURITY VIOLATION: anon has SELECT on measurement_jobs';
  end if;
end $$;

rollback;
