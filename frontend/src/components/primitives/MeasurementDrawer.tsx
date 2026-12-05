import React, { useEffect } from 'react';
import { X, Info } from 'lucide-react';

export interface MeasurementSpec {
  title: string;
  engine: string;
  modelId: string;
  sampleSize: number;
  confidenceInterval: string;
  dateWindow: string;
  methodNote: string;
}

interface MeasurementDrawerProps {
  spec: MeasurementSpec | null;
  onClose: () => void;
}

export const MeasurementDrawer: React.FC<MeasurementDrawerProps> = ({ spec, onClose }) => {
  useEffect(() => {
    if (!spec) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spec, onClose]);

  if (!spec) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/20"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="How was this measured?"
    >
      <aside
        className="w-full max-w-md bg-surface border-l border-line h-full flex flex-col justify-between overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="h-12 px-5 border-b border-line flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-muted">
              How this was measured
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer"
              aria-label="Close measurement drawer"
            >
              <X className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>

          <div className="p-5 space-y-5">
            <div>
              <h3 className="font-display text-2xl text-ink leading-tight mb-1">{spec.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{spec.methodNote}</p>
            </div>

            <div className="border border-line rounded-md divide-y divide-line bg-paper/50 text-xs">
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-muted">Engine queried</span>
                <span className="font-mono text-ink font-medium">{spec.engine}</span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-muted">Model ID</span>
                <span className="font-mono text-ink font-medium">{spec.modelId}</span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-muted">Sample size (n)</span>
                <span className="font-mono text-ink font-medium tabular-nums">
                  {spec.sampleSize} {spec.sampleSize === 1 ? 'run' : 'runs'}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-muted">Confidence interval</span>
                <span className="font-mono text-ink font-medium tabular-nums">
                  {spec.confidenceInterval}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <span className="text-muted">Date window</span>
                <span className="font-mono text-ink font-medium">{spec.dateWindow}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-md border border-line bg-subtle/60 flex items-start space-x-2.5">
              <Info className="w-4 h-4 text-signal flex-shrink-0 mt-0.5 stroke-[1.5]" />
              <div className="text-xs text-muted leading-relaxed">
                <span className="font-semibold text-ink block mb-0.5">
                  API vs. Consumer UI Notice
                </span>
                Free APIs measure what these underlying models return via API, not logged-in consumer ChatGPT or Perplexity web interfaces. Single-run variance is normal; only shifts outside the Wilson interval are flagged as real movement.
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-line text-[11px] font-mono text-muted flex items-center justify-between">
          <span>Interval: Wilson 95%</span>
          <span>Press ESC to close</span>
        </div>
      </aside>
    </div>
  );
};
