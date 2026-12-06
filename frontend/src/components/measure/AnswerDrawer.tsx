import React, { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import type { MeasurementRunItem, TrackedPromptItem } from '../../lib/measureApi';

interface AnswerDrawerProps {
  prompt: TrackedPromptItem | null;
  runs: MeasurementRunItem[];
  onClose: () => void;
}

function highlightText(text: string, terms: string[]): React.ReactNode {
  const cleanTerms = terms.filter((t) => t && t.trim().length > 1);
  if (cleanTerms.length === 0) return text;
  const escaped = cleanTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = text.split(re);
  return parts.map((part, idx) =>
    re.test(part) ? (
      <mark key={idx} className="bg-signal/15 text-ink px-0.5 rounded font-medium">
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const AnswerDrawer: React.FC<AnswerDrawerProps> = ({ prompt, runs, onClose }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  if (!prompt) return null;
  const run = runs[selectedIndex] || runs[0] || null;
  const encoded = encodeURIComponent(prompt.prompt_text);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt.prompt_text);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verbatim answer inspector"
      className="fixed inset-0 z-50 bg-ink/40 flex justify-end"
    >
      <div className="w-full max-w-2xl bg-surface border-l border-line h-full overflow-y-auto p-6 space-y-5">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-muted">
              Verbatim Answer &amp; Evidence
            </div>
            <h2 className="font-display text-2xl text-ink">{prompt.prompt_text}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close answer drawer"
            className="p-1.5 rounded border border-line text-muted hover:text-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Verify in consumer apps link-outs */}
        <div className="bg-paper border border-line rounded-md p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted">Verify this prompt yourself:</span>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://chatgpt.com/?q=${encoded}&hints=search`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-line bg-surface text-ink hover:border-ink/40"
            >
              <span>ChatGPT</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={`https://www.perplexity.ai/search?q=${encoded}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-line bg-surface text-ink hover:border-ink/40"
            >
              <span>Perplexity</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-line bg-surface text-ink hover:border-ink/40 cursor-pointer"
            >
              {copiedPrompt ? <Check className="w-3 h-3 text-good" /> : <Copy className="w-3 h-3" />}
              <span>{copiedPrompt ? 'Copied for Gemini' : 'Copy for Gemini'}</span>
            </button>
          </div>
        </div>

        {runs.length === 0 ? (
          <p className="text-sm text-muted py-8 text-center">
            No runs recorded yet for this prompt. Click &ldquo;Run now&rdquo; to sample it.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-1.5">
              {runs.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedIndex(i)}
                  className={`px-2.5 py-1 rounded text-xs font-mono border cursor-pointer ${
                    i === selectedIndex
                      ? 'bg-signal-fill text-surface border-signal-fill'
                      : 'bg-paper text-ink border-line hover:border-ink/40'
                  }`}
                >
                  Run #{r.run_number}
                </button>
              ))}
            </div>

            {run && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-paper border border-line rounded-md p-3">
                  <div>
                    <div className="text-[10px] font-mono text-muted uppercase">Model</div>
                    <div className="font-mono text-ink truncate">{run.model_id}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-muted uppercase">Mode</div>
                    <div className="text-ink">
                      {run.mode === 'web_search' ? 'With web search' : 'Model knowledge'}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-muted uppercase">Region</div>
                    <div className="text-ink">{run.region}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-mono text-muted uppercase">Cache / Key</div>
                    <div className="text-ink">
                      {run.reused_from_cache ? 'Reused from recent run' : run.used_byok ? 'BYO key' : 'Hosted free'}
                    </div>
                  </div>
                </div>

                {/* Extraction Badges & Sentiment Quote */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className={`px-2 py-0.5 rounded border font-mono ${run.extraction.mentioned ? 'text-good border-good/30 bg-paper' : 'text-muted border-line bg-paper'}`}>
                    Mentioned: {run.extraction.mentioned ? 'Yes' : 'No'}
                  </span>
                  <span className={`px-2 py-0.5 rounded border font-mono ${run.extraction.recommended ? 'text-good border-good/30 bg-paper' : 'text-muted border-line bg-paper'}`}>
                    Recommended (heuristic): {run.extraction.recommended ? 'Yes' : 'No'}
                  </span>
                  <span className={`px-2 py-0.5 rounded border font-mono ${run.extraction.cited ? 'text-good border-good/30 bg-paper' : 'text-muted border-line bg-paper'}`}>
                    Cited: {run.grounded ? (run.extraction.cited ? 'Yes' : 'No') : 'N/A (ungrounded)'}
                  </span>
                  {run.extraction.sentiment !== 'none' && (
                    <span className="px-2 py-0.5 rounded border border-line bg-paper font-mono text-ink">
                      Sentiment: {run.extraction.sentiment}
                    </span>
                  )}
                </div>

                {run.extraction.sentiment_quote && (
                  <blockquote className="text-xs italic text-ink bg-paper border-l-2 border-signal pl-3 py-1.5">
                    &ldquo;{run.extraction.sentiment_quote}&rdquo;
                  </blockquote>
                )}

                {/* Exact Verbatim Answer */}
                <div className="bg-paper border border-line rounded-md p-4 text-sm text-ink leading-relaxed whitespace-pre-wrap">
                  {highlightText(run.raw_answer, [...prompt.aliases, ...prompt.competitors])}
                </div>

                {/* Citations */}
                {run.citations.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-mono uppercase text-muted">
                      Cited URLs ({run.citations.length})
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {run.citations.map((c, idx) => (
                        <a
                          key={idx}
                          href={c.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-line bg-paper text-xs font-mono text-ink hover:border-signal"
                        >
                          <span className="text-signal-text">[{idx + 1}]</span>
                          <span>{c.title || c.url}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
