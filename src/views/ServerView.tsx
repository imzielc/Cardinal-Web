import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Trophy } from 'lucide-react';
import { useCardinal } from '../context/CardinalContext';
import { ServerJoinBar } from '../components/ServerJoinBar';
import { CardGridSkeleton, EmptyState, ErrorState, TierMark } from '../components/StateBlocks';
import type { ServerStatus, TierGrade } from '../types/cardinal';

const REFRESH_INTERVAL_MS = 30_000;
const VALID_TIERS: TierGrade[] = ['S', 'A', 'B', 'C', 'D', 'U'];

function isTierGrade(value?: string): value is TierGrade {
  return Boolean(value && VALID_TIERS.includes(value as TierGrade));
}

function pingColor(ping?: number): string {
  if (ping === undefined) return 'text-[#8a94a6]';
  if (ping < 80) return 'text-[#22c55e]';
  if (ping <= 150) return 'text-[#eef1f6]';
  return 'text-[#ef4444]';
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

  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadStatus(true);
      }
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [loadStatus]);

  const capacityPct =
    status && status.max_players > 0
      ? Math.min(100, (status.player_count / status.max_players) * 100)
      : 0;

  const mapModeLabel =
    status?.online && (status.map || status.mode)
      ? [status.map, status.mode].filter(Boolean).join(' · ')
      : 'Idle in lobby';

  const connectedPlayers = status?.players ?? [];

  return (
    <section className="space-y-5">
      {error && !status ? (
        <ErrorState message={error} onRetry={() => void loadStatus(true)} />
      ) : (
        <div
          className={`anim-rise sheen-card sheen-intro rounded-xl p-5 sm:p-6 space-y-5 ${
            status?.online ? 'surface-featured' : 'surface-card'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    status?.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                  }`}
                />
                <span className={status?.online ? 'text-[#22c55e]' : 'text-[#ef4444]'}>
                  {status?.online ? 'Online' : 'Offline'}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-cardinal truncate leading-tight inline-block max-w-full">
                {status?.party_name || 'Cardinal'}
              </h1>
              <p className="text-xs text-[#8a94a6]">{mapModeLabel}</p>
            </div>

            <button
              type="button"
              disabled={refreshing || loading}
              onClick={() => void loadStatus(true)}
              aria-label="Refresh server status"
              className="inline-flex h-10 w-10 sm:h-9 sm:w-auto sm:px-3.5 items-center justify-center gap-1.5 rounded-lg border border-[#2c364c] bg-[#0f131b] text-xs font-medium text-[#eef1f6] hover:bg-[#151b26] cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 sm:h-3.5 sm:w-3.5 ${refreshing || loading ? 'animate-spin' : ''}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>

          {status && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-t border-[#1f2636] pt-4 text-xs">
              <div className="space-y-1.5">
                <p className="text-[#8a94a6]">Players</p>
                <p className="font-display tabular-nums text-xl font-bold text-[#eef1f6] leading-none">
                  {status.player_count}
                  {status.max_players > 0 && (
                    <span className="text-sm font-medium text-[#8a94a6]">
                      {' '}
                      / {status.max_players}
                    </span>
                  )}
                </p>
                {status.max_players > 0 && (
                  <div className="h-1.5 w-full max-w-[140px] rounded-full bg-[#151b26] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        status.online ? 'bg-[#3b82f6]' : 'bg-[#5f6b7e]'
                      }`}
                      style={{ width: `${capacityPct}%` }}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-[#8a94a6]">Tier Ladder</p>
                <p className="font-display text-base font-bold text-[#eef1f6] tabular-nums">
                  {status.active_tier_season
                    ? `Season ${status.active_tier_season}`
                    : status.tiers_enabled
                      ? 'Enabled'
                      : 'Paused'}
                </p>
                <p className="font-mono tabular-nums text-[11px] text-[#8a94a6]">
                  {status.ranked_players} ranked
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1">
                <p className="text-[#8a94a6]">Match State</p>
                <p className="font-display text-base font-bold text-[#eef1f6] truncate">
                  {status.online
                    ? status.active_match
                      ? 'Live Match'
                      : status.map
                        ? 'In Game'
                        : 'Lobby'
                    : 'Offline'}
                </p>
                {status.active_tournament && (
                  <p className="text-[11px] text-[#60a5fa]">Tournament active</p>
                )}
              </div>
            </div>
          )}

          {status?.online && status.active_match && (
            <div className="rounded-lg border border-[#3b82f6]/35 bg-[#3b82f6]/10 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
              <Trophy className="h-4 w-4 text-[#60a5fa] shrink-0" />
              <span className="font-semibold text-[#eef1f6] truncate">{status.active_match}</span>
            </div>
          )}

          <ServerJoinBar />
        </div>
      )}

      {/* Connected Players Cards */}
      <div className="anim-rise delay-1 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-[#eef1f6]">
            Connected Players
          </h2>
          <span className="font-mono tabular-nums text-xs text-[#8a94a6]">
            {connectedPlayers.length} online
          </span>
        </div>

        {loading && !status ? (
          <CardGridSkeleton count={3} />
        ) : !status?.online ? (
          <EmptyState title="Server offline" />
        ) : connectedPlayers.length === 0 ? (
          <EmptyState title="No players connected" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {connectedPlayers.map((player, idx) => {
              const showTag =
                Boolean(player.tag) &&
                player.tag!.toLowerCase() !== player.name.toLowerCase();
              const clickable = Boolean(player.account_id && player.account_id !== '***');

              return (
                <button
                  key={`${player.account_id ?? player.name}-${idx}`}
                  type="button"
                  disabled={!clickable}
                  onClick={() =>
                    clickable && player.account_id && openPlayerProfile(player.account_id)
                  }
                  className={`surface-card rounded-xl p-4 text-left flex items-center justify-between gap-3 ${
                    clickable ? 'sheen-card surface-card-hover cursor-pointer' : 'cursor-default'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isTierGrade(player.tier) ? (
                      <TierMark tier={player.tier} size="lg" />
                    ) : (
                      <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-md border border-[#1f2636] bg-[#151b26] font-mono text-xs text-[#8a94a6]">
                        {player.tier || '-'}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-[#eef1f6] truncate">
                        {player.name}
                      </p>
                      <p className="text-[11px] text-[#8a94a6] truncate">
                        {showTag ? `${player.tag} · ` : ''}
                        <span className={player.in_match ? 'text-[#22c55e]' : 'text-[#8a94a6]'}>
                          {player.in_match ? 'In Match' : 'Lobby'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <span
                    className={`font-mono tabular-nums text-xs font-medium shrink-0 ${pingColor(
                      player.ping
                    )}`}
                  >
                    {player.ping !== undefined ? `${Math.round(player.ping)} ms` : '-'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
