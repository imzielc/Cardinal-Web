import { useEffect, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { PlayerProfileModal } from './components/PlayerProfileModal';
import { type NavSection, TopBar } from './components/TopBar';
import { CardinalProvider, useCardinal } from './context/CardinalContext';
import { AdminView } from './views/AdminView';
import { HallOfFameView } from './views/HallOfFameView';
import { MyTeamView } from './views/MyTeamView';
import { TiersView } from './views/TiersView';
import { TournamentsView } from './views/TournamentsView';

function CardinalShell() {
  const [section, setSection] = useState<NavSection>('tournaments');
  const [selectedSeasonFromArchive, setSelectedSeasonFromArchive] = useState<string | undefined>(undefined);
  const { user, openAuthModal, healthError, checkConnection, checkingHealth } = useCardinal();

  const isAdmin = Boolean(user?.logged_in && user?.is_admin);

  useEffect(() => {
    if (section === 'admin' && !isAdmin) {
      setSection('tournaments');
    }
  }, [section, isAdmin]);

  const handleOpenSeason = (seasonId: string) => {
    setSelectedSeasonFromArchive(seasonId);
    setSection('tournaments');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#040711] cardinal-backdrop text-[#EAF1FF]">
      <TopBar active={section} onNavigate={setSection} />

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
          <TournamentsView initialSeasonId={selectedSeasonFromArchive} />
        )}
        {section === 'tiers' && <TiersView />}
        {section === 'hall-of-fame' && <HallOfFameView onOpenSeason={handleOpenSeason} />}
        {section === 'my-team' && <MyTeamView />}
        {isAdmin && section === 'admin' && <AdminView />}
      </main>

      <footer className="border-t border-silver-300/12 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-silver-500">
          <span>Cardinal</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setSection('tournaments')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Tournaments
            </button>
            <button
              type="button"
              onClick={() => setSection('tiers')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Tiers
            </button>
            <button
              type="button"
              onClick={() => setSection('hall-of-fame')}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              Hall of Fame
            </button>
            <button
              type="button"
              onClick={openAuthModal}
              className="hover:text-silver-200 transition-colors cursor-pointer"
            >
              {user?.logged_in ? 'Account' : 'Sign In'}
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
