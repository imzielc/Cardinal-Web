import { Suspense, lazy, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { TableSkeleton } from './components/StateBlocks';
import { type NavSection, TopBar } from './components/TopBar';
import { CardinalProvider, useCardinal } from './context/CardinalContext';

const TournamentsView = lazy(() =>
  import('./views/TournamentsView').then((m) => ({ default: m.TournamentsView }))
);
const TiersView = lazy(() =>
  import('./views/TiersView').then((m) => ({ default: m.TiersView }))
);
const HallOfFameView = lazy(() =>
  import('./views/HallOfFameView').then((m) => ({ default: m.HallOfFameView }))
);
const ServerView = lazy(() =>
  import('./views/ServerView').then((m) => ({ default: m.ServerView }))
);
const MyTeamView = lazy(() =>
  import('./views/MyTeamView').then((m) => ({ default: m.MyTeamView }))
);
const AdminView = lazy(() =>
  import('./views/AdminView').then((m) => ({ default: m.AdminView }))
);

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
  const { user, authLoading, openAuthModal, healthError, checkConnection, checkingHealth } =
    useCardinal();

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
    if (section === 'my-team' && !authLoading && !isLoggedIn) {
      setSection('tournaments');
    }
  }, [section, authLoading, isAdmin, isLoggedIn]);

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
    <div className="min-h-screen flex flex-col bg-[#0b0d10] text-[#e6e8ec]">
      <TopBar active={section} onNavigate={navigateTo} />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-6 space-y-5">
        {healthError && (
          <div className="rounded-lg border border-[#ef4444]/35 bg-[#111419] px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#ef4444]">Unable to reach API</p>
              <p className="mt-0.5 text-xs text-[#8b93a1] break-words">{healthError}</p>
            </div>
            <button
              type="button"
              disabled={checkingHealth}
              onClick={() => void checkConnection().catch(() => undefined)}
              className="h-8 rounded-md border border-[#232833] bg-[#161a21] px-3 text-xs font-medium text-[#e6e8ec] hover:bg-[#1e232d] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {checkingHealth ? 'Checking...' : 'Retry'}
            </button>
          </div>
        )}

        <Suspense fallback={<TableSkeleton rows={6} cols={5} />}>
          {section === 'tournaments' && (
            <TournamentsView
              initialSeasonId={selectedSeasonFromArchive}
              onSeasonChange={setSelectedSeasonFromArchive}
            />
          )}
          {section === 'tiers' && <TiersView />}
          {section === 'hall-of-fame' && <HallOfFameView onOpenSeason={handleOpenSeason} />}
          {section === 'server' && <ServerView />}
          {isLoggedIn && section === 'my-team' && <MyTeamView />}
          {isAdmin && section === 'admin' && <AdminView />}
        </Suspense>
      </main>

      <footer className="border-t border-[#232833] py-4">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8b93a1]">
          <span className="font-medium text-[#e6e8ec]">Cardinal</span>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigateTo('tournaments')} className="hover:text-[#e6e8ec] cursor-pointer">
              Tournaments
            </button>
            <button type="button" onClick={() => navigateTo('tiers')} className="hover:text-[#e6e8ec] cursor-pointer">
              Tiers
            </button>
            <button type="button" onClick={() => navigateTo('hall-of-fame')} className="hover:text-[#e6e8ec] cursor-pointer">
              Hall of Fame
            </button>
            <button type="button" onClick={() => navigateTo('server')} className="hover:text-[#e6e8ec] cursor-pointer">
              Server
            </button>
            {isLoggedIn && (
              <button type="button" onClick={() => navigateTo('my-team')} className="hover:text-[#e6e8ec] cursor-pointer">
                My Team
              </button>
            )}
            {isAdmin && (
              <button type="button" onClick={() => navigateTo('admin')} className="hover:text-[#e6e8ec] cursor-pointer">
                Admin
              </button>
            )}
            <button type="button" onClick={openAuthModal} className="hover:text-[#e6e8ec] cursor-pointer">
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
