import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { TrophyCrest } from '../components/CardinalEmblem';
import {
  EmptyState,
  ErrorState,
  TableSkeleton,
  TierMark,
  getTierMeta,
} from '../components/StateBlocks';
import type { TierGrade, TierPlayer, TierSeasonData } from '../types/cardinal';

const TIER_FILTERS: Array<'ALL' | TierGrade> = ['ALL', 'S', 'A', 'B', 'C', 'D', 'U'];
const LIMIT_OPTIONS = [25, 50, 100, 250];

export function TiersView() {
  const { client } = useCardinal();

  const [limit, setLimit] = useState<number>(100);
  const [tierFilter, setTierFilter] = useState<'ALL' | TierGrade>('ALL');
  const [search, setSearch] = useState('');

  const [seasonData, setSeasonData] = useState<TierSeasonData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Player info card modal state
  const [lookupInput, setLookupInput] = useState('');
  const [cardOpen, setCardOpen] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<TierPlayer | null>(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardNotFoundId, setCardNotFoundId] = useState<string | null>(null);

  const [rulesOpen, setRulesOpen] = useState(false);

  const loadTiers = useCallback(async () => {
    if (!client.isConfigured) return;
    setLoading(true);
    setError(null);
    try {
      const data = await client.getTiers(limit);
      setSeasonData(data);
    } catch (err) {
      if (isNotFoundError(err)) {
        setSeasonData({ players: [], raw: {} });
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load public tier leaderboard.');
      }
    } finally {
      setLoading(false);
    }
  }, [client, limit]);

  useEffect(() => {
    void loadTiers();
  }, [loadTiers]);

  const rankByAccountId = useMemo(() => {
    const map = new Map<string, number>();
    (seasonData?.players ?? []).forEach((p, idx) => {
      if (p.account_id) {
        map.set(p.account_id, p.rank ?? idx + 1);
      }
    });
    return map;
  }, [seasonData]);

  const closeCard = useCallback(() => {
    setCardOpen(false);
  }, []);

  useEffect(() => {
    if (!cardOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeCard();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cardOpen, closeCard]);

  const openPlayerCard = async (accountId: string, preview?: TierPlayer) => {
    const cleaned = accountId.trim();
    if (!cleaned) return;

    const listRank = preview?.rank ?? rankByAccountId.get(cleaned);
    setCardOpen(true);
    setCardError(null);
    setCardNotFoundId(null);

    if (preview) {
      setSelectedPlayer({ ...preview, rank: listRank });
    } else {
      const fromList = seasonData?.players.find((p) => p.account_id === cleaned);
      setSelectedPlayer(fromList ? { ...fromList, rank: listRank } : null);
    }

    setCardLoading(true);
    try {
      const fetched = await client.getTierPlayer(cleaned);
      const resolvedRank = fetched.rank ?? listRank ?? rankByAccountId.get(fetched.account_id);
      setSelectedPlayer((prev) => ({
        ...(prev ?? fetched),
        ...fetched,
        rank: resolvedRank,
      }));
    } catch (err) {
      if (isNotFoundError(err)) {
        if (!preview) {
          setSelectedPlayer(null);
          setCardNotFoundId(cleaned);
        }
      } else if (!preview) {
        setSelectedPlayer(null);
        setCardError(err instanceof Error ? err.message : `Could not load ${cleaned}.`);
      }
    } finally {
      setCardLoading(false);
    }
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupInput.trim()) return;
    void openPlayerCard(lookupInput);
  };

  const filteredPlayers = useMemo(() => {
    const list = seasonData?.players ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (tierFilter !== 'ALL' && p.tier !== tierFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.account_id.toLowerCase().includes(q) ||
        (p.archetype ?? '').toLowerCase().includes(q)
      );
    });
  }, [seasonData, tierFilter, search]);

  const tierCounts = useMemo(() => {
    const counts: Record<TierGrade, number> = { S: 0, A: 0, B: 0, C: 0, D: 0, U: 0 };
    for (const p of seasonData?.players ?? []) {
      counts[p.tier] = (counts[p.tier] ?? 0) + 1;
    }
    return counts;
  }, [seasonData]);

  const showTop3Spotlight =
    tierFilter === 'ALL' && !search.trim() && filteredPlayers.length >= 3;
  const top3Players = showTop3Spotlight ? filteredPlayers.slice(0, 3) : [];

  const kdRatio =
    selectedPlayer && selectedPlayer.kills !== undefined && selectedPlayer.deaths !== undefined
      ? selectedPlayer.deaths > 0
        ? (selectedPlayer.kills / selectedPlayer.deaths).toFixed(2)
        : String(selectedPlayer.kills)
      : undefined;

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
              {seasonData?.total_players !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-silver-200">
                    {seasonData.total_players} ranked
                  </span>
                </>
              )}
              {seasonData?.ends_at && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Ends {seasonData.ends_at}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
              {seasonData?.season_name || 'Tier Ladder'}
            </h1>
            <p className="mt-1.5 text-sm text-silver-400 max-w-xl">
              Ranked tiers for public games, separate from tournaments.
            </p>
          </div>

          <form onSubmit={handleLookupSubmit} className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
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
              disabled={cardLoading || !lookupInput.trim()}
              className="btn-cardinal-primary h-10 px-4 text-sm font-medium text-white disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find
            </button>
          </form>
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
                onClick={() => openPlayerCard(player.account_id, { ...player, rank })}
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
                  </p>
                  <p className="mt-0.5 text-xs text-silver-400">
                    {player.archetype ?? 'Ranked Player'}
                    {player.streak !== undefined && player.streak >= 3
                      ? ` · ${player.streak} hot streak`
                      : ''}
                  </p>
                </div>
                <div className="flex items-baseline justify-between border-t border-silver-300/10 pt-3">
                  <span className="font-mono tabular-nums text-2xl font-semibold cobalt-silver-sheen">
                    {player.rating}
                  </span>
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
                grade === 'ALL' ? (seasonData?.players.length ?? 0) : tierCounts[grade];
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
                  {seasonData && (
                    <span className="text-[11px] text-silver-500 tabular-nums">{count}</span>
                  )}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-silver-400">
            <span className="font-mono tabular-nums text-silver-200">
              {filteredPlayers.length}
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
              placeholder="Filter name, a-XXX, style..."
              className="h-9 w-full rounded-lg border border-silver-300/15 bg-navy-900/80 pl-9 pr-3 text-sm text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
            />
          </div>

          <label htmlFor="tier-limit" className="sr-only">
            Leaderboard limit
          </label>
          <select
            id="tier-limit"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="h-9 rounded-lg border border-silver-300/15 bg-navy-900/80 px-2.5 text-xs font-mono text-silver-200 focus:border-cobalt-400"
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
            onClick={loadTiers}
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
      ) : filteredPlayers.length === 0 ? (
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
                  <th className="py-3 px-3 text-right">Streak</th>
                  <th className="py-3 pl-3 pr-5 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silver-300/10 text-sm">
                {filteredPlayers.map((p, idx) => {
                  const rowRank = p.rank ?? idx + 1;
                  return (
                    <tr
                      key={`${p.account_id}-${idx}`}
                      onClick={() => openPlayerCard(p.account_id, { ...p, rank: rowRank })}
                      className="hover:bg-navy-850/75 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-5 pr-2 font-mono tabular-nums text-xs text-silver-400">
                        #{rowRank}
                      </td>
                      <td className="py-3.5 px-3">
                        <TierMark tier={p.tier} />
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-silver-100">{p.name}</div>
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
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs">
                        {p.streak !== undefined && p.streak >= 3 ? (
                          <span className="text-cobalt-400">{p.streak} hot</span>
                        ) : (
                          <span className="text-silver-500">-</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums font-semibold text-silver-100">
                        {p.rating}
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

      {/* Animated Player Info Card Modal */}
      <AnimatePresence>
        {cardOpen && (
          <motion.div
            key="player-card-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeCard}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-sm p-4"
          >
            <motion.div
              key={selectedPlayer?.account_id ?? cardNotFoundId ?? 'player-card'}
              role="dialog"
              aria-modal="true"
              aria-label="Player Card"
              initial={{ opacity: 0, scale: 0.93, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg rounded-2xl cardinal-stage specular-edge shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-silver-300/12 px-6 py-4">
                <span className="text-xs font-medium uppercase tracking-wider text-silver-400">
                  Player Card
                </span>
                <button
                  type="button"
                  aria-label="Close player card"
                  onClick={closeCard}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800/75 hover:text-silver-100 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6">
                {cardNotFoundId ? (
                  <div className="py-4 text-center space-y-2">
                    <p className="text-base font-semibold text-silver-100">
                      No tier record for{' '}
                      <span className="font-mono text-cobalt-400">{cardNotFoundId}</span>
                    </p>
                    <p className="text-xs text-silver-400">
                      This player has not played ranked public games this cycle.
                    </p>
                  </div>
                ) : cardError ? (
                  <p className="py-4 text-sm text-silver-300 text-center">{cardError}</p>
                ) : !selectedPlayer && cardLoading ? (
                  <div className="py-8 space-y-4 animate-pulse">
                    <div className="h-7 w-44 rounded bg-navy-800/70" />
                    <div className="h-2.5 w-full rounded bg-navy-800/70" />
                    <div className="grid grid-cols-3 gap-3 pt-2">
                      <div className="h-14 rounded-lg bg-navy-800/60" />
                      <div className="h-14 rounded-lg bg-navy-800/60" />
                      <div className="h-14 rounded-lg bg-navy-800/60" />
                    </div>
                  </div>
                ) : selectedPlayer ? (
                  <div className="space-y-5">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <TierMark tier={selectedPlayer.tier} size="lg" />
                          <h2 className="font-display text-2xl font-semibold text-silver-100 truncate">
                            {selectedPlayer.name}
                          </h2>
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-silver-400">
                          <span className="font-mono">{selectedPlayer.account_id}</span>
                          {selectedPlayer.archetype && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-silver-200 font-medium">
                                {selectedPlayer.archetype}
                              </span>
                            </>
                          )}
                          {selectedPlayer.streak !== undefined && selectedPlayer.streak >= 3 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-cobalt-400 font-mono">
                                {selectedPlayer.streak} hot streak
                              </span>
                            </>
                          )}
                          {selectedPlayer.in_hysteresis && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-gold-300">Demotion shield</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-2xl font-semibold cobalt-silver-sheen">
                          {selectedPlayer.rating}
                        </div>
                        <div className="mt-0.5 font-mono tabular-nums text-xs text-gold-300">
                          {selectedPlayer.rank ? `Rank #${selectedPlayer.rank}` : 'Unranked'}
                        </div>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-silver-400">
                        <span>
                          {selectedPlayer.tier === 'U'
                            ? 'Placement progress (max [B])'
                            : 'Progress to [S] (1850)'}
                        </span>
                        <span className="font-mono tabular-nums text-silver-200">
                          {selectedPlayer.tier === 'U'
                            ? `${Math.min(selectedPlayer.calibration_games ?? selectedPlayer.games, 5)} / 5`
                            : `${selectedPlayer.rating} / 1850`}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-navy-950/90 border border-silver-300/10 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{
                            width:
                              selectedPlayer.tier === 'U'
                                ? `${Math.min(100, ((selectedPlayer.calibration_games ?? selectedPlayer.games) / 5) * 100)}%`
                                : `${Math.min(100, Math.max(8, (selectedPlayer.rating / 1850) * 100))}%`,
                          }}
                          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                          className={`h-full rounded-full ${getTierMeta(selectedPlayer.tier).bar}`}
                        />
                      </div>
                    </div>

                    {/* Core Stats */}
                    <div className="grid grid-cols-3 gap-3 border-t border-silver-300/12 pt-4">
                      <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                        <p className="text-[11px] text-silver-400">Best Tier</p>
                        <div className="mt-1">
                          {selectedPlayer.best_tier ? (
                            <TierMark tier={selectedPlayer.best_tier} />
                          ) : (
                            <span className="font-mono text-sm text-silver-200">
                              {selectedPlayer.peak_rating ?? selectedPlayer.tier}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                        <p className="text-[11px] text-silver-400">Games</p>
                        <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                          {selectedPlayer.games}
                        </p>
                        {selectedPlayer.wins !== undefined && selectedPlayer.losses !== undefined && (
                          <p className="text-[11px] font-mono tabular-nums text-silver-400">
                            {selectedPlayer.wins}W {selectedPlayer.losses}L
                            {selectedPlayer.draws ? ` ${selectedPlayer.draws}D` : ''}
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                        <p className="text-[11px] text-silver-400">Win Rate</p>
                        <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                          {selectedPlayer.win_rate !== undefined ? `${selectedPlayer.win_rate}%` : '-'}
                        </p>
                      </div>

                      {selectedPlayer.kills !== undefined && (
                        <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                          <p className="text-[11px] text-silver-400">K / D</p>
                          <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                            {kdRatio ?? '-'}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-silver-400">
                            {selectedPlayer.kills} / {selectedPlayer.deaths ?? 0}
                          </p>
                        </div>
                      )}

                      {selectedPlayer.clutches !== undefined && (
                        <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                          <p className="text-[11px] text-silver-400">Clutches</p>
                          <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                            {selectedPlayer.clutches}
                          </p>
                        </div>
                      )}

                      {selectedPlayer.objectives !== undefined && (
                        <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                          <p className="text-[11px] text-silver-400">Objectives</p>
                          <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                            {selectedPlayer.objectives}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer line */}
                    <div className="flex items-center justify-between border-t border-silver-300/10 pt-3 text-xs text-silver-400">
                      <span>
                        {selectedPlayer.punch_kos !== undefined || selectedPlayer.throw_kos !== undefined
                          ? `Punch KOs ${selectedPlayer.punch_kos ?? 0} · Throw KOs ${selectedPlayer.throw_kos ?? 0}`
                          : 'Public tier record'}
                      </span>
                      <span className="font-mono">
                        {selectedPlayer.decay_days !== undefined
                          ? `${selectedPlayer.decay_days}d idle`
                          : selectedPlayer.last_played
                            ? `Played ${selectedPlayer.last_played}`
                            : 'Active'}
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
