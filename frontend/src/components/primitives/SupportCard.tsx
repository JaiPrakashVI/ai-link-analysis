import React from 'react';
import { Coffee, ArrowUpRight } from 'lucide-react';

export const SUPPORT_URL = 'https://buymeatea.in/jaiprakash';

interface SupportCardProps {
  freeChecksLeft: number;
  freeChecksLimit: number;
}

export const SupportCard: React.FC<SupportCardProps> = ({
  freeChecksLeft,
  freeChecksLimit,
}) => {
  return (
    <div className="border border-line rounded-lg bg-surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
      <div className="space-y-0.5">
        <div className="font-medium text-ink">
          Free &amp; donation-supported — no paid walls or locked features
        </div>
        <p className="text-muted leading-relaxed tabular-nums">
          Static readiness checks cost nothing to run; hosted AI checks share a daily free quota ({freeChecksLeft}/{freeChecksLimit} left today, resets midnight PT).
        </p>
      </div>
      <a
        href={SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-md border border-line bg-paper text-ink font-medium hover:border-line-strong transition-colors flex-shrink-0 self-start sm:self-auto"
      >
        <Coffee className="w-3.5 h-3.5 text-signal stroke-[1.5]" />
        <span>Support on Buy Me a Tea</span>
        <ArrowUpRight className="w-3 h-3 text-muted stroke-[1.5]" />
      </a>
    </div>
  );
};
