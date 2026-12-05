import React, { useState } from 'react';
import type { BrandInfo, LinkAnalysisResponse } from '../types';
import { buildMarkdownReport, type SeoHealthReport } from '../utils/seoScoring';
import { computeGeoReadiness } from '../utils/geoGenerators';
import {
  Check,
  Copy,
  ExternalLink,
  RefreshCw,
  Download,
} from 'lucide-react';

interface TelemetryBarProps {
  brand: BrandInfo;
  website: string;
  onRefresh: () => void;
  fullData: LinkAnalysisResponse;
  healthReport: SeoHealthReport;
}

export const TelemetryBar: React.FC<TelemetryBarProps> = ({
  brand,
  website,
  onRefresh,
  fullData,
  healthReport,
}) => {
  const [copied, setCopied] = useState(false);
  const geo = computeGeoReadiness(fullData);
  const audit = fullData.technical_seo_audit;
  const totalIssues = healthReport.criticalCount + healthReport.warningCount;

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(fullData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportMarkdown = () => {
    const md = buildMarkdownReport(fullData, healthReport);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = brand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${safeName || 'site'}-linkpulse-audit.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-surface rounded-xl border border-rail shadow-subtle mb-6 overflow-hidden">
      {/* Top Brand Header */}
      <div className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-rail">
        <div className="min-w-0">
          <div className="flex items-center space-x-2.5 mb-1 flex-wrap gap-y-1">
            <h2 className="text-lg sm:text-xl font-semibold text-ink-900 tracking-[-0.02em]">
              {brand.name}
            </h2>
            <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-subtle text-ink-700 border border-rail">
              {brand.category}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 text-xs font-mono text-ink-500 hover:text-orange-500 transition-colors"
            >
              <span>{website}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span className="text-ink-300 hidden sm:inline">·</span>
            <p className="text-xs text-ink-600 line-clamp-1 max-w-2xl">{brand.summary}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
          <button
            onClick={onRefresh}
            className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-rail text-xs font-medium text-ink-700 bg-surface hover:bg-subtle transition-colors cursor-pointer"
            title="Re-run analysis"
          >
            <RefreshCw className="w-3.5 h-3.5 text-ink-500" />
            <span>Re-Audit</span>
          </button>

          <button
            onClick={handleExportMarkdown}
            className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-rail text-xs font-medium text-ink-700 bg-surface hover:bg-subtle transition-colors cursor-pointer"
            title="Download Markdown Audit Report"
          >
            <Download className="w-3.5 h-3.5 text-orange-500" />
            <span>Export .md</span>
          </button>

          <button
            onClick={handleCopyJson}
            className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-rail text-xs font-medium text-ink-700 bg-surface hover:bg-subtle transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-jade-700" />
                <span className="text-jade-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-ink-500" />
                <span>Copy JSON</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Connected 4-Column Product KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-rail bg-surface">
        {/* Cell 1: Technical SEO Health */}
        <div className="px-5 py-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-400 mb-1">
            Technical SEO Health
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-semibold font-mono text-ink-900 kpi-number">
              {healthReport.score}
              <span className="text-xs font-normal text-ink-400">/100</span>
            </span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-md ${
                healthReport.score >= 90
                  ? 'bg-jade-100 text-jade-700'
                  : healthReport.score >= 75
                    ? 'bg-orange-50 text-orange-600'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {healthReport.grade}
            </span>
          </div>
        </div>

        {/* Cell 2: GEO / AI Readiness */}
        <div className="px-5 py-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-400 mb-1">
            GEO / AI Readiness
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-semibold font-mono text-ink-900 kpi-number">
              {geo.score}
              <span className="text-xs font-normal text-ink-400">/100</span>
            </span>
            <span className="text-[11px] font-mono text-ink-500 kpi-number">
              {audit.schema_types_detected.length} schemas
            </span>
          </div>
        </div>

        {/* Cell 3: Actionable Issues */}
        <div className="px-5 py-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-400 mb-1">
            Actionable Issues
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl font-semibold font-mono text-ink-900 kpi-number">
              {totalIssues}
            </span>
            <span className="text-[11px] font-mono text-ink-500 kpi-number truncate">
              {healthReport.criticalCount} crit · {healthReport.warningCount} warn
            </span>
          </div>
        </div>

        {/* Cell 4: Page & Competitive Coverage */}
        <div className="px-5 py-3.5">
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink-400 mb-1">
            Signal &amp; Coverage
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xl font-semibold font-mono text-ink-900 kpi-number">
              {fullData.analysis.competitor_analysis.competitors.length}
              <span className="text-xs font-normal text-ink-400 ml-1">peers</span>
            </span>
            <span className="text-[11px] font-mono text-ink-500 kpi-number">
              {audit.images_with_alt}/{audit.total_images} alt
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
