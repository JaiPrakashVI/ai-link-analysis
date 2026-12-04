import React, { useState } from 'react';
import type { TechnicalSeoAudit } from '../types';
import { computeSeoHealthReport, type IssueSeverity } from '../utils/seoScoring';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Image,
  FileText,
  Share2,
  Code,
  Compass,
  Wrench,
  Activity,
} from 'lucide-react';

interface SeoAuditTabProps {
  audit: TechnicalSeoAudit;
}

type FilterMode = 'all' | 'issues' | IssueSeverity;

export const SeoAuditTab: React.FC<SeoAuditTabProps> = ({ audit }) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const health = computeSeoHealthReport(audit);

  const isTitleOptimal = audit.title_char_count >= 50 && audit.title_char_count <= 60;
  const isDescOptimal = audit.meta_description_char_count >= 140 && audit.meta_description_char_count <= 160;

  const filteredDiagnostics = health.diagnostics.filter((item) => {
    if (filter === 'all') return true;
    if (filter === 'issues') return item.severity !== 'passed';
    return item.severity === filter;
  });

  const scoreColor =
    health.score >= 90
      ? 'text-emerald-600'
      : health.score >= 75
        ? 'text-orange-500'
        : health.score >= 55
          ? 'text-amber-600'
          : 'text-rose-600';

  const ringStroke =
    health.score >= 90
      ? '#10b981'
      : health.score >= 75
        ? '#ff5500'
        : health.score >= 55
          ? '#d97706'
          : '#e11d48';

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (health.score / 100) * circumference;

  return (
    <div className="space-y-6">
      {/* Health Score & Issue Diagnostic Cockpit */}
      <div className="bg-white rounded-3xl border border-ink-200/90 p-5 sm:p-6 shadow-ios">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-ink-100">
          {/* Score Ring + Summary */}
          <div className="flex items-center space-x-5">
            <div className="relative w-24 h-24 flex-shrink-0 flex items-center justify-center">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88">
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke="#f4f4f5"
                  strokeWidth="8"
                />
                <circle
                  cx="44"
                  cy="44"
                  r={radius}
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-2xl font-extrabold font-mono tabular-nums ${scoreColor}`}>
                  {health.score}
                </span>
                <span className="text-[10px] font-semibold text-ink-400 uppercase tracking-wider">
                  / 100
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center space-x-2 mb-1">
                <Activity className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-bold text-ink-500 uppercase tracking-wider">
                  Technical SEO Health Score
                </span>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    health.score >= 90
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : health.score >= 75
                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                  }`}
                >
                  {health.grade}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-ink-900 tracking-tight mb-1">
                {health.criticalCount === 0 && health.warningCount === 0
                  ? 'All core technical checks passed'
                  : `${health.criticalCount + health.warningCount} actionable findings detected`}
              </h3>
              <p className="text-xs text-ink-500 max-w-xl">
                Deterministic DOM inspection across metadata, heading hierarchy, accessibility alt coverage, canonicalization, and structured data.
              </p>
            </div>
          </div>

          {/* Severity Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                filter === 'all'
                  ? 'bg-ink-900 text-white border-ink-900'
                  : 'bg-ink-50 text-ink-600 border-ink-200 hover:bg-ink-100'
              }`}
            >
              All ({health.diagnostics.length})
            </button>
            <button
              onClick={() => setFilter('critical')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer inline-flex items-center space-x-1.5 ${
                filter === 'critical'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Critical ({health.criticalCount})</span>
            </button>
            <button
              onClick={() => setFilter('warning')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer inline-flex items-center space-x-1.5 ${
                filter === 'warning'
                  ? 'bg-orange-500 text-white border-orange-500'
                  : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Warnings ({health.warningCount})</span>
            </button>
            <button
              onClick={() => setFilter('passed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer inline-flex items-center space-x-1.5 ${
                filter === 'passed'
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Passed ({health.passedCount})</span>
            </button>
          </div>
        </div>

        {/* Prioritized Diagnostics List */}
        <div className="pt-5 space-y-3">
          {filteredDiagnostics.map((item) => {
            const isCritical = item.severity === 'critical';
            const isWarning = item.severity === 'warning';

            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition-all ${
                  isCritical
                    ? 'bg-rose-50/40 border-rose-200/90'
                    : isWarning
                      ? 'bg-orange-50/30 border-orange-200/80'
                      : 'bg-ink-50/50 border-ink-200/70'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center space-x-2.5">
                    {isCritical ? (
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    ) : isWarning ? (
                      <AlertTriangle className="w-4 h-4 text-orange-500 flex-shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    )}
                    <span className="text-sm font-bold text-ink-900">{item.title}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white border border-ink-200 text-ink-500">
                      {item.category}
                    </span>
                  </div>

                  <span className="text-xs font-mono font-semibold text-ink-700 bg-white px-2.5 py-1 rounded-lg border border-ink-200/80 self-start sm:self-auto truncate max-w-xs">
                    {item.currentValue}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-0 sm:pl-6 text-xs">
                  <div className="text-ink-600 leading-relaxed">
                    <span className="font-semibold text-ink-800">Impact: </span>
                    {item.impact}
                  </div>
                  <div className="text-ink-700 leading-relaxed flex items-start space-x-1.5">
                    <Wrench className="w-3.5 h-3.5 text-orange-500 flex-shrink-0 mt-0.5" />
                    <span>
                      <span className="font-semibold text-ink-900">Fix: </span>
                      {item.recommendation}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Title length */}
        <div className="bg-white rounded-2xl border border-ink-200/90 p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-ink-500 uppercase tracking-wider">Document Title</span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full font-mono ${
                isTitleOptimal
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-orange-50 text-orange-700 border border-orange-200'
              }`}
            >
              {audit.title_char_count} chars
            </span>
          </div>
          <p className="text-sm font-semibold text-ink-900 line-clamp-2 mb-2">
            {audit.title || 'No title tag found'}
          </p>
          <div className="w-full bg-ink-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isTitleOptimal ? 'bg-emerald-500' : 'bg-orange-500'
              }`}
              style={{ width: `${Math.min(100, (audit.title_char_count / 60) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] text-ink-400 mt-1 block">Optimal: 50–60 characters</span>
        </div>

        {/* Card 2: Meta description length */}
        <div className="bg-white rounded-2xl border border-ink-200/90 p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-ink-500 uppercase tracking-wider">Meta Description</span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full font-mono ${
                isDescOptimal
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-orange-50 text-orange-700 border border-orange-200'
              }`}
            >
              {audit.meta_description_char_count} chars
            </span>
          </div>
          <p className="text-xs text-ink-700 line-clamp-2 mb-2">
            {audit.meta_description || 'No meta description found'}
          </p>
          <div className="w-full bg-ink-100 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isDescOptimal ? 'bg-emerald-500' : 'bg-orange-500'
              }`}
              style={{ width: `${Math.min(100, (audit.meta_description_char_count / 160) * 100)}%` }}
            />
          </div>
          <span className="text-[10px] text-ink-400 mt-1 block">Optimal: 140–160 characters</span>
        </div>

        {/* Card 3: Images & Alt tags */}
        <div className="bg-white rounded-2xl border border-ink-200/90 p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-ink-500 uppercase tracking-wider">Image Alt Attributes</span>
            <Image className="w-4 h-4 text-ink-400" />
          </div>
          <div className="flex items-baseline space-x-2 mb-1">
            <span className="text-2xl font-extrabold text-ink-900 font-mono tabular-nums">
              {audit.images_with_alt} / {audit.total_images}
            </span>
            <span className="text-xs text-ink-500 font-medium">with alt text</span>
          </div>
          {audit.images_missing_alt > 0 ? (
            <div className="flex items-center space-x-1 text-xs text-amber-700 font-medium mt-1">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{audit.images_missing_alt} images missing descriptive alt tags</span>
            </div>
          ) : (
            <div className="flex items-center space-x-1 text-xs text-emerald-700 font-medium mt-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>All images contain alt text</span>
            </div>
          )}
        </div>

        {/* Card 4: Headings distribution */}
        <div className="bg-white rounded-2xl border border-ink-200/90 p-5 shadow-subtle">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-ink-500 uppercase tracking-wider">Heading Architecture</span>
            <FileText className="w-4 h-4 text-ink-400" />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center pt-1">
            <div className="bg-ink-50 py-1.5 rounded-lg border border-ink-100">
              <div className="text-lg font-bold font-mono text-ink-900 tabular-nums">{audit.h1_count}</div>
              <div className="text-[10px] font-semibold text-ink-500 uppercase">H1 Tags</div>
            </div>
            <div className="bg-ink-50 py-1.5 rounded-lg border border-ink-100">
              <div className="text-lg font-bold font-mono text-ink-900 tabular-nums">{audit.h2_count}</div>
              <div className="text-[10px] font-semibold text-ink-500 uppercase">H2 Tags</div>
            </div>
            <div className="bg-ink-50 py-1.5 rounded-lg border border-ink-100">
              <div className="text-lg font-bold font-mono text-ink-900 tabular-nums">{audit.h3_count}</div>
              <div className="text-[10px] font-semibold text-ink-500 uppercase">H3 Tags</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Deep Technical Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: H1 Tags & Canonical Info */}
        <div className="bg-white rounded-2xl border border-ink-200/90 p-6 shadow-subtle">
          <h3 className="text-sm font-bold text-ink-900 mb-4 flex items-center space-x-2">
            <FileText className="w-4 h-4 text-orange-500" />
            <span>Extracted H1 Headings ({audit.h1_count})</span>
          </h3>

          {audit.h1_tags.length > 0 ? (
            <div className="space-y-2 mb-6">
              {audit.h1_tags.map((tag, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-ink-50 rounded-xl border border-ink-200 text-xs font-medium text-ink-900"
                >
                  <span className="text-orange-600 font-mono font-bold mr-2">H1 #{idx + 1}:</span>
                  {tag}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-rose-500 mb-6 font-medium">No &lt;h1&gt; tags detected on the page.</p>
          )}

          <h3 className="text-sm font-bold text-ink-900 mb-3 flex items-center space-x-2">
            <Compass className="w-4 h-4 text-orange-500" />
            <span>Canonical &amp; Internal Navigation</span>
          </h3>
          <div className="text-xs font-mono text-ink-600 bg-ink-50 p-3 rounded-xl border border-ink-200 mb-4 truncate">
            <span className="font-semibold text-ink-900">Canonical: </span>
            {audit.canonical_url || 'None declared'}
          </div>

          <div className="text-xs text-ink-500 mb-2 font-medium">Detected Navigation Link Labels:</div>
          <div className="flex flex-wrap gap-1.5">
            {audit.internal_nav_links.length > 0 ? (
              audit.internal_nav_links.map((link, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-ink-100/70 border border-ink-200 rounded-lg text-xs font-medium text-ink-700"
                >
                  {link}
                </span>
              ))
            ) : (
              <span className="text-xs text-ink-400">No navigation links detected</span>
            )}
          </div>
        </div>

        {/* Right: OpenGraph & Schema.org */}
        <div className="bg-white rounded-2xl border border-ink-200/90 p-6 shadow-subtle space-y-6">
          {/* Schema.org */}
          <div>
            <h3 className="text-sm font-bold text-ink-900 mb-3 flex items-center space-x-2">
              <Code className="w-4 h-4 text-orange-500" />
              <span>Structured Schema Markup ({audit.schema_types_detected.length})</span>
            </h3>
            {audit.has_schema_markup ? (
              <div className="flex flex-wrap gap-2">
                {audit.schema_types_detected.map((st, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
                  >
                    @{st}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-500 font-medium">No JSON-LD structured schema detected.</p>
            )}
          </div>

          {/* OpenGraph Preview */}
          <div>
            <h3 className="text-sm font-bold text-ink-900 mb-3 flex items-center space-x-2">
              <Share2 className="w-4 h-4 text-orange-500" />
              <span>OpenGraph Social Metadata</span>
            </h3>

            {audit.has_og_tags ? (
              <div className="border border-ink-200 rounded-2xl overflow-hidden bg-white shadow-2xs">
                {audit.og_tags['og:image'] && (
                  <img
                    src={audit.og_tags['og:image']}
                    alt="OG Social Card Preview"
                    className="w-full h-36 object-cover bg-ink-100"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                )}
                <div className="p-4 space-y-1">
                  <div className="text-[11px] font-mono text-ink-400 uppercase tracking-wider">
                    {audit.og_tags['og:site_name'] || 'Social Preview'}
                  </div>
                  <div className="text-sm font-bold text-ink-900 line-clamp-1">
                    {audit.og_tags['og:title'] || audit.title}
                  </div>
                  <div className="text-xs text-ink-500 line-clamp-2">
                    {audit.og_tags['og:description'] || audit.meta_description}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-500">No OpenGraph social tags detected on target page.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
