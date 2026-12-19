import { useEffect, useState } from 'react';

export function CardinalLogo({
  size = 'sm',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const dims =
    size === 'lg' ? 'h-12 w-12 text-lg' : size === 'md' ? 'h-10 w-10 text-base' : 'h-7 w-7 text-xs';

  if (failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-[#151b26] border border-[#2c364c] font-display font-bold text-[#eef1f6] ${dims} ${className}`}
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
      className={`object-cover select-none rounded-lg border border-[#2c364c] shrink-0 ${dims} ${className}`}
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
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#151b26] border border-[#2c364c] font-semibold text-[#eef1f6] ${dims}`}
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
      className={`shrink-0 rounded-full object-cover border border-[#2c364c] ${dims}`}
    />
  );
}
