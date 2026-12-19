import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Award, RefreshCw } from 'lucide-react';
import { formatSeasonFormat, isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { ChampionCrest } from '../components/CardinalEmblem';
import { CardGridSkeleton, EmptyState, ErrorState } from '../components/StateBlocks';
import type { HallOfFameEntry } from '../types/cardinal';

export function HallOfFameView({
  onOpenSeason,
}: {
  onOpenSeason: (seasonId: string) => void;
}) {
  const { client, cache } = useCardinal();
  const [entries, setEntries] = useState<HallOfFameEntry[]>(cache.current.hallOfFame ?? []);
  const [loading, setLoading] = useState(!cache.current.hallOfFame);
  const [error, setError] = useState<string | null>(null);

  const loadHallOfFame = useCallback(
    async (force = false) => {
      if (!client.isConfigured) return;
      if (!force && cache.current.hallOfFame) {
        setEntries(cache.current.hallOfFame);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await client.getHallOfFame();
        cache.current.hallOfFame = data;
        setEntries(data);
      } catch (err) {
        if (isNotFoundError(err)) {
          setEntries([]);
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load Hall of Fame.');
        }
      } finally {
        setLoading(false);
      }
    },
    [client, cache]
  );

  useEffect(() => {
    void loadHallOfFame(false);
  }, [loadHallOfFame]);

  return (
    <section className="space-y-5">
      <div className="anim-rise surface-banner rounded-xl p-4 sm:p-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-cardinal leading-tight inline-block">
            Hall of Fame
          </h1>
          <p className="mt-1 text-xs text-[#8a94a6] tabular-nums">
            {entries.length} completed {entries.length === 1 ? 'season' : 'seasons'}
          </p>
        </div>

        <button
          type="button"
          aria-label="Refresh Hall of Fame"
          onClick={() => void loadHallOfFame(true)}
          className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#2c364c] bg-[#0f131b] text-[#8a94a6] hover:text-[#eef1f6] hover:bg-[#151b26] cursor-pointer shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void loadHallOfFame(true)} />
      ) : loading && entries.length === 0 ? (
        <CardGridSkeleton count={4} />
      ) : entries.length === 0 ? (
        <EmptyState title="No completed seasons yet" />
      ) : (
        <div className="anim-rise delay-1 grid grid-cols-1 md:grid-cols-2 gap-5">
          {entries.map((entry, idx) => {
            const rawFormat = formatSeasonFormat(
              entry.raw.type,
              entry.raw.mode,
              entry.raw.series
            );
            const isMissingChamp =
              !entry.champion_team ||
              entry.champion_team.toLowerCase() === 'no champion recorded';

            const rawPlacements = Array.isArray(entry.raw.placements)
              ? (entry.raw.placements as Array<Record<string, unknown>>)
              : [];
            const top4 = rawPlacements
              .map((p, pIdx) => ({
                rank: Number(p.rank ?? p.place ?? pIdx + 1),
                team: String(p.team ?? p.team_name ?? '').trim(),
              }))
              .filter((p) => p.rank >= 1 && p.rank <= 4 && p.team)
              .slice(0, 4);

            return (
              <article
                key={`${entry.season_id}-${idx}`}
                className={`sheen-card rounded-xl overflow-hidden flex flex-col justify-between ${
                  isMissingChamp ? 'surface-card' : 'surface-champion sheen-gold'
                }`}
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-display text-sm font-bold text-[#eef1f6]">
                        {entry.season_name}
                      </p>
                      <p className="text-xs text-[#8a94a6] truncate">
                        {[rawFormat, entry.date].filter(Boolean).join(' · ') || 'Tournament'}
                      </p>
                    </div>
                    {!isMissingChamp && (
                      <ChampionCrest className="h-5 w-5 shrink-0 mt-0.5" />
                    )}
                  </div>

                  <div>
                    <p className="text-xs text-[#8a94a6]">Champion</p>
                    <h2
                      className={`mt-1 font-display text-2xl font-bold tracking-tight leading-tight inline-block ${
                        isMissingChamp ? 'text-[#8a94a6] text-lg' : 'text-champion'
                      }`}
                    >
                      {isMissingChamp ? 'No champion recorded' : entry.champion_team}
                    </h2>
                    {entry.champion_members.length > 0 && (
                      <p className="mt-1.5 text-xs text-[#8a94a6]">
                        {entry.champion_members.join(' · ')}
                      </p>
                    )}
                  </div>

                  {top4.length > 0 ? (
                    <div className="divide-y divide-[#1f2636] border-t border-[#1f2636] pt-1 text-xs">
                      {top4.map((p) => (
                        <div key={`${p.rank}-${p.team}`} className="py-2 flex items-center gap-3">
                          <span
                            className={`font-mono tabular-nums font-semibold w-6 shrink-0 ${
                              p.rank === 1
                                ? 'text-[#e8c16f]'
                                : p.rank === 2
                                  ? 'text-[#cbd5e1]'
                                  : p.rank === 3
                                    ? 'text-[#b59272]'
                                    : 'text-[#8a94a6]'
                            }`}
                          >
                            #{p.rank}
                          </span>
                          <span className="font-medium text-[#eef1f6] truncate">{p.team}</span>
                        </div>
                      ))}
                    </div>
                  ) : entry.runner_up || entry.third_place ? (
                    <div className="divide-y divide-[#1f2636] border-t border-[#1f2636] pt-1 text-xs">
                      {entry.runner_up && (
                        <div className="py-2 flex items-center gap-3">
                          <span className="font-mono tabular-nums font-semibold w-6 text-[#cbd5e1]">
                            #2
                          </span>
                          <span className="text-[#eef1f6] truncate">{entry.runner_up}</span>
                        </div>
                      )}
                      {entry.third_place && (
                        <div className="py-2 flex items-center gap-3">
                          <span className="font-mono tabular-nums font-semibold w-6 text-[#b59272]">
                            #3
                          </span>
                          <span className="text-[#eef1f6] truncate">{entry.third_place}</span>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-[#1f2636] bg-[#080a0f]/45 px-5 py-3 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#8a94a6] truncate">
                    {entry.mvp ? (
                      <>
                        <Award className="h-3.5 w-3.5 text-[#e8c16f] shrink-0" />
                        <span className="truncate">MVP {entry.mvp}</span>
                      </>
                    ) : null}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSeason(entry.season_id)}
                    className="inline-flex items-center gap-1 font-semibold text-[#60a5fa] hover:text-[#93c5fd] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>View Season</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
