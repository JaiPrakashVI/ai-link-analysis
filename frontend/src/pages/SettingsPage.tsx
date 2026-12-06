import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Download, FileCheck2, KeyRound, Mail, ShieldCheck, Trash2 } from 'lucide-react';
import {
  type ByokStatus,
  type QuotaStatus,
  deleteByokKey,
  getByokStatus,
  getQuotaStatus,
  saveByokKey,
} from '../lib/measureApi';
import {
  type FactFindingItem,
  type ReferralsSummary,
  checkFacts,
  createReferralSiteKey,
  deleteReferralData,
  getFactsAndFindings,
  getReferralsSummary,
  updateFindingStatus,
  verifyReferralInstall,
} from '../lib/insightApi';
import {
  type DigestPref,
  type DigestPreview,
  deleteAccountData,
  downloadExportFile,
  getDigestPref,
  getDigestPreview,
  updateDigestPref,
} from '../lib/launchApi';
import { useAuth } from '../context/AuthContext';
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

  // Fact sheet & wrong-facts detector state
  const [brandName, setBrandName] = useState('Crest');
  const [foundingYear, setFoundingYear] = useState('2025');
  const [location, setLocation] = useState('');
  const [pricingSummary, setPricingSummary] = useState('Free');
  const [neverClaimsText, setNeverClaimsText] = useState('');
  const [findings, setFindings] = useState<FactFindingItem[]>([]);
  const [checkingFacts, setCheckingFacts] = useState(false);

  // Referral site key & install
  const [referrals, setReferrals] = useState<ReferralsSummary | null>(null);
  const [refDomain, setRefDomain] = useState('crest.dxora.com');
  const [platformTab, setPlatformTab] = useState<'html' | 'vite' | 'wp' | 'shopify'>('html');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  // Weekly digest & Data Rights state
  const { signOut } = useAuth();
  const [digestPref, setDigestPref] = useState<DigestPref>({ email: '', opt_in: false });
  const [digestPreview, setDigestPreview] = useState<DigestPreview | null>(null);
  const [digestMsg, setDigestMsg] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleteStatus, setDeleteStatus] = useState<string | null>(null);

  const load = async () => {
    try {
      const [b, q, f, ref, dp] = await Promise.all([
        getByokStatus().catch(() => ({ configured: false })),
        getQuotaStatus().catch(() => null),
        getFactsAndFindings().catch(() => null),
        getReferralsSummary().catch(() => null),
        getDigestPref().catch(() => null),
      ]);
      setByok(b);
      if (q) setQuota(q);
      if (dp) setDigestPref(dp);
      if (f) {
        if (f.fact_sheet.brand_name) setBrandName(f.fact_sheet.brand_name);
        if (f.fact_sheet.founding_year) setFoundingYear(f.fact_sheet.founding_year);
        if (f.fact_sheet.location) setLocation(f.fact_sheet.location);
        if (f.fact_sheet.pricing_summary) setPricingSummary(f.fact_sheet.pricing_summary);
        if (f.fact_sheet.claims_never_make?.length) setNeverClaimsText(f.fact_sheet.claims_never_make.join('\n'));
        setFindings(f.findings || []);
      }
      if (ref) setReferrals(ref);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveByok = async (e: React.FormEvent) => {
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

  const handleDeleteByok = async () => {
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

  const handleCheckFacts = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckingFacts(true);
    try {
      const out = await checkFacts({
        brand_name: brandName.trim() || 'My Brand',
        founding_year: foundingYear.trim(),
        location: location.trim(),
        pricing_summary: pricingSummary.trim(),
        plans: '',
        key_features: [],
        official_urls: [],
        claims_never_make: neverClaimsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
      });
      setFindings(out.findings || []);
    } finally {
      setCheckingFacts(false);
    }
  };

  const handleFindingStatus = async (id: string, status: 'confirmed' | 'dismissed') => {
    const updated = await updateFindingStatus(id, status);
    setFindings((prev) => prev.map((f) => (f.id === id ? updated : f)));
  };

  const handleCreateSiteKey = async () => {
    if (!refDomain.trim()) return;
    await createReferralSiteKey(refDomain.trim());
    await load();
  };

  const handleVerifyInstall = async () => {
    const sk = referrals?.site_keys?.[0]?.site_key;
    const out = await verifyReferralInstall(sk);
    setVerifyMsg(out.message);
  };

  const handleDeleteReferrals = async () => {
    await deleteReferralData();
    setVerifyMsg('Stored referral aggregates deleted.');
    await load();
  };

  const activeSiteKey = referrals?.site_keys?.[0]?.site_key || 'cit_YOUR_SITE_KEY';
  const snippetTag = `<script defer src="https://citeline.app/snippet/citeline-referrals.min.js" data-site-key="${activeSiteKey}" data-endpoint="https://your-api.onrender.com/collect"></script>`;

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Settings · BYOK, Fact Sheet &amp; Privacy Referrals
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          API keys, verified brand facts, and cookieless referrals
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Manage your quota, encrypted BYOK key, official brand Fact Sheet for contradiction checks, and privacy-first AI referral snippet.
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
              <div className="font-mono text-lg text-ink mt-0.5">{quota.daily_remaining} / {quota.daily_limit} left</div>
            </div>
            <div className="bg-paper border border-line rounded p-3">
              <div className="text-muted">This week (you)</div>
              <div className="font-mono text-lg text-ink mt-0.5">{quota.weekly_remaining} / {quota.weekly_limit} left</div>
            </div>
            <div className="bg-paper border border-line rounded p-3">
              <div className="text-muted">Resets at</div>
              <div className="font-mono text-xs text-ink mt-1">{quota.resets_at_pacific}</div>
              <div className="font-mono text-[11px] text-muted">Local: {new Date(quota.resets_at_utc).toLocaleString()}</div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted">Quota counters load once connected to the backend API.</p>
        )}
      </section>

      {/* Fact Sheet & Wrong-Facts Check */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FileCheck2 className="w-4 h-4 text-signal" />
          <h2 className="text-sm font-semibold text-ink">Fact Sheet &amp; Wrong-Facts Check</h2>
        </div>
        <p className="text-xs text-muted">
          Checks stored and user-pasted AI answers against your verified facts using deterministic rules and fuzzy matching. Corrections always point to pages you control—never deceptive third-party edits.
        </p>

        <form onSubmit={handleCheckFacts} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="block space-y-1">
            <span className="text-muted">Brand name</span>
            <input type="text" value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink" />
          </label>
          <label className="block space-y-1">
            <span className="text-muted">Founding year</span>
            <input type="text" value={foundingYear} onChange={(e) => setFoundingYear(e.target.value)} className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink" />
          </label>
          <label className="block space-y-1">
            <span className="text-muted">Pricing summary</span>
            <input type="text" value={pricingSummary} onChange={(e) => setPricingSummary(e.target.value)} placeholder="Free / $10/mo" className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink" />
          </label>
          <label className="block space-y-1">
            <span className="text-muted">Location</span>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru, India" className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink" />
          </label>
          <label className="block space-y-1 sm:col-span-2">
            <span className="text-muted">Claims we never make (one per line)</span>
            <textarea rows={2} value={neverClaimsText} onChange={(e) => setNeverClaimsText(e.target.value)} placeholder="SOC 2 Type II certified" className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-ink" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" disabled={checkingFacts} className="px-3.5 py-1.5 rounded bg-signal-fill text-surface font-medium cursor-pointer">
              {checkingFacts ? 'Checking answers…' : 'Save Fact Sheet & Scan Answers'}
            </button>
          </div>
        </form>

        {findings.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-line">
            {findings.map((f) => (
              <div key={f.id} className="bg-paper border border-line rounded p-3 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`font-mono text-[10px] uppercase px-1.5 py-0.5 rounded border ${
                      f.finding_class === 'possible_contradiction'
                        ? 'text-signal-text border-signal/40 bg-surface'
                        : f.finding_class === 'matches'
                        ? 'text-good border-good/30 bg-surface'
                        : 'text-watch-text border-watch/30 bg-surface'
                    }`}>
                      {f.finding_class.replace('_', ' ')}
                    </span>
                    <span className="font-mono text-[10px] text-muted">{f.provenance} · {f.status}</span>
                  </div>
                  <div className="space-x-2">
                    <button type="button" onClick={() => handleFindingStatus(f.id, 'confirmed')} className="underline text-ink cursor-pointer">Confirm</button>
                    <button type="button" onClick={() => handleFindingStatus(f.id, 'dismissed')} className="underline text-muted cursor-pointer">Dismiss (this is correct)</button>
                  </div>
                </div>
                <blockquote className="italic text-ink">&ldquo;{f.quote}&rdquo;</blockquote>
                <div className="font-mono text-[11px] text-muted">{f.conflicting_fact}</div>
                <div className="text-[11px] text-muted">{f.guidance}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* AI Referral Snippet & Site Keys */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-signal" />
          <h2 className="text-sm font-semibold text-ink">Cookieless AI Referral Analytics (&lt; 2 KB gzipped)</h2>
        </div>
        <p className="text-xs text-muted">
          No cookies, no localStorage, honors Global Privacy Control and Do Not Track, stores daily aggregates only. Note: Render free-tier cold starts can drop an occasional beacon during wakeups.
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label htmlFor="ref-domain-input" className="sr-only">Site domain for referral tracking</label>
          <input id="ref-domain-input" aria-label="Site domain for referral tracking" type="text" value={refDomain} onChange={(e) => setRefDomain(e.target.value)} className="px-2.5 py-1.5 rounded border border-line bg-paper font-mono text-ink" />
          <button type="button" onClick={handleCreateSiteKey} className="px-3 py-1.5 rounded bg-signal-fill text-surface font-medium cursor-pointer">Create Site Key</button>
          <button type="button" onClick={handleVerifyInstall} className="px-3 py-1.5 rounded border border-line bg-paper text-ink cursor-pointer">Verify Install</button>
          <button type="button" onClick={handleDeleteReferrals} className="px-3 py-1.5 rounded border border-line text-signal-text cursor-pointer">Delete Referral Data</button>
        </div>

        {verifyMsg && <p className="text-xs font-mono text-ink">{verifyMsg}</p>}

        <div className="flex gap-1 text-[11px] font-mono">
          {(['html', 'vite', 'wp', 'shopify'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setPlatformTab(t)}
              className={`px-2 py-1 rounded border cursor-pointer ${platformTab === t ? 'bg-paper border-ink text-ink' : 'border-line text-muted'}`}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        <pre tabIndex={0} aria-label="Referral snippet installation code" className="bg-paper border border-line rounded p-3 text-[11px] font-mono overflow-x-auto text-ink focus:outline-none focus:border-signal">
          <code>
            {platformTab === 'html' && snippetTag}
            {platformTab === 'vite' && `<!-- Add inside index.html <head> -->\n${snippetTag}`}
            {platformTab === 'wp' && `<!-- Theme Header (header.php) or Insert Headers & Footers plugin -->\n${snippetTag}`}
            {platformTab === 'shopify' && `<!-- Online Store -> Themes -> Edit code -> theme.liquid before </head> -->\n${snippetTag}`}
          </code>
        </pre>
      </section>

      {/* BYOK Management */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-signal" />
          <h2 className="text-sm font-semibold text-ink">Bring Your Own Key (BYOK)</h2>
        </div>

        <p className="text-xs text-muted leading-relaxed">
          Keys are encrypted at rest using AES-256-GCM, never logged, and never sent back by the API.
        </p>

        {byok.configured && (
          <div className="bg-paper border border-line rounded-md p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-good" />
              <span>Configured: <code className="font-mono">{byok.provider}</code> ({byok.key_hint})</span>
            </div>
            <button type="button" onClick={handleDeleteByok} disabled={saving} className="inline-flex items-center gap-1 text-signal-text hover:underline cursor-pointer">
              <Trash2 className="w-3.5 h-3.5" /><span>Delete key</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSaveByok} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs space-y-1">
              <span className="text-muted">Provider</span>
              <select value={provider} onChange={(e) => setProvider(e.target.value as 'gemini' | 'openai_compatible')} className="w-full px-3 py-2 rounded border border-line bg-paper text-xs text-ink">
                <option value="gemini">Google Gemini (AI Studio)</option>
                <option value="openai_compatible">OpenAI-compatible (OpenAI, Groq, OpenRouter)</option>
              </select>
            </label>
            {provider === 'openai_compatible' && (
              <label className="block text-xs space-y-1">
                <span className="text-muted">Base URL</span>
                <input type="url" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="https://api.openai.com/v1" className="w-full px-3 py-2 rounded border border-line bg-paper text-xs font-mono text-ink" />
              </label>
            )}
          </div>
          <label className="block text-xs space-y-1">
            <span className="text-muted">API key</span>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIzaSy... or sk-..." className="w-full px-3 py-2 rounded border border-line bg-paper text-xs font-mono text-ink" />
          </label>
          {msg && <p className="text-xs text-good">{msg}</p>}
          {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}
          <button type="submit" disabled={saving || !apiKey.trim()} className="px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer">
            {saving ? 'Validating & Encrypting…' : 'Validate & Save Key'}
          </button>
        </form>
      </section>

      {/* Weekly Digest Preferences & In-App Preview */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-signal" />
          <h2 className="text-sm font-semibold text-ink">Weekly Visibility Digest</h2>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Plain-language weekly summary with no tracking pixels and one-click signed unsubscribe.
          {digestPref.email_delivery_enabled
            ? ' Email delivery is active via Resend.'
            : ' Email sending is disabled right now—use the in-app preview below at $0 cost.'}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={digestPref.opt_in}
              onChange={(e) => setDigestPref((p) => ({ ...p, opt_in: e.target.checked }))}
            />
            <span>Receive weekly digest</span>
          </label>
          <input
            type="email"
            aria-label="Digest email address"
            value={digestPref.email}
            onChange={(e) => setDigestPref((p) => ({ ...p, email: e.target.value }))}
            placeholder="you@example.com"
            className="px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
          />
          <button
            type="button"
            onClick={async () => {
              const saved = await updateDigestPref(digestPref.email, digestPref.opt_in);
              setDigestPref((p) => ({ ...p, ...saved }));
              setDigestMsg(saved.opt_in ? 'Digest preference saved (opted in).' : 'Unsubscribed from weekly digest.');
            }}
            className="px-3 py-1.5 rounded bg-ink text-surface text-xs font-medium cursor-pointer"
          >
            Save preference
          </button>
          <button
            type="button"
            onClick={async () => {
              const prev = await getDigestPreview();
              setDigestPreview(prev);
            }}
            className="px-3 py-1.5 rounded border border-line bg-paper text-xs text-ink cursor-pointer"
          >
            Preview this week&apos;s digest
          </button>
        </div>

        {digestMsg && <p className="text-xs text-good">{digestMsg}</p>}
        {digestPreview && (
          <pre className="bg-paper border border-line rounded p-3 text-[11px] font-mono overflow-x-auto text-ink whitespace-pre-wrap">
            {digestPreview.text}
          </pre>
        )}
      </section>

      {/* Data Rights: Export & Danger Zone */}
      <section className="bg-surface border border-line rounded-lg p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Download className="w-4 h-4 text-ink" />
          <h2 className="text-sm font-semibold text-ink">Your Data &amp; Account Deletion</h2>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => downloadExportFile('json')}
            className="px-3 py-1.5 rounded border border-line bg-paper text-ink hover:border-line-strong cursor-pointer"
          >
            Export All Data (JSON)
          </button>
          <button
            type="button"
            onClick={() => downloadExportFile('csv', 'prompts')}
            className="px-3 py-1.5 rounded border border-line bg-paper text-ink hover:border-line-strong cursor-pointer"
          >
            Export Prompts (CSV)
          </button>
          <button
            type="button"
            onClick={() => downloadExportFile('csv', 'runs')}
            className="px-3 py-1.5 rounded border border-line bg-paper text-ink hover:border-line-strong cursor-pointer"
          >
            Export Runs (CSV)
          </button>
        </div>

        <div className="border-t border-line pt-4 space-y-2">
          <div className="text-xs font-semibold text-signal-text">Danger Zone — Delete account data</div>
          <p className="text-xs text-muted">
            Permanently deletes your prompts, runs, pasted answers, BYOK keys, referral site keys, and active share snapshots. Type <code className="font-mono">DELETE MY ACCOUNT</code> to confirm.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              aria-label="Type DELETE MY ACCOUNT to confirm"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE MY ACCOUNT"
              className="px-2.5 py-1.5 rounded border border-line bg-paper text-xs font-mono text-ink"
            />
            <button
              type="button"
              disabled={deleteConfirm.trim() !== 'DELETE MY ACCOUNT'}
              onClick={async () => {
                try {
                  const res = await deleteAccountData(deleteConfirm);
                  setDeleteStatus(`Deleted all owned records (${JSON.stringify(res.counts)}).`);
                  setDeleteConfirm('');
                  await signOut();
                } catch (e2) {
                  setDeleteStatus(e2 instanceof Error ? e2.message : 'Account deletion failed.');
                }
              }}
              className="px-3 py-1.5 rounded bg-signal-fill text-surface text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              Delete my account and all data
            </button>
          </div>
          {deleteStatus && <p className="text-xs font-mono text-ink">{deleteStatus}</p>}
        </div>
      </section>

      <SupportCard freeChecksLeft={quota?.daily_remaining ?? 10} freeChecksLimit={quota?.daily_limit ?? 10} />
    </div>
  );
};
