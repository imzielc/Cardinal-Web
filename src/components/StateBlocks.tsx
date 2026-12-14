import React from 'react';
import { RefreshCw, Server } from 'lucide-react';
import type { TierGrade } from '../types/cardinal';

const TIER_STYLE: Record<TierGrade, { text: string; bar: string; label: string }> = {
  S: { text: 'text-[#F4F9FF] font-semibold drop-shadow-[0_0_10px_rgba(147,197,253,0.45)]', bar: 'bg-gradient-to-r from-[#E2EEFF] to-[#60A5FA]', label: 'Sterling · ≥1850 & Top 5%' },
  A: { text: 'text-[#60A5FA] font-semibold', bar: 'bg-[#3B82F6]', label: 'Apex Cobalt' },
  B: { text: 'text-[#D3E0F2] font-medium', bar: 'bg-[#94B0D6]', label: 'Brushed Silver' },
  C: { text: 'text-[#95A9C6] font-medium', bar: 'bg-[#647B9E]', label: 'Steel' },
  D: { text: 'text-[#6C809E] font-medium', bar: 'bg-[#475A77]', label: 'Iron' },
  U: { text: 'text-[#8499B8] font-normal', bar: 'bg-[#384A66]', label: '5-Game Calibration' },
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

export function DisconnectedState({
  title,
  description,
  onConnect,
}: {
  title: string;
  description: string;
  onConnect: () => void;
}) {
  return (
    <div className="cardinal-stage specular-edge rounded-2xl px-8 py-14 text-center max-w-2xl mx-auto">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-silver-300/20 bg-navy-850/90 text-cobalt-400">
        <Server className="h-5 w-5" />
      </div>
      <h2 className="font-display text-2xl font-semibold silver-sheen">{title}</h2>
      <p className="mt-2.5 text-sm leading-relaxed text-silver-400 max-w-md mx-auto">
        {description}
      </p>
      <div className="mt-7 flex items-center justify-center">
        <button
          type="button"
          onClick={onConnect}
          className="btn-cardinal-primary px-6 py-2.5 text-sm font-medium text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Connect Cardinal API
        </button>
      </div>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  onOpenSettings,
}: {
  message: string;
  onRetry: () => void;
  onOpenSettings?: () => void;
}) {
  return (
    <div className="cardinal-surface rounded-xl px-6 py-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-silver-100">Unable to load data</p>
        <p className="mt-1 text-sm text-silver-400 break-words">{message}</p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="px-4 py-2 text-sm font-medium text-silver-200 border border-silver-300/20 hover:border-silver-300/35 hover:bg-navy-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Server Settings
          </button>
        )}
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
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cardinal-surface specular-edge rounded-xl px-6 py-12 text-center">
      <h3 className="font-display text-lg font-semibold text-silver-100">{title}</h3>
      <p className="mt-2 text-sm text-silver-400 max-w-md mx-auto leading-relaxed">{description}</p>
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
