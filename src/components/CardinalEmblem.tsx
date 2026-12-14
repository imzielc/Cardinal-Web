export function CardinalCompassArtwork({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 360"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id="compass-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.28" />
          <stop offset="48%" stopColor="#3B82F6" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#050914" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="silver-blade" x1="180" y1="32" x2="180" y2="328" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#C8D8EE" />
          <stop offset="100%" stopColor="#5A769F" />
        </linearGradient>
        <linearGradient id="cobalt-blade" x1="32" y1="180" x2="328" y2="180" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="50%" stopColor="#E2EEFF" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="ring-stroke" x1="40" y1="40" x2="320" y2="320" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E6EEF9" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#60A5FA" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#B2C3DC" stopOpacity="0.38" />
        </linearGradient>
      </defs>

      {/* Ambient radial light */}
      <circle cx="180" cy="180" r="168" fill="url(#compass-glow)" />

      {/* Outer calibrated degree ring */}
      <g className="animate-orbit-slow">
        <circle
          cx="180"
          cy="180"
          r="152"
          stroke="url(#ring-stroke)"
          strokeWidth="1"
          strokeDasharray="3 7"
        />
        <circle
          cx="180"
          cy="180"
          r="138"
          stroke="rgba(186, 206, 232, 0.14)"
          strokeWidth="1"
        />
        {/* Cardinal ticks */}
        <line x1="180" y1="22" x2="180" y2="38" stroke="#E2EEFF" strokeWidth="1.5" />
        <line x1="180" y1="322" x2="180" y2="338" stroke="#93C5FD" strokeWidth="1.5" />
        <line x1="22" y1="180" x2="38" y2="180" stroke="#93C5FD" strokeWidth="1.5" />
        <line x1="322" y1="180" x2="338" y2="180" stroke="#E2EEFF" strokeWidth="1.5" />
      </g>

      {/* Inner counter-rotating orbital ring */}
      <g className="animate-orbit-reverse">
        <circle
          cx="180"
          cy="180"
          r="106"
          stroke="rgba(96, 165, 250, 0.28)"
          strokeWidth="1"
          strokeDasharray="24 14 6 14"
        />
        <rect
          x="105"
          y="105"
          width="150"
          height="150"
          transform="rotate(45 180 180)"
          stroke="rgba(214, 229, 248, 0.16)"
          strokeWidth="1"
        />
      </g>

      {/* Diagonal secondary compass needles */}
      <path
        d="M180 180L116 116L164 156L180 180ZM180 180L244 116L204 164L180 180ZM180 180L244 244L196 204L180 180ZM180 180L116 244L156 196L180 180Z"
        fill="rgba(147, 197, 253, 0.24)"
        stroke="rgba(219, 234, 254, 0.35)"
        strokeWidth="0.75"
      />

      {/* Primary four-point Cardinal star */}
      {/* North & South brushed silver facets */}
      <polygon points="180,46 198,162 180,180" fill="url(#silver-blade)" />
      <polygon points="180,46 162,162 180,180" fill="rgba(148, 173, 209, 0.45)" />
      <polygon points="180,314 162,198 180,180" fill="url(#silver-blade)" />
      <polygon points="180,314 198,198 180,180" fill="rgba(78, 108, 152, 0.48)" />

      {/* East & West cobalt-silver facets */}
      <polygon points="314,180 198,162 180,180" fill="url(#cobalt-blade)" />
      <polygon points="314,180 198,198 180,180" fill="rgba(37, 99, 235, 0.55)" />
      <polygon points="46,180 162,198 180,180" fill="url(#cobalt-blade)" />
      <polygon points="46,180 162,162 180,180" fill="rgba(96, 165, 250, 0.4)" />

      {/* Crisp center core */}
      <circle cx="180" cy="180" r="22" fill="#070D1B" stroke="url(#ring-stroke)" strokeWidth="1.5" />
      <circle cx="180" cy="180" r="10" fill="url(#silver-blade)" />
      <circle cx="180" cy="180" r="4" fill="#2563EB" />
    </svg>
  );
}

export function TrophyCrest({ rank = 1, className = 'h-7 w-7' }: { rank?: number; className?: string }) {
  const stroke =
    rank === 1 ? '#F1F7FF' : rank === 2 ? '#93C5FD' : '#94A3B8';
  const fill =
    rank === 1
      ? 'rgba(226, 238, 255, 0.16)'
      : rank === 2
        ? 'rgba(59, 130, 246, 0.16)'
        : 'rgba(148, 163, 184, 0.12)';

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
