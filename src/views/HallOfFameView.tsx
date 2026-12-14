import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { useCardinal } from '../context/CardinalContext';
import { TrophyCrest } from '../components/CardinalEmblem';
import { DisconnectedState, EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
import type { HallOfFameEntry } from '../types/cardinal';

export function HallOfFameView({
  onOpenSeason,
}: {
  onOpenSeason: (seasonId: string) => void;
}) {
  const { client, apiUrl, openAuthModal } = useCardinal();
  const [entries, setEntries] = useState<HallOfFameEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHallOfFame = useCallback(async () => {
    if (!client.isConfigured) return;
    setLoading(true);
    setError(null);
    try {
      setEntries(await client.getHallOfFame());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Hall of Fame.');
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    if (apiUrl) {
      void loadHallOfFame();
    } else {
      setEntries([]);
    }
  }, [apiUrl, loadHallOfFame]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cobalt-400">Cardinal Championship Archive</p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
            Hall of Fame
          </h1>
          <p className="mt-2 text-sm text-silver-400 max-w-xl leading-relaxed">
            Official championship rosters, podium finishers, and MVP honors across completed Cardinal tournament seasons.
          </p>
        </div>
        {apiUrl && (
          <button
            type="button"
            onClick={loadHallOfFame}
            className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 text-xs font-medium text-silver-200 border border-silver-300/20 hover:border-cobalt-400/50 bg-navy-950/90 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        )}
      </div>

      {!apiUrl ? (
        <DisconnectedState
          title="Connect to view Cardinal champions"
          description="Connect your Cardinal API server to load the official season archive from /v1/hall-of-fame."
          onConnect={openAuthModal}
        />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHallOfFame} onOpenSettings={openAuthModal} />
      ) : loading && entries.length === 0 ? (
        <TableSkeleton rows={5} cols={4} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No archived champions yet"
          description="Completed tournament seasons and their winning rosters will appear here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {entries.map((entry, idx) => (
            <article
              key={`${entry.season_id}-${idx}`}
              className={`rounded-2xl p-6 flex flex-col justify-between gap-5 cardinal-interactive ${
                idx === 0 ? 'cardinal-stage specular-edge' : 'cardinal-surface'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-silver-400">
                    <span className="font-semibold text-cobalt-400">{entry.season_name}</span>
                    {entry.date && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{entry.date}</span>
                      </>
                    )}
                  </div>
                  <TrophyCrest rank={1} className="h-7 w-7 shrink-0" />
                </div>

                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold silver-sheen">
                    {entry.champion_team}
                  </h2>

                  {entry.champion_members.length > 0 && (
                    <p className="mt-2 text-sm text-silver-300 leading-relaxed">
                      {entry.champion_members.join(' · ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-silver-300/12 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-silver-400">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  {entry.runner_up && <span>2nd: {entry.runner_up}</span>}
                  {entry.runner_up && entry.third_place && <span aria-hidden="true">·</span>}
                  {entry.third_place && <span>3rd: {entry.third_place}</span>}
                  {entry.mvp && (
                    <>
                      {(entry.runner_up || entry.third_place) && <span aria-hidden="true">·</span>}
                      <span className="text-silver-100 font-medium">MVP: {entry.mvp}</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSeason(entry.season_id)}
                  className="inline-flex items-center gap-1 font-medium text-cobalt-400 hover:text-silver-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Inspect Season
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </motion.section>
  );
}
