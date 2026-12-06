import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileCode2,
  Loader2,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';
import { LogoMark } from '../components/primitives/LogoMark';
import { SupportCard } from '../components/primitives/SupportCard';
import { AuditApiError, runAudit } from '../lib/auditApi';
import { useAuth } from '../context/AuthContext';

const SCAN_STEPS = [
  'Validating URL & resolving public IP (SSRF check)',
  'Checking robots.txt AI crawler rules & llms.txt',
  'Fetching raw HTML without running JavaScript',
  'Running 8 static AI readiness checks',
  'Generating ready-to-copy fixes & share card',
];

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [url, setUrl] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [showPasteHtml, setShowPasteHtml] = useState(false);
  const [htmlOverride, setHtmlOverride] = useState('');
  const [scanning, setScanning] = useState(false);
  const [slowWakeup, setSlowWakeup] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!scanning) {
      setSlowWakeup(false);
      setActiveStep(0);
      return;
    }
    const wakeTimer = setTimeout(() => setSlowWakeup(true), 3200);
    const stepTimer = setInterval(() => {
      setActiveStep((prev) => (prev < SCAN_STEPS.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => {
      clearTimeout(wakeTimer);
      clearInterval(stepTimer);
    };
  }, [scanning]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) {
      setError('Enter a website URL to scan (for example, crest.dxora.com).');
      return;
    }
    setError(null);
    setScanning(true);
    try {
      const res = await runAudit({
        url: url.trim(),
        html_override: showPasteHtml && htmlOverride.trim() ? htmlOverride : undefined,
        hp_field: honeypot,
      });
      navigate(`/r/${res.id}`, { state: { initialAudit: res } });
    } catch (err) {
      if (err instanceof AuditApiError) {
        setError(err.message);
        if (err.code === 'FETCH_BLOCKED' || err.code === 'TARGET_HTTP_ERROR') {
          setShowPasteHtml(true);
        }
      } else {
        setError('Could not complete the scan. Check the URL and try again.');
      }
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      {/* Top Bar */}
      <header className="border-b border-line bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <LogoMark showWordmark={false} size={22} />
            <span className="font-display text-xl tracking-tight">Citeline</span>
            <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-paper border border-line text-muted">
              Free · Zero-LLM Audit
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-3 text-xs font-medium">
            <Link
              to="/demo"
              className="text-muted hover:text-ink px-2 py-1 rounded"
            >
              Sample Workspace
            </Link>
            <Link
              to="/styleguide"
              className="hidden sm:inline text-muted hover:text-ink px-2 py-1 rounded"
            >
              Rubric &amp; UI
            </Link>
            {user ? (
              <Link
                to="/overview"
                className="px-3 py-1.5 rounded-md bg-signal-fill text-surface hover:bg-signal-hover"
              >
                Open Workspace
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-md border border-line bg-paper text-ink hover:border-ink/40"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-14">
        {/* Hero & Single URL Input */}
        <section className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-muted">
            <ShieldCheck className="w-3.5 h-3.5 text-signal" />
            <span>Free AI Readiness Check · No signup · Audits don&apos;t use your daily AI checks</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl text-ink leading-[1.08] tracking-tight">
            See if AI answer engines can read, trust, and cite your site.
          </h1>

          <p className="text-base text-muted leading-relaxed max-w-2xl">
            Built for indie founders, small-site owners, creators, and students. Enter any public URL to check{' '}
            <code className="font-mono text-xs bg-surface px-1 py-0.5 border border-line rounded">robots.txt</code>,
            raw HTML visibility, JSON-LD schema, and answer-readiness—and get ready-to-copy fixes in seconds.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            {/* Honeypot field hidden from screen readers and keyboard users */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="hp-website-confirm">Leave this blank</label>
              <input
                id="hp-website-confirm"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <label htmlFor="landing-url-input" className="sr-only">
                Website URL to audit
              </label>
              <input
                id="landing-url-input"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://yoursite.com or crest.dxora.com"
                disabled={scanning}
                className="flex-1 px-3.5 py-2.5 rounded-md border border-line bg-surface text-sm font-mono text-ink placeholder:text-muted/70 focus:outline-none focus:border-signal"
              />
              <button
                type="submit"
                disabled={scanning}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-signal-fill text-surface text-sm font-medium hover:bg-signal-hover disabled:opacity-70 cursor-pointer"
              >
                {scanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Scanning…</span>
                  </>
                ) : (
                  <>
                    <span>Run Free Audit</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setUrl('https://crest.dxora.com')}
                  className="underline hover:text-ink cursor-pointer"
                >
                  Try sample: crest.dxora.com
                </button>
                <button
                  type="button"
                  onClick={() => setShowPasteHtml((v) => !v)}
                  className="underline hover:text-ink cursor-pointer"
                >
                  {showPasteHtml ? 'Hide Paste HTML' : 'Site blocks bots? Paste HTML instead'}
                </button>
              </div>
              <span className="font-mono text-[11px]">Zero LLM calls · Deterministic rubric v1.0</span>
            </div>

            {showPasteHtml && (
              <div className="bg-surface border border-line rounded-md p-3 space-y-2">
                <label htmlFor="paste-html-input" className="block text-xs font-medium text-ink">
                  Paste raw HTML (optional fallback if your host blocks automated crawlers)
                </label>
                <textarea
                  id="paste-html-input"
                  rows={5}
                  value={htmlOverride}
                  onChange={(e) => setHtmlOverride(e.target.value)}
                  placeholder="<!doctype html><html>..."
                  className="w-full px-3 py-2 rounded border border-line bg-paper text-xs font-mono text-ink focus:outline-none focus:border-signal"
                />
              </div>
            )}
          </form>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 bg-surface border border-signal rounded-md p-3 text-xs text-signal-text"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {scanning && (
            <div
              aria-live="polite"
              className="bg-surface border border-line rounded-md p-4 space-y-3"
            >
              <div className="flex items-center justify-between text-xs font-mono text-muted">
                <span>SCAN PROGRESS</span>
                {slowWakeup && (
                  <span className="text-watch-text">
                    Waking free Render server (~20–40s on cold start)…
                  </span>
                )}
              </div>
              <ul className="space-y-2">
                {SCAN_STEPS.map((label, idx) => {
                  const done = idx < activeStep;
                  const current = idx === activeStep;
                  return (
                    <li key={label} className="flex items-center gap-2.5 text-xs">
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-good shrink-0" />
                      ) : current ? (
                        <Loader2 className="w-4 h-4 text-signal animate-spin shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full border border-line shrink-0" />
                      )}
                      <span className={done || current ? 'text-ink' : 'text-muted'}>{label}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>

        {/* Honest Disclosure: What we measure vs What we don't */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-surface border border-line rounded-md p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-good">
              <ClipboardCheck className="w-4 h-4" />
              <span>What this free audit measures</span>
            </div>
            <ul className="text-sm text-ink/90 space-y-1.5 leading-relaxed">
              <li>• Whether AI search bots (OAI-SearchBot, Claude-SearchBot, PerplexityBot) are allowed in <code className="font-mono text-xs">robots.txt</code>.</li>
              <li>• Whether your main copy is visible in raw HTML without waiting for JavaScript.</li>
              <li>• Complete JSON-LD / Microdata schema, answer-first formatting, entity clarity, and canonical/meta hygiene.</li>
            </ul>
          </div>

          <div className="bg-surface border border-line rounded-md p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-watch-text">
              <FileCode2 className="w-4 h-4" />
              <span>What it does NOT claim</span>
            </div>
            <ul className="text-sm text-ink/90 space-y-1.5 leading-relaxed">
              <li>• A high score does <strong>not</strong> guarantee citations or higher rankings in ChatGPT, Claude, or Perplexity.</li>
              <li>• Blocking AI training bots (<code className="font-mono text-xs">GPTBot</code>, <code className="font-mono text-xs">ClaudeBot</code>) never lowers your score.</li>
              <li>• Missing <code className="font-mono text-xs">/llms.txt</code> or PageSpeed API keys never penalizes your score.</li>
            </ul>
          </div>
        </section>

        {/* 3 Simple Steps */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl text-ink">How it works in 3 plain steps</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              {
                num: '01',
                title: 'Scan any public URL',
                body: 'No signup, no credit card, and zero LLM tokens spent. Cached for 24h to stay fast and respectful.',
              },
              {
                num: '02',
                title: 'See exact evidence',
                body: 'Every pass, warn, or fail shows what we actually found in your HTML, headers, or robots.txt.',
              },
              {
                num: '03',
                title: 'Copy & ship the fix',
                body: 'Fill in your real brand facts once to get copy-ready JSON-LD, robots.txt, and FAQ diffs.',
              },
            ].map((step) => (
              <div key={step.num} className="bg-surface border border-line rounded-md p-4 space-y-1.5">
                <div className="text-xs font-mono text-signal-text">{step.num}</div>
                <h3 className="text-sm font-medium text-ink">{step.title}</h3>
                <p className="text-xs text-muted leading-relaxed">{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Visible FAQ matching index.html FAQPage JSON-LD */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl text-ink">Frequently asked questions</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                q: 'Does Citeline guarantee more citations in ChatGPT or Perplexity?',
                a: 'No. Static readiness checks help AI search bots read your page, and prompt runs show 95% confidence ranges from configured APIs and pasted answers—never consumer traffic guarantees.',
              },
              {
                q: 'Is Citeline really free without paid tiers or feature gating?',
                a: 'Yes. Citeline runs on free-tier infrastructure and voluntary donations. Donations never unlock extra features or priority.',
              },
              {
                q: 'Can I test prompts with my own Gemini or OpenAI-compatible API key?',
                a: 'Yes. You can add your own API key in Settings. Keys are encrypted at rest with AES-256-GCM, never logged, and never returned.',
              },
            ].map((item) => (
              <div key={item.q} className="bg-surface border border-line rounded-md p-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-ink">{item.q}</h3>
                <p className="text-xs text-muted leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        <SupportCard freeChecksLeft={10} freeChecksLimit={10} />
      </main>

      <footer className="border-t border-line bg-surface text-xs text-muted py-5 px-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <span>Citeline — Free, honest AI visibility for solo builders</span>
          <div className="flex flex-wrap gap-3">
            <Link to="/demo" className="hover:text-ink">Sample Workspace</Link>
            <Link to="/about" className="hover:text-ink">About</Link>
            <Link to="/limits" className="hover:text-ink">Limits</Link>
            <Link to="/privacy" className="hover:text-ink">Privacy (Draft)</Link>
            <Link to="/terms" className="hover:text-ink">Terms (Draft)</Link>
            <Link to="/data-inventory" className="hover:text-ink">Data Inventory</Link>
            <Link to="/accessibility" className="hover:text-ink">Accessibility</Link>
            <Link to="/status" className="hover:text-ink">Status</Link>
            <Link to="/feedback" className="hover:text-ink">Feedback</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
