import { useState } from 'react';
import { AuthModal } from './components/AuthModal';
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
  const { apiUrl, openAuthModal } = useCardinal();

  const handleOpenSeason = (seasonId: string) => {
    setSelectedSeasonFromArchive(seasonId);
    setSection('tournaments');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050914] cardinal-backdrop text-[#E8F0FB]">
      <TopBar active={section} onNavigate={setSection} />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {section === 'tournaments' && (
          <TournamentsView
            initialSeasonId={selectedSeasonFromArchive}
            onNavigate={setSection}
          />
        )}
        {section === 'tiers' && <TiersView />}
        {section === 'hall-of-fame' && <HallOfFameView onOpenSeason={handleOpenSeason} />}
        {section === 'my-team' && <MyTeamView />}
        {section === 'admin' && <AdminView />}
      </main>

      <footer className="border-t border-silver-300/10 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-silver-500">
          <span>Cardinal · Competitive Ballistica Portal</span>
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
              {apiUrl ? 'Server Settings' : 'Connect API'}
            </button>
          </div>
        </div>
      </footer>

      <AuthModal />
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
