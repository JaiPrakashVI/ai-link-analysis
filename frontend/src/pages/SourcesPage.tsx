import React from 'react';
import { Link2 } from 'lucide-react';

export const SourcesPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
          Sources · The Source Stack Map
        </div>
        <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
          Which third-party pages do AI engines rely on in your niche?
        </h1>
        <p className="text-sm text-muted max-w-2xl leading-relaxed">
          AI assistants rarely invent answers from scratch—they pull from Reddit threads, review sites, listicles, and docs. This view shows who gets cited and which sources you can actually earn a mention on.
        </p>
      </div>

      {/* Teaching Empty State */}
      <div className="bg-surface border border-line rounded-lg p-6 space-y-5">
        <div className="flex items-start space-x-3">
          <Link2 className="w-4 h-4 text-signal flex-shrink-0 mt-0.5 stroke-[1.5]" />
          <div className="text-xs text-muted leading-relaxed">
            <span className="font-semibold text-ink block mb-1">
              No cited domains collected yet
            </span>
            Run a prompt batch to map every URL the model cites. Citeline groups citations by source type and marks whether each target is <span className="font-mono text-good">Earnable</span> (forums, directories, open communities) or <span className="font-mono text-ink">Reference-only</span> (official docs, news).
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-line">
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <span className="font-mono text-[10px] uppercase text-good block mb-1">Earnable</span>
            <div className="font-semibold text-ink mb-0.5">Community &amp; Forum Threads</div>
            <p className="text-muted">Reddit, Indie Hackers, and niche Q&amp;A threads cited in buyer comparisons.</p>
          </div>
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <span className="font-mono text-[10px] uppercase text-good block mb-1">Earnable</span>
            <div className="font-semibold text-ink mb-0.5">Directories &amp; Listicles</div>
            <p className="text-muted">Category roundups and review profiles where missing listings cost citations.</p>
          </div>
          <div className="p-3 rounded-md bg-paper/60 border border-line">
            <span className="font-mono text-[10px] uppercase text-muted block mb-1">Owned</span>
            <div className="font-semibold text-ink mb-0.5">Your Primary Docs &amp; Pages</div>
            <p className="text-muted">Pages on your own domain that directly win clickable source links.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
