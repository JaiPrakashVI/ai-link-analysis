import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { type DemoWorkspaceData, fetchDemoWorkspace } from '../lib/launchApi';
import { LogoMark } from '../components/primitives/LogoMark';
import { SupportCard } from '../components/primitives/SupportCard';

function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

export const DemoWorkspacePage: React.FC = () => {
  const [demo, setDemo] = useState<DemoWorkspaceData | null>(null);
  const [tab, setTab] = useState<'overview' | 'prompts' | 'sources' | 'fix'>('overview');
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetchDemoWorkspace()
      .then(setDemo)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Could not load demo workspace.'));
  }, []);

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="border-b border-line bg-surface">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 text-ink">
            <LogoMark showWordmark={false} size={20} />
            <span className="font-display text-lg">Citeline</span>
            <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-paper border border-signal/40 text-signal-text">
              Sample Data
            </span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link to="/" className="text-muted hover:text-ink">
              Scan your site
            </Link>
            <Link
              to="/login"
              className="px-3 py-1.5 rounded bg-signal-fill text-surface font-medium hover:bg-signal-hover"
            >
              Sign in free
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Persistent Sample Data Banner */}
        <div className="bg-surface border border-signal/40 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-signal-text">
              <Sparkles className="w-3.5 h-3.5" /> Read-only sample workspace
            </div>
            <p className="text-xs text-muted">
              {demo?.honesty_label ||
                'Sample Data — illustrative example showing 95% Wilson ranges and plain-language fixes.'}
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-ink text-surface text-xs font-medium hover:bg-ink/90"
          >
            <span>Test your own URL</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {err && <p role="alert" className="text-xs text-signal-text">{err}</p>}

        {demo && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-3xl text-ink">{demo.brand_name}</h1>
                <p className="text-xs font-mono text-muted">{demo.domain}</p>
              </div>

              <div className="flex items-center gap-1 bg-surface border border-line rounded-md p-1 text-xs">
                {(['overview', 'prompts', 'sources', 'fix'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`px-3 py-1 rounded capitalize cursor-pointer ${
                      tab === t ? 'bg-ink text-surface font-medium' : 'text-muted hover:text-ink'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {tab === 'overview' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: 'Mentioned (Sample Data)',
                      rate: demo.overview.headline.mentioned_rate,
                      ci: demo.overview.headline.mentioned_interval,
                    },
                    {
                      label: 'Recommended (Sample Data)',
                      rate: demo.overview.headline.recommended_rate,
                      ci: demo.overview.headline.recommended_interval,
                    },
                    {
                      label: 'Cited with URL (Sample Data)',
                      rate: demo.overview.headline.cited_rate,
                      ci: demo.overview.headline.cited_interval,
                    },
                  ].map((card) => (
                    <div key={card.label} className="bg-surface border border-line rounded-lg p-4 space-y-1">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
                        {card.label}
                      </div>
                      <div className="text-2xl font-mono font-semibold text-ink">
                        {pct(card.rate)}
                      </div>
                      <div className="text-[11px] text-muted">
                        95% Wilson CI: {pct(card.ci[0])}–{pct(card.ci[1])} · n={demo.overview.headline.sample_n}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-surface border border-line rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-ink">Top 3 Actions (Sample Data)</h2>
                    <span className="text-[11px] font-mono text-muted">
                      Competitors: {demo.overview.competitors.join(', ')}
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {demo.overview.top_actions.map((a, i) => (
                      <div key={i} className="bg-paper border border-line rounded-md p-3 space-y-1">
                        <div className="flex items-center justify-between text-xs font-medium text-ink">
                          <span>{i + 1}. {a.title}</span>
                          <span className="font-mono text-muted">{a.effort}</span>
                        </div>
                        <p className="text-xs text-muted">{a.why_plain}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'prompts' && (
              <div className="bg-surface border border-line rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-ink">Tracked Prompts (Sample Data)</h2>
                <div className="divide-y divide-line">
                  {demo.prompts.map((p) => (
                    <div key={p.id} className="py-3 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink">{p.prompt_text}</span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-paper border border-line text-muted">
                          {p.engine} · {p.mode} · n={p.sample_n}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-muted">
                        Mentioned {pct(p.mentioned_rate)} · Recommended {pct(p.recommended_rate)} · Cited {pct(p.cited_rate)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'sources' && (
              <div className="bg-surface border border-line rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-ink">Source Stack Map (Sample Data)</h2>
                <div className="divide-y divide-line">
                  {demo.sources.map((s, i) => (
                    <div key={i} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-mono font-medium text-ink">{s.domain}</span>{' '}
                        <span className="text-muted">({s.category})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-mono border ${s.earnable ? 'border-good/40 text-good' : 'border-line text-muted'}`}>
                          {s.earnable ? 'Earnable' : 'Editorial / Fixed'}
                        </span>
                        <span className="font-mono text-muted">{s.citation_count} cites</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'fix' && (
              <div className="bg-surface border border-line rounded-lg p-5 space-y-3">
                <h2 className="text-sm font-semibold text-ink">Prioritized Fix Queue (Sample Data)</h2>
                <div className="divide-y divide-line">
                  {demo.fixes.map((f) => (
                    <div key={f.id} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{f.title}</span>
                      <span className="font-mono text-muted">
                        priority {f.priority_score} · {f.severity} · {f.effort}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        <SupportCard freeChecksLeft={10} freeChecksLimit={10} />
      </main>
    </div>
  );
};
