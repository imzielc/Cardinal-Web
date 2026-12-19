import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Server, Swords, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TierMark } from '../components/StateBlocks';
import type { ServerStatus, TierGrade } from '../types/cardinal';

const REFRESH_INTERVAL_MS = 30_000;
const VALID_TIERS: TierGrade[] = ['S', 'A', 'B', 'C', 'D', 'U'];

function formatUpdatedAt(ts: number): string | null {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return null;
  const ms = ts < 1e12 ? ts * 1000 : ts;
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ms).toLocaleDateString();
}

function isTierGrade(value?: string): value is TierGrade {
  return Boolean(value && VALID_TIERS.includes(value as TierGrade));
}

export function ServerView() {
  const { client, serverStatus: initialStatus, updateServerStatus, openPlayerProfile } =
    useCardinal();

  const [status, setStatus] = useState<ServerStatus | null>(initialStatus);
  const [loading, setLoading] = useState(!initialStatus);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(
    async (isManual = false) => {
      if (isManual) setRefreshing(true);
      setError(null);
      try {
        const data = await client.getServerStatus();
        setStatus(data);
        updateServerStatus(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load server status.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [client, updateServerStatus]
  );

  // Initial load on mount
  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  // Auto-refresh every 30s only while the Server tab is visible
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadStatus(true);
      }
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [loadStatus]);

  const playerCountLabel = status
    ? status.max_players > 0
      ? `${status.player_count} / ${status.max_players}`
      : String(status.player_count)
    : '-';

  const inMatch = Boolean(status?.online && (status.map || status.mode));
  const updatedLabel = status ? formatUpdatedAt(status.updated_at) : null;
  const connectedPlayers = status?.players ?? [];

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* Status Hero Card */}
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="hidden sm:flex h-12 w-12 items-center justify-center rounded-xl border border-silver-300/18 bg-navy-950/75 text-cobalt-300 shrink-0">
              <Server className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${
                    status?.online
                      ? 'border-emerald-400/35 bg-emerald-500/12 text-emerald-300'
                      : 'border-red-400/30 bg-red-500/10 text-red-300'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      status?.online
                        ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                        : 'bg-red-400'
                    }`}
                  />
                  {status?.online ? 'Online' : 'Offline'}
                </span>

                {status?.tiers_enabled && (
                  <span className="text-silver-400">
                    {status.active_tier_season
                      ? `Tier Season ${status.active_tier_season} · ${status.ranked_players} ranked`
                      : `${status.ranked_players} ranked`}
                  </span>
                )}

                {updatedLabel && (
                  <span className="font-mono text-silver-500">· Updated {updatedLabel}</span>
                )}
              </div>

              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen truncate">
                {status?.party_name || 'Cardinal'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing || loading}
            onClick={() => void loadStatus(true)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-silver-300/20 bg-navy-950/75 backdrop-blur-md px-4 text-sm font-medium text-silver-200 hover:border-gold-400/45 hover:text-white transition-colors shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing || loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Active Tournament Match Banner */}
        {status?.online && status.active_match && (
          <div className="rounded-xl border border-gold-400/35 bg-gradient-to-r from-gold-400/12 via-cobalt-500/10 to-transparent px-4 py-3.5 flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gold-400/15 text-gold-300 shrink-0">
              <Swords className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-gold-300">
                Live Tournament Match
              </p>
              <p className="text-sm font-semibold text-silver-100 truncate">
                {status.active_match}
              </p>
            </div>
          </div>
        )}

        {/* Metrics Grid */}
        {error && !status ? (
          <ErrorState message={error} onRetry={() => void loadStatus(true)} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-silver-300/12 pt-5">
            <div>
              <p className="text-xs text-silver-500">Players</p>
              <p className="mt-1 font-mono tabular-nums text-lg font-semibold text-silver-100">
                {playerCountLabel}
              </p>
            </div>

            <div>
              <p className="text-xs text-silver-500">Current Match</p>
              {inMatch && status ? (
                <p className="mt-1 text-sm font-semibold text-silver-100">
                  {[status.map, status.mode].filter(Boolean).join(' · ')}
                </p>
              ) : (
                <p className="mt-1 text-sm font-medium text-silver-400">
                  Idle in Lobby
                </p>
              )}
            </div>

            <div>
              <p className="text-xs text-silver-500">Ranked Ladder</p>
              <p className="mt-1 text-sm font-medium text-silver-200">
                {status
                  ? status.active_tier_season
                    ? `Tier Season ${status.active_tier_season} · ${status.ranked_players} ranked`
                    : `${status.ranked_players} ranked`
                  : '-'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Connected Players List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-cobalt-400" />
            <h2 className="font-display text-lg font-semibold text-silver-100">
              Connected Players
            </h2>
            <span className="font-mono text-xs text-silver-400 tabular-nums">
              {connectedPlayers.length}
            </span>
          </div>
        </div>

        {loading && !status ? (
          <div className="cardinal-surface rounded-xl p-6 space-y-3 animate-pulse">
            <div className="h-5 w-48 rounded bg-navy-800/70" />
            <div className="h-10 w-full rounded bg-navy-800/50" />
            <div className="h-10 w-full rounded bg-navy-800/50" />
          </div>
        ) : !status?.online ? (
          <EmptyState
            title="Server is offline"
            description="Connected players will appear here when the server comes back online."
          />
        ) : connectedPlayers.length === 0 ? (
          <EmptyState
            title="No players connected"
            description="The server is online and waiting in the lobby."
          />
        ) : (
          <div className="cardinal-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                    <th className="py-3 pl-5 pr-3">Player</th>
                    <th className="py-3 px-3 w-20">Tier</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-5 text-right w-24">Ping</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-300/10 text-sm">
                  {connectedPlayers.map((player, idx) => {
                    const showTag =
                      Boolean(player.tag) &&
                      player.tag!.toLowerCase() !== player.name.toLowerCase();
                    const clickable = Boolean(player.account_id && player.account_id !== '***');

                    return (
                      <tr
                        key={`${player.account_id ?? player.name}-${idx}`}
                        onClick={() => {
                          if (clickable && player.account_id) {
                            openPlayerProfile(player.account_id);
                          }
                        }}
                        className={`transition-colors ${
                          clickable ? 'hover:bg-navy-850/75 cursor-pointer' : ''
                        }`}
                      >
                        <td className="py-3.5 pl-5 pr-3">
                          <div className="font-medium text-silver-100">
                            {player.name}
                            {showTag && (
                              <span className="ml-1.5 font-mono text-xs text-silver-400">
                                [{player.tag}]
                              </span>
                            )}
                          </div>
                          {clickable && (
                            <div className="font-mono text-xs text-silver-500">
                              {player.account_id}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          {isTierGrade(player.tier) ? (
                            <TierMark tier={player.tier} />
                          ) : player.tier ? (
                            <span className="font-mono text-xs text-silver-300">
                              [{player.tier}]
                            </span>
                          ) : (
                            <span className="text-xs text-silver-500">-</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 text-xs">
                          <span
                            className={
                              player.in_match
                                ? 'text-cobalt-300 font-medium'
                                : 'text-silver-400'
                            }
                          >
                            {player.in_match ? 'In Match' : 'In Lobby'}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 pr-5 text-right font-mono tabular-nums text-xs text-silver-300">
                          {player.ping !== undefined ? `${Math.round(player.ping)} ms` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}
