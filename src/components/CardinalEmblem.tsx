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
        className={`inline-flex items-center justify-center rounded-md bg-[#161a21] border border-[#232833] font-semibold text-[#e6e8ec] ${
          size === 'lg' ? 'h-12 w-12 text-lg' : 'h-7 w-7 text-xs'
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
      className={`object-cover select-none rounded-md border border-[#232833] ${
        size === 'lg' ? 'h-12 w-12' : 'h-7 w-7'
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
  const dims = size === 'md' ? 'h-9 w-9 text-sm' : 'h-6 w-6 text-xs';

  if (!src || failed) {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#161a21] border border-[#232833] font-medium text-[#e6e8ec] ${dims}`}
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
      className={`shrink-0 rounded-full object-cover border border-[#232833] ${dims}`}
    />
  );
}
