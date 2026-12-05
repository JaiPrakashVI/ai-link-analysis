import React, { useState } from 'react';
import { Globe, ArrowRight, Loader2, History, X } from 'lucide-react';

export interface AuditHistoryItem {
  url: string;
  brandName: string;
  score: number;
}

interface UrlInputProps {
  onAnalyze: (url: string) => void;
  isLoading: boolean;
  history?: AuditHistoryItem[];
  onClearHistory?: () => void;
  compact?: boolean;
}

const SAMPLE_URLS = [
  { label: 'Dxora CREST', url: 'https://crest.dxora.com' },
  { label: 'Stripe', url: 'https://stripe.com' },
  { label: 'Linear', url: 'https://linear.app' },
  { label: 'Vercel', url: 'https://vercel.com' },
];

export const UrlInput: React.FC<UrlInputProps> = ({
  onAnalyze,
  isLoading,
  history = [],
  onClearHistory,
  compact = false,
}) => {
  const [inputUrl, setInputUrl] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    let trimmed = inputUrl.trim();
    if (!trimmed) {
      setValidationError('Please enter a website URL.');
      return;
    }

    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      trimmed = `https://${trimmed}`;
    }

    try {
      new URL(trimmed);
      onAnalyze(trimmed);
    } catch {
      setValidationError('Please enter a valid web address (e.g. example.com).');
    }
  };

  const handleSelectUrl = (url: string) => {
    setInputUrl(url);
    setValidationError(null);
    onAnalyze(url);
  };

  return (
    <div className={`w-full mx-auto transition-all ${compact ? 'py-3' : 'max-w-3xl text-center py-8 sm:py-12'}`}>
      {!compact && (
        <>
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium bg-subtle text-ink-600 border border-rail mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
            <span>SEO + GEO INTELLIGENCE ENGINE</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold text-ink-900 tracking-[-0.03em] leading-[1.1] mb-3.5">
            Technical SEO &amp; AI visibility,{' '}
            <span className="text-orange-500">engineered.</span>
          </h1>

          <p className="text-sm sm:text-base text-ink-600 max-w-xl mx-auto mb-7 font-normal leading-relaxed">
            Inspect deterministic DOM signals, audit AI crawler readiness, generate <code className="font-mono text-xs bg-subtle px-1.5 py-0.5 rounded border border-rail">llms.txt</code> &amp; JSON-LD patches, and benchmark market competitors.
          </p>
        </>
      )}

      {/* Search Bar Container */}
      <form
        onSubmit={handleSubmit}
        className={`relative ${compact ? 'w-full' : 'max-w-2xl mx-auto mb-4'}`}
      >
        <div className="flex items-center bg-surface rounded-xl border border-rail p-1.5 shadow-subtle hover:border-rail-strong focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-500/15 transition-all">
          <div className="pl-2.5 pr-2 text-ink-400">
            <Globe className="w-4 h-4 stroke-[1.75]" />
          </div>

          <input
            type="text"
            value={inputUrl}
            onChange={(e) => {
              setInputUrl(e.target.value);
              if (validationError) setValidationError(null);
            }}
            placeholder="https://crest.dxora.com"
            disabled={isLoading}
            className="w-full py-2 px-1.5 text-sm font-mono text-ink-900 placeholder-ink-400 focus:outline-none bg-transparent"
          />

          <button
            type="submit"
            disabled={isLoading}
            className="flex-shrink-0 flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-orange-500 text-white text-xs font-semibold hover:bg-orange-600 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Scanning</span>
              </>
            ) : (
              <>
                <span>Run Audit</span>
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.2]" />
              </>
            )}
          </button>
        </div>

        {validationError && (
          <p className="text-left text-xs font-medium text-rose-600 mt-1.5 px-2">
            {validationError}
          </p>
        )}
      </form>

      {/* Quick sample pills & history */}
      <div className={`flex flex-wrap items-center gap-2 pt-2.5 ${compact ? 'justify-start' : 'justify-center'}`}>
        <span className="text-[11px] text-ink-400 font-medium mr-0.5">Samples:</span>
        {SAMPLE_URLS.map((sample) => (
          <button
            key={sample.url}
            type="button"
            disabled={isLoading}
            onClick={() => handleSelectUrl(sample.url)}
            className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-surface border border-rail text-ink-700 hover:text-orange-600 hover:border-orange-300 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {sample.label}
          </button>
        ))}

        {history.length > 0 && (
          <>
            <span className="text-ink-300 mx-1">|</span>
            <span className="inline-flex items-center space-x-1 text-[11px] text-ink-400 font-medium">
              <History className="w-3 h-3" />
              <span>Recent:</span>
            </span>
            {history.map((item) => (
              <button
                key={item.url}
                type="button"
                disabled={isLoading}
                onClick={() => handleSelectUrl(item.url)}
                className="inline-flex items-center space-x-1.5 text-[11px] font-medium px-2 py-1 rounded-md bg-subtle border border-rail text-ink-700 hover:text-orange-600 hover:border-orange-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{item.brandName}</span>
                <span
                  className={`font-mono font-semibold px-1 rounded text-[10px] kpi-number ${
                    item.score >= 90
                      ? 'bg-jade-100 text-jade-700'
                      : item.score >= 75
                        ? 'bg-orange-100 text-orange-700'
                        : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {item.score}
                </span>
              </button>
            ))}
            {onClearHistory && (
              <button
                type="button"
                onClick={onClearHistory}
                title="Clear recent history"
                className="p-1 text-ink-400 hover:text-ink-700 transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
