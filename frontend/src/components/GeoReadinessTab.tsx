import React, { useState } from 'react';
import type { LinkAnalysisResponse } from '../types';
import {
  computeGeoReadiness,
  generateJsonLdPatch,
  generateLlmsTxt,
} from '../utils/geoGenerators';
import { CheckCircle2, AlertTriangle, XCircle, Copy, Check, Download, Code2, FileText } from 'lucide-react';

interface GeoReadinessTabProps {
  data: LinkAnalysisResponse;
}

export const GeoReadinessTab: React.FC<GeoReadinessTabProps> = ({ data }) => {
  const [patchTab, setPatchTab] = useState<'llms' | 'jsonld'>('llms');
  const [copied, setCopied] = useState(false);

  const geo = computeGeoReadiness(data);
  const llmsContent = generateLlmsTxt(data);
  const jsonLdContent = generateJsonLdPatch(data);

  const activeContent = patchTab === 'llms' ? llmsContent : jsonLdContent;

  const handleCopy = () => {
    navigator.clipboard.writeText(activeContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadLlms = () => {
    const blob = new Blob([llmsContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'llms.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Pane (55% -> 7 cols): AI & RAG Crawlability Checks */}
      <div className="lg:col-span-7 bg-surface rounded-xl border border-rail shadow-subtle overflow-hidden">
        <div className="px-5 py-4 border-b border-rail flex items-center justify-between">
          <div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-ink-400 block">
              GEO / Answer Engine Readiness
            </span>
            <h3 className="text-sm font-semibold text-ink-900">
              LLM Crawlability &amp; RAG Token-Budget Audit
            </h3>
          </div>
          <div className="text-right">
            <span
              className={`text-lg font-bold font-mono kpi-number ${
                geo.score >= 85
                  ? 'text-jade-700'
                  : geo.score >= 65
                    ? 'text-orange-500'
                    : 'text-rose-600'
              }`}
            >
              {geo.score}/100
            </span>
            <span className="block text-[10px] font-mono text-ink-400">
              ~{geo.estimatedTokens.toLocaleString()} tokens
            </span>
          </div>
        </div>

        <div className="divide-y divide-rail">
          {geo.checks.map((chk) => (
            <div
              key={chk.id}
              className="px-5 py-4 hover:bg-subtle/50 transition-colors duration-150"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center space-x-2">
                  {chk.status === 'pass' ? (
                    <CheckCircle2 className="w-4 h-4 text-jade-700 flex-shrink-0" />
                  ) : chk.status === 'warn' ? (
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-ink-900">{chk.label}</span>
                </div>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-subtle border border-rail text-ink-700 kpi-number">
                  {chk.metric}
                </span>
              </div>
              <p className="text-xs text-ink-600 pl-6 leading-relaxed">{chk.detail}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right Pane (45% -> 5 cols): One-Click llms.txt & JSON-LD Patch Inspector */}
      <div className="lg:col-span-5 bg-surface rounded-xl border border-rail shadow-subtle overflow-hidden">
        <div className="px-4 py-3 border-b border-rail flex flex-wrap items-center justify-between gap-2 bg-subtle/40">
          <div className="inline-flex p-0.5 bg-subtle rounded-lg border border-rail">
            <button
              type="button"
              onClick={() => setPatchTab('llms')}
              className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                patchTab === 'llms'
                  ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-orange-500" />
              <span>llms.txt</span>
            </button>
            <button
              type="button"
              onClick={() => setPatchTab('jsonld')}
              className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer ${
                patchTab === 'jsonld'
                  ? 'bg-surface text-ink-900 border border-rail shadow-2xs'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5 text-orange-500" />
              <span>JSON-LD Patch</span>
            </button>
          </div>

          <div className="flex items-center space-x-1.5">
            {patchTab === 'llms' && (
              <button
                type="button"
                onClick={handleDownloadLlms}
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-surface border border-rail text-[11px] font-medium text-ink-700 hover:text-orange-600 hover:border-orange-300 transition-colors cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md bg-orange-500 text-white text-[11px] font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="p-4">
          <p className="text-[11px] text-ink-500 mb-3">
            {patchTab === 'llms'
              ? 'Deploy at /llms.txt to give ChatGPT, Claude, and Perplexity a clean, hallucination-free index of your offerings.'
              : 'Paste inside <head> to establish unambiguous Organization, WebSite, and Service entities.'}
          </p>
          <pre className="p-3.5 rounded-lg bg-subtle border border-rail text-[11px] font-mono text-ink-800 overflow-x-auto max-h-[380px] leading-relaxed whitespace-pre-wrap break-words">
            {activeContent}
          </pre>
        </div>
      </div>
    </div>
  );
};
