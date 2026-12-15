import { useEffect, useState } from 'react';

export function CardinalLogo({
  size = 'sm',
  className = '',
}: {
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-navy-850/90 border border-gold-400/30 font-display font-semibold text-gold-300 ${
          size === 'lg' ? 'h-24 w-24 text-3xl' : 'h-8 w-8 text-sm'
        } ${className}`}
      >
        C
      </span>
    );
  }

  return (
    <img
      src="/cardinal-logo.webp"
      alt="Cardinal"
      loading={size === 'sm' ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={`object-cover select-none ${
        size === 'lg'
          ? 'h-24 w-24 rounded-2xl border border-gold-400/30 shadow-[0_12px_32px_-10px_rgba(51,120,246,0.55)]'
          : 'h-8 w-8 rounded-lg border border-gold-400/30'
      } ${className}`}
    />
  );
}

export function DiscordAvatar({
  src,
  name,
  size = 'sm',
}: {
  src?: string | null;
  name?: string | null;
  size?: 'sm' | 'md';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const label = (name || 'U').trim();
  const initial = label.charAt(0).toUpperCase() || 'U';
  const dims = size === 'md' ? 'h-10 w-10 text-sm' : 'h-6 w-6 text-xs';

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-cobalt-500/25 border border-cobalt-300/35 font-semibold text-silver-100 ${dims}`}
      >
        {initial}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={label}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-full object-cover border border-gold-400/35 ${dims}`}
    />
  );
}

export function TrophyCrest({ rank = 1, className = 'h-7 w-7' }: { rank?: number; className?: string }) {
  const stroke =
    rank === 1 ? '#F2C96B' : rank === 2 ? '#8EC5FF' : '#ADC0DE';
  const fill =
    rank === 1
      ? 'rgba(242, 201, 107, 0.16)'
      : rank === 2
        ? 'rgba(91, 158, 255, 0.16)'
        : 'rgba(173, 192, 222, 0.12)';

  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
      <path
        d="M16 3L27 9.5V22.5L16 29L5 22.5V9.5L16 3Z"
        fill={fill}
        stroke={stroke}
        strokeWidth="1.4"
      />
      <path
        d="M16 8.5L18.2 13.8L23.5 16L18.2 18.2L16 23.5L13.8 18.2L8.5 16L13.8 13.8L16 8.5Z"
        fill={stroke}
      />
    </svg>
  );
}
