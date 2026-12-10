import { apiUrl } from './auditApi';
import { supabase } from './supabase';

export interface RateSummary {
  k: number;
  n: number;
  rate: number | null;
  ci_low: number | null;
  ci_high: number | null;
  enough_data: boolean;
  runs_needed: number;
  not_measured?: boolean;
  plain_text: string;
}

export interface TrackedPromptItem {
  id: string;
  domain: string;
  brand_name: string;
  aliases: string[];
  competitors: string[];
  prompt_text: string;
  region: string;
  mode: 'model_knowledge' | 'web_search';
  is_private: boolean;
  run_count: number;
  mentioned: RateSummary;
  recommended: RateSummary;
  cited: RateSummary;
  last_run_at: string | null;
  reused_latest?: boolean;
  job_status: string;
  job_reason: string;
}

export interface MeasurementRunItem {
  id: string;
  prompt_id: string;
  engine: string;
  model_id: string;
  mode: 'model_knowledge' | 'web_search';
  region: string;
  iso_week: string;
  run_number: number;
  raw_answer: string;
  citations: Array<{ url: string; title?: string }>;
  grounded: boolean;
  extraction: {
    mentioned: boolean;
    recommended: boolean;
    recommendation_is_heuristic: boolean;
    cited: boolean;
    first_mention_position: number | null;
    sentiment: 'positive' | 'neutral' | 'negative' | 'none';
    sentiment_quote: string;
    matched_aliases: string[];
    competitor_mentions: Record<string, number>;
    cited_domains: string[];
  };
  reused_from_cache: boolean;
  used_byok: boolean;
  latency_ms: number;
  created_at: string;
}

export interface QuotaStatus {
  user_id: string;
  daily_used: number;
  daily_limit: number;
  daily_remaining: number;
  weekly_used: number;
  weekly_limit: number;
  weekly_remaining: number;
  global_daily_used: number;
  global_daily_limit: number;
  global_daily_remaining: number;
  resets_at_utc: string;
  resets_at_pacific: string;
  byok_active: boolean;
}

export interface TopActionItem {
  source: string;
  title: string;
  why: string;
  expected_effect: string;
  target: string;
}

export interface OverviewData {
  total_prompts: number;
  total_runs: number;
  mentioned: RateSummary;
  recommended: RateSummary;
  cited: RateSummary;
  trend: Array<{
    week: string;
    n: number;
    mentioned_k: number;
    rate_pct: number;
    ci_low_pct: number;
    ci_high_pct: number;
    within_noise: boolean;
  }>;
  competitors: Array<{ name: string; mentions: number }>;
  top_actions?: TopActionItem[];
  measurement_meta: {
    engine: string;
    model_ids: string[];
    modes: string[];
    honesty_note: string;
  };
}

export interface ByokStatus {
  configured: boolean;
  provider?: 'gemini' | 'openai_compatible';
  key_hint?: string;
  base_url?: string;
  selected_model_id?: string;
  available_models?: string[];
  updated_at?: string;
}

async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = await authHeaders();
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: { ...headers, ...(init?.headers || {}) },
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      detail = body?.detail || detail;
    } catch {
      // ignore
    }
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return res.json();
}

export const getQuotaStatus = () => apiFetch<QuotaStatus>('/quota');
export const getOverviewData = () => apiFetch<OverviewData>('/api/measure/overview');
export const listPrompts = async () => (await apiFetch<{ items: TrackedPromptItem[] }>('/api/measure/prompts')).items;
export const createPrompt = (payload: {
  domain: string;
  brand_name: string;
  prompt_text: string;
  aliases?: string[];
  competitors?: string[];
  region?: string;
  mode?: 'model_knowledge' | 'web_search';
  is_private?: boolean;
}) => apiFetch<TrackedPromptItem>('/api/measure/prompts', { method: 'POST', body: JSON.stringify(payload) });

export const deletePrompt = (id: string) =>
  apiFetch<{ deleted: boolean }>(`/api/measure/prompts/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const listPromptRuns = async (id: string) =>
  (await apiFetch<{ items: MeasurementRunItem[] }>(`/api/measure/prompts/${encodeURIComponent(id)}/runs`)).items;

export const runPromptNow = (id: string, runs = 3) =>
  apiFetch<{ job: { status: string; reason: string; completed_runs: number; target_runs: number }; runs: MeasurementRunItem[] }>(
    `/api/measure/prompts/${encodeURIComponent(id)}/run`,
    { method: 'POST', body: JSON.stringify({ runs }) }
  );

export const suggestOnboardingPrompts = (payload: { brand_name: string; category?: string; audience?: string }) =>
  apiFetch<{ suggestions: string[]; source: string; model_id?: string }>('/api/measure/onboarding/suggest', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const getByokStatus = () => apiFetch<ByokStatus>('/api/byok');
export const saveByokKey = (payload: {
  provider: 'gemini' | 'openai_compatible';
  api_key: string;
  base_url?: string;
  selected_model_id?: string;
}) => apiFetch<ByokStatus>('/api/byok', { method: 'POST', body: JSON.stringify(payload) });
export const deleteByokKey = () => apiFetch<{ deleted: boolean }>('/api/byok', { method: 'DELETE' });
