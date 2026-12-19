import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TableSkeleton, TierMark } from '../components/StateBlocks';
import type { TierGrade, TierSeasonData, TierSeasonSummary } from '../types/cardinal';

const TIER_FILTERS: Array<'ALL' | TierGrade> = ['ALL', 'S', 'A', 'B', 'C', 'D', 'U'];
const LIMIT_OPTIONS = [25, 50, 100, 250];

export function TiersView() {
  const { client, cache, openPlayerProfile } = useCardinal();

  const [tierSeasons, setTierSeasons] = useState<TierSeasonSummary[]>(
    cache.current.tierSeasons?.seasons ?? []
  );
  const [activeTierSeason, setActiveTierSeason] = useState<string>(
    cache.current.tierSeasons?.active_season ?? ''
  );
  const [selectedTierSeason, setSelectedTierSeason] = useState<string>(() => {
    const cached = cache.current.tierSeasons;
    if (!cached) return '';
    if (cached.active_season && cached.seasons.some((s) => s.season_id === cached.active_season)) {
      return cached.active_season;
    }
    return cached.seasons[0]?.season_id ?? '';
  });

  const [limit, setLimit] = useState<number>(100);
  const [tierFilter, setTierFilter] = useState<'ALL' | TierGrade>('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const archiveSeasonId =
    selectedTierSeason && activeTierSeason && selectedTierSeason !== activeTierSeason
      ? selectedTierSeason
      : '';
  const cacheKey = `${archiveSeasonId || 'active'}|${tierFilter}|${debouncedSearch}|${limit}`;

  const [seasonData, setSeasonData] = useState<TierSeasonData | null>(
    cache.current.tiers[cacheKey] ?? null
  );
  const [loading, setLoading] = useState(!cache.current.tiers[cacheKey]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 220);
    return () => window.clearTimeout(id);
  }, [search]);

  const loadTierSeasons = useCallback(
    async (force = false) => {
      if (!client.isConfigured) return;
      if (!force && cache.current.tierSeasons) {
        const data = cache.current.tierSeasons;
        setTierSeasons(data.seasons);
        setActiveTierSeason(data.active_season);
        setSelectedTierSeason((prev) => {
          if (prev && data.seasons.some((s) => s.season_id === prev)) return prev;
          if (data.active_season && data.seasons.some((s) => s.season_id === data.active_season)) {
            return data.active_season;
          }
          return data.seasons[0]?.season_id ?? '';
        });
        return;
      }
      try {
        const data = await client.getTierSeasons();
        cache.current.tierSeasons = data;
        setTierSeasons(data.seasons);
        setActiveTierSeason(data.active_season);
        setSelectedTierSeason((prev) => {
          if (prev && data.seasons.some((s) => s.season_id === prev)) return prev;
          if (data.active_season && data.seasons.some((s) => s.season_id === data.active_season)) {
            return data.active_season;
          }
          return data.seasons[0]?.season_id ?? '';
        });
      } catch {
        // Optional archive endpoint
      }
    },
    [client, cache]
  );

  useEffect(() => {
    void loadTierSeasons(false);
  }, [loadTierSeasons]);

  const loadTiers = useCallback(
    async (force = false) => {
      if (!client.isConfigured) return;
      if (!force && cache.current.tiers[cacheKey]) {
        setSeasonData(cache.current.tiers[cacheKey]);
        setError(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await client.getTiers({
          limit,
          tier: tierFilter,
          search: debouncedSearch,
          seasonId: archiveSeasonId || undefined,
          activeSeasonId: archiveSeasonId ? activeTierSeason : undefined,
        });
        cache.current.tiers[cacheKey] = data;
        setSeasonData(data);
      } catch (err) {
        if (isNotFoundError(err)) {
          setSeasonData({ players: [], raw: {} });
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load tier ladder.');
        }
      } finally {
        setLoading(false);
      }
    },
    [client, cache, cacheKey, limit, tierFilter, debouncedSearch, archiveSeasonId, activeTierSeason]
  );

  useEffect(() => {
    void loadTiers(false);
  }, [loadTiers]);

  const players = seasonData?.players ?? [];
  const showNextColumn = useMemo(
    () =>
      players.some(
        (p) =>
          p.tier !== 'U' &&
          p.tier !== 'S' &&
          Boolean(p.next_tier) &&
          p.next_tier_points !== null &&
          p.next_tier_points !== undefined
      ),
    [players]
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">
            {seasonData?.season_name ||
              (selectedTierSeason ? `Tier Season ${selectedTierSeason}` : 'Tiers')}
          </h1>
          <p className="text-xs text-[#8b93a1] mt-0.5 tabular-nums">
            {seasonData?.total_players !== undefined
              ? `${seasonData.total_players} ranked`
              : `${players.length} players`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {tierSeasons.length > 0 && (
            <select
              aria-label="Tier season"
              value={selectedTierSeason}
              onChange={(e) => setSelectedTierSeason(e.target.value)}
              className="h-9 rounded-md border border-[#232833] bg-[#111419] px-3 py-0 text-sm leading-normal text-[#e6e8ec] focus:border-[#3b82f6]"
            >
              {tierSeasons.map((s) => (
                <option key={s.season_id} value={s.season_id}>
                  {s.is_active || s.season_id === activeTierSeason
                    ? `Tier Season ${s.season_id} (Active)`
                    : `Tier Season ${s.season_id}`}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            aria-label="Refresh tiers"
            onClick={() => {
              void loadTierSeasons(true);
              void loadTiers(true);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#232833] bg-[#111419] text-[#8b93a1] hover:text-[#e6e8ec] hover:bg-[#161a21] cursor-pointer shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div
          role="group"
          aria-label="Filter by tier"
          className="inline-flex flex-wrap items-center rounded-md border border-[#232833] bg-[#111419] p-0.5 gap-0.5"
        >
          {TIER_FILTERS.map((grade) => {
            const active = tierFilter === grade;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => setTierFilter(grade)}
                className={`rounded-sm px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-[#3b82f6] text-white'
                    : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                }`}
              >
                {grade === 'ALL' ? 'All' : grade}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8b93a1]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player or a-XXX..."
              className="h-9 w-full rounded-md border border-[#232833] bg-[#111419] pl-8 pr-2.5 text-xs text-[#e6e8ec] placeholder:text-[#8b93a1] focus:border-[#3b82f6]"
            />
          </div>

          <select
            aria-label="Limit"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="h-9 rounded-md border border-[#232833] bg-[#111419] px-2.5 py-0 text-xs leading-normal font-mono text-[#e6e8ec] focus:border-[#3b82f6] shrink-0"
          >
            {LIMIT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                Top {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Leaderboard Table */}
      {error ? (
        <ErrorState message={error} onRetry={() => void loadTiers(true)} />
      ) : loading && !seasonData ? (
        <TableSkeleton rows={10} cols={7} />
      ) : players.length === 0 ? (
        <EmptyState title="No players found" />
      ) : (
        <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                  <th className="py-2.5 pl-4 pr-2 w-12">Rank</th>
                  <th className="py-2.5 px-2.5">Player</th>
                  <th className="py-2.5 px-2 w-14">Tier</th>
                  <th className="py-2.5 px-2.5 text-right">Rating</th>
                  {showNextColumn && (
                    <th className="py-2.5 px-2.5 text-right hidden md:table-cell">Next</th>
                  )}
                  <th className="py-2.5 px-2.5 hidden lg:table-cell">Role</th>
                  <th className="py-2.5 px-2.5 text-right hidden sm:table-cell">W-L</th>
                  <th className="py-2.5 px-2.5 text-right hidden sm:table-cell">Win%</th>
                  <th className="py-2.5 pl-2.5 pr-4 text-right hidden md:table-cell">K/D</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232833] text-xs sm:text-sm">
                {players.map((p, idx) => {
                  const rowRank = p.rank ?? idx + 1;
                  const showNextText =
                    p.tier !== 'U' &&
                    p.tier !== 'S' &&
                    Boolean(p.next_tier) &&
                    p.next_tier_points !== null &&
                    p.next_tier_points !== undefined;
                  const kdText =
                    p.kd !== undefined
                      ? p.kd.toFixed(2)
                      : p.kills !== undefined && p.deaths !== undefined
                        ? p.deaths > 0
                          ? (p.kills / p.deaths).toFixed(2)
                          : String(p.kills)
                        : '-';

                  return (
                    <tr
                      key={`${p.account_id}-${idx}`}
                      onClick={() => openPlayerProfile(p.account_id, { ...p, rank: rowRank })}
                      className="hover:bg-[#161a21] cursor-pointer"
                    >
                      <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-xs text-[#8b93a1]">
                        #{rowRank}
                      </td>
                      <td className="py-2.5 px-2.5 min-w-0">
                        <span className="font-medium text-[#e6e8ec] hover:text-[#3b82f6]">
                          {p.name}
                        </span>
                        {p.tag && (
                          <span className="ml-1.5 font-mono text-xs text-[#8b93a1]">
                            [{p.tag}]
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2">
                        <TierMark tier={p.tier} />
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold text-[#e6e8ec]">
                        {p.rating}
                      </td>
                      {showNextColumn && (
                        <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-[#8b93a1] whitespace-nowrap hidden md:table-cell">
                          {showNextText ? `${Math.round(p.next_tier_points!)} to ${p.next_tier}` : ''}
                        </td>
                      )}
                      <td className="py-2.5 px-2.5 text-xs text-[#8b93a1] hidden lg:table-cell">
                        {p.archetype ?? '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-[#8b93a1] whitespace-nowrap hidden sm:table-cell">
                        {p.wins !== undefined || p.losses !== undefined
                          ? `${p.wins ?? 0}-${p.losses ?? 0}`
                          : '-'}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-xs text-[#8b93a1] hidden sm:table-cell">
                        {p.win_rate !== undefined ? `${p.win_rate}%` : '-'}
                      </td>
                      <td className="py-2.5 pl-2.5 pr-4 text-right font-mono tabular-nums text-xs text-[#8b93a1] hidden md:table-cell">
                        {kdText}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
