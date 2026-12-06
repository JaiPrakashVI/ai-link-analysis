import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  Loader2,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { LogoMark } from '../components/primitives/LogoMark';
import { SupportCard } from '../components/primitives/SupportCard';
import { FixCard } from '../components/audit/FixCard';
import {
  type AuditResult,
  deleteAudit,
  getAudit,
  getShareCardUrl,
  rerenderAuditFixes,
  runAudit,
} from '../lib/auditApi';

function statusBadgeClass(status: string): string {
  if (status === 'pass') return 'text-good border-good/30 bg-paper';
  if (status === 'warn') return 'text-watch-text border-watch/30 bg-paper';
  if (status === 'fail') return 'text-signal-text border-signal/40 bg-paper';
  return 'text-muted border-line bg-paper';
}

export const ResultPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const initialState = (location.state as { initialAudit?: AuditResult } | null)?.initialAudit;

  const [audit, setAudit] = useState<AuditResult | null>(initialState || null);
  const [loading, setLoading] = useState(!initialState);
  const [error, setError] = useState<string | null>(null);
  const [factsOpen, setFactsOpen] = useState(false);
  const [facts, setFacts] = useState<Record<string, string>>(initialState?.user_facts || {});
  const [savingFacts, setSavingFacts] = useState(false);
  const [showBots, setShowBots] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [rerunning, setRerunning] = useState(false);

  // Enforce <meta name="robots" content="noindex"> on public share pages
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  useEffect(() => {
    if (!id) return;
    if (initialState && initialState.id === id) {
      setAudit(initialState);
      setFacts(initialState.user_facts || {});
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    getAudit(id)
      .then((res) => {
        if (!active) return;
        setAudit(res);
        setFacts(res.user_facts || {});
        setError(null);
      })
      .catch(() => {
        if (!active) return;
        setError('This audit result was not found or has been deleted.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, initialState]);

  const handleApplyFacts = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audit) return;
    setSavingFacts(true);
    try {
      const updated = await rerenderAuditFixes(audit.id, facts);
      setAudit(updated);
      setFactsOpen(false);
    } finally {
      setSavingFacts(false);
    }
  };

  const handleRerun = async () => {
    if (!audit) return;
    setRerunning(true);
    try {
      const fresh = await runAudit({
        url: audit.final_url || audit.normalized_url,
        force_refresh: true,
        user_facts: facts,
      });
      navigate(`/r/${fresh.id}`, { state: { initialAudit: fresh } });
    } finally {
      setRerunning(false);
    }
  };

  const handleDelete = async () => {
    if (!audit) return;
    setDeleting(true);
    try {
      await deleteAudit(audit.id);
      navigate('/');
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-sm font-mono text-muted">
          <Loader2 className="w-4 h-4 animate-spin text-signal" />
          <span>Loading audit report…</span>
        </div>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="min-h-screen bg-paper text-ink flex flex-col items-center justify-center p-6 space-y-4">
        <AlertTriangle className="w-8 h-8 text-signal-text" />
        <h1 className="font-display text-2xl text-ink">Audit not found</h1>
        <p className="text-sm text-muted">{error}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Run a new free audit</span>
        </Link>
      </div>
    );
  }

  const severityOrder: Record<string, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
    info: 4,
  };
  const sortedChecks = [...audit.checks].sort((a, b) => {
    const statusWeight = (s: string) => (s === 'fail' ? 0 : s === 'warn' ? 1 : s === 'not-measured' ? 3 : 2);
    const diff = statusWeight(a.status) - statusWeight(b.status);
    if (diff !== 0) return diff;
    return (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9);
  });

  const robotsCheck = audit.checks.find((c) => c.id === 'robots_ai_crawlers');
  const bots = Array.isArray(robotsCheck?.details?.bots)
    ? (robotsCheck?.details?.bots as Array<{ user_agent: string; operator: string; role: string; allowed: boolean }>)
    : [];

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="border-b border-line bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 text-ink">
            <LogoMark showWordmark={false} size={20} />
            <span className="font-display text-lg">Citeline</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRerun}
              disabled={rerunning}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-paper text-xs text-ink hover:border-ink/40 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rerunning ? 'animate-spin' : ''}`} />
              <span>Re-run</span>
            </button>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Link copied' : 'Share link'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Headline Score Banner */}
        <section className="bg-surface border border-line rounded-md p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-muted">
              <span>Rubric {audit.rubric_version}</span>
              <span>·</span>
              <span>Zero LLM calls</span>
              {audit.cached && (
                <>
                  <span>·</span>
                  <span className="text-watch-text">Cached (24h)</span>
                </>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl text-ink break-all">
              {audit.domain || audit.normalized_url}
            </h1>
            <p className="text-xs text-muted flex items-start gap-1.5 max-w-xl">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{audit.disclaimer}</span>
            </p>
          </div>

          <div className="shrink-0 bg-paper border border-line rounded-md px-5 py-4 text-center min-w-[160px]">
            <div className="text-4xl font-display text-ink tabular-nums">
              {audit.score}
              <span className="text-lg text-muted font-sans"> / 100</span>
            </div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted mt-1">
              AI Readiness
            </div>
          </div>
        </section>

        {/* Category Breakdown */}
        <section className="space-y-3">
          <h2 className="text-xs font-mono uppercase tracking-wider text-muted">
            Score Breakdown by Category
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {audit.categories.map((cat) => (
              <div key={cat.id} className="bg-surface border border-line rounded-md p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-ink">{cat.name}</span>
                  <span
                    className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border ${statusBadgeClass(
                      cat.status
                    )}`}
                  >
                    {cat.status}
                  </span>
                </div>
                <div className="text-xs font-mono text-muted">
                  {cat.max_points > 0
                    ? `${cat.points} / ${cat.max_points} pts`
                    : '0 pts (informational)'}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top 3 Deterministic Fixes + Your Facts */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-ink">Top Fixes Ready to Ship</h2>
              <p className="text-xs text-muted">
                Generated deterministically from your scan. Fill &ldquo;Your facts&rdquo; to replace any TODO placeholders.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFactsOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-line bg-surface text-xs font-medium text-ink hover:border-ink/40 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Your facts</span>
            </button>
          </div>

          {factsOpen && (
            <form
              onSubmit={handleApplyFacts}
              className="bg-surface border border-line rounded-md p-4 space-y-3"
            >
              <div className="text-xs font-medium text-ink">
                Customize snippets with your verified brand facts (no AI invented claims)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">Brand name</span>
                  <input
                    type="text"
                    value={facts.brand_name || ''}
                    onChange={(e) => setFacts({ ...facts, brand_name: e.target.value })}
                    placeholder={audit.site_facts?.brand_name || 'Your Brand'}
                    className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="text-muted">Official social / GitHub URL (sameAs)</span>
                  <input
                    type="url"
                    value={facts.same_as_url || ''}
                    onChange={(e) => setFacts({ ...facts, same_as_url: e.target.value })}
                    placeholder="https://github.com/your-org"
                    className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs sm:col-span-2">
                  <span className="text-muted">One-sentence summary</span>
                  <input
                    type="text"
                    value={facts.summary || ''}
                    onChange={(e) => setFacts({ ...facts, summary: e.target.value })}
                    placeholder="What your product or site does in plain words"
                    className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
                  />
                </label>
                <label className="block space-y-1 text-xs sm:col-span-2">
                  <span className="text-muted">Target audience</span>
                  <input
                    type="text"
                    value={facts.audience || ''}
                    onChange={(e) => setFacts({ ...facts, audience: e.target.value })}
                    placeholder="Indie founders, students, small teams"
                    className="w-full px-2.5 py-1.5 rounded border border-line bg-paper text-xs text-ink"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFactsOpen(false)}
                  className="px-3 py-1.5 rounded border border-line text-xs text-muted hover:text-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingFacts}
                  className="px-3 py-1.5 rounded bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover cursor-pointer"
                >
                  {savingFacts ? 'Updating…' : 'Update snippets'}
                </button>
              </div>
            </form>
          )}

          {audit.fixes.length === 0 ? (
            <div className="bg-surface border border-line rounded-md p-5 flex items-center gap-2.5 text-sm text-good">
              <CheckCircle2 className="w-4 h-4" />
              <span>All scored checks passed! No urgent fixes needed.</span>
            </div>
          ) : (
            <div className="space-y-3">
              {audit.fixes.slice(0, 3).map((fix) => (
                <FixCard
                  key={fix.id}
                  fix={fix}
                  onOpenFacts={() => setFactsOpen(true)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Detailed Checks & Crawler Table */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl text-ink">All Checks & Evidence</h2>
          <div className="space-y-3">
            {sortedChecks.map((chk) => (
              <div key={chk.id} className="bg-surface border border-line rounded-md p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-mono uppercase px-1.5 py-0.5 rounded border ${statusBadgeClass(
                        chk.status
                      )}`}
                    >
                      {chk.status}
                    </span>
                    <h3 className="text-sm font-medium text-ink">{chk.title}</h3>
                    {chk.is_heuristic && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-paper border border-line text-muted">
                        Heuristic
                      </span>
                    )}
                  </div>
                  <span className="text-xs font-mono text-muted">
                    {chk.max_points > 0 ? `${chk.points} / ${chk.max_points} pts` : 'Informational'}
                  </span>
                </div>
                <p className="text-xs font-mono text-ink bg-paper border border-line rounded px-2.5 py-1.5">
                  Evidence: {chk.evidence}
                </p>
                <p className="text-xs text-muted leading-relaxed">{chk.why}</p>

                {chk.id === 'robots_ai_crawlers' && bots.length > 0 && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowBots((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-mono text-ink underline cursor-pointer"
                    >
                      {showBots ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <span>{showBots ? 'Hide' : 'Show'} {bots.length} AI crawlers checked</span>
                    </button>
                    {showBots && (
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {bots.map((b) => (
                          <div
                            key={b.user_agent}
                            className="flex items-center justify-between px-2.5 py-1.5 rounded bg-paper border border-line text-xs"
                          >
                            <div>
                              <span className="font-mono text-ink">{b.user_agent}</span>
                              <span className="ml-1.5 text-[10px] text-muted">({b.role})</span>
                            </div>
                            <span
                              className={`font-mono text-[11px] ${
                                b.allowed ? 'text-good' : 'text-signal-text'
                              }`}
                            >
                              {b.allowed ? 'ALLOW' : 'BLOCK'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Share Card Preview + Soft Sign-in + Delete */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <div className="lg:col-span-2 bg-surface border border-line rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-ink">Shareable Score Card (1200×630 PNG)</h2>
              <a
                href={getShareCardUrl(audit.id)}
                download={`citeline-${audit.domain || 'audit'}.png`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-text hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </a>
            </div>
            <img
              src={getShareCardUrl(audit.id)}
              alt={`Citeline AI Readiness score card for ${audit.domain}`}
              className="w-full rounded border border-line bg-paper"
            />
          </div>

          <div className="space-y-4">
            <div className="bg-surface border border-line rounded-md p-4 space-y-3">
              <h3 className="text-sm font-medium text-ink">Track changes over time</h3>
              <p className="text-xs text-muted leading-relaxed">
                Sign in free to save this audit, compare before/after scores when you ship fixes, and test prompts with your own Gemini key.
              </p>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center px-3 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover"
              >
                Sign in to save &amp; track
              </Link>
            </div>

            <div className="bg-surface border border-line rounded-md p-4 space-y-2">
              <h3 className="text-xs font-mono uppercase tracking-wider text-muted">Privacy control</h3>
              <p className="text-xs text-muted">
                Unlisted link (<code className="font-mono">noindex</code>). Delete this result immediately if you scanned by mistake.
              </p>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-line text-xs text-signal-text hover:border-signal cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{deleting ? 'Deleting…' : 'Delete my result'}</span>
              </button>
            </div>
          </div>
        </section>

        <SupportCard freeChecksLeft={10} freeChecksLimit={10} />
      </main>
    </div>
  );
};
