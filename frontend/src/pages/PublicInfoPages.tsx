import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, AlertTriangle, Send } from 'lucide-react';
import { LogoMark } from '../components/primitives/LogoMark';
import { SupportCard } from '../components/primitives/SupportCard';
import { type PublicStatusData, fetchPublicStatus, submitFeedback } from '../lib/launchApi';

const PublicChrome: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="min-h-screen bg-paper text-ink flex flex-col">
    <a href="#main-content" className="skip-link">
      Skip to content
    </a>
    <header className="border-b border-line bg-surface">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2 text-ink">
          <LogoMark showWordmark={false} size={20} />
          <span className="font-display text-lg">Citeline</span>
        </Link>
        <nav aria-label="Public pages" className="flex items-center gap-3 text-xs">
          <Link to="/demo" className="text-muted hover:text-ink">Sample Workspace</Link>
          <Link to="/about" className="text-muted hover:text-ink">About</Link>
          <Link to="/limits" className="text-muted hover:text-ink">Limits</Link>
          <Link to="/" className="px-2.5 py-1 rounded bg-ink text-surface font-medium">
            Free Audit
          </Link>
        </nav>
      </div>
    </header>

    <main id="main-content" className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1 border-b border-line pb-4">
        <h1 className="font-display text-3xl text-ink">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
      <SupportCard freeChecksLeft={10} freeChecksLimit={10} />
    </main>

    <footer className="border-t border-line bg-surface text-xs text-muted py-5 px-4">
      <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <span>Citeline — Free AI Visibility &amp; Readiness</span>
        <div className="flex flex-wrap gap-3">
          <Link to="/privacy" className="hover:text-ink">Privacy (Draft)</Link>
          <Link to="/terms" className="hover:text-ink">Terms (Draft)</Link>
          <Link to="/data-inventory" className="hover:text-ink">Data Inventory</Link>
          <Link to="/accessibility" className="hover:text-ink">Accessibility</Link>
          <Link to="/status" className="hover:text-ink">Status</Link>
          <Link to="/changelog" className="hover:text-ink">Changelog</Link>
          <Link to="/feedback" className="hover:text-ink">Feedback</Link>
        </div>
      </div>
    </footer>
  </div>
);

const DraftLegalNotice: React.FC = () => (
  <div className="bg-surface border border-signal/50 rounded-md p-3.5 text-xs text-ink flex items-start gap-2">
    <AlertTriangle className="w-4 h-4 text-signal shrink-0 mt-0.5" />
    <span>
      <strong>Draft for review with a qualified person — not legal advice.</strong> Update operator entity and jurisdiction contact details before publishing commercially.
    </span>
  </div>
);

export const AboutPage: React.FC = () => (
  <PublicChrome
    title="About Citeline"
    subtitle="Honest AI visibility and readiness measurement for indie founders, small-site owners, creators, and students."
  >
    <div className="space-y-4 text-sm text-ink/90 leading-relaxed">
      <p>
        Most AI visibility dashboards charge enterprise prices while collapsing everything into one mysterious number from single-shot prompts. Citeline exists to give solo builders clear, statistically honest numbers for free.
      </p>
      <div className="bg-surface border border-line rounded-lg p-5 space-y-2">
        <h2 className="font-semibold text-ink">Three separate metrics + 95% intervals</h2>
        <ul className="list-disc pl-5 space-y-1 text-xs text-muted">
          <li><strong>Mentioned:</strong> Your brand or alias appeared in the answer.</li>
          <li><strong>Recommended:</strong> Your product was positively suggested (labeled heuristic when judged automatically).</li>
          <li><strong>Cited with URL:</strong> A grounded API or pasted answer actually linked your domain.</li>
        </ul>
      </div>
      <div className="bg-surface border border-line rounded-lg p-5 space-y-1.5">
        <h2 className="font-semibold text-ink">Strict honesty boundaries</h2>
        <p className="text-xs text-muted">
          Citeline never scrapes consumer ChatGPT, Perplexity, or Google AI Overviews pages. API runs reflect configured API models and sample sizes only.
        </p>
      </div>
    </div>
  </PublicChrome>
);

