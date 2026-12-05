import React from 'react';
import { Loader2, CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';
import { cn } from '../../lib/utils';

/* 1. Button */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  loading?: boolean;
  error?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  loading = false,
  error = false,
  disabled,
  className,
  children,
  ...props
}) => {
  const base =
    'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-2 focus-visible:ring-offset-paper disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';
  const variants = {
    primary: 'bg-signal-fill text-surface hover:bg-signal-hover border border-transparent',
    secondary: 'bg-surface text-ink border border-line hover:border-line-strong hover:bg-subtle/50',
    ghost: 'bg-transparent text-muted hover:text-ink hover:bg-subtle border border-transparent',
  };
  return (
    <button
      disabled={disabled || loading}
      className={cn(
        base,
        variants[variant],
        error && 'border-signal bg-signal-soft text-ink',
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin stroke-[1.5]" />}
      {children}
    </button>
  );
};

/* 2. Input */
export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input: React.FC<InputProps> = ({ error, className, ...props }) => (
  <input
    className={cn(
      'w-full px-3 py-2 rounded-md border bg-paper text-xs text-ink placeholder:text-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:border-signal disabled:opacity-50 disabled:cursor-not-allowed',
      error ? 'border-signal' : 'border-line hover:border-line-strong',
      className
    )}
    {...props}
  />
);

/* 3. Textarea */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({ error, className, ...props }) => (
  <textarea
    className={cn(
      'w-full px-3 py-2 rounded-md border bg-paper text-xs text-ink placeholder:text-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:border-signal disabled:opacity-50 disabled:cursor-not-allowed',
      error ? 'border-signal' : 'border-line hover:border-line-strong',
      className
    )}
    {...props}
  />
);

/* 4. Select */
export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  error?: string;
}

export const Select: React.FC<SelectProps> = ({ error, className, children, ...props }) => (
  <select
    className={cn(
      'w-full px-3 py-2 rounded-md border bg-paper text-xs text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:border-signal disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer',
      error ? 'border-signal' : 'border-line hover:border-line-strong',
      className
    )}
    {...props}
  >
    {children}
  </select>
);

/* 5. StatusChip (never color alone: always icon + label) */
export const StatusChip: React.FC<{
  status: 'good' | 'watch' | 'action' | 'neutral';
  label: string;
}> = ({ status, label }) => {
  const map = {
    good: { icon: CheckCircle2, cls: 'bg-good-bg text-good border-good-border' },
    watch: { icon: AlertTriangle, cls: 'bg-watch-bg text-watch-text border-watch-border' },
    action: { icon: XCircle, cls: 'bg-signal-soft text-signal-text border-signal/30' },
    neutral: { icon: Info, cls: 'bg-subtle text-muted border-line' },
  };
  const { icon: Icon, cls } = map[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[11px] font-medium', cls)}>
      <Icon className="w-3 h-3 stroke-[1.75]" />
      <span>{label}</span>
    </span>
  );
};

/* 6. Badge */
export const Badge: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-sm border border-line bg-paper text-[11px] font-mono text-muted',
      className
    )}
  >
    {children}
  </span>
);

/* 7. ProgressMeter */
export const ProgressMeter: React.FC<{ value: number; label?: string }> = ({ value, label }) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="space-y-1">
      {label && (
        <div className="flex items-center justify-between text-[11px] font-mono text-muted tabular-nums">
          <span>{label}</span>
          <span>{clamped}%</span>
        </div>
      )}
      <div className="w-full h-1.5 bg-subtle rounded-full overflow-hidden border border-line">
        <div className="h-full bg-signal transition-all" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
};

/* 8. Skeleton */
export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('animate-pulse rounded-md bg-subtle border border-line/60', className)} />
);

/* 9. EmptyState */
export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="p-6 rounded-lg border border-line bg-surface text-center space-y-2">
    <div className="text-sm font-semibold text-ink">{title}</div>
    <p className="text-xs text-muted max-w-md mx-auto leading-relaxed">{description}</p>
    {action && <div className="pt-2">{action}</div>}
  </div>
);
