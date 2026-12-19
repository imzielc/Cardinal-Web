import React from 'react';
import { RefreshCw } from 'lucide-react';
import type { TierGrade } from '../types/cardinal';

const TIER_STYLE: Record<TierGrade, { text: string; bar: string; label: string }> = {
  S: { text: 'text-[#e6e8ec] font-semibold', bar: 'bg-[#3b82f6]', label: 'S' },
  A: { text: 'text-[#60a5fa] font-semibold', bar: 'bg-[#3b82f6]', label: 'A' },
  B: { text: 'text-[#c9d1dc] font-medium', bar: 'bg-[#60a5fa]', label: 'B' },
  C: { text: 'text-[#9aa3b2] font-medium', bar: 'bg-[#6b7280]', label: 'C' },
  D: { text: 'text-[#8b93a1] font-normal', bar: 'bg-[#4b5563]', label: 'D' },
  U: { text: 'text-[#6e7685] font-normal', bar: 'bg-[#374151]', label: 'U' },
};

export function TierMark({ tier, size = 'sm' }: { tier: TierGrade; size?: 'sm' | 'lg' }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded border border-[#232833] bg-[#161a21] font-mono tabular-nums ${
        TIER_STYLE[tier].text
      } ${size === 'lg' ? 'px-2 py-0.5 text-sm' : 'px-1.5 py-0.5 text-xs leading-none'}`}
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
    <div className="rounded-lg border border-[#232833] bg-[#111419] px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-[#e6e8ec]">Failed to load</p>
        <p className="mt-0.5 text-xs text-[#8b93a1] break-words">{message}</p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#232833] bg-[#161a21] px-3 text-xs font-medium text-[#e6e8ec] hover:bg-[#1e232d] whitespace-nowrap shrink-0 cursor-pointer"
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
    <div className="rounded-lg border border-[#232833] bg-[#111419] px-5 py-8 text-center">
      <p className="text-sm font-medium text-[#e6e8ec]">{title}</p>
      {description && (
        <p className="mt-1 text-xs text-[#8b93a1] max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
      <div className="border-b border-[#232833] px-4 py-2.5 flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 rounded bg-[#161a21] flex-1 max-w-[110px]" />
        ))}
      </div>
      <div className="divide-y divide-[#232833]">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="h-10 px-4 flex items-center gap-4">
            {Array.from({ length: cols }).map((__, c) => (
              <div
                key={c}
                className={`h-3 rounded bg-[#161a21] flex-1 ${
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
