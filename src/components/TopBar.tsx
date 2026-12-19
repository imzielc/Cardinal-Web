import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useCardinal } from '../context/CardinalContext';
import { CardinalLogo, DiscordAvatar } from './CardinalEmblem';

export type NavSection = 'tournaments' | 'tiers' | 'hall-of-fame' | 'server' | 'my-team' | 'admin';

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

  const navItems: Array<{ id: NavSection; label: string }> = [
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'tiers', label: 'Tiers' },
    { id: 'hall-of-fame', label: 'Hall of Fame' },
    { id: 'server', label: 'Server' },
    ...(isLoggedIn ? [{ id: 'my-team' as const, label: 'My Team' }] : []),
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin' }] : []),
  ];

  const displayName =
    user?.display_name || user?.discord_name || user?.username || 'Account';
  const avatarUrl = user?.discord_avatar || user?.avatar;

  return (
    <header className="sticky top-0 z-30 border-b border-[#232833] bg-[#0b0d10]">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('tournaments')}
            className="inline-flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <CardinalLogo size="sm" />
            <span className="text-sm font-semibold tracking-tight text-[#e6e8ec]">
              Cardinal
            </span>
          </button>

          {serverStatus && (
            <button
              type="button"
              onClick={() => onNavigate('server')}
              title={
                serverStatus.online
                  ? `Online (${serverStatus.player_count} playing)`
                  : 'Server offline'
              }
              className="hidden sm:inline-flex items-center gap-1.5 border-l border-[#232833] pl-3 text-xs text-[#8b93a1] hover:text-[#e6e8ec] whitespace-nowrap cursor-pointer"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  serverStatus.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                }`}
              />
              <span>{serverStatus.online ? 'Online' : 'Offline'}</span>
            </button>
          )}
        </div>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-5 h-full">
          {navItems.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative h-full inline-flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#e6e8ec]' : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#3b82f6]"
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
            className={`inline-flex items-center gap-2 h-8 text-xs font-medium rounded-md whitespace-nowrap shrink-0 max-w-[160px] cursor-pointer transition-colors ${
              isLoggedIn && user
                ? 'pl-1.5 pr-2.5 border border-[#232833] bg-[#111419] text-[#e6e8ec] hover:bg-[#161a21]'
                : 'px-3 bg-[#3b82f6] text-white hover:bg-[#2563eb]'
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
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex h-8 w-8 items-center justify-center rounded-md border border-[#232833] bg-[#111419] text-[#8b93a1] hover:text-[#e6e8ec] hover:bg-[#161a21] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="md:hidden border-t border-[#232833] bg-[#111419] px-4 py-1"
        >
          <div className="flex flex-col divide-y divide-[#232833]">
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
                  className={`py-2.5 text-left text-sm font-medium cursor-pointer flex items-center justify-between ${
                    isActive ? 'text-[#3b82f6]' : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'server' && serverStatus && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#8b93a1]">
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          serverStatus.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                        }`}
                      />
                      {serverStatus.online ? 'Online' : 'Offline'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
