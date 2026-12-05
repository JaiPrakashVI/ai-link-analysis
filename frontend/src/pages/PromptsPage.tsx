import React from 'react';
import { MessageSquareText, KeyRound } from 'lucide-react';
import type { MeasurementSpec } from '../components/primitives/MeasurementDrawer';

interface PromptsPageProps {
  onInspectMeasurement: (spec: MeasurementSpec) => void;
  onOpenByokModal: () => void;
}

export const PromptsPage: React.FC<PromptsPageProps> = ({
  onInspectMeasurement,
  onOpenByokModal,
}) => {
  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-muted mb-1">
            Prompts · Multi-sample tracking
          </div>
          <h1 className="font-display text-3xl sm:text-4xl text-ink leading-tight mb-2">
            Which buyer questions mention, recommend, or cite you?
          </h1>
          <p className="text-sm text-muted max-w-2xl leading-relaxed">
            One AI answer is noise. Citeline runs each question multiple times and reports Mentioned, Recommended, and Cited rates separately with a confidence band.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onInspectMeasurement({
              title: 'Prompt Sampling & Wilson Intervals',
              engine: 'Gemini 3.1',
              modelId: 'gemini-3.1-flash-lite',
              sampleSize: 0,
              confidenceInterval: 'Wilson 95% score interval',
              dateWindow: 'Weekly cached window',
              methodNote:
                'Each prompt is normalized, cached per (prompt hash, engine, model, ISO week), and evaluated across multiple runs so random variance is visible.',
            })
          }
          className="text-xs font-mono px-2.5 py-1.5 rounded-md bg-surface border border-line text-muted hover:text-ink cursor-pointer self-start sm:self-auto"
        >
          How was this measured?
        </button>
      </div>

      {/* Teaching Empty State Table Preview */}
      <div className="bg-surface border border-line rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-line bg-paper/60 flex items-center justify-between text-xs">
          <span className="font-semibold text-ink">Tracked Buyer Prompts (Example Layout)</span>
          <span className="font-mono text-[11px] text-muted">0 active prompts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-line text-[10px] font-mono uppercase tracking-wider text-muted">
                <th className="py-2.5 px-4">Buyer Prompt</th>
                <th className="py-2.5 px-4">Mentioned</th>
                <th className="py-2.5 px-4">Recommended</th>
                <th className="py-2.5 px-4">Cited (URL)</th>
                <th className="py-2.5 px-4">Sample (n)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-muted">
              <tr>
                <td className="py-3.5 px-4 font-mono text-ink/70">
                  &ldquo;What is the best lightweight tool for [your category]?&rdquo;
                </td>
                <td className="py-3.5 px-4 font-mono tabular-nums">—% (±—)</td>
                <td className="py-3.5 px-4 font-mono tabular-nums">—% (±—)</td>
                <td className="py-3.5 px-4 font-mono tabular-nums">—% (±—)</td>
                <td className="py-3.5 px-4 font-mono tabular-nums">n=0</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="p-6 border-t border-line bg-paper/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start space-x-3">
            <MessageSquareText className="w-4 h-4 text-signal flex-shrink-0 mt-0.5 stroke-[1.5]" />
            <div className="text-xs text-muted leading-relaxed max-w-xl">
              <span className="font-semibold text-ink block mb-0.5">
                Start with 5–10 plain-language buyer questions
              </span>
              Add your site on Overview first, or paste your own Gemini API key to run deeper 10-rewrite prompt drift tests without waiting on daily hosted limits.
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenByokModal}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-surface border border-line text-xs font-medium text-ink hover:border-line-strong cursor-pointer flex-shrink-0"
          >
            <KeyRound className="w-3.5 h-3.5 text-signal stroke-[1.5]" />
            <span>Add BYO Gemini Key</span>
          </button>
        </div>
      </div>
    </div>
  );
};
