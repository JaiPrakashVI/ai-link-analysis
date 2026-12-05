import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import {
  type ByokStatus,
  type QuotaStatus,
  deleteByokKey,
  getByokStatus,
  getQuotaStatus,
  saveByokKey,
} from '../lib/measureApi';
import { SupportCard } from '../components/primitives/SupportCard';

interface SettingsPageProps {
  onQuotaChanged?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onQuotaChanged }) => {
  const [byok, setByok] = useState<ByokStatus>({ configured: false });
  const [quota, setQuota] = useState<QuotaStatus | null>(null);
  const [provider, setProvider] = useState<'gemini' | 'openai_compatible'>('gemini');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    try {
      const [b, q] = await Promise.all([
        getByokStatus().catch(() => ({ configured: false })),
        getQuotaStatus().catch(() => null),
      ]);
      setByok(b);
      if (q) setQuota(q);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      const saved = await saveByokKey({
        provider,
        api_key: apiKey.trim(),
        base_url: provider === 'openai_compatible' ? baseUrl.trim() : '',
      });
      setByok(saved);
      setApiKey('');
      setMsg('API key validated, encrypted with AES-256-GCM, and saved.');
      onQuotaChanged?.();
      await load();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Failed to validate key.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteByokKey();
      setByok({ configured: false });
      setMsg('BYOK key deleted.');
      onQuotaChanged?.();
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Settings · BYOK &amp; Free Quota
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          API keys, quota reset schedule, and privacy
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Citeline runs on a free hosted Gemini allowance that resets daily at midnight Pacific. Bring your own key anytime for higher volume or custom providers.
        </p>
      </div>

      {/* Quota Status Card */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
          <ShieldCheck className="w-4 h-4 text-good" />
          <span>Hosted Quota Status</span>
        </div>
        {quota ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-paper border border-line rounded p-3">
              <div className="text-muted">Today (you)</div>
              <div className="font-mono text-lg text-ink mt-0.5">
                {quota.daily_remaining} / {quota.daily_limit} left
              </div>
            </div>
            <div className="bg-paper border border-line rounded p-3">
              <div className="text-muted">This week (you)</div>
              <div className="font-mono text-lg text-ink mt-0.5">
                {quota.weekly_remaining} / {quota.weekly_limit} left
              </div>
            </div>
            <div className="bg-paper border border-line rounded p-3">
              <div className="text-muted">Resets at</div>
              <div className="font-mono text-xs text-ink mt-1">{quota.resets_at_pacific}</div>
              <div className="font-mono text-[11px] text-muted">
                Local: {new Date(quota.resets_at_utc).toLocaleString()}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted">
            Quota counters load once connected to the backend API. Free static audits never consume AI check quota.
          </p>
        )}
      </section>

      {/* BYOK Management */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-signal" />
          <h2 className="text-sm font-semibold text-ink">Bring Your Own Key (BYOK)</h2>
        </div>

        <p className="text-xs text-muted leading-relaxed">
          Keys are encrypted at rest using AES-256-GCM, never logged, and never sent back by the API.
          Note: prompts sent via hosted free keys go to Google&apos;s free tier (inputs may improve Google products); never enter secrets in prompts.
        </p>

        {byok.configured && (
          <div className="bg-paper border border-line rounded-md p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-good" />
              <span>
                Configured: <code className="font-mono">{byok.provider}</code> ({byok.key_hint})
              </span>
            </div>
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="inline-flex items-center gap-1 text-signal-text hover:underline cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete key</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs space-y-1">
              <span className="text-muted">Provider</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as 'gemini' | 'openai_compatible')}
                className="w-full px-3 py-2 rounded border border-line bg-paper text-xs text-ink"
              >
                <option value="gemini">Google Gemini (AI Studio)</option>
                <option value="openai_compatible">OpenAI-compatible (OpenAI, Groq, OpenRouter)</option>
              </select>
            </label>

            {provider === 'openai_compatible' && (
              <label className="block text-xs space-y-1">
                <span className="text-muted">Base URL</span>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.openai.com/v1"
                  className="w-full px-3 py-2 rounded border border-line bg-paper text-xs font-mono text-ink"
                />
              </label>
            )}
          </div>

          <label className="block text-xs space-y-1">
            <span className="text-muted">API key</span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy... or sk-..."
              className="w-full px-3 py-2 rounded border border-line bg-paper text-xs font-mono text-ink"
            />
          </label>

          {msg && <p className="text-xs text-good">{msg}</p>}
          {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}

          <button
            type="submit"
            disabled={saving || !apiKey.trim()}
            className="px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Validating & Encrypting…' : 'Validate & Save Key'}
          </button>
        </form>
      </section>

      <SupportCard
        freeChecksLeft={quota?.daily_remaining ?? 10}
        freeChecksLimit={quota?.daily_limit ?? 10}
      />
    </div>
  );
};
