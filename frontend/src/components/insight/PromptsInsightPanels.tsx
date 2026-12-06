import React, { useState } from 'react';
import { Activity, AlertTriangle, ClipboardPaste, GitCompare, Loader2, X } from 'lucide-react';
import type { TrackedPromptItem } from '../../lib/measureApi';
import {
  compareTwoPages,
  estimateDriftTest,
  pasteRealAnswer,
  runDriftTest,
} from '../../lib/insightApi';

interface PasteAnswerModalProps {
  prompt: TrackedPromptItem | null;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

export const PasteAnswerModal: React.FC<PasteAnswerModalProps> = ({ prompt, onClose, onSaved }) => {
  const [appName, setAppName] = useState('ChatGPT Web');
  const [observedDate, setObservedDate] = useState(new Date().toISOString().slice(0, 10));
  const [answerText, setAnswerText] = useState('');
  const [citedUrlsText, setCitedUrlsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!prompt) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (answerText.trim().length < 10) {
      setErr('Paste at least 10 characters of the answer.');
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const urls = citedUrlsText
        .split(/\r?\n|,/)
        .map((u) => u.trim())
        .filter(Boolean);
      await pasteRealAnswer({
        prompt_id: prompt.id,
        app_name: appName,
        observed_date: observedDate,
        answer_text: answerText.trim(),
        cited_urls: urls,
      });
      onSaved(`Saved user-pasted answer from ${appName} (0 quota used). Check Sources for extracted domains.`);
      onClose();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to save pasted answer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Paste a real AI answer" className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <ClipboardPaste className="w-4 h-4 text-signal" />
            <h2 className="text-sm font-semibold text-ink">Paste a Real Answer (0 quota)</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close paste modal" className="p-1 text-muted hover:text-ink cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-muted bg-paper border border-line rounded p-2.5">
          <strong>Provenance: user-pasted · Single user-provided sample.</strong> Paste answers from ChatGPT, Perplexity, or Claude apps. Never paste private or confidential data.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-muted">App / Engine used</span>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-muted">Date observed</span>
              <input
                type="date"
                value={observedDate}
                onChange={(e) => setObservedDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-muted">Answer text</span>
            <textarea
              rows={5}
              required
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Paste the exact answer you observed..."
              className="w-full px-2.5 py-2 rounded border border-line bg-paper text-ink"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-muted">Cited URLs (one per line, optional)</span>
            <textarea
              rows={3}
              value={citedUrlsText}
              onChange={(e) => setCitedUrlsText(e.target.value)}
              placeholder="https://reddit.com/r/..."
              className="w-full px-2.5 py-2 rounded border border-line bg-paper font-mono text-ink"
            />
          </label>

          {err && <p role="alert" className="text-signal-text">{err}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-line text-muted hover:text-ink cursor-pointer">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-3 py-1.5 rounded bg-signal-fill text-surface font-medium hover:bg-signal-hover cursor-pointer">
              {saving ? 'Analyzing…' : 'Analyze & Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ComparePagesModalProps {
  prompt: TrackedPromptItem | null;
  onClose: () => void;
}

export const ComparePagesModal: React.FC<ComparePagesModalProps> = ({ prompt, onClose }) => {
  const [yourUrl, setYourUrl] = useState(prompt ? `https://${prompt.domain}` : '');
  const [compUrl, setCompUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{
    diffs: Array<{ area: string; plain_summary: string; hypothesis: string }>;
    honesty_note: string;
  } | null>(null);

  if (!prompt) return null;

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!yourUrl.trim() || !compUrl.trim()) return;
    setLoading(true);
    setErr(null);
    try {
      const out = await compareTwoPages({
        prompt_id: prompt.id,
        your_url: yourUrl.trim(),
        competitor_url: compUrl.trim(),
      });
      setRes(out);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Comparison failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Compare your page against cited competitor" className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-surface border border-line rounded-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-signal" />
            <h2 className="text-sm font-semibold text-ink">What They Have That You Don&apos;t (0 LLM calls)</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close compare modal" className="p-1 text-muted hover:text-ink cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCompare} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="block space-y-1">
            <span className="text-muted">Your page URL</span>
            <input type="url" required value={yourUrl} onChange={(e) => setYourUrl(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-line bg-paper font-mono text-ink" />
          </label>
          <label className="block space-y-1">
            <span className="text-muted">Cited competitor / article URL</span>
            <input type="url" required value={compUrl} onChange={(e) => setCompUrl(e.target.value)} placeholder="https://competitor.com/guide" className="w-full px-2.5 py-1.5 rounded border border-line bg-paper font-mono text-ink" />
          </label>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" disabled={loading} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-signal-fill text-surface font-medium cursor-pointer">
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Compare Structure</span>
            </button>
          </div>
        </form>

        {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}

        {res && (
          <div className="space-y-3">
            <p className="text-xs text-muted bg-paper border border-line rounded p-2.5">{res.honesty_note}</p>
            {res.diffs.map((d, idx) => (
              <div key={idx} className="bg-paper border border-line rounded p-3 space-y-1 text-xs">
                <div className="font-mono text-[10px] uppercase text-signal-text">{d.area}</div>
                <div className="font-medium text-ink">{d.plain_summary}</div>
                <div className="text-muted">{d.hypothesis}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface DriftModalProps {
  prompt: TrackedPromptItem | null;
  onClose: () => void;
  onQuotaChanged?: () => void;
}

export const DriftModal: React.FC<DriftModalProps> = ({ prompt, onClose, onQuotaChanged }) => {
  const [estimating, setEstimating] = useState(false);
  const [running, setRunning] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<{
    cost: { summary: string; fits_daily_quota: boolean };
    variants: Array<{ level: string; label: string; prompt_text: string }>;
  } | null>(null);
  const [result, setResult] = useState<{
    levels: Array<{ level: string; label: string; mentioned: { k: number; n: number; rate: number } }>;
    robustness: { plain_text: string };
    n_warning: string;
  } | null>(null);

  if (!prompt) return null;

  const handleEstimate = async () => {
    setEstimating(true);
    setErr(null);
    try {
      const out = await estimateDriftTest(prompt.id, 1);
      setEstimate(out);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Estimate failed.');
    } finally {
      setEstimating(false);
    }
  };

  const handleConfirmRun = async () => {
    setRunning(true);
    setErr(null);
    try {
      const out = await runDriftTest(prompt.id, 1);
      setResult(out);
      onQuotaChanged?.();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Drift test failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Prompt drift test" className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-surface border border-line rounded-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-signal" />
            <h2 className="text-sm font-semibold text-ink">Prompt Drift Test (L1–L5 Sensitivity)</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close drift modal" className="p-1 text-muted hover:text-ink cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-muted">
          Tests how stable your mentions are when buyers rephrase <strong className="text-ink">&ldquo;{prompt.prompt_text}&rdquo;</strong> across 5 wording distances (L1 minor tweak to L5 conversational).
        </p>

        {!estimate && !result && (
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-line text-xs text-muted cursor-pointer">
              Cancel
            </button>
            <button type="button" onClick={handleEstimate} disabled={estimating} className="px-3 py-1.5 rounded bg-signal-fill text-surface text-xs font-medium cursor-pointer">
              {estimating ? 'Calculating cost…' : 'Preview L1–L5 Variants & Cost'}
            </button>
          </div>
        )}

        {estimate && !result && (
          <div className="space-y-3 text-xs">
            <div className="bg-paper border border-line rounded p-3 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-watch-text shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-ink">Cost estimate: {estimate.cost.summary}</div>
                <div className="text-muted">Confirm below to run through the quota scheduler, or cancel with 0 calls spent.</div>
              </div>
            </div>
            <ul className="space-y-1.5">
              {estimate.variants.map((v) => (
                <li key={v.level} className="bg-paper border border-line rounded px-2.5 py-1.5">
                  <span className="font-mono text-signal-text mr-2">{v.level} ({v.label}):</span>
                  <span className="text-ink">{v.prompt_text}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={onClose} className="px-3 py-1.5 rounded border border-line text-muted cursor-pointer">
                Cancel (0 calls)
              </button>
              <button type="button" onClick={handleConfirmRun} disabled={running || !estimate.cost.fits_daily_quota} className="px-3 py-1.5 rounded bg-signal-fill text-surface font-medium disabled:opacity-50 cursor-pointer">
                {running ? 'Running L1–L5…' : 'Confirm & Run Drift Test'}
              </button>
            </div>
          </div>
        )}

        {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}

        {result && (
          <div className="space-y-3 text-xs">
            <div className="bg-paper border border-line rounded p-3">
              <div className="font-medium text-ink">{result.robustness.plain_text}</div>
              <div className="text-muted mt-1">{result.n_warning}</div>
            </div>
            <div className="space-y-2">
              {result.levels.map((lv) => (
                <div key={lv.level} className="flex items-center justify-between bg-paper border border-line rounded px-3 py-2">
                  <div>
                    <span className="font-mono text-ink mr-2">{lv.level}</span>
                    <span className="text-muted">{lv.label}</span>
                  </div>
                  <span className="font-mono text-ink">
                    {Math.round(lv.mentioned.rate * 100)}% ({lv.mentioned.k}/{lv.mentioned.n})
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
