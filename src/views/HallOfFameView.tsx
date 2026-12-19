import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { formatSeasonFormat, isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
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
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">Hall of Fame</h1>
        <button
          type="button"
          aria-label="Refresh Hall of Fame"
          onClick={() => void loadHallOfFame(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#232833] bg-[#111419] px-3 text-xs font-medium text-[#8b93a1] hover:text-[#e6e8ec] hover:bg-[#161a21] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => void loadHallOfFame(true)} />
      ) : loading && entries.length === 0 ? (
        <TableSkeleton rows={4} cols={4} />
      ) : entries.length === 0 ? (
        <EmptyState title="No completed seasons yet" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden flex flex-col justify-between"
              >
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#8b93a1]">
                    <span className="font-medium text-[#e6e8ec]">{entry.season_name}</span>
                    <span className="font-mono tabular-nums">{entry.date || rawFormat || ''}</span>
                  </div>

                  {rawFormat && entry.date && (
                    <p className="text-xs text-[#8b93a1]">{rawFormat}</p>
                  )}

                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#8b93a1]">Champion</p>
                    <h2
                      className={`mt-0.5 text-lg font-semibold ${
                        isMissingChamp ? 'text-[#8b93a1]' : 'text-[#e6e8ec]'
                      }`}
                    >
                      {isMissingChamp ? 'No champion recorded' : entry.champion_team}
                    </h2>
                    {entry.champion_members.length > 0 && (
                      <p className="mt-0.5 text-xs text-[#8b93a1]">
                        {entry.champion_members.join(', ')}
                      </p>
                    )}
                  </div>

                  {top4.length > 0 ? (
                    <div className="divide-y divide-[#232833] border-t border-[#232833] text-xs">
                      {top4.map((p) => (
                        <div key={`${p.rank}-${p.team}`} className="py-1.5 flex items-center gap-3">
                          <span
                            className={`font-mono tabular-nums w-6 shrink-0 ${
                              p.rank === 1 ? 'text-[#3b82f6] font-semibold' : 'text-[#8b93a1]'
                            }`}
                          >
                            #{p.rank}
                          </span>
                          <span className="text-[#e6e8ec] truncate">{p.team}</span>
                        </div>
                      ))}
                    </div>
                  ) : (entry.runner_up || entry.third_place) ? (
                    <div className="border-t border-[#232833] pt-2.5 text-xs text-[#8b93a1] space-y-1">
                      {entry.runner_up && <p>#2 {entry.runner_up}</p>}
                      {entry.third_place && <p>#3 {entry.third_place}</p>}
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-[#232833] px-4 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-[#8b93a1]">
                    {entry.mvp ? `MVP: ${entry.mvp}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSeason(entry.season_id)}
                    className="font-medium text-[#3b82f6] hover:underline cursor-pointer"
                  >
                    View Season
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
