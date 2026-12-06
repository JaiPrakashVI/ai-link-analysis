import React, { useEffect, useState } from 'react';
import { ArrowUpDown, ExternalLink, Link2, ShieldAlert, X } from 'lucide-react';
import {
  type ClassifiedSourceItem,
  type SourceCategory,
  getSourceStack,
  overrideSourceCategory,
} from '../lib/insightApi';

const CATEGORIES: Array<{ id: 'all' | SourceCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'forum', label: 'Forum' },
  { id: 'review', label: 'Review' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'docs', label: 'Docs / Ref' },
  { id: 'owned', label: 'Owned' },
  { id: 'competitor', label: 'Competitor' },
  { id: 'social', label: 'Social' },
  { id: 'marketplace', label: 'Marketplace' },
  { id: 'other', label: 'Other' },
];

export const SourcesPage: React.FC = () => {
  const [sources, setSources] = useState<ClassifiedSourceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | SourceCategory>('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [selected, setSelected] = useState<ClassifiedSourceItem | null>(null);

  const load = async () => {
    try {
      const res = await getSourceStack();
      setSources(res.sources || []);
    } catch {
      // ignore if offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleOverride = async (domain: string, category: SourceCategory) => {
    await overrideSourceCategory(domain, category);
    await load();
    if (selected?.domain === domain) {
      setSelected((prev) => (prev ? { ...prev, category, overridden: true } : null));
    }
  };

  const visible = sources
    .filter((s) => filter === 'all' || s.category === filter)
    .sort((a, b) => (sortDesc ? b.citations_count - a.citations_count : a.citations_count - b.citations_count));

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
          Aggregates citations across grounded runs and user-pasted answers, classifies each domain with explicit earnable rules, and never recommends spam or deceptive editing.
        </p>
      </div>

      {/* Category Filter Chips */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter sources by category">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilter(c.id)}
            className={`px-2.5 py-1 rounded-md text-xs font-mono border cursor-pointer ${
              filter === c.id
                ? 'bg-signal-fill text-surface border-signal-fill'
                : 'bg-surface text-ink border-line hover:border-ink/40'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="bg-surface border border-line rounded-lg p-8 text-center text-xs font-mono text-muted">
          Loading Source Stack…
        </div>
      ) : sources.length === 0 ? (
        <div className="bg-surface border border-line rounded-lg p-6 space-y-5">
          <div className="flex items-start space-x-3">
            <Link2 className="w-4 h-4 text-signal flex-shrink-0 mt-0.5 stroke-[1.5]" />
            <div className="text-xs text-muted leading-relaxed">
              <span className="font-semibold text-ink block mb-1">
                No cited domains collected yet
              </span>
              Hosted free-tier runs use <code className="font-mono">Model knowledge</code> without live search URLs. Use <strong>Paste a real answer</strong> on any prompt (zero quota) or configure a <strong>BYO grounded key</strong> to populate cited sources here.
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-line text-[10px] font-mono uppercase tracking-wider text-muted">
                  <th className="py-2.5 px-4">Domain</th>
                  <th className="py-2.5 px-3">Type (Override)</th>
                  <th className="py-2.5 px-3">Earnable Rule</th>
                  <th className="py-2.5 px-3">Provenance</th>
                  <th className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSortDesc((v) => !v)}
                      className="inline-flex items-center gap-1 cursor-pointer hover:text-ink"
                    >
                      <span>Citations</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.domain} className="border-b border-line last:border-b-0 hover:bg-paper/40">
                    <td className="py-3 px-4 font-medium text-ink">
                      <button
                        type="button"
                        onClick={() => setSelected(s)}
                        className="font-mono text-ink underline hover:text-signal-text cursor-pointer"
                      >
                        {s.domain}
                      </button>
                    </td>
                    <td className="py-3 px-3">
                      <select
                        aria-label={`Category override for ${s.domain}`}
                        value={s.category}
                        onChange={(e) => handleOverride(s.domain, e.target.value as SourceCategory)}
                        className="px-2 py-1 rounded border border-line bg-paper text-[11px] font-mono text-ink"
                      >
                        {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.id}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-block font-mono text-[10px] px-1.5 py-0.5 rounded border mr-1.5 ${
                          s.earnable
                            ? 'text-good border-good/30 bg-paper'
                            : 'text-muted border-line bg-paper'
                        }`}
                      >
                        {s.earnable ? 'Earnable' : 'Not earnable'}
                      </span>
                      <span className="text-muted text-[11px]">{s.earnable_rule}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-muted">
                      {Object.entries(s.provenance_mix)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-ink">
                      {s.citations_count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Domain Drilldown Drawer */}
      {selected && (
        <div role="dialog" aria-modal="true" aria-label={`Source details for ${selected.domain}`} className="fixed inset-0 z-50 bg-ink/40 flex justify-end">
          <div className="w-full max-w-lg bg-surface border-l border-line h-full overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-line pb-3">
              <div>
                <div className="text-[11px] font-mono uppercase text-muted">{selected.category}</div>
                <h2 className="font-display text-2xl text-ink">{selected.domain}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close source drawer" className="p-1 text-muted hover:text-ink cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-paper border border-line rounded p-3 space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-medium text-ink">
                <ShieldAlert className="w-4 h-4 text-signal" />
                <span>Legitimate Next Step (Ethics &amp; Community Rules)</span>
              </div>
              <p className="text-muted leading-relaxed">{selected.legitimate_next_step}</p>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-mono uppercase text-muted">Cited URLs ({selected.urls.length})</h3>
              <ul className="space-y-1.5 text-xs">
                {selected.urls.map((u) => (
                  <li key={u} className="bg-paper border border-line rounded px-2.5 py-1.5 flex items-center justify-between gap-2">
                    <span className="font-mono truncate text-ink">{u}</span>
                    <a href={u} target="_blank" rel="noreferrer" className="text-signal-text shrink-0">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