export const LimitsPage: React.FC = () => (
  <PublicChrome
    title="Free-Tier Limits & Cost Transparency"
    subtitle="How Citeline runs at $0 fixed cost without paid tiers, ads, or feature locks."
  >
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
      <div className="bg-surface border border-line rounded-lg p-4 space-y-1.5">
        <div className="font-mono uppercase text-[10px] text-signal-text">Static AI Readiness Audit</div>
        <p className="text-ink font-medium">Always free · Zero LLM calls</p>
        <p className="text-muted">Runs robots.txt + raw HTML static analysis on Render Free with a 24-hour cache. Rate-limited per IP to prevent abuse.</p>
      </div>
      <div className="bg-surface border border-line rounded-lg p-4 space-y-1.5">
        <div className="font-mono uppercase text-[10px] text-signal-text">Hosted Prompt Runs</div>
        <p className="text-ink font-medium">Shared daily free-tier pool · Resets midnight Pacific</p>
        <p className="text-muted">When hosted free-tier Gemini capacity runs out for the day, bring your own API key (BYOK) in Settings to keep running.</p>
      </div>
      <div className="bg-surface border border-line rounded-lg p-4 space-y-1.5">
        <div className="font-mono uppercase text-[10px] text-signal-text">Infrastructure Caps</div>
        <p className="text-ink font-medium">Vercel Hobby · Render Free · Supabase Free (500 MB DB)</p>
        <p className="text-muted">Render free instances sleep after 15 minutes idle, so the first request may take ~20–40 seconds to wake.</p>
      </div>
      <div className="bg-surface border border-line rounded-lg p-4 space-y-1.5">
        <div className="font-mono uppercase text-[10px] text-signal-text">Donations Never Gate Features</div>
        <p className="text-ink font-medium">Optional tea via buymeatea.in/jaiprakash</p>
        <p className="text-muted">Every feature is unlocked for everyone. Voluntary support only helps cover server upgrades if user demand outgrows free tiers.</p>
      </div>
    </div>
  </PublicChrome>
);

export const PrivacyPage: React.FC = () => (
  <PublicChrome
    title="Privacy Notice"
    subtitle="Plain-language summary of what Citeline stores, why, and how to delete everything."
  >
    <DraftLegalNotice />
    <div className="bg-surface border border-line rounded-lg p-5 space-y-3 text-xs text-ink/90 leading-relaxed">
      <p><strong>1. Public URL scans:</strong> When you scan a URL without signing in, Citeline stores the parsed static check results for 24 hours (plus an anonymous share ID if opened). We do not sell or share URL scan history.</p>
      <p><strong>2. Accounts &amp; Auth:</strong> Sign-in uses Supabase Auth (email magic link or optional Google OAuth). We store only the email and user ID needed to isolate your workspace.</p>
      <p><strong>3. Your API keys (BYOK):</strong> Encrypted at rest with AES-256-GCM on our backend, never written to logs, and never returned after saving.</p>
      <p><strong>4. Cookieless AI Referral Snippet:</strong> Uses zero cookies and zero localStorage, honors Global Privacy Control (GPC) and Do Not Track (DNT), and stores daily aggregate counts only—never IP addresses or visitor IDs.</p>
      <p><strong>5. Your right to export or delete:</strong> Download all your JSON/CSV data or delete your entire account and all associated rows anytime inside Settings.</p>
    </div>
  </PublicChrome>
);

export const TermsPage: React.FC = () => (
  <PublicChrome
    title="Terms of Use"
    subtitle="Plain-language rules for using Citeline."
  >
    <DraftLegalNotice />
    <div className="bg-surface border border-line rounded-lg p-5 space-y-3 text-xs text-ink/90 leading-relaxed">
      <p><strong>1. No warranties:</strong> Citeline is provided as-is on free-tier infrastructure. Availability, speed, and hosted LLM quotas are best-effort.</p>
      <p><strong>2. Acceptable use:</strong> Only audit public sites you own or are authorized to evaluate. Do not probe internal networks, attempt rate-limit evasion, or automate abuse.</p>
      <p><strong>3. No ranking guarantees:</strong> AI answer engine behavior is probabilistic and outside Citeline's control. Metrics report observed API and user-pasted outputs only.</p>
      <p><strong>4. No astroturfing:</strong> Outreach briefs are for genuine, disclosed community participation only—never undisclosed promotion or fake reviews.</p>
    </div>
  </PublicChrome>
);

