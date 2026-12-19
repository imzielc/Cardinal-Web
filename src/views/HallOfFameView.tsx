import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { TrophyCrest } from '../components/CardinalEmblem';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
import type { HallOfFameEntry } from '../types/cardinal';

export function HallOfFameView({
  onOpenSeason,
}: {
  onOpenSeason: (seasonId: string) => void;
}) {
  const { client } = useCardinal();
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
      if (isNotFoundError(err)) {
        setEntries([]);
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load Hall of Fame.');
      }
    } finally {
      setLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadHallOfFame();
  }, [loadHallOfFame]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
            Hall of Fame
          </h1>
          <p className="mt-1.5 text-sm text-silver-400">
            Past season winners and podium teams.
          </p>
        </div>
        <button
          type="button"
          onClick={loadHallOfFame}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 text-xs font-medium text-silver-200 border border-silver-300/20 hover:border-gold-400/50 bg-navy-950/75 backdrop-blur-md rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={loadHallOfFame} />
      ) : loading && entries.length === 0 ? (
        <TableSkeleton rows={5} cols={4} />
      ) : entries.length === 0 ? (
        <EmptyState
          title="No champions yet"
          description="Past winners will show up here once a season finishes."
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
                    <span className="font-semibold text-gold-300">{entry.season_name}</span>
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
                  <h2
                    className={`font-display text-2xl sm:text-3xl font-semibold ${
                      entry.champion_team === 'No Champion Recorded'
                        ? 'text-silver-400'
                        : 'silver-sheen'
                    }`}
                  >
                    {entry.champion_team}
                  </h2>

                  {entry.champion_members.length > 0 && (
                    <p className="mt-2 text-sm text-silver-300 leading-relaxed">
                      {entry.champion_members.join(' · ')}
                    </p>
                  )}
                </div>

                {(() => {
                  const rawPlacements = Array.isArray(entry.raw.placements)
                    ? (entry.raw.placements as Array<Record<string, unknown>>)
                    : [];
                  const top4 = rawPlacements
                    .filter((p) => {
                      const r = Number(p.rank ?? p.place ?? 0);
                      return r >= 1 && r <= 4;
                    })
                    .slice(0, 4);
                  if (top4.length === 0) return null;
                  return (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {top4.map((p, pIdx) => {
                        const rank = Number(p.rank ?? p.place ?? pIdx + 1);
                        const team = String(p.team ?? p.team_name ?? '');
                        if (!team) return null;
                        return (
                          <span
                            key={`${rank}-${team}`}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs ${
                              rank === 1
                                ? 'border-gold-400/35 bg-gold-400/10 text-gold-300'
                                : 'border-silver-300/14 bg-navy-950/60 text-silver-300'
                            }`}
                          >
                            <span className="font-mono font-semibold">#{rank}</span>
                            <span className="truncate max-w-[140px]">{team}</span>
                          </span>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              <div className="border-t border-silver-300/12 pt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-silver-400">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  {entry.runner_up && <span>#2 {entry.runner_up}</span>}
                  {entry.runner_up && entry.third_place && <span aria-hidden="true">·</span>}
                  {entry.third_place && <span>#3 {entry.third_place}</span>}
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
                  className="inline-flex items-center gap-1 font-medium text-cobalt-300 hover:text-gold-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Season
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
