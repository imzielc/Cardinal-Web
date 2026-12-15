import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, RefreshCw, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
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

const TIER_DIVISIONS: Array<{
  grade: TierGrade;
  name: string;
  rule: string;
  rollover: string;
}> = [
  { grade: 'S', name: 'Sterling', rule: '≥ 1850 & Top 5% · 14d decay', rollover: 'S → A' },
  { grade: 'A', name: 'Apex', rule: 'High division · 14d decay to 1450', rollover: 'A → B' },
  { grade: 'B', name: 'Silver', rule: 'Calibration cap · 45-pt buffer', rollover: 'B → C' },
  { grade: 'C', name: 'Steel', rule: 'Standard competitive lobby', rollover: 'C → D' },
  { grade: 'D', name: 'Iron', rule: 'Entry ranked division', rollover: 'D → D' },
  { grade: 'U', name: 'Uncalibrated', rule: '5-game placement window', rollover: 'Reset' },
];

const LIMIT_OPTIONS = [25, 50, 100, 250];

export function TiersView() {
  const { client } = useCardinal();

  const [limit, setLimit] = useState<number>(100);
  const [tierFilter, setTierFilter] = useState<'ALL' | TierGrade>('ALL');
  const [search, setSearch] = useState('');

  const [seasonData, setSeasonData] = useState<TierSeasonData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Direct /v1/tiers/{account_id} lookup
  const [lookupInput, setLookupInput] = useState('');
  const [lookupResult, setLookupResult] = useState<TierPlayer | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupNotFoundId, setLookupNotFoundId] = useState<string | null>(null);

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

  const runLookup = async (accountId: string) => {
    const cleaned = accountId.trim();
    if (!cleaned) return;
    setLookupInput(cleaned);
    setLookupLoading(true);
    setLookupError(null);
    setLookupNotFoundId(null);
    try {
      const player = await client.getTierPlayer(cleaned);
      setLookupResult(player);
    } catch (err) {
      setLookupResult(null);
      if (isNotFoundError(err)) {
        setLookupNotFoundId(cleaned);
      } else {
        setLookupError(err instanceof Error ? err.message : `Unable to look up ${cleaned}.`);
      }
    } finally {
      setLookupLoading(false);
    }
  };

  const handleLookupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(lookupInput);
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

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* Hero Banner */}
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-silver-400">
              <span className="text-cobalt-400">Casual &amp; Public Lobbies</span>
              <span aria-hidden="true">·</span>
              <span>60-Day Season Cycle</span>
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
                  <span>Rollover {seasonData.ends_at}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
              {seasonData?.season_name || 'Public Tier Ladder'}
            </h1>
            <p className="mt-2 text-sm text-silver-400 max-w-2xl leading-relaxed">
              Isolated from tournament statistics. Tracks event-driven lobby performance across [S]–[U] tiers, playstyle archetypes, and hot streaks.
            </p>
          </div>

          {/* Direct Account ID Lookup */}
          <form onSubmit={handleLookupSubmit} className="flex items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-500" />
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Lookup account (a-XXX)..."
                className="h-10 w-full rounded-lg border border-silver-300/20 bg-navy-950/90 pl-9 pr-3 text-sm font-mono text-silver-100 placeholder:font-sans placeholder:text-silver-500 focus:border-cobalt-400"
              />
            </div>
            <button
              type="submit"
              disabled={lookupLoading || !lookupInput.trim()}
              className="btn-cardinal-primary h-10 px-4 text-sm font-medium text-white disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {lookupLoading ? 'Finding...' : 'Lookup'}
            </button>
          </form>
        </div>

        {/* Interactive 6-Tier Division Architecture Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 border-t border-silver-300/12 pt-5">
          {TIER_DIVISIONS.map((div) => {
            const selected = tierFilter === div.grade;
            const meta = getTierMeta(div.grade);
            return (
              <button
                key={div.grade}
                type="button"
                onClick={() => setTierFilter((prev) => (prev === div.grade ? 'ALL' : div.grade))}
                className={`rounded-xl p-3.5 text-left border transition-all cursor-pointer ${
                  selected
                    ? 'border-cobalt-400/60 bg-cobalt-500/15'
                    : 'border-silver-300/12 bg-navy-950/70 hover:border-silver-300/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <TierMark tier={div.grade} />
                  {seasonData ? (
                    <span className="font-mono tabular-nums text-xs text-silver-400">
                      {tierCounts[div.grade]}
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] text-silver-500">{div.rollover}</span>
                  )}
                </div>
                <p className="mt-2 text-xs font-semibold text-silver-100">{div.name}</p>
                <p className="mt-0.5 text-[11px] text-silver-400 leading-snug">{div.rule}</p>
                <div className="mt-2.5 h-1 w-full rounded-full bg-navy-800 overflow-hidden">
                  <div className={`h-full w-full opacity-80 ${meta.bar}`} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <>
          {/* Direct Lookup Result Panel */}
          {(lookupResult || lookupError || lookupNotFoundId) && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="cardinal-stage specular-edge rounded-xl p-6"
            >
              <div className="flex items-start justify-between gap-4">
                {lookupNotFoundId ? (
                  <div>
                    <p className="text-sm font-medium text-silver-100">
                      No tier record for <span className="font-mono text-cobalt-400">{lookupNotFoundId}</span>
                    </p>
                    <p className="mt-1 text-xs text-silver-400">
                      This account has not played ranked tier matches in the current cycle.
                    </p>
                  </div>
                ) : lookupError ? (
                  <p className="text-sm text-silver-300">{lookupError}</p>
                ) : lookupResult ? (
                  <div className="w-full space-y-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <div className="flex items-baseline gap-3">
                        <TierMark tier={lookupResult.tier} size="lg" />
                        <h2 className="font-display text-2xl font-semibold text-silver-100">
                          {lookupResult.name}
                        </h2>
                        <span className="font-mono text-xs text-silver-400">
                          {lookupResult.account_id}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-silver-400">
                        {lookupResult.archetype && (
                          <span className="text-silver-100 font-medium">{lookupResult.archetype}</span>
                        )}
                        {lookupResult.streak !== undefined && lookupResult.streak >= 3 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-cobalt-400 font-mono tabular-nums">
                              {lookupResult.streak} hot streak
                            </span>
                          </>
                        )}
                        {lookupResult.in_hysteresis && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-300">45-pt demotion buffer active</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Visual Progress Bar (Calibration or S-Tier 1850 Benchmark) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-silver-400">
                        <span>
                          {lookupResult.tier === 'U'
                            ? 'Calibration Progress (capped at [B])'
                            : 'Rating Progress toward [S] Benchmark (1850)'}
                        </span>
                        <span className="font-mono tabular-nums text-silver-200">
                          {lookupResult.tier === 'U'
                            ? `${Math.min(lookupResult.calibration_games ?? lookupResult.games, 5)} / 5 games`
                            : `${lookupResult.rating} / 1850`}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-navy-950 border border-silver-300/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${getTierMeta(lookupResult.tier).bar}`}
                          style={{
                            width:
                              lookupResult.tier === 'U'
                                ? `${Math.min(100, ((lookupResult.calibration_games ?? lookupResult.games) / 5) * 100)}%`
                                : `${Math.min(100, Math.max(8, (lookupResult.rating / 1850) * 100))}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 border-t border-silver-300/12 pt-4">
                      <div>
                        <p className="text-xs text-silver-500">Rating</p>
                        <p className="mt-1 font-mono tabular-nums text-xl font-semibold cobalt-silver-sheen">
                          {lookupResult.rating}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-silver-500">Rank</p>
                        <p className="mt-1 font-mono tabular-nums text-lg text-silver-100">
                          {lookupResult.rank ? `#${lookupResult.rank}` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-silver-500">Peak Rating</p>
                        <p className="mt-1 font-mono tabular-nums text-lg text-silver-200">
                          {lookupResult.peak_rating ?? '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-silver-500">Games</p>
                        <p className="mt-1 font-mono tabular-nums text-lg text-silver-200">
                          {lookupResult.games}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-silver-500">Win Rate</p>
                        <p className="mt-1 font-mono tabular-nums text-lg text-silver-200">
                          {lookupResult.win_rate !== undefined ? `${lookupResult.win_rate}%` : '—'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-silver-500">Inactivity</p>
                        <p className="mt-1 font-mono tabular-nums text-sm text-silver-300">
                          {lookupResult.decay_days !== undefined
                            ? `${lookupResult.decay_days}d idle`
                            : lookupResult.last_played ?? 'Active'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : null}

                <button
                  type="button"
                  aria-label="Clear lookup"
                  onClick={() => {
                    setLookupResult(null);
                    setLookupError(null);
                    setLookupNotFoundId(null);
                  }}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800 hover:text-white shrink-0 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* Top 3 Ranked Spotlight */}
          {showTop3Spotlight && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {top3Players.map((player, i) => (
                <button
                  key={`${player.account_id}-${i}`}
                  type="button"
                  onClick={() => player.account_id && runLookup(player.account_id)}
                  className={`rounded-xl p-5 text-left cardinal-interactive flex flex-col justify-between gap-4 cursor-pointer ${
                    i === 0 ? 'cardinal-stage specular-edge' : 'cardinal-surface'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-cobalt-400 font-semibold">#{player.rank ?? i + 1}</span>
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
              ))}
            </div>
          )}

          {/* Filter & Search Toolbar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-silver-400">
              <span>
                Showing{' '}
                <span className="font-mono tabular-nums text-silver-100">
                  {filteredPlayers.length}
                </span>{' '}
                players
                {tierFilter !== 'ALL' ? ` in [${tierFilter}]` : ''}
              </span>
              {tierFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setTierFilter('ALL')}
                  className="text-cobalt-400 hover:text-silver-100 transition-colors cursor-pointer"
                >
                  Clear filter
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative flex-1 sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter name, a-XXX, archetype..."
                  className="h-9 w-full rounded-lg border border-silver-300/15 bg-navy-900 pl-9 pr-3 text-sm text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
                />
              </div>

              <label htmlFor="tier-limit" className="sr-only">
                Leaderboard limit
              </label>
              <select
                id="tier-limit"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                className="h-9 rounded-lg border border-silver-300/15 bg-navy-900 px-2.5 text-xs font-mono text-silver-200 focus:border-cobalt-400"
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
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-silver-300/15 bg-navy-900 text-silver-300 hover:text-white cursor-pointer"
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
              title="No players in this tier view"
              description="No players match the current tier filter, or tiers.enable is currently inactive on the server."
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
                      <th className="py-3 px-3">Archetype</th>
                      <th className="py-3 px-3 text-right">Games</th>
                      <th className="py-3 px-3 text-right">Streak</th>
                      <th className="py-3 pl-3 pr-5 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-silver-300/10 text-sm">
                    {filteredPlayers.map((p, idx) => (
                      <tr
                        key={`${p.account_id}-${idx}`}
                        onClick={() => p.account_id && runLookup(p.account_id)}
                        className="hover:bg-navy-850/75 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 pl-5 pr-2 font-mono tabular-nums text-xs text-silver-400">
                          #{p.rank ?? idx + 1}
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
                          {p.archetype ?? '—'}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-silver-300">
                          {p.games}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono tabular-nums text-xs">
                          {p.streak !== undefined && p.streak >= 3 ? (
                            <span className="text-cobalt-400">{p.streak} hot</span>
                          ) : (
                            <span className="text-silver-500">—</span>
                          )}
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums font-semibold text-silver-100">
                          {p.rating}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
      </>

      {/* Collapsible Cardinal Tier Mechanics Reference */}
      <div className="cardinal-surface rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setRulesOpen((v) => !v)}
          className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-navy-850/50 transition-colors cursor-pointer"
        >
          <div>
            <h2 className="font-display text-sm font-semibold text-silver-100">
              Cardinal Tier Mechanics &amp; Anti-Farm Specification
            </h2>
            <p className="text-xs text-silver-400 mt-0.5">
              60-day soft rollover, calibration cap, 45-pt demotion hysteresis, 14-day decay, and lobby scaling.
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
            <div className="space-y-2">
              <h3 className="text-silver-100 font-semibold text-sm">Calibration &amp; S-Tier</h3>
              <p>
                New players begin in <span className="font-mono text-silver-100">[U]</span> for a 5-game calibration (capped at <span className="font-mono text-silver-100">[B]</span>). Qualifying for <span className="font-mono text-silver-100">[S]</span> requires at least <span className="font-mono tabular-nums text-silver-100">1850</span> rating and top 5% standing.
              </p>
              <p>
                Matches require at least 3 players. Demotions are buffered by a <span className="font-mono tabular-nums">45</span>-point hysteresis margin.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-silver-100 font-semibold text-sm">Rollover, Decay &amp; Anti-Farm</h3>
              <p>
                Seasons archive every 60 days with a downward soft reset (<span className="font-mono">S→A, A→B, B→C, C→D, D→D</span>).
              </p>
              <p>
                <span className="font-mono">[A]</span> and <span className="font-mono">[S]</span> players incur lazy inactivity decay after 14 days (<span className="font-mono tabular-nums">-10</span>/day down to <span className="font-mono tabular-nums">1450</span>). Gains scale to <span className="font-mono">0.25x</span> for A/S vs D/C in 3-player lobbies.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="text-silver-100 font-semibold text-sm">Archetypes &amp; Chat Commands</h3>
              <p className="font-mono text-silver-200">
                /stats · /rank [cid] · /top · /list · /pb · /pm · /ping · /character
              </p>
              <p>
                Archetypes: All-Rounder, Brawler, Demolitionist, Clutch, Playmaker. Hot streaks activate at 3+ consecutive wins.
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}
