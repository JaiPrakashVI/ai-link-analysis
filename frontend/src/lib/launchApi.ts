import { apiUrl } from './auditApi';
import { supabase } from './supabase';

export interface ShareSnapshotItem {
  token: string;
  title: string;
  created_at: string;
  expires_at: string | null;
  hide_competitors: boolean;
  hide_private_prompts: boolean;
  view_count?: number;
  is_frozen?: boolean;
  honesty_label?: string;
  snapshot: {
    overview: Record<string, any>;
    prompts: Array<Record<string, any>>;
    sources: { sources?: Array<Record<string, any>> };
    fixes: Array<Record<string, any>>;
    honesty_label?: string;
  };
}

export interface DigestPref {
  email: string;
  opt_in: boolean;
  email_delivery_enabled?: boolean;
  updated_at?: string;
}

export interface DigestPreview {
  iso_week: string;
  email_delivery_enabled: boolean;
  subject: string;
  text: string;
  html: string;
}

export interface DemoWorkspaceData {
  is_sample_data: boolean;
  brand_name: string;
  domain: string;
  honesty_label: string;
  overview: {
    headline: {
      mentioned_rate: number;
      mentioned_interval: [number, number];
      recommended_rate: number;
      recommended_interval: [number, number];
      cited_rate: number;
      cited_interval: [number, number];
      sample_n: number;
      signal_status: string;
    };
    competitors: string[];
    top_actions: Array<{ title: string; why_plain: string; effort: string }>;
  };
  prompts: Array<Record<string, any>>;
  sources: Array<Record<string, any>>;
  fixes: Array<Record<string, any>>;
}

export interface PublicStatusData {
  status: string;
  environment: string;
  audit_paused: boolean;
  hosted_llm_paused: boolean;
  email_delivery_enabled: boolean;
}

export interface AdminWatchdogData {
  pacific_day: string;
  hosted_quota: { used_today: number; limit: number };
  row_estimates: { audits: number; referral_beacons: number; shares: number; feedback: number };
  estimated_db_mb: number;
  supabase_free_limit_mb: number;
  error_count: number;
  email_sends: number;
  warnings: string[];
  migration_triggers: string;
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

async function launchFetch<T>(path: string, init?: RequestInit, useAuth = true): Promise<T> {
  const headers = useAuth ? await authHeaders() : { 'Content-Type': 'application/json' };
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
    const err: any = new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
    err.status = res.status;
    throw err;
  }
  return (await res.json()) as T;
}

export async function listShares(): Promise<ShareSnapshotItem[]> {
  const data = await launchFetch<{ items: ShareSnapshotItem[] }>('/api/shares');
  return data.items || [];
}

export async function createShareSnapshot(payload: {
  title: string;
  expires_in_days?: number | null;
  hide_competitors: boolean;
  hide_private_prompts: boolean;
}): Promise<ShareSnapshotItem> {
  return launchFetch<ShareSnapshotItem>('/api/shares', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function revokeShareSnapshot(token: string): Promise<void> {
  await launchFetch(`/api/shares/${encodeURIComponent(token)}`, { method: 'DELETE' });
}

export async function fetchPublicShare(token: string): Promise<ShareSnapshotItem> {
  return launchFetch<ShareSnapshotItem>(`/api/s/${encodeURIComponent(token)}`, undefined, false);
}

export async function downloadExportFile(
  format: 'json' | 'csv',
  csvKind: 'prompts' | 'runs' | 'sources' | 'fixes' | 'referrals' = 'prompts',
): Promise<void> {
  const headers = await authHeaders();
  const path = format === 'json' ? '/api/export/json' : `/api/export/csv?kind=${csvKind}`;
  const res = await fetch(apiUrl(path), { headers });
  if (!res.ok) throw new Error(`Export failed (${res.status})`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = format === 'json' ? 'citeline-export.json' : `citeline-${csvKind}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function getDigestPref(): Promise<DigestPref> {
  return launchFetch<DigestPref>('/api/digest/preferences');
}

export async function updateDigestPref(email: string, opt_in: boolean): Promise<DigestPref> {
  return launchFetch<DigestPref>('/api/digest/preferences', {
    method: 'PUT',
    body: JSON.stringify({ email, opt_in }),
  });
}

export async function getDigestPreview(): Promise<DigestPreview> {
  return launchFetch<DigestPreview>('/api/digest/preview');
}

export async function deleteAccountData(confirm_text: string): Promise<{ deleted: boolean; counts: Record<string, number> }> {
  return launchFetch('/api/account', {
    method: 'DELETE',
    body: JSON.stringify({ confirm_text }),
  });
}

export async function fetchDemoWorkspace(): Promise<DemoWorkspaceData> {
  return launchFetch<DemoWorkspaceData>('/api/demo', undefined, false);
}

export async function fetchPublicStatus(): Promise<PublicStatusData> {
  return launchFetch<PublicStatusData>('/api/status', undefined, false);
}

export async function submitFeedback(message: string, page: string): Promise<void> {
  await launchFetch('/api/feedback', {
    method: 'POST',
    body: JSON.stringify({ message, page }),
  }, false);
}

export async function fetchAdminWatchdog(): Promise<AdminWatchdogData> {
  return launchFetch<AdminWatchdogData>('/api/admin/watchdog');
}
