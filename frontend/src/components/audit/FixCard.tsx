import React, { useMemo, useState } from 'react';
import { Check, Copy, FileCode2, GitCompare, Rocket } from 'lucide-react';
import { createTwoFilesPatch } from 'diff';
import type { AuditFix } from '../../lib/auditApi';

interface FixCardProps {
  fix: AuditFix;
  shippedAt?: string;
  onMarkShipped?: (fixId: string) => void;
  onOpenFacts?: () => void;
}

export const FixCard: React.FC<FixCardProps> = ({
  fix,
  shippedAt,
  onMarkShipped,
  onOpenFacts,
}) => {
  const [view, setView] = useState<'snippet' | 'diff'>('snippet');
  const [copied, setCopied] = useState(false);

  const formattedDiff = useMemo(() => {
    if (fix.unified_diff && fix.unified_diff.trim().length > 0) {
      return fix.unified_diff;
    }
    return createTwoFilesPatch(
      `a/${fix.target_file}`,
      `b/${fix.target_file}`,
      '',
      fix.snippet
    );
  }, [fix]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fix.snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored in restricted contexts
    }
  };

  return (
    <div className="bg-surface border border-line rounded-md p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase px-1.5 py-0.5 rounded bg-paper border border-line text-muted">
              Effort {fix.effort}
            </span>
            <span className="text-[11px] font-mono text-muted">{fix.target_file}</span>
            {fix.uses_todo_placeholders && (
              <button
                type="button"
                onClick={onOpenFacts}
                className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-paper border border-line text-watch-text hover:border-signal cursor-pointer"
              >
                Has TODOs · Fill Your facts
              </button>
            )}
          </div>
          <h3 className="text-sm font-medium text-ink">{fix.title}</h3>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-line bg-paper text-xs font-medium text-ink hover:border-ink/40 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-good" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy snippet'}</span>
          </button>

          {onMarkShipped && (
            <button
              type="button"
              onClick={() => onMarkShipped(fix.id)}
              disabled={Boolean(shippedAt)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-signal-fill text-surface text-xs font-medium hover:bg-signal-hover disabled:opacity-60 cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{shippedAt ? 'Shipped' : 'Mark shipped'}</span>
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-muted leading-relaxed">{fix.why}</p>
      <p className="text-xs font-mono text-ink/80 bg-paper border border-line rounded px-2.5 py-1.5">
        {fix.expected_effect}
      </p>

      <div className="flex items-center gap-1 border-b border-line pb-2">
        <button
          type="button"
          onClick={() => setView('snippet')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
            view === 'snippet' ? 'bg-paper text-ink border border-line' : 'text-muted hover:text-ink'
          }`}
        >
          <FileCode2 className="w-3.5 h-3.5" />
          <span>Snippet</span>
        </button>
        <button
          type="button"
          onClick={() => setView('diff')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
            view === 'diff' ? 'bg-paper text-ink border border-line' : 'text-muted hover:text-ink'
          }`}
        >
          <GitCompare className="w-3.5 h-3.5" />
          <span>Unified Diff</span>
        </button>
      </div>

      {view === 'snippet' ? (
        <pre className="text-xs font-mono bg-paper border border-line rounded p-3 overflow-x-auto text-ink leading-relaxed">
          <code>{fix.snippet}</code>
        </pre>
      ) : (
        <pre className="text-xs font-mono bg-paper border border-line rounded p-3 overflow-x-auto leading-relaxed">
          {formattedDiff.split('\n').map((line, i) => {
            const cls = line.startsWith('+') && !line.startsWith('+++')
              ? 'text-good'
              : line.startsWith('-') && !line.startsWith('---')
              ? 'text-signal-text'
              : 'text-muted';
            return (
              <div key={i} className={cls}>
                {line || ' '}
              </div>
            );
          })}
        </pre>
      )}
    </div>
  );
};
