import React from 'react';
import { ClipboardCheck, Share2 } from 'lucide-react';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';
import { SupportCard } from '../components/primitives/SupportCard';

interface AuditPageProps {
  freeChecksLeft: number;
  freeChecksLimit: number;
  onInspectMeasurement: (spec: MeasurementSpec) => void;
  onExportShare: () => void;
}

export const AuditPage: React.FC<AuditPageProps> = ({
  freeChecksLeft,
  freeChecksLimit,
  onInspectMeasurement,
  onExportShare,
}) => {
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
            Audit · Static AI Readiness Rubric
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
            Can AI crawlers read your site cleanly without hitting blockers?
          </h1>
          <p className="text-sm text-muted max-w-2xl leading-relaxed">
            Checks your public HTML, <code className="font-mono">robots.txt</code> bot rules, JSON-LD entities, and <code className="font-mono">llms.txt</code> using deterministic rules—zero LLM calls required.
          </p>
        </div>

        <div className="flex items-center space-x-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() =>
              onInspectMeasurement({
                title: 'Static AI Readiness Rubric',
                engine: 'Static Audit',
                modelId: 'deterministic-rubric-v1',
                sampleSize: 1,
                confidenceInterval: 'Deterministic (0% variance)',
                dateWindow: 'Latest fetch',
                methodNote:
                  'Scores public HTML, robots.txt bot rules, JSON-LD structured data, and answer-readiness without any LLM call.',
              })
            }
            className="text-xs font-mono px-2.5 py-1.5 rounded-md bg-surface border border-line text-muted hover:text-ink cursor-pointer"
          >
            Rubric
          </button>
          <button
            type="button"
            onClick={onExportShare}
            className="inline-flex items-center space-x-1.5 text-xs font-medium px-3 py-1.5 rounded-md bg-signal-fill text-surface hover:bg-signal-hover cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 stroke-[1.5]" />
            <span>Share / Export</span>
          </button>
        </div>
      </div>

      {/* Teaching Empty State */}
      <div className="bg-surface border border-line rounded-lg p-6 space-y-4">
        <div className="flex items-start space-x-3">
          <ClipboardCheck className="w-4 h-4 text-signal flex-shrink-0 mt-0.5 stroke-[1.5]" />
          <div className="text-xs text-muted leading-relaxed">
            <span className="font-semibold text-ink block mb-1">
              No static audit run yet
            </span>
            Run a free site check on Overview to inspect crawler access (<code className="font-mono">GPTBot</code>, <code className="font-mono">OAI-SearchBot</code>, <code className="font-mono">ClaudeBot</code>, <code className="font-mono">PerplexityBot</code>), rendering parity, and structured schema.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-line text-xs">
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <div className="font-semibold text-ink mb-0.5">Crawler Access</div>
            <p className="text-muted">Separates search indexing bots from model training scrapers.</p>
          </div>
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <div className="font-semibold text-ink mb-0.5">HTML &amp; Schema</div>
            <p className="text-muted">Flags JS-only pages and validates JSON-LD fields.</p>
          </div>
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <div className="font-semibold text-ink mb-0.5">Shareable Score Card</div>
            <p className="text-muted">Export CSV/JSON or share a read-only rubric link.</p>
          </div>
        </div>
      </div>

      <SupportCard freeChecksLeft={freeChecksLeft} freeChecksLimit={freeChecksLimit} />
    </div>
  );
};
