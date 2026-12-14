import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useCardinal } from '../context/CardinalContext';

export type NavSection = 'tournaments' | 'tiers' | 'hall-of-fame' | 'my-team' | 'admin';

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'tiers', label: 'Tiers' },
  { id: 'hall-of-fame', label: 'Hall of Fame' },
  { id: 'my-team', label: 'My Team' },
  { id: 'admin', label: 'Admin' },
];

export function TopBar({
  active,
  onNavigate,
}: {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
}) {
  const { user, apiUrl, openAuthModal } = useCardinal();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const actionLabel = user
    ? user.display_name || user.username || user.role || 'Account'
    : apiUrl
      ? 'Sign In'
      : 'Connect API';

  return (
    <header className="sticky top-0 z-30 border-b border-silver-300/14 bg-[#050914]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('tournaments')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <defs>
              <linearGradient id="cardinal-silver" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="52%" stopColor="#C4D6EE" />
                <stop offset="100%" stopColor="#60A5FA" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="10.2" stroke="rgba(186,206,232,0.22)" strokeWidth="1" />
            <path
              d="M12 2.2L14.5 9.5L21.8 12L14.5 14.5L12 21.8L9.5 14.5L2.2 12L9.5 9.5L12 2.2Z"
              stroke="url(#cardinal-silver)"
              strokeWidth="1.4"
              fill="rgba(59, 130, 246, 0.18)"
            />
            <circle cx="12" cy="12" r="2.1" fill="#F1F7FF" />
          </svg>
          <span className="font-display text-lg font-semibold tracking-tight silver-sheen">
            Cardinal
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-silver-100'
                    : 'text-silver-400 hover:text-silver-200'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-cobalt-400 to-transparent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openAuthModal}
            className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 max-w-[170px] truncate cursor-pointer ${
              user
                ? 'border border-silver-300/22 bg-navy-850/90 text-silver-100 hover:border-cobalt-400/55 hover:bg-navy-800 transition-colors'
                : 'btn-cardinal-primary text-white'
            }`}
          >
            {actionLabel}
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-silver-300/15 text-silver-300 hover:text-white hover:bg-navy-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-silver-300/12 bg-navy-900 px-4 py-2"
        >
          <div className="flex flex-col divide-y divide-silver-300/10">
            {NAV_ITEMS.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`py-3 text-left text-sm font-medium transition-colors cursor-pointer ${
                    isActive ? 'text-cobalt-400' : 'text-silver-300 hover:text-silver-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
