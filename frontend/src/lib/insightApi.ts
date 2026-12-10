import { apiUrl } from './auditApi';
import { supabase } from './supabase';

export type SourceCategory =
  | 'owned'
  | 'competitor'
  | 'forum'
  | 'review'
  | 'editorial'
  | 'docs'
  | 'social'
  | 'marketplace'
  | 'other';

export interface ClassifiedSourceItem {
  domain: string;
  category: SourceCategory;
  earnable: boolean;
  earnable_rule: string;
  legitimate_next_step: string;
  overridden: boolean;
  citations_count: number;
  urls: string[];
  prompt_ids: string[];
  provenance_mix: Record<string, number>;
}

export interface FixQueueItem {
  id: string;
  source_kind: string;
  title: string;
  why: string;
  evidence: string;
  steps: string[];
  snippet: string;
  unified_diff: string;
  severity: string;
  breadth: number;
  effort: 'S' | 'M' | 'L';
  priority_score: number;
  formula_inputs: Record<string, string | number>;
  expected_effect: string;
  status: 'todo' | 'in_progress' | 'shipped' | 'dismissed';
  notes: string;
}

export interface FixEventMarker {
  id: string;
  fix_id: string | null;
  title: string;
  shipped_date: string;
  target_url: string;
}

export interface FactFindingItem {
  id: string;
  source_ref: string;
  provenance: string;
  finding_class: 'possible_contradiction' | 'unverified_claim' | 'matches';
  quote: string;
  conflicting_fact: string;
  guidance: string;
  status: 'open' | 'confirmed' | 'dismissed';
}

export interface FactSheet {
  brand_name: string;
  founding_year: string;
  location: string;
  pricing_summary: string;
  plans: string;
  key_features: string[];
  official_urls: string[];
  claims_never_make: string[];
}

export interface ReferralsSummary {
  site_keys: Array<{ site_key: string; domain: string; allowed_origins: string[] }>;
  total_ai_visits: number;
  by_category: Array<{ category: string; visits: number }>;
  by_day: Array<{ day: string; ai_visits: number }>;
  top_landing_pages: Array<{ path: string; ai_visits: number }>;
  honesty_note: string;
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
  const res = await fetch(apiUrl(path), { ...init, headers: { ...headers, ...(init?.headers || {}) } });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const b = await res.json();
      detail = typeof b?.detail === 'string' ? b.detail : b?.detail?.message || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json();
}

export const pasteRealAnswer = (payload: {
  prompt_id: string;
  app_name: string;
  observed_date: string;
  answer_text: string;
  cited_urls: string[];
}) => apiFetch('/api/insight/paste-answer', { method: 'POST', body: JSON.stringify(payload) });

export const getSourceStack = () =>
  apiFetch<{ sources: ClassifiedSourceItem[]; total_citations: number; overrides: Record<string, SourceCategory> }>(
    '/api/insight/sources'
  );

export const overrideSourceCategory = (domain: string, category: SourceCategory) =>
  apiFetch('/api/insight/sources/override', { method: 'POST', body: JSON.stringify({ domain, category }) });

export const compareTwoPages = (payload: {
  prompt_id?: string;
  your_url: string;
  competitor_url: string;
  your_html_override?: string;
  competitor_html_override?: string;
}) =>
  apiFetch<{
    your_url: string;
    competitor_url: string;
    diffs: Array<{ area: string; plain_summary: string; hypothesis: string }>;
    heading_diff: string;
    honesty_note: string;
  }>('/api/insight/compare', { method: 'POST', body: JSON.stringify(payload) });

export const getFactsAndFindings = () =>
  apiFetch<{ fact_sheet: Partial<FactSheet>; findings: FactFindingItem[] }>('/api/insight/facts');

export const checkFacts = (payload: FactSheet) =>
  apiFetch<{ fact_sheet: FactSheet; findings: FactFindingItem[] }>('/api/insight/facts/check', {
    method: 'POST',
    body: JSON.stringify(payload),
  });

export const updateFindingStatus = (id: string, status: 'open' | 'confirmed' | 'dismissed') =>
  apiFetch<FactFindingItem>(`/api/insight/facts/findings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });

export const getFixQueue = () =>
  apiFetch<{
    items: FixQueueItem[];
    markers: FixEventMarker[];
    experiments: Array<{ id: string; fix_event_id: string; metric: string; result: Record<string, unknown> }>;
    priority_formula: string;
  }>('/api/insight/fixes');

export const updateFixStatus = (
  fixId: string,
  payload: { status: FixQueueItem['status']; notes?: string; shipped_date?: string; target_url?: string }
) =>
  apiFetch<{ item: FixQueueItem; marker: FixEventMarker | null }>(
    `/api/insight/fixes/${encodeURIComponent(fixId)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  );

export const evaluateExperimentRun = (payload: {
  fix_event_id: string;
  metric: string;
  pre_k: number;
  pre_n: number;
  post_k: number;
  post_n: number;
  pre_days: number;
  post_days: number;
  other_changes_count?: number;
}) => apiFetch('/api/insight/experiments', { method: 'POST', body: JSON.stringify(payload) });

export const estimateDriftTest = (prompt_id: string, runs_per_level = 1) =>
  apiFetch<{
    cost: { estimated_checks: number; daily_remaining: number; byok_active: boolean; fits_daily_quota: boolean; summary: string };
    variants: Array<{ level: string; label: string; prompt_text: string }>;
  }>('/api/insight/drift/estimate', { method: 'POST', body: JSON.stringify({ prompt_id, runs_per_level, confirm: false }) });

export const runDriftTest = (prompt_id: string, runs_per_level = 1) =>
  apiFetch<{
    base_prompt: string;
    mode: string;
    provenance: string;
    levels: Array<{ level: string; label: string; prompt_text: string; mentioned: { k: number; n: number; rate: number } }>;
    robustness: { k: number; n: number; rate: number; ci_low: number; ci_high: number; plain_text: string };
    n_warning: string;
  }>('/api/insight/drift/run', { method: 'POST', body: JSON.stringify({ prompt_id, runs_per_level, confirm: true }) });

export const getReferralsSummary = () => apiFetch<ReferralsSummary>('/api/referrals/summary');
export const createReferralSiteKey = (domain: string) =>
  apiFetch<{ site_key: string; domain: string }>('/api/referrals/site-keys', {
    method: 'POST',
    body: JSON.stringify({ domain }),
  });
export const verifyReferralInstall = (site_key?: string) =>
  apiFetch<{ verified: boolean; message: string; beacons_received?: number }>(
    `/api/referrals/verify${site_key ? `?site_key=${encodeURIComponent(site_key)}` : ''}`
  );
export const deleteReferralData = () =>
  apiFetch<{ deleted_rows: number }>('/api/referrals/data', { method: 'DELETE' });
