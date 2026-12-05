import React, { useState } from 'react';
import type { TechnicalSeoAudit } from '../types';
import { computeSeoHealthReport, type IssueSeverity } from '../utils/seoScoring';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Wrench,
  FileText,
  Compass,
  Code,
  Share2,
} from 'lucide-react';

interface SeoAuditTabProps {
  audit: TechnicalSeoAudit;
}

type FilterMode = 'all' | IssueSeverity;

export const SeoAuditTab: React.FC<SeoAuditTabProps> = ({ audit }) => {
  const health = computeSeoHealthReport(audit);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedId, setSelectedId] = useState<string>(
    health.diagnostics[0]?.id || ''
  );

  const filteredDiagnostics = health.diagnostics.filter((item) =>
    filter === 'all' ? true : item.severity === filter
  );

  const selectedItem =
    filteredDiagnostics.find((d) => d.id === selectedId) ||
    filteredDiagnostics[0] ||
    health.diagnostics[0];

  return (
    <div className="space-y-6">
      {/* Split-Pane Master-Detail Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pane (55% -> 7 cols): High-Density Diagnostic Table */}
        <div className="lg:col-span-7 bg-surface rounded-xl border border-rail shadow-subtle overflow-hidden">
          <div className="px-4 py-3 border-b border-rail flex flex-wrap items-center justify-between gap-2 bg-subtle/40">
            <span className="text-xs font-semibold text-ink-900">
              Diagnostic Ledger ({filteredDiagnostics.length})
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  filter === 'all'
                    ? 'bg-ink-900 text-white border-ink-900'
                    : 'bg-surface text-ink-600 border-rail hover:bg-subtle'
                }`}
              >
                All ({health.diagnostics.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('critical')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  filter === 'critical'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-surface text-rose-700 border-rail hover:bg-rose-50'
                }`}
              >
                Critical ({health.criticalCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('warning')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  filter === 'warning'
                    ? 'bg-orange-500 text-white border-orange-500'
                    : 'bg-surface text-orange-700 border-rail hover:bg-orange-50'
                }`}
              >
                Warn ({health.warningCount})
              </button>
              <button
                type="button"
                onClick={() => setFilter('passed')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                  filter === 'passed'
                    ? 'bg-jade-700 text-white border-jade-700'
                    : 'bg-surface text-jade-700 border-rail hover:bg-jade-100/50'
                }`}
              >
                Pass ({health.passedCount})
              </button>
            </div>
          </div>

          <div className="divide-y divide-rail">
            {filteredDiagnostics.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const isCritical = item.severity === 'critical';
              const isWarning = item.severity === 'warning';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors duration-150 group cursor-pointer ${
                    isSelected ? 'bg-subtle/90' : 'hover:bg-subtle/50'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    {isCritical ? (
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-jade-700 flex-shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ink-900 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-ink-500 font-mono truncate">
                        {item.category} · {item.currentValue}
                      </div>
                    </div>
                  </div>

                  <ArrowRight
                    className={`w-3.5 h-3.5 flex-shrink-0 transition-transform duration-150 ${
                      isSelected
                        ? 'text-orange-500 translate-x-0.5'
                        : 'text-ink-400 group-hover:translate-x-1 group-hover:text-ink-700'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Pane (45% -> 5 cols): Selected Diagnostic Inspector */}
        <div className="lg:col-span-5 bg-surface rounded-xl border border-rail shadow-subtle p-5 space-y-5">
          {selectedItem && (
            <>
              <div className="pb-4 border-b border-rail">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-ink-400">
                    Inspector / {selectedItem.category}
                  </span>
                  <span
                    className={`text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded ${
                      selectedItem.severity === 'critical'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : selectedItem.severity === 'warning'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-jade-100 text-jade-700 border border-jade-200'
                    }`}
                  >
                    {selectedItem.severity}
                  </span>
                </div>
                <h4 className="text-base font-semibold text-ink-900 tracking-tight mb-1.5">
                  {selectedItem.title}
                </h4>
                <div className="text-xs font-mono text-ink-700 bg-subtle px-2.5 py-1.5 rounded-md border border-rail break-all">
                  {selectedItem.currentValue}
                </div>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 block mb-1">
                    Why It Matters
                  </span>
                  <p className="text-ink-700 leading-relaxed">{selectedItem.impact}</p>
                </div>

                <div className="p-3.5 rounded-lg bg-orange-50/60 border border-orange-200/80">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-orange-700 flex items-center space-x-1.5 mb-1">
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Recommended Fix</span>
                  </span>
                  <p className="text-ink-900 font-medium leading-relaxed">
                    {selectedItem.recommendation}
                  </p>
                </div>
              </div>
            </>
          )}

          {/* Heading Architecture Summary inside Inspector */}
          <div className="pt-4 border-t border-rail">
            <span className="text-[10px] font-mono uppercase tracking-wider text-ink-400 block mb-2">
              Heading &amp; Media Telemetry
            </span>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="bg-subtle py-2 rounded-lg border border-rail">
                <div className="text-sm font-semibold font-mono text-ink-900 kpi-number">
                  {audit.h1_count}
                </div>
                <div className="text-[10px] text-ink-500 uppercase">H1</div>
              </div>
              <div className="bg-subtle py-2 rounded-lg border border-rail">
                <div className="text-sm font-semibold font-mono text-ink-900 kpi-number">
                  {audit.h2_count}
                </div>
                <div className="text-[10px] text-ink-500 uppercase">H2</div>
              </div>
              <div className="bg-subtle py-2 rounded-lg border border-rail">
                <div className="text-sm font-semibold font-mono text-ink-900 kpi-number">
                  {audit.h3_count}
                </div>
                <div className="text-[10px] text-ink-500 uppercase">H3</div>
              </div>
              <div className="bg-subtle py-2 rounded-lg border border-rail">
                <div className="text-sm font-semibold font-mono text-ink-900 kpi-number">
                  {audit.images_with_alt}/{audit.total_images}
                </div>
                <div className="text-[10px] text-ink-500 uppercase">Alt</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Extracted DOM Signals (H1, Canonical, Schema, OpenGraph) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface rounded-xl border border-rail p-5 shadow-subtle">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3 flex items-center space-x-2">
            <FileText className="w-3.5 h-3.5 text-orange-500" />
            <span>Extracted H1 Tags &amp; Canonical</span>
          </h3>

          {audit.h1_tags.length > 0 ? (
            <div className="space-y-2 mb-4">
              {audit.h1_tags.map((tag, idx) => (
                <div
                  key={idx}
                  className="px-3 py-2 bg-subtle rounded-lg border border-rail text-xs font-medium text-ink-900"
                >
                  <span className="text-orange-600 font-mono font-semibold mr-2">H1#{idx + 1}</span>
                  {tag}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-rose-600 mb-4 font-medium">No &lt;h1&gt; tags detected.</p>
          )}

          <div className="flex items-center space-x-2 text-xs font-mono text-ink-700 bg-subtle px-3 py-2 rounded-lg border border-rail mb-4 truncate">
            <Compass className="w-3.5 h-3.5 text-orange-500 flex-shrink-0" />
            <span className="truncate">{audit.canonical_url || 'No canonical declared'}</span>
          </div>

          <div className="text-[11px] font-medium text-ink-500 mb-2">
            Internal Navigation Links ({audit.internal_nav_links.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {audit.internal_nav_links.length > 0 ? (
              audit.internal_nav_links.map((link, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 bg-subtle border border-rail rounded text-[11px] font-medium text-ink-700"
                >
                  {link}
                </span>
              ))
            ) : (
              <span className="text-xs text-ink-400">No navigation links detected</span>
            )}
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-rail p-5 shadow-subtle space-y-5">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3 flex items-center space-x-2">
              <Code className="w-3.5 h-3.5 text-orange-500" />
              <span>Schema.org Types ({audit.schema_types_detected.length})</span>
            </h3>
            {audit.has_schema_markup ? (
              <div className="flex flex-wrap gap-1.5">
                {audit.schema_types_detected.map((st, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-0.5 rounded-md text-xs font-mono font-medium bg-jade-100 text-jade-700 border border-jade-200"
                  >
                    @{st}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-500">No JSON-LD structured schema detected.</p>
            )}
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500 mb-3 flex items-center space-x-2">
              <Share2 className="w-3.5 h-3.5 text-orange-500" />
              <span>OpenGraph Social Card</span>
            </h3>
            {audit.has_og_tags ? (
              <div className="border border-rail rounded-lg overflow-hidden bg-surface">
                {audit.og_tags['og:image'] && (
                  <img
                    src={audit.og_tags['og:image']}
                    alt="OG Social Card Preview"
                    className="w-full h-32 object-cover bg-subtle border-b border-rail"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                )}
                <div className="p-3.5 space-y-1">
                  <div className="text-[10px] font-mono text-ink-400 uppercase tracking-wider">
                    {audit.og_tags['og:site_name'] || 'Social Preview'}
                  </div>
                  <div className="text-xs font-semibold text-ink-900 line-clamp-1">
                    {audit.og_tags['og:title'] || audit.title}
                  </div>
                  <div className="text-[11px] text-ink-500 line-clamp-2">
                    {audit.og_tags['og:description'] || audit.meta_description}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-500">No OpenGraph social tags detected.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
