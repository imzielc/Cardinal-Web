import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { TrophyCrest } from '../components/CardinalEmblem';
import {
  EmptyState,
  ErrorState,
  TableSkeleton,
  TierMark,
} from '../components/StateBlocks';
import type { TierGrade, TierSeasonData, TierSeasonSummary } from '../types/cardinal';

const TIER_FILTERS: Array<'ALL' | TierGrade> = ['ALL', 'S', 'A', 'B', 'C', 'D', 'U'];
const LIMIT_OPTIONS = [25, 50, 100, 250];

export function TiersView() {
  const { client, openPlayerProfile } = useCardinal();

  const [tierSeasons, setTierSeasons] = useState<TierSeasonSummary[]>([]);
  const [activeTierSeason, setActiveTierSeason] = useState<string>('');
  const [selectedTierSeason, setSelectedTierSeason] = useState<string>('');

  const [limit, setLimit] = useState<number>(100);
  const [tierFilter, setTierFilter] = useState<'ALL' | TierGrade>('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [seasonData, setSeasonData] = useState<TierSeasonData | null>(null);
  const [cachedTierCounts, setCachedTierCounts] = useState<Record<TierGrade, number> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [lookupInput, setLookupInput] = useState('');
  const [rulesOpen, setRulesOpen] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 220);
    return () => window.clearTimeout(id);
  }, [search]);

  const loadTierSeasons = useCallback(async () => {
    if (!client.isConfigured) return;
    try {
      const data = await client.getTierSeasons();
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
      // Optional archive endpoint; /v1/tiers still loads active season
    }
  }, [client]);

  useEffect(() => {
    void loadTierSeasons();
  }, [loadTierSeasons]);

  const archiveSeasonId =
    selectedTierSeason && activeTierSeason && selectedTierSeason !== activeTierSeason
      ? selectedTierSeason
      : '';

  const loadTiers = useCallback(async () => {
    if (!client.isConfigured) return;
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
      setSeasonData(data);

      if (tierFilter === 'ALL' && !debouncedSearch) {
        const counts: Record<TierGrade, number> = { S: 0, A: 0, B: 0, C: 0, D: 0, U: 0 };
        for (const p of data.players) {
          counts[p.tier] = (counts[p.tier] ?? 0) + 1;
        }
        setCachedTierCounts(counts);
      }
    } catch (err) {
      if (isNotFoundError(err)) {
        setSeasonData({ players: [], raw: {} });
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load public tier leaderboard.');
      }
    } finally {
      setLoading(false);
    }
  }, [client, limit, tierFilter, debouncedSearch, archiveSeasonId, activeTierSeason]);

  useEffect(() => {
    void loadTiers();
  }, [loadTiers]);

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = lookupInput.trim();
    if (!cleaned) return;
    const match = seasonData?.players.find((p) => p.account_id === cleaned) ?? null;
    openPlayerProfile(cleaned, match);
  };

  const players = seasonData?.players ?? [];

  const totalCountForAll = useMemo(() => {
    if (!cachedTierCounts) return players.length;
    return Object.values(cachedTierCounts).reduce((sum, n) => sum + n, 0);
  }, [cachedTierCounts, players.length]);

  const showTop3Spotlight =
    tierFilter === 'ALL' && !debouncedSearch && players.length >= 3;
  const top3Players = showTop3Spotlight ? players.slice(0, 3) : [];

  const currentSeasonMeta = tierSeasons.find((s) => s.season_id === selectedTierSeason);

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* Hero Banner */}
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-silver-400">
              <span className="text-gold-300">Public Lobbies</span>
              <span aria-hidden="true">·</span>
              <span>60-Day Cycle</span>
              {(seasonData?.total_players !== undefined || currentSeasonMeta?.player_count !== undefined) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-silver-200">
                    {seasonData?.total_players ?? currentSeasonMeta?.player_count} ranked
                  </span>
                </>
              )}
              {(seasonData?.ends_at || currentSeasonMeta?.ends_at) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Ends {seasonData?.ends_at ?? currentSeasonMeta?.ends_at}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
              {seasonData?.season_name || (selectedTierSeason ? `Tier Season ${selectedTierSeason}` : 'Tier Ladder')}
            </h1>
            <p className="mt-1.5 text-sm text-silver-400 max-w-xl">
              Ranked tiers for public games, separate from tournaments.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            {tierSeasons.length > 0 && (
              <>
                <label htmlFor="tier-season-select" className="sr-only">
                  Tier Season
                </label>
                <select
                  id="tier-season-select"
                  value={selectedTierSeason}
                  onChange={(e) => {
                    setCachedTierCounts(null);
                    setSelectedTierSeason(e.target.value);
                  }}
                  className="h-10 rounded-lg border border-silver-300/20 bg-navy-950/75 backdrop-blur-md px-3 py-0 text-sm leading-normal text-silver-100 focus:border-cobalt-400"
                >
                  {tierSeasons.map((s) => (
                    <option key={s.season_id} value={s.season_id}>
                      {s.is_active || s.season_id === activeTierSeason
                        ? `Tier Season ${s.season_id} (Active)`
                        : `Tier Season ${s.season_id}`}
                    </option>
                  ))}
                </select>
              </>
            )}

            <form onSubmit={handleLookupSubmit} className="flex items-center gap-2 flex-1 sm:flex-initial">
              <div className="relative flex-1 sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-500" />
                <input
                  type="text"
                  value={lookupInput}
                  onChange={(e) => setLookupInput(e.target.value)}
                  placeholder="Account ID (a-XXX)"
                  className="h-10 w-full rounded-lg border border-silver-300/20 bg-navy-950/75 backdrop-blur-md pl-9 pr-3 text-sm font-mono text-silver-100 placeholder:font-sans placeholder:text-silver-500 focus:border-cobalt-400"
                />
              </div>
              <button
                type="submit"
                disabled={!lookupInput.trim()}
                className="btn-cardinal-primary h-10 px-4 text-sm font-medium text-white disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Find
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Top 3 Ranked Spotlight */}
      {showTop3Spotlight && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {top3Players.map((player, i) => {
            const rank = player.rank ?? i + 1;
            return (
              <button
                key={`${player.account_id}-${i}`}
                type="button"
                onClick={() => openPlayerProfile(player.account_id, { ...player, rank })}
                className={`rounded-xl p-5 text-left cardinal-interactive flex flex-col justify-between gap-4 cursor-pointer ${
                  i === 0 ? 'cardinal-stage specular-edge' : 'cardinal-surface'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className={i === 0 ? 'text-gold-300 font-semibold' : 'text-cobalt-400 font-semibold'}>
                      #{rank}
                    </span>
                    <span className="text-silver-500">·</span>
                    <TierMark tier={player.tier} />
                  </div>
                  <TrophyCrest rank={i + 1} className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-display text-xl font-semibold text-silver-100 truncate">
                    {player.name}
                    {player.tag && (
                      <span className="ml-1.5 font-mono text-xs text-silver-400">[{player.tag}]</span>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-silver-400">
                    {player.archetype ?? 'Ranked Player'}
                    {player.streak !== undefined && player.streak >= 3
                      ? ` · ${player.streak}W Streak`
                      : ''}
                  </p>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-silver-300/10 pt-3">
                  <div>
                    <span className="font-mono tabular-nums text-2xl font-semibold cobalt-silver-sheen">
                      {player.rating}
                    </span>
                    {player.tier !== 'U' &&
                      player.tier !== 'S' &&
                      player.next_tier &&
                      player.next_tier_points !== null &&
                      player.next_tier_points !== undefined && (
                        <p className="mt-0.5 font-mono text-[11px] text-silver-400 tabular-nums">
                          {Math.round(player.next_tier_points)} pts to {player.next_tier}
                        </p>
                      )}
                  </div>
                  <span className="font-mono tabular-nums text-xs text-silver-400">
                    {player.games} games
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Minimal Tier Filter + Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter by tier"
            className="inline-flex items-center rounded-lg border border-silver-300/14 bg-navy-950/65 backdrop-blur-md p-1 gap-0.5"
          >
            {TIER_FILTERS.map((grade) => {
              const active = tierFilter === grade;
              const count =
                grade === 'ALL'
                  ? totalCountForAll
                  : cachedTierCounts
                    ? cachedTierCounts[grade]
                    : undefined;
              return (
                <button
                  key={grade}
                  type="button"
                  onClick={() => setTierFilter(grade)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer ${
                    active
                      ? 'bg-cobalt-500/25 text-silver-100 border border-gold-400/35'
                      : 'text-silver-400 hover:text-silver-200 border border-transparent'
                  }`}
                >
                  <span className="font-semibold">{grade === 'ALL' ? 'All' : grade}</span>
                  {count !== undefined && seasonData && (
                    <span className="text-[11px] text-silver-500 tabular-nums">{count}</span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-silver-400">
            <span className="font-mono tabular-nums text-silver-200">
              {players.length}
            </span>{' '}
            players
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative flex-1 sm:w-60">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, a-XXX..."
              className="h-9 w-full rounded-lg border border-silver-300/15 bg-navy-900/80 pl-9 pr-3 text-sm text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
            />
          </div>

          <label htmlFor="tier-limit" className="sr-only">
            Leaderboard limit
          </label>
          <select
            id="tier-limit"
            value={limit}
            onChange={(e) => {
              setCachedTierCounts(null);
              setLimit(Number(e.target.value));
            }}
            className="h-9 rounded-lg border border-silver-300/15 bg-navy-900/80 px-2.5 py-0 text-xs leading-normal font-mono text-silver-200 focus:border-cobalt-400"
          >
            {LIMIT_OPTIONS.map((n) => (
              <option key={n} value={n}>
                Top {n}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Refresh tiers"
            onClick={() => {
              void loadTierSeasons();
              void loadTiers();
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-silver-300/15 bg-navy-900/80 text-silver-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Leaderboard Table */}
      {error ? (
        <ErrorState message={error} onRetry={loadTiers} />
      ) : loading && !seasonData ? (
        <TableSkeleton rows={10} cols={6} />
      ) : players.length === 0 ? (
        <EmptyState
          title="No players found"
          description="No players match this filter yet."
        />
      ) : (
        <div className="cardinal-surface rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                  <th className="py-3 pl-5 pr-2 w-14">Rank</th>
                  <th className="py-3 px-3 w-16">Tier</th>
                  <th className="py-3 px-3">Player</th>
                  <th className="py-3 px-3">Style</th>
                  <th className="py-3 px-3 text-right">Games</th>
                  <th className="py-3 px-3 text-right">Win %</th>
                  <th className="py-3 pl-3 pr-5 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silver-300/10 text-sm">
                {players.map((p, idx) => {
                  const rowRank = p.rank ?? idx + 1;
                  return (
                    <tr
                      key={`${p.account_id}-${idx}`}
                      onClick={() => openPlayerProfile(p.account_id, { ...p, rank: rowRank })}
                      className="hover:bg-navy-850/75 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-5 pr-2 font-mono tabular-nums text-xs text-silver-400">
                        #{rowRank}
                      </td>
                      <td className="py-3.5 px-3">
                        <TierMark tier={p.tier} />
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-silver-100">
                          {p.name}
                          {p.tag && (
                            <span className="ml-1.5 font-mono text-xs text-silver-400">
                              [{p.tag}]
                            </span>
                          )}
                        </div>
                        {p.account_id && (
                          <div className="font-mono text-xs text-silver-500">{p.account_id}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-silver-300">
                        {p.archetype ?? '-'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-silver-300">
                        {p.games}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs text-silver-300">
                        {p.win_rate !== undefined ? `${p.win_rate}%` : '-'}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums">
                        <div className="font-semibold text-silver-100">{p.rating}</div>
                        {p.tier !== 'U' &&
                          p.tier !== 'S' &&
                          p.next_tier &&
                          p.next_tier_points !== null &&
                          p.next_tier_points !== undefined && (
                            <div className="text-[11px] font-normal text-silver-400 whitespace-nowrap">
                              {Math.round(p.next_tier_points)} pts to {p.next_tier}
                            </div>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* How Tiers Work */}
      <div className="cardinal-surface rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setRulesOpen((v) => !v)}
          className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-navy-850/50 transition-colors cursor-pointer"
        >
          <div>
            <h2 className="font-display text-sm font-semibold text-silver-100">
              How Tiers Work
            </h2>
            <p className="text-xs text-silver-400 mt-0.5">
              60-day seasons, 5 placement games, and inactivity decay.
            </p>
          </div>
          {rulesOpen ? (
            <ChevronUp className="h-4 w-4 text-silver-400 shrink-0" />
          ) : (
            <ChevronDown className="h-4 w-4 text-silver-400 shrink-0" />
          )}
        </button>

        {rulesOpen && (
          <div className="border-t border-silver-300/12 px-6 py-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-silver-300 leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="text-silver-100 font-semibold text-sm">Placements &amp; S Tier</h3>
              <p>
                New players start in [U] for 5 placement games (capped at [B]). S tier requires 1850+ rating and top 5%.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-silver-100 font-semibold text-sm">Decay &amp; Reset</h3>
              <p>
                Seasons reset down one tier every 60 days. After 14 idle days, A and S players drop 10 points per day down to 1450.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-silver-100 font-semibold text-sm">In-Game Commands</h3>
              <p className="font-mono text-silver-200">
                /stats · /rank [cid] · /top · /list · /pb · /pm · /ping
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}
