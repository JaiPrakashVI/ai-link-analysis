import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ClipboardCheck,
  History,
  Loader2,
  RefreshCw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';
import { SupportCard } from '../components/primitives/SupportCard';
import { FixCard } from '../components/audit/FixCard';
import {
  type AuditHistoryItem,
  type AuditResult,
  AuditApiError,
  getAudit,
  getAuditHistory,
  markFixShipped,
  runAudit,
} from '../lib/auditApi';

interface AuditPageProps {
  freeChecksLeft: number;
  freeChecksLimit: number;
  onInspectMeasurement: (spec: MeasurementSpec) => void;
  onExportShare: () => void;
}

export const AuditPage: React.FC<AuditPageProps> = ({
  freeChecksLeft,
  freeChecksLimit,
  onInspectMeasurement,
  onExportShare,
}) => {
  const navigate = useNavigate();
  const [urlInput, setUrlInput] = useState('https://crest.dxora.com');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeAudit, setActiveAudit] = useState<AuditResult | null>(null);
  const [history, setHistory] = useState<AuditHistoryItem[]>([]);

  const refreshHistory = async () => {
    try {
      const items = await getAuditHistory();
      setHistory(items);
    } catch {
      // Ignore if backend is offline
    }
  };

  useEffect(() => {
    refreshHistory();
  }, []);

  const handleRun = async (e?: React.FormEvent, forceRefresh = false) => {
    if (e) e.preventDefault();
    if (!urlInput.trim()) return;
    setError(null);
    setScanning(true);
    try {
      const res = await runAudit({
        url: urlInput.trim(),
        force_refresh: forceRefresh,
      });
      setActiveAudit(res);
      await refreshHistory();
    } catch (err) {
      if (err instanceof AuditApiError) {
        setError(err.message);
      } else {
        setError('Could not run static audit. Make sure the backend API is reachable.');
      }
    } finally {
      setScanning(false);
    }
  };

  const handleSelectHistory = async (id: string) => {
    try {
      const res = await getAudit(id);
      setActiveAudit(res);
      setUrlInput(res.final_url || res.normalized_url);
    } catch {
      // ignore
    }
  };

  const handleShipFix = async (fixId: string) => {
    if (!activeAudit) return;
    try {
      const updated = await markFixShipped(activeAudit.id, fixId);
      setActiveAudit(updated);
      await refreshHistory();
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
            Audit · Static AI Readiness Rubric
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
            Can AI crawlers read your site cleanly without hitting blockers?
          </h1>
          <p className="text-sm text-muted max-w-2xl leading-relaxed">
            Checks your public HTML, <code className="font-mono">robots.txt</code> bot rules, JSON-LD entities, and <code className="font-mono">llms.txt</code> using deterministic rules.{' '}
            <span className="font-medium text-ink">Audits don&apos;t use your daily AI checks.</span>
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() =>
              onInspectMeasurement({
                title: 'Static AI Readiness Rubric',
                engine: 'Static Audit',
                modelId: 'deterministic-rubric-v1',
                sampleSize: 1,
                confidenceInterval: 'Deterministic (0% variance)',
                dateWindow: 'Latest fetch',
                methodNote:
                  'Scores public HTML, robots.txt bot rules, JSON-LD structured data, and answer-readiness without any LLM call.',
              })
            }
            className="text-xs font-mono px-2.5 py-1.5 rounded-md bg-surface border border-line text-muted hover:text-ink cursor-pointer"
          >
            Rubric
          </button>
          <button
            type="button"
            onClick={() => {
              if (activeAudit) {
                navigate(`/r/${activeAudit.id}`, { state: { initialAudit: activeAudit } });
              } else {
                onExportShare();
              }
            }}
            className="inline-flex items-center space-x-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-signal-fill text-surface hover:bg-signal-hover cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>{activeAudit ? 'Open Share Card' : 'Share / Export'}</span>
          </button>
        </div>
      </div>

      {/* Run Static Audit Form */}
      <form
        onSubmit={(e) => handleRun(e, false)}
        className="bg-surface border border-line rounded-md p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-good" />
            <span>Free unlimited static checks · Audits don&apos;t use your daily AI checks</span>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <label htmlFor="workspace-audit-url" className="sr-only">
            URL to audit
          </label>
          <input
            id="workspace-audit-url"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://yoursite.com"
            className="flex-1 px-3 py-2 rounded-md border border-line bg-paper text-xs font-mono text-ink focus:outline-none focus:border-signal"
          />
          <button
            type="submit"
            disabled={scanning}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
          >
            {scanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ClipboardCheck className="w-3.5 h-3.5" />}
            <span>{scanning ? 'Scanning…' : 'Run Audit'}</span>
          </button>
          {activeAudit && (
            <button
              type="button"
              disabled={scanning}
              onClick={() => handleRun(undefined, true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-line bg-paper text-xs text-ink hover:border-ink/40 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Re-run (fresh)</span>
            </button>
          )}
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2 text-xs text-signal-text">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>

      {/* Active Audit Results & Comparison */}
      {activeAudit && (
        <div className="space-y-4">
          <div className="bg-surface border border-line rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-mono text-muted">{activeAudit.domain}</div>
              <div className="flex items-baseline gap-3">
                <span className="font-display text-3xl text-ink">{activeAudit.score} / 100</span>
                {typeof activeAudit.score_delta === 'number' && (
                  <span
                    className={`text-xs font-mono ${
                      activeAudit.score_delta >= 0 ? 'text-good' : 'text-signal-text'
                    }`}
                  >
                    {activeAudit.score_delta >= 0 ? `+${activeAudit.score_delta}` : activeAudit.score_delta} vs previous ({activeAudit.previous_score})
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/r/${activeAudit.id}`, { state: { initialAudit: activeAudit } })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-text hover:underline cursor-pointer"
            >
              <span>View full public report</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-mono uppercase tracking-wider text-muted">
              All Deterministic Fixes ({activeAudit.fixes.length})
            </h2>
            {activeAudit.fixes.map((fix) => (
              <FixCard
                key={fix.id}
                fix={fix}
                shippedAt={activeAudit.shipped_fixes?.[fix.id]}
                onMarkShipped={handleShipFix}
              />
            ))}
          </div>
        </div>
      )}

      {/* History */}
      <div className="bg-surface border border-line rounded-md p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
          <History className="w-3.5 h-3.5" />
          <span>Recent Audit History</span>
        </div>
        {history.length === 0 ? (
          <p className="text-xs text-muted">
            No scans yet in this session. Run an audit above to inspect crawler access, schema, and deterministic fixes.
          </p>
        ) : (
          <div className="divide-y divide-line">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectHistory(item.id)}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-paper/60 px-2 rounded cursor-pointer"
              >
                <div>
                  <div className="text-xs font-medium text-ink">{item.domain || item.normalized_url}</div>
                  <div className="text-[11px] font-mono text-muted">
                    {item.fix_count} fixes · {item.shipped_count} shipped
                  </div>
                </div>
                <div className="text-xs font-mono text-ink tabular-nums">{item.score} / 100</div>
              </button>
            ))}
          </div>
        )}
      </div>

      <SupportCard freeChecksLeft={freeChecksLeft} freeChecksLimit={freeChecksLimit} />
    </div>
  );
};