export const DataInventoryPage: React.FC = () => (
  <PublicChrome
    title="Data Inventory"
    subtitle="Exact data Citeline keeps in Postgres, how long it stays, and how you control it."
  >
    <div className="bg-surface border border-line rounded-lg overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-line bg-paper font-mono text-[11px] text-muted">
          <tr>
            <th className="p-3">Category</th>
            <th className="p-3">Fields Stored</th>
            <th className="p-3">Retention / Control</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          <tr>
            <td className="p-3 font-medium">Static Audits</td>
            <td className="p-3 text-muted">URL, 8 check statuses, evidence snippets</td>
            <td className="p-3 text-muted">24h cache; deletable via API</td>
          </tr>
          <tr>
            <td className="p-3 font-medium">Prompts &amp; Runs</td>
            <td className="p-3 text-muted">Prompt text, model ID, raw answer text, extraction booleans</td>
            <td className="p-3 text-muted">Export JSON/CSV or delete anytime</td>
          </tr>
          <tr>
            <td className="p-3 font-medium">BYOK Key</td>
            <td className="p-3 text-muted">AES-256-GCM ciphertext + last-4 hint</td>
            <td className="p-3 text-muted">One-click key deletion in Settings</td>
          </tr>
          <tr>
            <td className="p-3 font-medium">AI Referrals</td>
            <td className="p-3 text-muted">UTC day, referrer family (e.g., chatgpt), path, integer count</td>
            <td className="p-3 text-muted">Zero IPs/cookies; deletable in Settings</td>
          </tr>
          <tr>
            <td className="p-3 font-medium">Share Snapshots</td>
            <td className="p-3 text-muted">Frozen report JSON, optional expiry timestamp, view count</td>
            <td className="p-3 text-muted">Instant one-click revoke</td>
          </tr>
        </tbody>
      </table>
    </div>
  </PublicChrome>
);

export const AccessibilityPage: React.FC = () => (
  <PublicChrome
    title="Accessibility Statement"
    subtitle="Targeting WCAG 2.2 Level AA across desktop and mobile workflows."
  >
    <div className="bg-surface border border-line rounded-lg p-5 space-y-3 text-xs text-ink/90 leading-relaxed">
      <p><strong>Keyboard navigation:</strong> All routes include a Skip to Content link, visible high-contrast focus outlines (<code className="font-mono">2px solid</code>), ESC handling on dialogs, and a <code className="font-mono">Cmd/Ctrl+K</code> command palette.</p>
      <p><strong>Screen readers &amp; semantics:</strong> Form errors use <code className="font-mono">role="alert"</code>, live scan progress uses <code className="font-mono">aria-live="polite"</code>, and confidence ranges always appear in text—never color alone.</p>
      <p><strong>Reflow &amp; zoom:</strong> Tested at 200% zoom and 320px viewport width without horizontal overflow of primary copy.</p>
      <p>Spotted an issue? Let us know on the <Link to="/feedback" className="text-signal-text hover:underline">Feedback page</Link>.</p>
    </div>
  </PublicChrome>
);

