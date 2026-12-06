import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { type AdminWatchdogData, fetchAdminWatchdog } from '../lib/launchApi';

export const AdminWatchdogPage: React.FC = () => {
  const [data, setData] = useState<AdminWatchdogData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminWatchdog()
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Admin watchdog access denied.'));
  }, []);

  if (err) {
    return (
      <div className="bg-surface border border-line rounded-lg p-6 space-y-2">
        <div className="flex items-center gap-2 text-signal-text text-sm font-semibold">
          <AlertTriangle className="w-4 h-4" />
          <span>Owner Watchdog Restricted</span>
        </div>
        <p className="text-xs text-muted">{err}</p>
      </div>
    );
  }

  if (!data) {
    return <div className="text-xs text-muted">Loading watchdog metrics…</div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-signal" />
          <h1 className="font-display text-3xl text-ink">Free-Tier Watchdog</h1>
        </div>
        <p className="text-xs text-muted mt-1">
          Owner-only health check for Pacific day {data.pacific_day}.
        </p>
      </div>

      {data.warnings.length > 0 && (
        <div className="bg-surface border border-signal rounded-lg p-4 space-y-1">
          {data.warnings.map((w) => (
            <p key={w} className="text-xs text-signal-text font-medium">{w}</p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-surface border border-line rounded-lg p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-muted">Hosted Gemini Quota</div>
          <div className="text-xl font-mono text-ink">
            {data.hosted_quota.used_today} / {data.hosted_quota.limit}
          </div>
        </div>
        <div className="bg-surface border border-line rounded-lg p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-muted">Estimated Postgres Size</div>
          <div className="text-xl font-mono text-ink">
            {data.estimated_db_mb} MB / {data.supabase_free_limit_mb} MB
          </div>
        </div>
        <div className="bg-surface border border-line rounded-lg p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-muted">Errors / Email Sends</div>
          <div className="text-xl font-mono text-ink">
            {data.error_count} errs · {data.email_sends} sent
          </div>
        </div>
      </div>

      <div className="bg-surface border border-line rounded-lg p-4 text-xs space-y-1">
        <div className="font-mono uppercase text-[10px] text-muted">Row Estimates</div>
        <pre className="font-mono text-ink overflow-x-auto">
          {JSON.stringify(data.row_estimates, null, 2)}
        </pre>
        <p className="text-muted pt-2">{data.migration_triggers}</p>
      </div>
    </div>
  );
};
