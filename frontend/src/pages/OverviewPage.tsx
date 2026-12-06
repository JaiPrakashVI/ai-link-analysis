import React, { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, Globe, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiStrip, type KpiCell } from '../components/primitives/KpiStrip';
import { SupportCard } from '../components/primitives/SupportCard';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';
import { type OverviewData, type RateSummary, getOverviewData } from '../lib/measureApi';
import {
  type FixEventMarker,
  type ReferralsSummary,
  getFixQueue,
  getReferralsSummary,
} from '../lib/insightApi';

interface OverviewPageProps {
  activeDomain: string;
  freeChecksLeft: number;
  freeChecksLimit: number;
  onRunStaticCheck: (url: string) => void;
  onInspectMeasurement: (spec: MeasurementSpec) => void;
  onNavigateFix: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  activeDomain,
  freeChecksLeft,
  freeChecksLimit,
  onRunStaticCheck,
  onInspectMeasurement,
  onNavigateFix,
}) => {
  const [urlInput, setUrlInput] = useState(
    activeDomain === 'No domain selected' ? '' : `https://${activeDomain}`
  );
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [markers, setMarkers] = useState<FixEventMarker[]>([]);
  const [referrals, setReferrals] = useState<ReferralsSummary | null>(null);

  useEffect(() => {
    getOverviewData().then(setOverview).catch(() => {});
    getFixQueue().then((f) => setMarkers(f.markers || [])).catch(() => {});
    getReferralsSummary().then(setReferrals).catch(() => {});
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onRunStaticCheck(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  };

  const m = overview?.mentioned;
  const r = overview?.recommended;
  const c = overview?.cited;
  const meta = overview?.measurement_meta;

  const formatRate = (s?: RateSummary) => {
    if (!s) return '—%';
    if (s.not_measured || s.rate === null) return 'Not measured';
    if (s.n === 0) return '—%';
    return `${Math.round(s.rate * 100)}%`;
  };

  const formatDelta = (s?: RateSummary) => {
    if (!s) return 'Needs prompt runs';
    if (s.not_measured || s.rate === null) return 'Hosted free runs ungrounded · BYOK can enable';
    if (s.n === 0) return 'Needs prompt runs';
    if (!s.enough_data) return `Need ${s.runs_needed} more runs for baseline`;
    const lo = s.ci_low ?? 0;
    const hi = s.ci_high ?? 0;
    return `${s.k} of ${s.n} runs (${Math.round(lo * 100)}%–${Math.round(hi * 100)}%)`;
  };

  const kpiCells: KpiCell[] = [
    {
      id: 'mentioned',
      label: 'Mentioned Rate',
      value: formatRate(m),
      sublabel: m?.plain_text || 'Named in AI answer prose',
      delta: { text: formatDelta(m), isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Mentioned Rate (Wilson 95%)',
        engine: meta?.engine || 'Gemini API',
        modelId: meta?.model_ids?.join(', ') || 'Discovered at runtime',
        sampleSize: m?.n || 0,
        confidenceInterval: 'Wilson 95% score interval',
        dateWindow: 'Weekly cached runs',
        methodNote: `${meta?.honesty_note || ''} Counted when your brand or alias appears in the answer text.`,
      },
    },
    {
      id: 'recommended',
      label: 'Recommended Rate',
      value: formatRate(r),
      sublabel: r?.plain_text || 'Suggested as a top/recommended choice (heuristic)',
      delta: { text: formatDelta(r), isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Recommended Rate (Heuristic)',
        engine: meta?.engine || 'Gemini API',
        modelId: meta?.model_ids?.join(', ') || 'Discovered at runtime',
        sampleSize: r?.n || 0,
        confidenceInterval: 'Wilson 95% score interval',
        dateWindow: 'Weekly cached runs',
        methodNote: 'Heuristic: counts runs where your brand appears in a recommendation list or near recommend/best/top language.',
      },
    },
    {
      id: 'cited',
      label: 'Cited with URL',
      value: formatRate(c),
      sublabel: c?.plain_text || 'Not measured on hosted free runs. BYOK with web search can enable live URL citations.',
      delta: { text: formatDelta(c), isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Cited with URL (Grounded Runs Only)',
        engine: meta?.engine || 'Gemini API',
        modelId: meta?.model_ids?.join(', ') || 'Discovered at runtime',
        sampleSize: c?.n || 0,
        confidenceInterval: 'Wilson 95% score interval',
        dateWindow: 'Weekly cached runs',
        methodNote: 'Standard hosted free-tier runs use Model knowledge only and show Not measured instead of 0%.',
      },
    },
    {
      id: 'runs',
      label: 'Total Runs Sampled',
      value: String(overview?.total_runs ?? 0),
      sublabel: `${overview?.total_prompts ?? 0} tracked prompts`,
      delta: {
        text: overview?.total_runs ? 'Honest multi-sample count' : 'Run prompts to populate',
        isSignificant: false,
        direction: 'flat',
      },
      measurement: {
        title: 'Sample Size & Honesty Standard',
        engine: meta?.engine || 'Gemini API',
        modelId: meta?.model_ids?.join(', ') || 'Discovered at runtime',
        sampleSize: overview?.total_runs || 0,
        confidenceInterval: 'Minimum 5 runs per baseline',
        dateWindow: 'All recorded runs',
        methodNote: 'Measured via API; may differ from the consumer ChatGPT/Perplexity apps.',
      },
    },
  ];

  const chartData = (overview?.trend || []).map((pt) => ({
    ...pt,
    band: [pt.ci_low_pct, pt.ci_high_pct],
  }));
  const latestTrend = chartData[chartData.length - 1];
  const topActions = overview?.top_actions || [];

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Overview · {activeDomain}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          How often do AI engines mention, recommend, and cite your site?
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Measured via API; may differ from the consumer ChatGPT/Perplexity apps. Unavailable grounded metrics display &ldquo;Not measured&rdquo; rather than misleading zeroes.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-line rounded-lg p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
      >
        <div className="flex items-center space-x-2 flex-1 px-2">
          <Globe className="w-4 h-4 text-muted stroke-[1.5] flex-shrink-0" />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Enter a site URL to run a free static readiness check (e.g. https://crest.dxora.com)"
            className="w-full bg-transparent text-sm text-ink placeholder:text-muted/70 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover transition-colors cursor-pointer"
        >
          <span>Run Free Check</span>
          <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
        </button>
      </form>

      <KpiStrip cells={kpiCells} onInspectMeasurement={onInspectMeasurement} />

      {/* Trend Chart with Wilson Band, Shipped Markers & Competitor Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-line rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-ink">Weekly Mention Rate &amp; 95% Wilson Band</h2>
              <p className="text-xs text-muted">
                Shaded band shows small-sample uncertainty. Shipped fix markers appear as dashed vertical lines.
              </p>
            </div>
            {latestTrend && (
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                  latestTrend.within_noise
                    ? 'text-muted border-line bg-paper'
                    : 'text-good border-good/30 bg-paper'
                }`}
              >
                {latestTrend.within_noise
                  ? 'Within normal noise (intervals overlap)'
                  : 'Signal outside 95% interval'}
              </span>
            )}
          </div>

          {chartData.length === 0 ? (
            <div className="h-52 flex items-center justify-center border border-dashed border-line rounded text-xs text-muted">
              Run at least 1 prompt on the Prompts tab to plot weekly trends and confidence bands.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke="#D9D4C7" strokeDasharray="3 3" />
                  <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6B675C' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#6B675C' }} unit="%" />
                  <Tooltip />
                  {markers.length > 0 && chartData.length > 0 && (
                    <ReferenceLine
                      x={chartData[chartData.length - 1].week}
                      stroke="#E8471C"
                      strokeDasharray="4 4"
                      label={{ value: `${markers.length} fix shipped`, fill: '#B3310E', fontSize: 10 }}
                    />
                  )}
                  <Area type="monotone" dataKey="band" stroke="none" fill="#E8471C" fillOpacity={0.14} name="95% Wilson band" />
                  <Line type="monotone" dataKey="rate_pct" stroke="#CF3C14" strokeWidth={2} dot={{ r: 3 }} name="Mentioned %" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}

          {markers.length > 0 && (
            <div className="border-t border-line pt-2.5 space-y-1">
              <div className="text-[10px] font-mono uppercase text-muted">Shipped Fix Markers (text alternative)</div>
              <ul className="space-y-1 text-xs">
                {markers.slice(0, 4).map((mk) => (
                  <li key={mk.id} className="font-mono text-[11px] text-ink">
                    <span className="text-signal-text mr-2">{mk.shipped_date}</span>
                    <span>{mk.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="bg-surface border border-line rounded-lg p-4 space-y-3">
            <h2 className="text-sm font-medium text-ink">Competitor Mentions Observed</h2>
            {!overview || overview.competitors.length === 0 ? (
              <p className="text-xs text-muted leading-relaxed">
                No competitor mentions recorded yet. Add competitor names to your prompts to compare share across runs.
              </p>
            ) : (
              <ul className="space-y-2">
                {overview.competitors.map((comp) => (
                  <li key={comp.name} className="flex items-center justify-between text-xs border-b border-line pb-1.5 last:border-b-0">
                    <span className="font-medium text-ink">{comp.name}</span>
                    <span className="font-mono text-muted">{comp.mentions} mentions</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="pt-2 border-t border-line">
              <button type="button" onClick={onNavigateFix} className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-text hover:underline cursor-pointer">
                <span>Open Fix Queue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Privacy-First AI Referrals Card */}
          <div className="bg-surface border border-line rounded-lg p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-signal" />
                <h2 className="text-sm font-medium text-ink">AI Referral Visits</h2>
              </div>
              <Link to="/settings" className="text-[11px] font-mono text-signal-text hover:underline">
                Snippet
              </Link>
            </div>
            <div className="font-display text-2xl text-ink tabular-nums">
              {referrals?.total_ai_visits ?? 0}
              <span className="text-xs font-sans text-muted ml-2">AI visits</span>
            </div>
            <p className="text-[11px] text-muted leading-relaxed">
              {referrals?.honesty_note || 'At least this many visits: blockers, GPC/DNT, and cold starts can hide some.'}
            </p>
            {referrals && referrals.by_category.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-line text-xs">
                {referrals.by_category.slice(0, 4).map((row) => (
                  <div key={row.category} className="flex justify-between font-mono text-[11px]">
                    <span className="text-ink">{row.category}</span>
                    <span className="text-muted">{row.visits}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Top 3 Actions */}
      <div className="bg-surface border border-line rounded-lg p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-signal" />
            <h2 className="text-sm font-semibold text-ink">Top 3 Actions This Week</h2>
          </div>
          <span className="text-[11px] font-mono text-muted">Audit failures + lost prompts</span>
        </div>

        {topActions.length === 0 ? (
          <p className="text-xs text-muted">
            Run a static audit and sample a few prompts to populate your top 3 concrete actions.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {topActions.map((act, idx) => (
              <div key={idx} className="bg-paper border border-line rounded-md p-3.5 space-y-2 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-line bg-surface text-muted">
                    {act.source}
                  </span>
                  <h3 className="text-xs font-medium text-ink">{act.title}</h3>
                  <p className="text-[11px] text-muted leading-relaxed">{act.why}</p>
                  <p className="text-[11px] font-mono text-ink/80 bg-surface border border-line rounded px-2 py-1">
                    {act.expected_effect}
                  </p>
                </div>
                <Link to={act.target} className="inline-flex items-center gap-1 text-[11px] font-medium text-signal-text hover:underline pt-1">
                  <span>Inspect</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      <SupportCard freeChecksLeft={freeChecksLeft} freeChecksLimit={freeChecksLimit} />
    </div>
  );
};
