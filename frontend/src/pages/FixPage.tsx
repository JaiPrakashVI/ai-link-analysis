import React from 'react';
import { Wrench } from 'lucide-react';

export const FixPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Fix · Action Queue &amp; Snippets
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          What exact snippet or page change should you ship next?
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          Every problem found in your readiness audit or prompt runs maps to a concrete, copy-pasteable fix—never vague advice, and never fabricated facts about your site.
        </p>
      </div>

      {/* Teaching Empty State */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-paper/60 flex items-center justify-between text-xs">
          <span className="font-semibold text-ink">Prioritized Fix Queue</span>
          <span className="font-mono text-[11px] text-muted">Templates ready</span>
        </div>

        <div className="divide-y divide-line text-xs">
          <div className="p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-subtle border border-line text-ink">
                  Effort: S
                </span>
                <span className="font-semibold text-ink">robots.txt AI Search Bot Rule</span>
              </div>
              <p className="text-muted">
                Generates clean allow/block rules distinguishing AI search bots (<code className="font-mono">OAI-SearchBot</code>, <code className="font-mono">PerplexityBot</code>) from training crawlers.
              </p>
            </div>
            <span className="font-mono text-[11px] text-muted flex-shrink-0">Template</span>
          </div>

          <div className="p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-subtle border border-line text-ink">
                  Effort: S
                </span>
                <span className="font-semibold text-ink">JSON-LD Schema Block (Organization / FAQPage)</span>
              </div>
              <p className="text-muted">
                Produces valid structured data using only verified facts from your site, marking any missing fields as <code className="font-mono">TODO</code>.
              </p>
            </div>
            <span className="font-mono text-[11px] text-muted flex-shrink-0">Template</span>
          </div>

          <div className="p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm bg-subtle border border-line text-ink">
                  Effort: M
                </span>
                <span className="font-semibold text-ink">llms.txt Index File</span>
              </div>
              <p className="text-muted">
                Builds a clean markdown index of your core pages. Labelled honestly as an emerging convention with unproven ranking impact.
              </p>
            </div>
            <span className="font-mono text-[11px] text-muted flex-shrink-0">Template</span>
          </div>
        </div>

        <div className="px-4 py-3 bg-paper/50 border-t border-line flex items-center space-x-2 text-xs text-muted">
          <Wrench className="w-3.5 h-3.5 text-signal stroke-[1.5]" />
          <span>Run a site check on Overview to populate domain-specific snippets here.</span>
        </div>
      </div>
    </div>
  );
};
