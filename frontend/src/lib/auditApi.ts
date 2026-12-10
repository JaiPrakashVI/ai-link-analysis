export interface AuditCheck {
  id: string;
  category: string;
  title: string;
  status: 'pass' | 'warn' | 'fail' | 'not-measured';
  points: number;
  max_points: number;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  evidence: string;
  why: string;
  fix_summary: string;
  is_heuristic: boolean;
  details: Record<string, unknown>;
}

export interface AuditCategory {
  id: string;
  name: string;
  status: 'pass' | 'warn' | 'fail' | 'not-measured';
  points: number;
  max_points: number;
}

export interface AuditFix {
  id: string;
  check_id: string;
  title: string;
  target_file: string;
  effort: 'S' | 'M' | 'L';
  severity: string;
  why: string;
  evidence: string;
  expected_effect: string;
  snippet: string;
  unified_diff: string;
  uses_todo_placeholders: boolean;
}

export interface AuditResult {
  id: string;
  normalized_url: string;
  final_url: string;
  domain: string;
  created_at: string;
  status: string;
  cached: boolean;
  score: number;
  rubric_version: string;
  disclaimer: string;
  checks: AuditCheck[];
  categories: AuditCategory[];
  site_facts: Record<string, string>;
  user_facts: Record<string, string>;
  fixes: AuditFix[];
  shipped_fixes: Record<string, string>;
  previous_audit_id?: string | null;
  previous_score?: number | null;
  score_delta?: number | null;
}

export interface AuditHistoryItem {
  id: string;
  normalized_url: string;
  domain: string;
  score: number;
  score_delta?: number | null;
  status: string;
  created_at: string;
  fix_count: number;
  shipped_count: number;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';

export function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export class AuditApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = 'AUDIT_ERROR', status = 500) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function parseError(res: Response): Promise<AuditApiError> {
  try {
    const body = await res.json();
    if (body?.detail && typeof body.detail === 'object') {
      return new AuditApiError(
        body.detail.message || 'Audit request failed.',
        body.detail.code || 'AUDIT_ERROR',
        res.status
      );
    }
    return new AuditApiError(
      typeof body?.detail === 'string' ? body.detail : 'Audit request failed.',
      body?.error_code || 'AUDIT_ERROR',
      res.status
    );
  } catch {
    return new AuditApiError(`Request failed with HTTP ${res.status}.`, 'HTTP_ERROR', res.status);
  }
}

export async function runAudit(payload: {
  url: string;
  html_override?: string;
  force_refresh?: boolean;
  user_facts?: Record<string, string>;
  hp_field?: string;
}): Promise<AuditResult> {
  const res = await fetch(apiUrl('/api/audit'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function getAudit(id: string): Promise<AuditResult> {
  const res = await fetch(apiUrl(`/api/audit/${encodeURIComponent(id)}`));
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function rerenderAuditFixes(
  id: string,
  user_facts: Record<string, string>
): Promise<AuditResult> {
  const res = await fetch(apiUrl(`/api/audit/${encodeURIComponent(id)}/fixes/render`), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_facts }),
  });
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function markFixShipped(id: string, fixId: string): Promise<AuditResult> {
  const res = await fetch(
    apiUrl(`/api/audit/${encodeURIComponent(id)}/fixes/${encodeURIComponent(fixId)}/ship`),
    { method: 'POST' }
  );
  if (!res.ok) throw await parseError(res);
  return res.json();
}

export async function deleteAudit(id: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/audit/${encodeURIComponent(id)}`), {
    method: 'DELETE',
  });
  if (!res.ok) throw await parseError(res);
}

export async function getAuditHistory(): Promise<AuditHistoryItem[]> {
  const res = await fetch(apiUrl('/api/audit/history'));
  if (!res.ok) throw await parseError(res);
  const data = await res.json();
  return data.items || [];
}

export function getShareCardUrl(id: string): string {
  return apiUrl(`/api/audit/${encodeURIComponent(id)}/card.png`);
}