export const ChangelogPage: React.FC = () => (
  <PublicChrome title="Changelog" subtitle="Major milestones shipped in Citeline.">
    <div className="space-y-3 text-xs">
      {[
        { v: 'v0.5 · Launch Kit', d: 'Frozen share snapshots (/s/:token), JSON/CSV/PDF exports, weekly digest preview & signed unsubscribe, demo workspace (/demo), account deletion, CSP & security headers.' },
        { v: 'v0.4 · Insight & Action', d: 'Source Stack taxonomy, prioritized Fix Queue, Fix Event markers & before/after comparisons, wrong-facts detector, prompt drift test, cookieless referral snippet.' },
        { v: 'v0.3 · Measurement Engine', d: 'Multi-run Mentioned / Recommended / Cited tracking with 95% Wilson confidence intervals, BYOK AES-256-GCM encryption, Pacific midnight quota reset, Supabase Postgres persistence.' },
        { v: 'v0.2 · Free AI Readiness Audit', d: 'Zero-LLM static 8-check rubric with SSRF protection, Protego robots.txt evaluation, paste-HTML fallback, and copy-ready schema/llms.txt generator.' },
      ].map((entry) => (
        <div key={entry.v} className="bg-surface border border-line rounded-lg p-4 space-y-1">
          <div className="font-mono font-semibold text-ink">{entry.v}</div>
          <p className="text-muted">{entry.d}</p>
        </div>
      ))}
    </div>
  </PublicChrome>
);

export const FeedbackPage: React.FC = () => {
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    try {
      await submitFeedback(message, window.location.pathname);
      setSent(true);
      setMessage('');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not send feedback.');
    }
  };

  return (
    <PublicChrome title="Feedback" subtitle="Report a bug, inaccurate check, or feature suggestion.">
      <form onSubmit={handleSubmit} className="bg-surface border border-line rounded-lg p-5 space-y-3">
        <label className="block text-xs space-y-1">
          <span className="text-muted">Your message (min 4 characters)</span>
          <textarea
            rows={4}
            required
            minLength={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tell us which URL or screen you tested and what happened…"
            className="w-full px-3 py-2 rounded border border-line bg-paper text-xs text-ink"
          />
        </label>
        {sent && (
          <p className="text-xs text-good inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Thanks! Your note has been recorded.
          </p>
        )}
        {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}
        <div>
          <button
            type="submit"
            disabled={message.trim().length < 4}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send feedback</span>
          </button>
        </div>
      </form>
    </PublicChrome>
  );
};

export const StatusPage: React.FC = () => {
  const [status, setStatus] = useState<PublicStatusData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetchPublicStatus()
      .then(setStatus)
      .catch(() => setErr('Backend status unreachable right now (Render free tier may be waking up).'));
  }, []);

  return (
    <PublicChrome title="Service Status" subtitle="Live feature availability and emergency kill-switch flags.">
      {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}
      {status && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="bg-surface border border-line rounded-lg p-4 space-y-1">
            <div className="font-mono uppercase text-[10px] text-muted">Static AI Audit</div>
            <div className={`font-semibold ${status.audit_paused ? 'text-signal-text' : 'text-good'}`}>
              {status.audit_paused ? 'Temporarily Paused' : 'Operational'}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-lg p-4 space-y-1">
            <div className="font-mono uppercase text-[10px] text-muted">Hosted LLM Checks</div>
            <div className={`font-semibold ${status.hosted_llm_paused ? 'text-signal-text' : 'text-good'}`}>
              {status.hosted_llm_paused ? 'Paused (Use BYOK)' : 'Operational'}
            </div>
          </div>
          <div className="bg-surface border border-line rounded-lg p-4 space-y-1">
            <div className="font-mono uppercase text-[10px] text-muted">Weekly Email Digests</div>
            <div className="font-semibold text-ink">
              {status.email_delivery_enabled ? 'Email + In-App Preview' : 'In-App Preview Only'}
            </div>
          </div>
        </div>
      )}
    </PublicChrome>
  );
};

export const NotFoundPage: React.FC = () => (
  <PublicChrome title="404 — Page Not Found" subtitle="That route does not exist on Citeline.">
    <div className="bg-surface border border-line rounded-lg p-5 space-y-3 text-xs">
      <p className="text-muted">Check the URL or jump to one of the main entry points:</p>
      <div className="flex flex-wrap gap-3">
        <Link to="/" className="text-signal-text font-medium hover:underline">Run Free Audit</Link>
        <Link to="/demo" className="text-ink hover:underline">Try Sample Workspace</Link>
        <Link to="/overview" className="text-ink hover:underline">Go to Overview</Link>
      </div>
    </div>
  </PublicChrome>
);
