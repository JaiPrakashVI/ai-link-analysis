import React from 'react';
import { FileText } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Reports · Exports &amp; Shareable Cards
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          How do you share your progress and prove how it was measured?
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Export raw run logs as CSV or JSON, generate a read-only readiness score card, or review your weekly summary—always stamped with engine IDs, sample sizes, and dates.
        </p>
      </div>

      {/* Teaching Empty State */}
      <div className="bg-surface border border-line rounded-lg p-6 space-y-4">
        <div className="flex items-start space-x-3">
          <FileText className="w-4 h-4 text-signal flex-shrink-0 mt-0.5 stroke-[1.5]" />
          <div className="text-xs text-muted leading-relaxed">
            <span className="font-semibold text-ink block mb-1">
              No exported reports yet
            </span>
            Every Citeline report includes the exact measurement window, model IDs, and confidence intervals so teammates or clients can verify the numbers without guesswork.
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-line text-xs">
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <div className="font-semibold text-ink mb-0.5">Shareable Score Card</div>
            <p className="text-muted">Public link summarizing your 0–100 AI Readiness rubric and top 3 fixes.</p>
          </div>
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <div className="font-semibold text-ink mb-0.5">CSV &amp; JSON Data Export</div>
            <p className="text-muted">Download full prompt runs, extracted citations, and timestamps.</p>
          </div>
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <div className="font-semibold text-ink mb-0.5">Weekly Digest</div>
            <p className="text-muted">Plain-language summary of shifts outside your confidence interval.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
