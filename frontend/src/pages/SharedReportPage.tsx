import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Lock, Printer, ShieldAlert } from 'lucide-react';
import { type ShareSnapshotItem, fetchPublicShare } from '../lib/launchApi';
import { LogoMark } from '../components/primitives/LogoMark';
import { SupportCard } from '../components/primitives/SupportCard';

function fmtPct(rate: number | null | undefined): string {
  if (rate == null) return 'Not enough data';
  return `${Math.round(rate * 100)}%`;
}

export const SharedReportPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ShareSnapshotItem | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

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
    if (!token) return;
    setLoading(true);
    fetchPublicShare(token)
      .then((res) => {
        setData(res);
        setStatusCode(200);
      })
      .catch((err: any) => {
        setStatusCode(err?.status || 404);
      })
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <header className="border-b border-line bg-surface no-print">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2 text-ink">
            <LogoMark showWordmark={false} size={20} />
            <span className="font-display text-lg">Citeline</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-paper border border-line text-muted">
              <Lock className="w-3 h-3" /> Frozen Snapshot
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-line bg-paper text-xs text-ink hover:border-line-strong cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Save as PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {loading && (
          <div className="bg-surface border border-line rounded-lg p-6 text-sm text-muted">
            Loading shared snapshot…
          </div>
        )}

        {!loading && statusCode === 410 && (
          <div className="bg-surface border border-line rounded-lg p-6 space-y-2">
            <div className="flex items-center gap-2 text-signal-text text-sm font-semibold">
              <ShieldAlert className="w-4 h-4" />
              <span>This shared report has expired</span>
            </div>
            <p className="text-xs text-muted">
              The owner set an expiry date on this frozen link. Ask them for a fresh link or run a new free audit on Citeline.
            </p>
            <Link to="/" className="inline-block text-xs text-signal-text hover:underline pt-1">
              Scan a site for free →
            </Link>
          </div>
        )}

        {!loading && statusCode && statusCode !== 200 && statusCode !== 410 && (
          <div className="bg-surface border border-line rounded-lg p-6 space-y-2">
            <h1 className="font-display text-2xl text-ink">Shared report unavailable</h1>
            <p className="text-xs text-muted">
              This link may have been revoked by its owner or mistyped.
            </p>
            <Link to="/" className="inline-block text-xs text-signal-text hover:underline pt-1">
              Go to Citeline home →
            </Link>
          </div>
        )}

        {!loading && data && (
          <>
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
                Frozen snapshot captured {data.created_at.slice(0, 10)}
                {data.expires_at ? ` · Expires ${data.expires_at.slice(0, 10)}` : ''}
              </div>
              <h1 className="font-display text-3xl text-ink tracking-tight">{data.title}</h1>
              <p className="text-xs text-muted bg-surface border border-line rounded px-3 py-2">
                {data.honesty_label || data.snapshot.honesty_label}
              </p>
            </div>

            {/* Overview Metrics */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['mentioned', 'recommended', 'cited'] as const).map((metric) => {
                const m = data.snapshot.overview?.[metric];
                return (
                  <div key={metric} className="bg-surface border border-line rounded-lg p-4 space-y-1">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
                      {metric}
                    </div>
                    <div className="text-2xl font-mono font-semibold text-ink">
                      {m?.not_measured ? 'Not measured' : fmtPct(m?.rate)}
                    </div>
                    <div className="text-[11px] text-muted">
                      {m?.plain_text || `Sample n=${m?.n ?? 0}`}
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Prompts */}
            <section className="bg-surface border border-line rounded-lg p-5 space-y-3">
              <h2 className="text-sm font-semibold text-ink">
                Prompts included ({data.snapshot.prompts?.length ?? 0})
              </h2>
              {(!data.snapshot.prompts || data.snapshot.prompts.length === 0) ? (
                <p className="text-xs text-muted">No public prompts included in this snapshot.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.snapshot.prompts.map((p, idx) => (
                    <li key={p.id || idx} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-ink">{p.prompt_text}</span>
                      <span className="font-mono text-muted">
                        Mentioned: {fmtPct(p.mentioned?.rate)} · Cited: {fmtPct(p.cited?.rate)} (n={p.run_count ?? 0})
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Sources */}
            {!!data.snapshot.sources?.sources?.length && (
              <section className="bg-surface border border-line rounded-lg p-5 space-y-2.5">
                <h2 className="text-sm font-semibold text-ink">Top cited domains</h2>
                <div className="flex flex-wrap gap-2">
                  {data.snapshot.sources.sources.slice(0, 12).map((s: any, idx: number) => (
                    <span key={idx} className="text-xs font-mono px-2.5 py-1 rounded bg-paper border border-line text-ink">
                      {s.domain} ({s.citation_count})
                    </span>
                  ))}
                </div>
              </section>
            )}

            <div className="no-print space-y-4">
              <div className="text-xs text-muted text-center">
                Made with{' '}
                <Link to="/" className="text-signal-text font-medium hover:underline">
                  Citeline
                </Link>{' '}
                — Free AI Readiness Audit &amp; Honest Visibility Tracking.
              </div>
              <SupportCard freeChecksLeft={10} freeChecksLimit={10} />
            </div>
          </>
        )}
      </main>
    </div>
  );
};
