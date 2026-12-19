import { Award, BarChart3, Home, Server, Shield, Trophy, Users } from 'lucide-react';
import { useCardinal } from '../context/CardinalContext';
import { CardinalLogo, DiscordAvatar } from './CardinalEmblem';

export type NavSection = 'home' | 'tournaments' | 'tiers' | 'hall-of-fame' | 'server' | 'my-team' | 'admin';

export function TopBar({
  active,
  onNavigate,
}: {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
}) {
  const { user, serverStatus, openAuthModal } = useCardinal();

  const isLoggedIn = Boolean(user?.logged_in);
  const isAdmin = Boolean(isLoggedIn && user?.is_admin);

  const navItems: Array<{ id: NavSection; label: string }> = [
    { id: 'home', label: 'Home' },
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
    <header className="sticky top-0 z-30 border-b border-[#1f2636] bg-[#080a0f]/95">
      <div className="mx-auto flex h-13 md:h-14 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <CardinalLogo size="sm" />
          <span className="font-display text-[15px] font-bold tracking-tight text-[#eef1f6]">
            Cardinal
          </span>
        </button>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-6 h-full">
          {navItems.map((item) => {
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative h-full inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#eef1f6]' : 'text-[#8a94a6] hover:text-[#eef1f6]'
                }`}
              >
                {item.id === 'server' && serverStatus && (
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      serverStatus.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                    }`}
                  />
                )}
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-[#60a5fa] via-[#dbeafe] to-[#e8c16f]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button
              type="button"
              aria-label="Admin"
              onClick={() => onNavigate('admin')}
              className={`md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border cursor-pointer ${
                active === 'admin'
                  ? 'border-[#3b82f6]/60 bg-[#3b82f6]/15 text-[#60a5fa]'
                  : 'border-[#1f2636] bg-[#0f131b] text-[#8a94a6] hover:text-[#eef1f6]'
              }`}
            >
              <Shield className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={openAuthModal}
            className={`inline-flex items-center gap-2 h-9 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 max-w-[164px] cursor-pointer transition-colors ${
              isLoggedIn && user
                ? 'pl-1.5 pr-3 border border-[#1f2636] bg-[#0f131b] text-[#eef1f6] hover:bg-[#151b26] hover:border-[#2c364c]'
                : 'px-4 bg-[#3b82f6] text-white hover:bg-[#2563eb]'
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
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar({
  active,
  onNavigate,
}: {
  active: NavSection;
  onNavigate: (section: NavSection) => void;
}) {
  const { user, serverStatus } = useCardinal();
  const isLoggedIn = Boolean(user?.logged_in);

  const items: Array<{ id: NavSection; label: string; icon: typeof Trophy }> = isLoggedIn
    ? [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'tournaments', label: 'Events', icon: Trophy },
        { id: 'tiers', label: 'Tiers', icon: BarChart3 },
        { id: 'server', label: 'Server', icon: Server },
        { id: 'my-team', label: 'Team', icon: Users },
      ]
    : [
        { id: 'home', label: 'Home', icon: Home },
        { id: 'tournaments', label: 'Events', icon: Trophy },
        { id: 'tiers', label: 'Tiers', icon: BarChart3 },
        { id: 'hall-of-fame', label: 'Archive', icon: Award },
        { id: 'server', label: 'Server', icon: Server },
      ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[#1f2636] bg-[#080a0f]/95 pb-safe"
    >
      <div className="grid grid-cols-5 h-14 items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition-colors ${
                isActive ? 'text-[#60a5fa]' : 'text-[#8a94a6] active:text-[#eef1f6]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-[2px] rounded-b bg-gradient-to-r from-[#60a5fa] via-[#dbeafe] to-[#e8c16f]"
                />
              )}
              <span className="relative">
                <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.75} />
                {item.id === 'server' && serverStatus && (
                  <span
                    aria-hidden="true"
                    className={`absolute -top-0.5 -right-1 h-1.5 w-1.5 rounded-full ${
                      serverStatus.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                    }`}
                  />
                )}
              </span>
              <span className="leading-tight whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
