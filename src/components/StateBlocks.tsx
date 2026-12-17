import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { TierGrade } from '../types/cardinal';

const TIER_STYLE: Record<TierGrade, { text: string; bar: string; label: string }> = {
  S: { text: 'text-[#FBE4A2] font-semibold drop-shadow-[0_0_10px_rgba(242,201,107,0.42)]', bar: 'bg-gradient-to-r from-[#FBE4A2] to-[#5B9EFF]', label: 'S Tier' },
  A: { text: 'text-[#5B9EFF] font-semibold', bar: 'bg-[#3378F6]', label: 'A Tier' },
  B: { text: 'text-[#D9E4F5] font-medium', bar: 'bg-[#8EC5FF]', label: 'B Tier' },
  C: { text: 'text-[#9FB4D6] font-medium', bar: 'bg-[#647B9E]', label: 'C Tier' },
  D: { text: 'text-[#6C809E] font-medium', bar: 'bg-[#475A77]', label: 'D Tier' },
  U: { text: 'text-[#7C92B8] font-normal', bar: 'bg-[#384A66]', label: 'Unranked' },
};

export function TierMark({ tier, size = 'sm' }: { tier: TierGrade; size?: 'sm' | 'lg' }) {
  return (
    <span
      className={`font-mono tabular-nums tracking-tight ${TIER_STYLE[tier].text} ${
        size === 'lg' ? 'text-xl' : 'text-sm'
      }`}
    >
      [{tier}]
    </span>
  );
}

export function getTierMeta(tier: TierGrade) {
  return TIER_STYLE[tier];
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="cardinal-surface rounded-xl px-6 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-silver-100">Couldn&apos;t load data</p>
        <p className="mt-1 text-sm text-silver-400 break-words">{message}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onRetry}
          className="btn-cardinal-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cardinal-surface specular-edge rounded-xl px-6 py-12 text-center">
      <h3 className="font-display text-lg font-semibold text-silver-100">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-silver-400 max-w-md mx-auto leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="cardinal-surface rounded-xl overflow-hidden">
      <div className="border-b border-silver-300/12 px-5 py-3.5 flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div
            key={i}
            className="h-3 rounded bg-navy-800 flex-1 max-w-[120px]"
          />
        ))}
      </div>
      <div className="divide-y divide-silver-300/10">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="h-12 px-5 flex items-center gap-4">
            {Array.from({ length: cols }).map((__, c) => (
              <div
                key={c}
                className="h-3.5 rounded bg-navy-800/70 flex-1"
                style={{ maxWidth: c === 0 ? '48px' : c === 1 ? '200px' : '96px' }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
