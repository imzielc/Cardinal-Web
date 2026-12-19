import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { TierGrade } from '../types/cardinal';

const TIER_STYLE: Record<
  TierGrade,
  { text: string; bg: string; border: string; bar: string; label: string }
> = {
  S: {
    text: 'text-[#e8c16f]',
    bg: 'bg-[#d9a441]/12',
    border: 'border-[#d9a441]/40',
    bar: 'bg-[#d9a441]',
    label: 'S',
  },
  A: {
    text: 'text-[#60a5fa]',
    bg: 'bg-[#3b82f6]/12',
    border: 'border-[#3b82f6]/40',
    bar: 'bg-[#3b82f6]',
    label: 'A',
  },
  B: {
    text: 'text-[#d4dce8]',
    bg: 'bg-[#94a3b8]/12',
    border: 'border-[#94a3b8]/35',
    bar: 'bg-[#94a3b8]',
    label: 'B',
  },
  C: {
    text: 'text-[#a3b1c6]',
    bg: 'bg-[#64748b]/12',
    border: 'border-[#64748b]/35',
    bar: 'bg-[#64748b]',
    label: 'C',
  },
  D: {
    text: 'text-[#9b8d7e]',
    bg: 'bg-[#786b5e]/12',
    border: 'border-[#786b5e]/35',
    bar: 'bg-[#786b5e]',
    label: 'D',
  },
  U: {
    text: 'text-[#6f7b8e]',
    bg: 'bg-[#334155]/15',
    border: 'border-[#334155]/45',
    bar: 'bg-[#475569]',
    label: 'U',
  },
};

export function TierMark({ tier, size = 'sm' }: { tier: TierGrade; size?: 'sm' | 'lg' }) {
  const s = TIER_STYLE[tier];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md border font-mono font-semibold tabular-nums leading-none ${s.bg} ${s.border} ${s.text} ${
        size === 'lg' ? 'h-7 min-w-[28px] px-2 text-sm' : 'h-6 min-w-[24px] px-1.5 text-xs'
      }`}
    >
      {tier}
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
    <div className="surface-card rounded-xl px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#eef1f6]">Failed to load</p>
        <p className="mt-0.5 text-xs text-[#8a94a6] break-words">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-lg border border-[#2c364c] bg-[#151b26] px-4 text-xs font-medium text-[#eef1f6] hover:bg-[#1d2534] whitespace-nowrap shrink-0 cursor-pointer"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Retry
      </button>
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
    <div className="surface-card rounded-xl px-5 py-10 text-center">
      <p className="text-sm font-semibold text-[#eef1f6]">{title}</p>
      {description && (
        <p className="mt-1 text-xs text-[#8a94a6] max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="surface-card rounded-xl overflow-hidden animate-pulse">
      <div className="border-b border-[#1f2636] px-4 py-3 flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 rounded bg-[#151b26] flex-1 max-w-[110px]" />
        ))}
      </div>
      <div className="divide-y divide-[#1f2636]">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="h-12 px-4 flex items-center gap-4">
            {Array.from({ length: cols }).map((__, c) => (
              <div
                key={c}
                className={`h-3 rounded bg-[#151b26] flex-1 ${
                  c === 0 ? 'max-w-[40px]' : c === 1 ? 'max-w-[180px]' : 'max-w-[90px]'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="surface-card rounded-xl p-5 space-y-4 animate-pulse">
          <div className="flex items-center justify-between">
            <div className="h-4 w-24 rounded bg-[#151b26]" />
            <div className="h-3 w-16 rounded bg-[#151b26]" />
          </div>
          <div className="h-6 w-48 rounded bg-[#151b26]" />
          <div className="space-y-2 pt-2 border-t border-[#1f2636]">
            <div className="h-3 w-full rounded bg-[#151b26]" />
            <div className="h-3 w-3/4 rounded bg-[#151b26]" />
          </div>
        </div>
      ))}
    </div>
  );
}
