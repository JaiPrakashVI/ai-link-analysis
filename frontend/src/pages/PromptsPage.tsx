import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Eye,
  KeyRound,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';
import { AnswerDrawer } from '../components/measure/AnswerDrawer';
import {
  type MeasurementRunItem,
  type QuotaStatus,
  type TrackedPromptItem,
  createPrompt,
  deletePrompt,
  getQuotaStatus,
  listPromptRuns,
  listPrompts,
  runPromptNow,
} from '../lib/measureApi';

interface PromptsPageProps {
  onInspectMeasurement: (spec: MeasurementSpec) => void;
  onOpenByokModal: () => void;
  onQuotaChanged?: () => void;
}

export const PromptsPage: React.FC<PromptsPageProps> = ({
  onInspectMeasurement,
  onOpenByokModal,
  onQuotaChanged,
}) => {
  const [prompts, setPrompts] = useState<TrackedPromptItem[]>([]);
  const [quota, setQuota] = useState<QuotaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [brandName, setBrandName] = useState('Crest');
  const [domain, setDomain] = useState('crest.dxora.com');
  const [competitors, setCompetitors] = useState('');
  const region = 'Global';
  const [mode, setMode] = useState<'model_knowledge' | 'web_search'>('model_knowledge');

  const [drawerPrompt, setDrawerPrompt] = useState<TrackedPromptItem | null>(null);
  const [drawerRuns, setDrawerRuns] = useState<MeasurementRunItem[]>([]);

  const load = async () => {
    try {
      const [items, q] = await Promise.all([listPrompts(), getQuotaStatus().catch(() => null)]);
      setPrompts(items);
      if (q) setQuota(q);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load prompts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptText.trim()) return;
    try {
      await createPrompt({
        domain: domain.trim() || 'example.com',
        brand_name: brandName.trim() || 'My Brand',
        prompt_text: promptText.trim(),
        competitors: competitors
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        region,
        mode,
      });
      setPromptText('');
      setShowAdd(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create prompt.');
    }
  };

  const handleRunNow = async (p: TrackedPromptItem) => {
    setRunningId(p.id);
    setError(null);
    try {
      const res = await runPromptNow(p.id, 3);
      await load();
      onQuotaChanged?.();
      if (res.job.status === 'deferred') {
        setError(res.job.reason || 'Quota reached; remaining runs were deferred safely until midnight Pacific.');
      } else if (res.job.status === 'failed') {
        setError(res.job.reason || 'Model unavailable right now. Try another model or add a BYO key.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Run failed.');
    } finally {
      setRunningId(null);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePrompt(id);
      await load();
    } catch {
      // ignore
    }
  };

  const handleInspect = async (p: TrackedPromptItem) => {
    setDrawerPrompt(p);
    try {
      const runs = await listPromptRuns(p.id);
      setDrawerRuns(runs);
    } catch {
      setDrawerRuns([]);
    }
  };

  const quotaExhausted = Boolean(quota && !quota.byok_active && quota.daily_remaining <= 0);

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
            Prompts · Multi-sample tracking
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
            Which buyer questions mention, recommend, or cite you?
          </h1>
          <p className="text-sm text-muted max-w-2xl leading-relaxed">
            One AI answer is noise. Citeline runs each question multiple times and reports Mentioned, Recommended, and Cited rates separately with 95% Wilson intervals.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-signal-fill text-surface hover:bg-signal-hover cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add prompt</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onInspectMeasurement({
                title: 'Prompt Sampling & Wilson Intervals',
                engine: 'Gemini API',
                modelId: 'Dynamically discovered',
                sampleSize: prompts.reduce((acc, p) => acc + p.run_count, 0),
                confidenceInterval: 'Wilson 95% score interval (z = 1.96)',
                dateWindow: 'Weekly cached window',
                methodNote:
                  'Measured via API; may differ from the consumer ChatGPT/Perplexity apps. Only grounded runs can mark Cited with URLs.',
              })
            }
            className="text-xs font-mono px-2.5 py-1.5 rounded-md bg-surface border border-line text-muted hover:text-ink cursor-pointer"
          >
            How was this measured?
          </button>
        </div>
      </div>

      {/* Hosted free-tier data-use & quota status */}
      <div className="bg-surface border border-line rounded-md px-3.5 py-2.5 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong className="text-ink">Hosted free-tier note:</strong> Prompts go to Google&apos;s free tier whose terms may let Google use inputs—write prompts like public buyer questions, never secrets.
        </span>
        <button
          type="button"
          onClick={onOpenByokModal}
          className="inline-flex items-center gap-1 text-signal-text font-medium hover:underline cursor-pointer"
        >
          <KeyRound className="w-3.5 h-3.5" />
          <span>Use your own key (BYOK)</span>
        </button>
      </div>

      {quotaExhausted && (
        <div role="status" className="bg-surface border border-watch rounded-md p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="font-medium text-watch-text">Daily hosted quota used up ({quota?.daily_used}/{quota?.daily_limit})</div>
            <p className="text-muted">
              New hosted runs are queued and deferred safely until midnight Pacific ({quota?.resets_at_pacific}). You can add your own API key anytime to keep running immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenByokModal}
            className="px-3 py-1.5 rounded bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover cursor-pointer"
          >
            Add BYO key
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="bg-surface border border-signal rounded-md p-3 text-xs text-signal-text flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showAdd && (
        <form onSubmit={handleCreate} className="bg-surface border border-line rounded-md p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1 text-xs sm:col-span-2">
              <span className="text-muted">Buyer question</span>
              <input
                type="text"
                required
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="What is the best lightweight analytics tool for indie founders?"
                className="w-full px-3 py-2 rounded border border-line bg-paper text-xs text-ink"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-muted">Run mode</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'model_knowledge' | 'web_search')}
                className="w-full px-3 py-2 rounded border border-line bg-paper text-xs text-ink"
              >
                <option value="model_knowledge">Model knowledge (free tier)</option>
                <option value="web_search">With web search (paid BYOK only)</option>
              </select>
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-muted">Brand name</span>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-1.5 rounded border border-line bg-paper text-xs text-ink"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-muted">Domain</span>
              <input
                type="text"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="w-full px-3 py-1.5 rounded border border-line bg-paper text-xs text-ink"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-muted">Competitors (comma-separated)</span>
              <input
                type="text"
                value={competitors}
                onChange={(e) => setCompetitors(e.target.value)}
                placeholder="Plausible, PostHog"
                className="w-full px-3 py-1.5 rounded border border-line bg-paper text-xs text-ink"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 rounded border border-line text-xs text-muted hover:text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover cursor-pointer"
            >
              Save prompt
            </button>
          </div>
        </form>
      )}

      {/* Prompts Table */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-paper/60 flex items-center justify-between text-xs">
          <span className="font-semibold text-ink">Tracked Buyer Prompts</span>
          <span className="font-mono text-[11px] text-muted">{prompts.length} active prompts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-line text-[10px] font-mono uppercase tracking-wider text-muted">
                <th className="py-2.5 px-4">Buyer Prompt</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Mentioned</th>
                <th className="py-2.5 px-3">Recommended</th>
                <th className="py-2.5 px-3">Cited</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted font-mono">
                    Loading prompts…
                  </td>
                </tr>
              ) : prompts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 px-4 text-center space-y-2">
                    <p className="text-sm font-medium text-ink">No tracked prompts yet</p>
                    <p className="text-xs text-muted">
                      Add a buyer question above or complete onboarding to start sampling.
                    </p>
                  </td>
                </tr>
              ) : (
                prompts.map((p) => (
                  <tr key={p.id} className="border-b border-line last:border-b-0 hover:bg-paper/40">
                    <td className="py-3 px-4 font-medium text-ink max-w-xs">
                      <div>{p.prompt_text}</div>
                      {p.reused_latest && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-mono text-good bg-paper border border-line px-1.5 py-0.5 rounded">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Reused from a recent run</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-muted">
                      {p.mode === 'web_search' ? 'With web search' : 'Model knowledge'}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-ink">
                      {p.run_count === 0 || p.mentioned.rate === null
                        ? '—'
                        : `${Math.round(p.mentioned.rate * 100)}% (${p.mentioned.k}/${p.mentioned.n})`}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-ink">
                      {p.run_count === 0 || p.recommended.rate === null
                        ? '—'
                        : `${Math.round(p.recommended.rate * 100)}% (${p.recommended.k}/${p.recommended.n})`}
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-muted">
                      {p.cited.not_measured || p.cited.rate === null
                        ? 'Not measured'
                        : p.run_count === 0
                        ? '—'
                        : `${Math.round(p.cited.rate * 100)}% (${p.cited.k}/${p.cited.n})`}
                    </td>
                    <td className="py-3 px-3">
                      {p.job_status === 'deferred' ? (
                        <span
                          title={p.job_reason}
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-watch-text"
                        >
                          <Clock className="w-3 h-3" />
                          <span>Deferred</span>
                        </span>
                      ) : p.job_status === 'failed' ? (
                        <span
                          title={p.job_reason}
                          className="text-[11px] font-mono text-signal-text"
                        >
                          Model unavailable
                        </span>
                      ) : (
                        <span className="text-[11px] font-mono text-muted">
                          {p.run_count} runs
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleRunNow(p)}
                        disabled={runningId === p.id}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-line bg-paper text-[11px] font-medium text-ink hover:border-signal cursor-pointer"
                      >
                        {runningId === p.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        <span>Run now</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInspect(p)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-line bg-paper text-[11px] text-ink hover:border-ink/40 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Answers</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        aria-label={`Delete prompt ${p.prompt_text}`}
                        className="inline-flex items-center p-1 rounded border border-line text-muted hover:text-signal-text cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AnswerDrawer
        prompt={drawerPrompt}
        runs={drawerRuns}
        onClose={() => setDrawerPrompt(null)}
      />
    </div>
  );
};
