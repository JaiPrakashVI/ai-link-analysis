import React from 'react';
import { cn } from '../../lib/utils';
import type { MeasurementSpec } from './MeasurementDrawer';

export interface KpiCell {
  id: string;
  label: string;
  value: string;
  sublabel?: string;
  delta?: {
    text: string;
    isSignificant: boolean;
    direction: 'up' | 'down' | 'flat';
  };
  measurement: MeasurementSpec;
}

interface KpiStripProps {
  cells: KpiCell[];
  onInspectMeasurement: (spec: MeasurementSpec) => void;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ cells, onInspectMeasurement }) => {
  return (
    <div className="bg-surface border border-line rounded-lg overflow-hidden">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line">
        {cells.map((cell) => {
          const deltaStyle = !cell.delta
            ? ''
            : !cell.delta.isSignificant
              ? 'bg-subtle text-muted border-line'
              : cell.delta.direction === 'up'
                ? 'bg-good-bg text-good border-good-border'
                : 'bg-watch-bg text-watch border-watch-border';

          return (
            <div key={cell.id} className="p-4 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-muted">{cell.label}</span>
                <button
                  type="button"
                  onClick={() => onInspectMeasurement(cell.measurement)}
                  className="text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-paper border border-line text-muted hover:text-ink hover:border-line-strong transition-colors cursor-pointer"
                  title="How was this measured?"
                >
                  {cell.measurement.engine} · n={cell.measurement.sampleSize}
                </button>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className="kpi-display text-3xl text-ink leading-none">
                  {cell.value}
                </span>

                {cell.delta && (
                  <span
                    className={cn(
                      'text-[11px] font-mono px-2 py-0.5 rounded-sm border tabular-nums',
                      deltaStyle
                    )}
                    title={
                      cell.delta.isSignificant
                        ? 'Outside confidence interval (statistically significant)'
                        : 'Inside confidence interval (within normal run-to-run noise)'
                    }
                  >
                    {cell.delta.text}
                  </span>
                )}
              </div>

              {cell.sublabel && (
                <div className="text-[11px] font-mono text-muted tabular-nums">
                  {cell.sublabel}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
