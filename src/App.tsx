import { Suspense, lazy, useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { TableSkeleton } from './components/StateBlocks';
import { MobileTabBar, type NavSection, TopBar } from './components/TopBar';
import { CardinalProvider, useCardinal } from './context/CardinalContext';

const HomeView = lazy(() =>
  import('./views/HomeView').then((m) => ({ default: m.HomeView }))
);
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
  'home',
  'tournaments',
  'tiers',
  'hall-of-fame',
  'server',
  'my-team',
  'admin',
];

function readUrlState(): { tab: NavSection; season?: string } {
  if (typeof window === 'undefined') return { tab: 'home' };
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') as NavSection | null;
  const rawSeason = params.get('season');
  const season =
    rawSeason && rawSeason !== 'seasons' && rawSeason !== 'active' ? rawSeason : undefined;
  const tab =
    rawTab && VALID_SECTIONS.includes(rawTab)
      ? rawTab
      : season
        ? 'tournaments'
        : 'home';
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
      setSection('home');
    }
    if (section === 'my-team' && !authLoading && !isLoggedIn) {
      setSection('home');
    }
  }, [section, authLoading, isAdmin, isLoggedIn]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (section === 'home') {
      url.searchParams.delete('tab');
    } else {
      url.searchParams.set('tab', section);
    }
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
    <div className="cardinal-atmosphere min-h-screen flex flex-col text-[#eef1f6]">
      <TopBar active={section} onNavigate={navigateTo} />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-10 space-y-5">
        {healthError && (
          <div className="surface-card rounded-xl border-[#ef4444]/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#ef4444]">Unable to reach API</p>
              <p className="mt-0.5 text-xs text-[#8a94a6] break-words">{healthError}</p>
            </div>
            <button
              type="button"
              disabled={checkingHealth}
              onClick={() => void checkConnection().catch(() => undefined)}
              className="h-9 rounded-lg border border-[#2c364c] bg-[#151b26] px-3.5 text-xs font-medium text-[#eef1f6] hover:bg-[#1d2534] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {checkingHealth ? 'Checking...' : 'Retry'}
            </button>
          </div>
        )}

        <Suspense fallback={<TableSkeleton rows={6} cols={5} />}>
          {section === 'home' && (
            <HomeView
              onOpenTournaments={() => navigateTo('tournaments')}
              onOpenSeason={handleOpenSeason}
              onOpenTiers={() => navigateTo('tiers')}
              onOpenArchive={() => navigateTo('hall-of-fame')}
              onOpenServer={() => navigateTo('server')}
            />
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
          {isLoggedIn && section === 'my-team' && <MyTeamView />}
          {isAdmin && section === 'admin' && <AdminView />}
        </Suspense>
      </main>

      <footer className="hidden md:block border-t border-[#1f2636] py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#8a94a6]">
          <span className="font-display font-semibold text-[#eef1f6]">Cardinal</span>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => navigateTo('home')} className="hover:text-[#eef1f6] cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => navigateTo('tournaments')} className="hover:text-[#eef1f6] cursor-pointer">
              Tournaments
            </button>
            <button type="button" onClick={() => navigateTo('tiers')} className="hover:text-[#eef1f6] cursor-pointer">
              Tiers
            </button>
            <button type="button" onClick={() => navigateTo('hall-of-fame')} className="hover:text-[#eef1f6] cursor-pointer">
              Hall of Fame
            </button>
            <button type="button" onClick={() => navigateTo('server')} className="hover:text-[#eef1f6] cursor-pointer">
              Server
            </button>
            {isLoggedIn && (
              <button type="button" onClick={() => navigateTo('my-team')} className="hover:text-[#eef1f6] cursor-pointer">
                My Team
              </button>
            )}
            {isAdmin && (
              <button type="button" onClick={() => navigateTo('admin')} className="hover:text-[#eef1f6] cursor-pointer">
                Admin
              </button>
            )}
            <button type="button" onClick={openAuthModal} className="hover:text-[#eef1f6] cursor-pointer">
              {isLoggedIn ? 'Account' : 'Sign In'}
            </button>
          </div>
        </div>
      </footer>

      <MobileTabBar active={section} onNavigate={navigateTo} />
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
