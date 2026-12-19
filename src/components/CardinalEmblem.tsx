import { useEffect, useId, useState } from 'react';

export function CardinalLogo({
  size = 'sm',
  className = '',
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `cardinal-crest-${uid}`;
  const edgeId = `cardinal-edge-${uid}`;
  const dims =
    size === 'lg' ? 'h-12 w-12' : size === 'md' ? 'h-10 w-10' : 'h-7 w-7';

  return (
    <svg
      viewBox="0 0 40 40"
      role="img"
      aria-label="Cardinal"
      className={`shrink-0 select-none ${dims} ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#93c5fd" />
          <stop offset="100%" stopColor="#e8c16f" />
        </linearGradient>
        <linearGradient id={edgeId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="rgba(147,197,253,0.45)" />
          <stop offset="55%" stopColor="rgba(44,54,76,0.9)" />
          <stop offset="100%" stopColor="rgba(232,193,111,0.45)" />
        </linearGradient>
      </defs>

      {/* Machined dark obsidian chamfered frame */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="9"
        fill="#0c1018"
        stroke={`url(#${edgeId})`}
        strokeWidth="1.25"
      />

      {/* Geometric angular cardinal crest silhouette */}
      <path
        d="M21.5 7.5L13.2 17.4L9.2 18.8L12.6 22.8L11.2 31.5L22.2 26.2L26.5 29.2L27.8 22.4L31.4 17.6L24.5 14.6L21.5 7.5Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.16"
        stroke={`url(#${gradId})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Inner faceted wing line */}
      <path
        d="M13.2 17.4L23.5 18.8L22.2 26.2"
        stroke={`url(#${gradId})`}
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Crisp eye diamond */}
      <path
        d="M24.2 16.9L26.1 17.8L24.4 19.1L23.2 18.1L24.2 16.9Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

/**
 * Selective minimal SVG crest for #1 champion, Hall of Fame winners,
 * and Grand Final spotlights.
 */
export function ChampionCrest({ className = 'h-4 w-4' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `champ-crest-${uid}`;

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fff4d6" />
          <stop offset="50%" stopColor="#f5dfb0" />
          <stop offset="100%" stopColor="#d9a441" />
        </linearGradient>
      </defs>
      <path
        d="M3.5 16.5L2.5 7.5L7.6 11.2L12 4.5L16.4 11.2L21.5 7.5L20.5 16.5H3.5Z"
        fill={`url(#${gradId})`}
        fillOpacity="0.22"
        stroke={`url(#${gradId})`}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M5 19.5H19"
        stroke={`url(#${gradId})`}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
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
