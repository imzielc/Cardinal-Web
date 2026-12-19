import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useCardinal } from '../context/CardinalContext';
import { CardinalLogo, DiscordAvatar } from './CardinalEmblem';

export type NavSection = 'tournaments' | 'tiers' | 'hall-of-fame' | 'server' | 'my-team' | 'admin';

const BASE_NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'tiers', label: 'Tiers' },
  { id: 'hall-of-fame', label: 'Hall of Fame' },
  { id: 'server', label: 'Server' },
  { id: 'my-team', label: 'My Team' },
];

export function TopBar({
  active,
  onNavigate,
}: {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
}) {
  const { user, serverStatus, openAuthModal } = useCardinal();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLoggedIn = Boolean(user?.logged_in);
  const isAdmin = Boolean(isLoggedIn && user?.is_admin);
  const navItems = isAdmin
    ? [...BASE_NAV_ITEMS, { id: 'admin' as const, label: 'Admin' }]
    : BASE_NAV_ITEMS;

  const displayName =
    user?.display_name || user?.discord_name || user?.username || 'Account';
  const avatarUrl = user?.discord_avatar || user?.avatar;

  return (
    <header className="sticky top-0 z-30 border-b border-silver-300/15 bg-[#040711]/72 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('tournaments')}
            className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CardinalLogo size="sm" />
            <span className="font-display text-lg font-semibold tracking-tight silver-sheen">
              Cardinal
            </span>
          </button>

          {serverStatus && (
            <button
              type="button"
              onClick={() => onNavigate('server')}
              title={
                serverStatus.online
                  ? [
                      `Online · ${serverStatus.player_count} playing`,
                      serverStatus.map ? `Map: ${serverStatus.map}` : '',
                      serverStatus.mode ? `Mode: ${serverStatus.mode}` : '',
                      serverStatus.active_match ? `Match: ${serverStatus.active_match}` : '',
                      `${serverStatus.ranked_players} ranked`,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : `Server offline · ${serverStatus.ranked_players} ranked players`
              }
              className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-silver-400 hover:text-silver-200 transition-colors border-l border-silver-300/15 pl-3 whitespace-nowrap cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  serverStatus.online
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                    : 'bg-red-400'
                }`}
              />
              <span>{serverStatus.online ? 'Server Online' : 'Offline'}</span>
              {serverStatus.online && serverStatus.player_count > 0 && (
                <span className="font-mono text-silver-300">
                  · {serverStatus.player_count} in game
                </span>
              )}
              {serverStatus.online && serverStatus.active_tournament && (
                <span className="text-gold-300 font-mono">
                  · S{serverStatus.active_tournament}
                </span>
              )}
              {serverStatus.online && serverStatus.map && (
                <span className="hidden lg:inline text-silver-500">
                  · {serverStatus.map}
                </span>
              )}
            </button>
          )}
        </div>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => {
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
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-gold-400/90 to-transparent"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={openAuthModal}
            className={`inline-flex items-center gap-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 max-w-[190px] cursor-pointer ${
              isLoggedIn && user
                ? 'pl-2 pr-3.5 py-1.5 border border-silver-300/20 bg-navy-900/65 backdrop-blur-md text-silver-100 hover:border-gold-400/45 transition-colors'
                : 'px-4 py-2 btn-cardinal-primary text-white'
            }`}
          >
            {isLoggedIn && user ? (
              <>
                <DiscordAvatar src={avatarUrl} name={displayName} size="sm" />
                <span className="truncate">{displayName}</span>
              </>
            ) : (
              'Sign In'
            )}
          </button>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-silver-300/15 text-silver-300 hover:text-white hover:bg-navy-800/70 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-silver-300/12 bg-navy-950/90 backdrop-blur-md px-4 py-2"
        >
          <div className="flex flex-col divide-y divide-silver-300/10">
            {navItems.map((item) => {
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
                    isActive ? 'text-gold-300' : 'text-silver-300 hover:text-silver-100'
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
