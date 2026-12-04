import React, { useState } from 'react';
import type { SeoImprovements } from '../types';
import { Key, Layers, Monitor, Smartphone, Copy, Check, Globe } from 'lucide-react';

interface SeoStrategyTabProps {
  seo: SeoImprovements;
  currentTitle?: string | null;
  currentMeta?: string | null;
  website?: string;
}

const getContentTypeBadge = (type: string) => {
  switch (type) {
    case 'Service Landing Page':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Industry Page':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'FAQ':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Blog Topic':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Location Page':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-orange-50 text-orange-700 border-orange-200';
  }
};

export const SeoStrategyTab: React.FC<SeoStrategyTabProps> = ({
  seo,
  currentTitle,
  currentMeta,
  website,
}) => {
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [serpMode, setSerpMode] = useState<'recommended' | 'current'>('recommended');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const previewTitle =
    serpMode === 'recommended' ? seo.recommended_title : currentTitle || 'No <title> tag detected';
  const previewMeta =
    serpMode === 'recommended'
      ? seo.meta_description
      : currentMeta || 'No meta description declared on the live page.';

  let displayHost = 'example.com';
  let displayBreadcrumb = 'https://example.com';
  if (website) {
    try {
      const parsed = new URL(website);
      displayHost = parsed.hostname;
      displayBreadcrumb = `${parsed.protocol}//${parsed.hostname}${parsed.pathname === '/' ? '' : parsed.pathname}`;
    } catch {
      displayHost = website;
    }
  }

  return (
    <div className="space-y-8">
      {/* Interactive Google SERP Preview */}
      <div className="bg-white rounded-2xl border border-ink-200/90 p-6 shadow-subtle">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider block">
              Live Google SERP Simulator
            </span>
            <h3 className="text-base font-bold text-ink-900">
              Search Snippet Preview &amp; Truncation Check
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Current vs Recommended toggle */}
            <div className="inline-flex p-1 bg-ink-100 rounded-xl border border-ink-200/80 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSerpMode('recommended')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  serpMode === 'recommended'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                AI Recommended
              </button>
              <button
                type="button"
                onClick={() => setSerpMode('current')}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  serpMode === 'current'
                    ? 'bg-white text-ink-900 shadow-xs'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                Current Live
              </button>
            </div>

            {/* Desktop vs Mobile toggle */}
            <div className="inline-flex p-1 bg-ink-100 rounded-xl border border-ink-200/80 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSerpDevice('desktop')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  serpDevice === 'desktop'
                    ? 'bg-white text-ink-900 shadow-xs'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
                title="Desktop SERP"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setSerpDevice('mobile')}
                className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                  serpDevice === 'mobile'
                    ? 'bg-white text-ink-900 shadow-xs'
                    : 'text-ink-500 hover:text-ink-900'
                }`}
                title="Mobile SERP"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Simulated Google Search Card */}
        <div
          className={`rounded-2xl border border-ink-200 bg-[#FFFFFF] p-5 transition-all ${
            serpDevice === 'mobile' ? 'max-w-[380px] mx-auto shadow-ios' : 'w-full'
          }`}
        >
          <div className="flex items-center space-x-2.5 mb-1.5">
            <div className="w-7 h-7 rounded-full bg-ink-100 border border-ink-200 flex items-center justify-center text-ink-500">
              <Globe className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-ink-900 truncate">{displayHost}</div>
              <div className="text-[11px] text-ink-500 truncate">{displayBreadcrumb}</div>
            </div>
          </div>

          <div
            className={`text-[#1a0dab] hover:underline font-medium leading-snug mb-1 ${
              serpDevice === 'mobile' ? 'text-base line-clamp-2' : 'text-xl truncate'
            }`}
          >
            {previewTitle}
          </div>

          <p className="text-[13px] text-[#4d5156] leading-relaxed line-clamp-2">
            {previewMeta}
          </p>
        </div>
      </div>

      {/* Title & Meta Recommendation Card */}
      <div className="bg-white rounded-2xl border border-ink-200/90 p-6 shadow-subtle space-y-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider block">
              Optimized Document Title
            </span>
            <div className="flex items-center space-x-3">
              {currentTitle && (
                <span className="text-[11px] font-mono text-ink-400">
                  Current: {currentTitle.length} chars → Recommended: {seo.recommended_title.length} chars
                </span>
              )}
              <button
                type="button"
                onClick={() => handleCopy('title', seo.recommended_title)}
                className="inline-flex items-center space-x-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-ink-50 border border-ink-200 text-ink-700 hover:text-orange-600 hover:border-orange-200 transition-colors cursor-pointer"
              >
                {copiedField === 'title' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-600">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Title</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {currentTitle && (
            <div className="p-3 bg-ink-50 rounded-xl border border-ink-200 mb-2 text-xs text-ink-500">
              <span className="font-semibold text-ink-700">Current Title on Page: </span>
              {currentTitle}
            </div>
          )}

          <div className="p-4 bg-orange-50/50 rounded-2xl border border-orange-200/80 mb-3">
            <div className="text-base font-bold text-ink-900 tracking-tight mb-1">
              {seo.recommended_title}
            </div>
            <span className="text-[11px] font-mono text-orange-700 font-semibold">
              Recommended Title ({seo.recommended_title.length} characters)
            </span>
          </div>

          <div className="text-xs text-ink-600 bg-ink-50 p-3 rounded-xl border border-ink-200 leading-relaxed">
            <span className="font-semibold text-ink-900">Rationale: </span>
            {seo.title_rationale}
          </div>
        </div>

        {/* Meta Description */}
        <div className="pt-4 border-t border-ink-100">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-ink-500 uppercase tracking-wider block">
              Recommended Meta Description
            </span>
            <button
              type="button"
              onClick={() => handleCopy('meta', seo.meta_description)}
              className="inline-flex items-center space-x-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-ink-50 border border-ink-200 text-ink-700 hover:text-orange-600 hover:border-orange-200 transition-colors cursor-pointer"
            >
              {copiedField === 'meta' ? (
                <>
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-600">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy Meta</span>
                </>
              )}
            </button>
          </div>
          <p className="text-sm text-ink-800 bg-ink-50/70 p-3.5 rounded-xl border border-ink-200 leading-relaxed font-normal">
            {seo.meta_description}
          </p>
          <span className="text-[11px] font-mono text-ink-400 mt-1 block">
            Length: {seo.meta_description.length} characters
          </span>
        </div>
      </div>

      {/* Semantic Keyword Clusters */}
      <div className="bg-white rounded-2xl border border-ink-200/90 p-6 shadow-subtle space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-ink-900 flex items-center space-x-2">
            <Key className="w-4 h-4 text-orange-500" />
            <span>Semantic Keyword Architecture</span>
          </h3>
          <button
            type="button"
            onClick={() =>
              handleCopy(
                'all-keywords',
                [
                  seo.primary_keyword,
                  ...seo.secondary_keywords,
                  ...seo.long_tail_keywords,
                  ...seo.business_keywords,
                ].join(', ')
              )
            }
            className="inline-flex items-center space-x-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-ink-50 border border-ink-200 text-ink-700 hover:text-orange-600 hover:border-orange-200 transition-colors cursor-pointer"
          >
            {copiedField === 'all-keywords' ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="text-emerald-600">Copied All</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>Copy All Keywords</span>
              </>
            )}
          </button>
        </div>

        {/* Primary Keyword */}
        <div>
          <span className="text-xs font-bold text-ink-400 uppercase tracking-wider block mb-2">
            Primary Target Keyword
          </span>
          <div className="inline-flex items-center px-4 py-2 rounded-xl bg-orange-50 text-orange-700 border border-orange-200 text-sm font-bold tracking-tight shadow-2xs">
            {seo.primary_keyword}
          </div>
        </div>

        {/* Secondary Keywords */}
        <div>
          <span className="text-xs font-bold text-ink-400 uppercase tracking-wider block mb-2">
            Secondary &amp; Thematic Keywords
          </span>
          <div className="flex flex-wrap gap-2">
            {seo.secondary_keywords.map((kw, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-ink-50 text-xs font-medium text-ink-800 border border-ink-200"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>

        {/* Long-tail Keywords */}
        <div>
          <span className="text-xs font-bold text-ink-400 uppercase tracking-wider block mb-2">
            High-Conversion Long-Tail Queries
          </span>
          <div className="flex flex-wrap gap-2">
            {seo.long_tail_keywords.map((kw, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-ink-50 text-xs font-medium text-ink-800 border border-ink-200 font-mono"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>

        {/* Business Keywords */}
        <div>
          <span className="text-xs font-bold text-ink-400 uppercase tracking-wider block mb-2">
            Commercial Brand Terms
          </span>
          <div className="flex flex-wrap gap-2">
            {seo.business_keywords.map((kw, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-ink-100 text-xs font-semibold text-ink-700 border border-ink-200"
              >
                {kw}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Supporting Content Assets */}
      <div>
        <h3 className="text-base font-bold text-ink-900 mb-4 flex items-center space-x-2">
          <Layers className="w-4 h-4 text-orange-500" />
          <span>Recommended Supporting Content Blueprint ({seo.supporting_content.length})</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {seo.supporting_content.map((item, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-ink-200/90 p-5 shadow-subtle hover:shadow-ios transition-all flex flex-col justify-between"
            >
              <div>
                <span
                  className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border mb-3 ${getContentTypeBadge(
                    item.type
                  )}`}
                >
                  {item.type}
                </span>
                <h4 className="text-sm font-bold text-ink-900 leading-snug mb-2">
                  {item.title}
                </h4>
              </div>
              <p className="text-xs text-ink-600 leading-relaxed font-normal">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
