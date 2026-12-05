import React, { useState } from 'react';
import { ArrowRight, Globe, Coffee } from 'lucide-react';
import { KpiStrip, type KpiCell } from '../components/primitives/KpiStrip';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';

interface OverviewPageProps {
  activeDomain: string;
  onRunStaticCheck: (url: string) => void;
  onInspectMeasurement: (spec: MeasurementSpec) => void;
  onNavigateFix: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  activeDomain,
  onRunStaticCheck,
  onInspectMeasurement,
  onNavigateFix,
}) => {
  const [urlInput, setUrlInput] = useState(
    activeDomain === 'No domain selected' ? '' : `https://${activeDomain}`
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onRunStaticCheck(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  };

  const kpiCells: KpiCell[] = [
    {
      id: 'readiness',
      label: 'AI Readiness Score',
      value: '— / 100',
      sublabel: 'Static HTML, robots.txt & schema rubric',
      delta: { text: 'Not scanned yet', isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Static AI Readiness Score',
        engine: 'Static Audit',
        modelId: 'deterministic-rubric-v1',
        sampleSize: 1,
        confidenceInterval: 'Deterministic (0% variance)',
        dateWindow: 'Latest page fetch',
        methodNote:
          'Scores public HTML, robots.txt bot rules, JSON-LD entities, and llms.txt presence using a transparent rubric. Zero LLM calls.',
      },
    },
    {
      id: 'mentioned',
      label: 'Mentioned Rate',
      value: '—%',
      sublabel: 'Named in AI answer prose',
      delta: { text: 'Needs prompt runs', isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Mentioned Rate (Wilson 95%)',
        engine: 'Gemini 3.1',
        modelId: 'gemini-3.1-flash-lite',
        sampleSize: 0,
        confidenceInterval: 'Wilson 95% (pending n>=5)',
        dateWindow: 'Last 7 days',
        methodNote:
          'Measures how often your site or brand name appears anywhere in sampled model answers across your tracked buyer prompts.',
      },
    },
    {
      id: 'recommended',
      label: 'Recommended Rate',
      value: '—%',
      sublabel: 'Endorsed as a top option',
      delta: { text: 'Inside noise band', isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'Recommended Rate (Wilson 95%)',
        engine: 'Gemini 3.1',
        modelId: 'gemini-3.1-flash-lite',
        sampleSize: 0,
        confidenceInterval: 'Wilson 95% (pending n>=5)',
        dateWindow: 'Last 7 days',
        methodNote:
          'Counts only runs where the model explicitly endorses your site or product for the buyer question—not passing mentions.',
      },
    },
    {
      id: 'cited',
      label: 'Cited with URL',
      value: '—%',
      sublabel: 'Linked directly as a source',
      delta: { text: 'Pending runs', isSignificant: false, direction: 'flat' },
      measurement: {
        title: 'URL Citation Rate',
        engine: 'Gemini 3.1',
        modelId: 'gemini-3.1-flash-lite',
        sampleSize: 0,
        confidenceInterval: 'Wilson 95% (pending n>=5)',
        dateWindow: 'Last 7 days',
        methodNote:
          'Tracks whether an inline clickable link to your domain is included in the response, separated from unlinked brand mentions.',
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Question Header */}
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Overview · One screen, one question
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          How does AI see your site today, and what should you fix first?
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Enter any public URL for a free, zero-signup readiness check. No credit card, no vague scores—just plain-language checks and ready-to-use snippets.
        </p>
      </div>

      {/* Free Readiness Audit Bar */}
      <form
        onSubmit={handleSubmit}
        className="bg-surface border border-line rounded-lg p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
      >
        <div className="flex items-center flex-1 px-2">
          <Globe className="w-4 h-4 text-muted mr-2.5 flex-shrink-0 stroke-[1.5]" />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://yoursite.com"
            className="w-full py-1.5 text-sm font-mono text-ink placeholder:text-muted bg-transparent focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center space-x-1.5 px-4 py-2 rounded-md bg-signal text-surface text-xs font-medium hover:bg-signal-hover transition-colors cursor-pointer"
        >
          <span>Check AI Readiness</span>
          <ArrowRight className="w-3.5 h-3.5 stroke-[1.75]" />
        </button>
      </form>

      {/* Unified 1px-bordered KPI Strip */}
      <KpiStrip cells={kpiCells} onInspectMeasurement={onInspectMeasurement} />

      {/* Teaching Empty State: Top 3 Actions */}
      <div className="bg-surface border border-line rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-line mb-4">
          <div>
            <h2 className="text-sm font-semibold text-ink">Top 3 Actions This Week</h2>
            <p className="text-xs text-muted">
              Once you run a site check, your highest-impact fixes appear here in plain English.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateFix}
            className="text-xs font-medium text-signal hover:underline self-start sm:self-auto cursor-pointer"
          >
            Preview Fix templates →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded-md border border-line bg-paper/50">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              01 · Crawler Access
            </div>
            <div className="font-semibold text-ink mb-1">Check AI bot rules</div>
            <p className="text-muted leading-relaxed">
              See if <code className="font-mono">robots.txt</code> accidentally blocks search bots like <code className="font-mono">OAI-SearchBot</code> or <code className="font-mono">PerplexityBot</code>.
            </p>
          </div>

          <div className="p-3.5 rounded-md border border-line bg-paper/50">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              02 · Machine Readability
            </div>
            <div className="font-semibold text-ink mb-1">Verify schema &amp; llms.txt</div>
            <p className="text-muted leading-relaxed">
              Check whether your core facts are readable in raw HTML without waiting for JavaScript.
            </p>
          </div>

          <div className="p-3.5 rounded-md border border-line bg-paper/50">
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted mb-1">
              03 · Honest Sampling
            </div>
            <div className="font-semibold text-ink mb-1">Test real buyer prompts</div>
            <p className="text-muted leading-relaxed">
              Run 5–10 plain-language questions multiple times to separate real mentions from random noise.
            </p>
          </div>
        </div>
      </div>

      {/* Respectful Donation Footer Card */}
      <div className="border border-line rounded-lg bg-surface/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <span className="text-muted">
          Citeline is free and donation-supported for indie founders, creators, and students. Donations never gate features.
        </span>
        <a
          href="https://www.buymeacoffee.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1.5 text-ink font-medium hover:text-signal transition-colors flex-shrink-0"
        >
          <Coffee className="w-3.5 h-3.5 text-signal stroke-[1.5]" />
          <span>Buy Me a Coffee</span>
        </a>
      </div>
    </div>
  );
};
