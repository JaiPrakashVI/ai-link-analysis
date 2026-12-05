import React, { useEffect, useState } from 'react';
import { ArrowRight, Globe } from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiStrip, type KpiCell } from '../components/primitives/KpiStrip';
import { SupportCard } from '../components/primitives/SupportCard';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';
import { type OverviewData, getOverviewData } from '../lib/measureApi';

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

  useEffect(() => {
    getOverviewData()
      .then(setOverview)
      .catch(() => {
        // Keep clean empty state if backend has no runs yet
      });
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

  const formatRate = (s?: OverviewData['mentioned']) =>
    !s || s.n === 0 ? '—%' : `${Math.round(s.rate * 100)}%`;

  const formatDelta = (s?: OverviewData['mentioned']) => {
    if (!s || s.n === 0) return 'Needs prompt runs';
    if (!s.enough_data) return `Need ${s.runs_needed} more runs for baseline`;
    return `${s.k} of ${s.n} runs (${Math.round(s.ci_low * 100)}%–${Math.round(s.ci_high * 100)}%)`;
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
        methodNote:
          'Heuristic: counts runs where your brand appears in a recommendation list or near recommend/best/top language.',
      },
    },
    {
      id: 'cited',
      label: 'Cited with URL',
      value: formatRate(c),
      sublabel: c?.plain_text || 'Domain linked in grounded citations only',
      delta: { text: formatDelta(c), isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Cited with URL (Grounded Runs Only)',
        engine: meta?.engine || 'Gemini API',
        modelId: meta?.model_ids?.join(', ') || 'Discovered at runtime',
        sampleSize: c?.n || 0,
        confidenceInterval: 'Wilson 95% score interval',
        dateWindow: 'Weekly cached runs',
        methodNote:
          'Only grounded ("With web search") answers can earn Cited credit. Free-tier Model knowledge runs never fabricate URL citations.',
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
        methodNote:
          'Measured via API; may differ from the consumer ChatGPT/Perplexity apps.',
      },
    },
  ];

  const chartData = (overview?.trend || []).map((pt) => ({
    ...pt,
    band: [pt.ci_low_pct, pt.ci_high_pct],
  }));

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
          Measured via API; may differ from the consumer ChatGPT/Perplexity apps. Every metric separates Mentioned, Recommended, and Cited with 95% Wilson bounds.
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

      {/* Trend Chart with Wilson Confidence Band + Competitor Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-line rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-medium text-ink">Weekly Mention Rate &amp; 95% Wilson Band</h2>
              <p className="text-xs text-muted">
                Shaded band shows small-sample uncertainty. Overlapping weeks stay neutral (within noise).
              </p>
            </div>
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
                  <Area
                    type="monotone"
                    dataKey="band"
                    stroke="none"
                    fill="#E8471C"
                    fillOpacity={0.14}
                    name="95% Wilson band"
                  />
                  <Line
                    type="monotone"
                    dataKey="rate_pct"
                    stroke="#CF3C14"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="Mentioned %"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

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
            <button
              type="button"
              onClick={onNavigateFix}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-text hover:underline cursor-pointer"
            >
              <span>Inspect top 3 plain-language fixes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <SupportCard freeChecksLeft={freeChecksLeft} freeChecksLimit={freeChecksLimit} />
    </div>
  );
};
