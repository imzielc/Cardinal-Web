import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { type NavSection, TopBar } from './components/TopBar';
import { CardinalProvider, useCardinal } from './context/CardinalContext';
import { AdminView } from './views/AdminView';
import { HallOfFameView } from './views/HallOfFameView';
import { MyTeamView } from './views/MyTeamView';
import { ServerView } from './views/ServerView';
import { TiersView } from './views/TiersView';
import { TournamentsView } from './views/TournamentsView';

const VALID_SECTIONS: NavSection[] = [
  'tournaments',
  'tiers',
  'hall-of-fame',
  'server',
  'my-team',
  'admin',
];

function readUrlState(): { tab: NavSection; season?: string } {
  if (typeof window === 'undefined') return { tab: 'tournaments' };
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as NavSection | null;
  const tab = rawTab && VALID_SECTIONS.includes(rawTab) ? rawTab : 'tournaments';
  const rawSeason = params.get('season');
  const season =
    rawSeason && rawSeason !== 'seasons' && rawSeason !== 'active' ? rawSeason : undefined;
  return { tab, season };
}

function CardinalShell() {
  const initialUrl = readUrlState();
  const [section, setSection] = useState<NavSection>(initialUrl.tab);
  const [selectedSeasonFromArchive, setSelectedSeasonFromArchive] = useState<string | undefined>(
    initialUrl.season
  );
  const { user, authLoading, openAuthModal, healthError, checkConnection, checkingHealth } = useCardinal();

  const isLoggedIn = Boolean(user?.logged_in);
  const isAdmin = Boolean(isLoggedIn && user?.is_admin);

  const navigateTo = (nextSection: NavSection) => {
    setSection(nextSection);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  useEffect(() => {
    const onPopState = () => {
      const next = readUrlState();
      setSection(next.tab);
      setSelectedSeasonFromArchive(next.season);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (section === 'admin' && !authLoading && !isAdmin) {
      setSection('tournaments');
    }
  }, [section, authLoading, isAdmin]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('tab', section);
    if (section === 'tournaments' && selectedSeasonFromArchive) {
      url.searchParams.set('season', selectedSeasonFromArchive);
    } else if (section !== 'tournaments') {
      url.searchParams.delete('season');
    }
    window.history.replaceState(null, '', url.toString());
  }, [section, selectedSeasonFromArchive]);

  const handleOpenSeason = (seasonId: string) => {
    setSelectedSeasonFromArchive(seasonId);
    navigateTo('tournaments');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#040711] cardinal-backdrop text-[#EAF1FF]">
      <TopBar active={section} onNavigate={navigateTo} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
        {healthError && (
          <div className="cardinal-surface rounded-xl border border-red-400/25 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-200">Can&apos;t reach Cardinal server</p>
              <p className="mt-0.5 text-xs text-silver-300 break-words">{healthError}</p>
            </div>
            <button
              type="button"
              disabled={checkingHealth}
              onClick={() => void checkConnection().catch(() => undefined)}
              className="btn-cardinal-primary px-4 py-2 text-xs font-medium text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {checkingHealth ? 'Checking...' : 'Retry'}
            </button>
          </div>
        )}

        {section === 'tournaments' && (
          <TournamentsView
            initialSeasonId={selectedSeasonFromArchive}
            onSeasonChange={setSelectedSeasonFromArchive}
          />
        )}
        {section === 'tiers' && <TiersView />}
        {section === 'hall-of-fame' && <HallOfFameView onOpenSeason={handleOpenSeason} />}
        {section === 'server' && <ServerView />}
        {section === 'my-team' && <MyTeamView />}
        {isAdmin && section === 'admin' && <AdminView />}
      </main>

      <footer className="border-t border-silver-300/12 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-silver-500">
          <span>Cardinal</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigateTo('tournaments')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Tournaments
            </button>
            <button
              type="button"
              onClick={() => navigateTo('tiers')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Tiers
            </button>
            <button
              type="button"
              onClick={() => navigateTo('hall-of-fame')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Hall of Fame
            </button>
            <button
              type="button"
              onClick={() => navigateTo('server')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Server
            </button>
            {isLoggedIn && (
              <button
                type="button"
                onClick={() => navigateTo('my-team')}
                className="hover:text-silver-200 transition-colors cursor-pointer"
              >
                My Team
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigateTo('admin')}
                className="hover:text-silver-200 transition-colors cursor-pointer"
              >
                Admin
              </button>
            )}
            <button
              type="button"
              onClick={openAuthModal}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              {isLoggedIn ? 'Account' : 'Sign In'}
            </button>
          </div>
        </div>
      </footer>

      <AuthModal />
      <PlayerProfileModal />
    </div>
  );
}

export default function App() {
  return (
    <CardinalProvider>
      <CardinalShell />
    </CardinalProvider>
  );
}
