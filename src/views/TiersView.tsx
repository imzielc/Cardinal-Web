import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, RefreshCw, Search } from 'lucide-react';
import { isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { ChampionCrest } from '../components/CardinalEmblem';
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  TableSkeleton,
  TierMark,
  getTierMeta,
} from '../components/StateBlocks';
import type { TierGrade, TierSeasonData, TierSeasonSummary } from '../types/cardinal';

const TIER_FILTERS: Array<'ALL' | TierGrade> = ['ALL', 'S', 'A', 'B', 'C', 'D', 'U'];
const TIER_ORDER: TierGrade[] = ['S', 'A', 'B', 'C', 'D', 'U'];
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
  const showTop3 = tierFilter === 'ALL' && !debouncedSearch && players.length >= 3;
  const topThree = useMemo(() => (showTop3 ? players.slice(0, 3) : []), [showTop3, players]);
  const listPlayers = useMemo(() => (showTop3 ? players.slice(3) : players), [showTop3, players]);

  const showNextColumn = useMemo(
    () =>
      listPlayers.some(
        (p) =>
          p.tier !== 'U' &&
          p.tier !== 'S' &&
          Boolean(p.next_tier) &&
          p.next_tier_points !== null &&
          p.next_tier_points !== undefined
      ),
    [listPlayers]
  );

  const tierDistribution = useMemo(() => {
    if (players.length === 0) return [];
    const counts: Record<TierGrade, number> = { S: 0, A: 0, B: 0, C: 0, D: 0, U: 0 };
    players.forEach((p) => {
      counts[p.tier] += 1;
    });
    return TIER_ORDER.filter((g) => counts[g] > 0).map((grade) => ({
      grade,
      count: counts[grade],
      pct: (counts[grade] / players.length) * 100,
    }));
  }, [players]);

  return (
    <section className="space-y-5">
      {/* Banner Card */}
      <div className="anim-rise surface-banner rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-cardinal leading-tight inline-block">
              {seasonData?.season_name ||
                (selectedTierSeason ? `Tier Season ${selectedTierSeason}` : 'Tiers')}
            </h1>
            <p className="text-xs text-[#8a94a6] mt-1 tabular-nums">
              {seasonData?.total_players !== undefined
                ? `${seasonData.total_players} ranked players`
                : `${players.length} players`}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {tierSeasons.length > 0 && (
              <select
                aria-label="Tier season"
                value={selectedTierSeason}
                onChange={(e) => setSelectedTierSeason(e.target.value)}
                className="h-10 sm:h-9 flex-1 sm:flex-initial rounded-lg border border-[#2c364c] bg-[#0f131b] px-3 py-0 text-sm leading-none text-[#eef1f6] focus:border-[#3b82f6]"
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
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#2c364c] bg-[#0f131b] text-[#8a94a6] hover:text-[#eef1f6] hover:bg-[#151b26] cursor-pointer shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Visual tier distribution bar */}
        {tierFilter === 'ALL' && !debouncedSearch && tierDistribution.length > 0 && (
          <div className="border-t border-[#1f2636] pt-3.5 space-y-2">
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#151b26] gap-px">
              {tierDistribution.map((seg) => (
                <div
                  key={seg.grade}
                  className={getTierMeta(seg.grade).bar}
                  style={{ width: `${seg.pct}%` }}
                  title={`${seg.grade}: ${seg.count}`}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono tabular-nums text-[#8a94a6]">
              {tierDistribution.map((seg) => (
                <span key={seg.grade} className="inline-flex items-center gap-1.5">
                  <span className={getTierMeta(seg.grade).text}>{seg.grade}</span>
                  <span>{seg.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="anim-rise delay-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div
          role="group"
          aria-label="Filter by tier"
          className="inline-flex items-center rounded-lg border border-[#1f2636] bg-[#0f131b] p-1 gap-0.5 overflow-x-auto max-w-full"
        >
          {TIER_FILTERS.map((grade) => {
            const active = tierFilter === grade;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => setTierFilter(grade)}
                className={`min-w-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#3b82f6] text-white'
                    : 'text-[#8a94a6] hover:text-[#eef1f6] hover:bg-[#151b26]'
                }`}
              >
                {grade === 'ALL' ? 'All' : grade}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8a94a6]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player or a-XXX..."
              className="h-10 sm:h-9 w-full rounded-lg border border-[#1f2636] bg-[#0f131b] pl-9 pr-3 text-xs text-[#eef1f6] placeholder:text-[#8a94a6] focus:border-[#3b82f6]"
            />
          </div>

          <select
            aria-label="Limit"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="h-10 sm:h-9 rounded-lg border border-[#1f2636] bg-[#0f131b] px-2.5 py-0 text-xs leading-none font-mono text-[#eef1f6] focus:border-[#3b82f6] shrink-0"
          >
            {LIMIT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                Top {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Leaderboard */}
      {error ? (
        <ErrorState message={error} onRetry={() => void loadTiers(true)} />
      ) : loading && !seasonData ? (
        <>
          <div className="sm:hidden">
            <CardGridSkeleton count={4} />
          </div>
          <div className="hidden sm:block">
            <TableSkeleton rows={10} cols={7} />
          </div>
        </>
      ) : players.length === 0 ? (
        <EmptyState title="No players found" />
      ) : (
        <>
          {/* Sculpted Top 3 Podium Cards */}
          {showTop3 && (
            <div className="anim-rise delay-2 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch md:items-end">
              {topThree.map((p, idx) => {
                const rank = p.rank ?? idx + 1;
                const isFirst = rank === 1;
                const isSecond = rank === 2;
                const kdText =
                  p.kd !== undefined
                    ? p.kd.toFixed(2)
                    : p.kills !== undefined && p.deaths !== undefined
                      ? p.deaths > 0
                        ? (p.kills / p.deaths).toFixed(2)
                        : String(p.kills)
                      : '-';
                const showNextText =
                  p.tier !== 'U' &&
                  p.tier !== 'S' &&
                  Boolean(p.next_tier) &&
                  p.next_tier_points !== null &&
                  p.next_tier_points !== undefined;

                const surfaceClass = isFirst
                  ? 'sheen-card sheen-gold sheen-intro surface-champion hover:border-[#d9a441]/60 md:order-2 md:py-6'
                  : isSecond
                    ? 'sheen-card sheen-silver surface-silver hover:border-[#cbd5e1]/45 md:order-1'
                    : 'sheen-card sheen-bronze surface-bronze hover:border-[#c89266]/45 md:order-3';

                const rankAccent = isFirst
                  ? 'text-[#e8c16f]'
                  : isSecond
                    ? 'text-[#d2dbe8]'
                    : 'text-[#c89870]';

                return (
                  <button
                    key={`${p.account_id}-podium-${rank}`}
                    type="button"
                    onClick={() => openPlayerProfile(p.account_id, { ...p, rank })}
                    className={`w-full rounded-xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer ${surfaceClass}`}
                  >
                    <div className="space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 font-display text-base font-bold tabular-nums ${rankAccent}`}
                        >
                          {isFirst ? (
                            <ChampionCrest className="h-4 w-4 shrink-0" />
                          ) : (
                            <Award className="h-4 w-4 shrink-0" />
                          )}
                          #{rank}
                        </span>
                        <TierMark tier={p.tier} size={isFirst ? 'lg' : 'sm'} />
                      </div>

                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <h2
                            className={`font-display font-bold truncate leading-tight ${
                              isFirst ? 'text-xl text-cardinal' : 'text-lg text-[#eef1f6]'
                            }`}
                          >
                            {p.name}
                          </h2>
                          <p className="mt-1 text-xs text-[#8a94a6] truncate">
                            {[p.tag ? `[${p.tag}]` : null, p.archetype || null]
                              .filter(Boolean)
                              .join(' · ') || p.account_id}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`font-display tabular-nums font-bold leading-none ${
                              isFirst ? 'text-3xl text-champion' : 'text-2xl text-[#eef1f6]'
                            }`}
                          >
                            {p.rating}
                          </div>
                          {p.streak !== undefined && p.streak >= 3 && (
                            <div className="mt-1 font-mono tabular-nums text-[11px] text-[#22c55e]">
                              {p.streak}W streak
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-[#1f2636] pt-3">
                      <dl className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <dt className="text-[#8a94a6]">Record</dt>
                          <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#eef1f6]">
                            {p.wins !== undefined || p.losses !== undefined
                              ? `${p.wins ?? 0}-${p.losses ?? 0}`
                              : p.games}
                          </dd>
                        </div>
                        <div className="text-center">
                          <dt className="text-[#8a94a6]">Win%</dt>
                          <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#eef1f6]">
                            {p.win_rate !== undefined ? `${p.win_rate}%` : '-'}
                          </dd>
                        </div>
                        <div className="text-right">
                          <dt className="text-[#8a94a6]">K/D</dt>
                          <dd className="mt-0.5 font-mono tabular-nums font-semibold text-[#60a5fa]">
                            {kdText}
                          </dd>
                        </div>
                      </dl>

                      {showNextText && (
                        <p className="text-[11px] font-mono tabular-nums text-[#8a94a6] pt-1 border-t border-[#1f2636]/70">
                          {Math.round(p.next_tier_points!)} pts to {p.next_tier}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Mobile Rank Cards */}
          {listPlayers.length > 0 && (
            <div className="anim-rise delay-3 sm:hidden space-y-2.5">
              {listPlayers.map((p, idx) => {
                const rowRank = p.rank ?? (showTop3 ? idx + 4 : idx + 1);
                const isSTier = p.tier === 'S';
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
                  <button
                    key={`${p.account_id}-${idx}`}
                    type="button"
                    onClick={() => openPlayerProfile(p.account_id, { ...p, rank: rowRank })}
                    className={`w-full rounded-xl p-3.5 text-left space-y-2.5 cursor-pointer ${
                      isSTier ? 'surface-champion' : 'surface-card surface-card-hover'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`font-mono tabular-nums text-xs font-semibold w-7 shrink-0 ${
                            rowRank <= 3 ? 'text-[#e8c16f]' : 'text-[#8a94a6]'
                          }`}
                        >
                          #{rowRank}
                        </span>
                        <TierMark tier={p.tier} />
                        <div className="min-w-0">
                          <p className="font-display text-sm font-bold text-[#eef1f6] truncate">
                            {p.name}
                          </p>
                          {p.tag && (
                            <p className="font-mono text-[11px] text-[#8a94a6]">[{p.tag}]</p>
                          )}
                        </div>
                      </div>

                      <span
                        className={`font-display tabular-nums text-lg font-bold shrink-0 ${
                          isSTier ? 'text-[#e8c16f]' : 'text-[#eef1f6]'
                        }`}
                      >
                        {p.rating}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#8a94a6] border-t border-[#1f2636] pt-2">
                      <span>
                        {p.wins !== undefined || p.losses !== undefined
                          ? `${p.wins ?? 0}W-${p.losses ?? 0}L`
                          : `${p.games}G`}
                        {p.win_rate !== undefined ? ` · ${p.win_rate}%` : ''}
                      </span>
                      <span>K/D {kdText}</span>
                      {showNextText && (
                        <span className="text-[#60a5fa]">
                          {Math.round(p.next_tier_points!)} to {p.next_tier}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Desktop Table */}
          {listPlayers.length > 0 && (
            <div className="anim-rise delay-3 hidden sm:block surface-card rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1f2636] text-xs font-medium text-[#8a94a6]">
                      <th className="py-3 pl-5 pr-2 w-14">Rank</th>
                      <th className="py-3 px-3">Player</th>
                      <th className="py-3 px-2 w-14">Tier</th>
                      <th className="py-3 px-3 text-right">Rating</th>
                      {showNextColumn && (
                        <th className="py-3 px-3 text-right hidden md:table-cell">Next</th>
                      )}
                      <th className="py-3 px-3 hidden lg:table-cell">Role</th>
                      <th className="py-3 px-3 text-right">W-L</th>
                      <th className="py-3 px-3 text-right">Win%</th>
                      <th className="py-3 pl-3 pr-5 text-right hidden md:table-cell">K/D</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2636] text-sm">
                    {listPlayers.map((p, idx) => {
                      const rowRank = p.rank ?? (showTop3 ? idx + 4 : idx + 1);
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
                          className="hover:bg-[#151b26] cursor-pointer transition-colors"
                        >
                          <td
                            className={`py-3 pl-5 pr-2 font-mono tabular-nums text-xs font-semibold ${
                              rowRank <= 3 ? 'text-[#e8c16f]' : 'text-[#8a94a6]'
                            }`}
                          >
                            #{rowRank}
                          </td>
                          <td className="py-3 px-3 min-w-0">
                            <span className="font-display font-semibold text-[#eef1f6]">
                              {p.name}
                            </span>
                            {p.tag && (
                              <span className="ml-1.5 font-mono text-xs text-[#8a94a6]">
                                [{p.tag}]
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-2">
                            <TierMark tier={p.tier} />
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums font-semibold ${
                              p.tier === 'S' ? 'text-[#e8c16f]' : 'text-[#eef1f6]'
                            }`}
                          >
                            {p.rating}
                          </td>
                          {showNextColumn && (
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[#8a94a6] whitespace-nowrap hidden md:table-cell">
                              {showNextText
                                ? `${Math.round(p.next_tier_points!)} pts to ${p.next_tier}`
                                : ''}
                            </td>
                          )}
                          <td className="py-3 px-3 text-xs text-[#8a94a6] hidden lg:table-cell">
                            {p.archetype ?? '-'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[#8a94a6] whitespace-nowrap">
                            {p.wins !== undefined || p.losses !== undefined
                              ? `${p.wins ?? 0}-${p.losses ?? 0}`
                              : '-'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-[#8a94a6]">
                            {p.win_rate !== undefined ? `${p.win_rate}%` : '-'}
                          </td>
                          <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums text-xs text-[#60a5fa] hidden md:table-cell">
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
        </>
      )}
    </section>
  );
}
