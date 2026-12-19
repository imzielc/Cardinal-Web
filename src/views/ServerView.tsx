import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TierMark } from '../components/StateBlocks';
import type { ServerStatus, TierGrade } from '../types/cardinal';

const REFRESH_INTERVAL_MS = 30_000;
const VALID_TIERS: TierGrade[] = ['S', 'A', 'B', 'C', 'D', 'U'];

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

  const playerCountLabel = status
    ? status.max_players > 0
      ? `${status.player_count} / ${status.max_players}`
      : String(status.player_count)
    : '-';

  const mapModeLabel =
    status?.online && (status.map || status.mode)
      ? [status.map, status.mode].filter(Boolean).join(' · ')
      : 'Idle in lobby';

  const connectedPlayers = status?.players ?? [];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">Server</h1>
        <button
          type="button"
          disabled={refreshing || loading}
          onClick={() => void loadStatus(true)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#232833] bg-[#111419] px-3 text-xs font-medium text-[#8b93a1] hover:text-[#e6e8ec] hover:bg-[#161a21] cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing || loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && !status ? (
        <ErrorState message={error} onRetry={() => void loadStatus(true)} />
      ) : (
        <div className="rounded-lg border border-[#232833] bg-[#111419] px-4 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#e6e8ec]">
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${
                  status?.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                }`}
              />
              {status?.online ? 'Online' : 'Offline'}
            </span>

            <span className="text-[#e6e8ec] font-medium">
              {status?.party_name || 'Cardinal'}
            </span>

            <span className="font-mono tabular-nums text-[#8b93a1]">
              {playerCountLabel} players
            </span>

            <span className="text-[#8b93a1]">{mapModeLabel}</span>

            {status && (
              <span className="text-[#8b93a1] sm:ml-auto tabular-nums">
                {status.active_tier_season
                  ? `Tier Season ${status.active_tier_season} · ${status.ranked_players} ranked`
                  : `${status.ranked_players} ranked`}
              </span>
            )}
          </div>

          {status?.online && status.active_match && (
            <div className="border-t border-[#232833] pt-2 text-xs flex flex-wrap items-center gap-2">
              <span className="text-[#3b82f6] font-medium">Active Match:</span>
              <span className="text-[#e6e8ec]">{status.active_match}</span>
            </div>
          )}
        </div>
      )}

      <div className="space-y-2">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8b93a1]">
          Connected Players ({connectedPlayers.length})
        </h2>

        {!status?.online ? (
          <EmptyState title="Server offline" />
        ) : connectedPlayers.length === 0 ? (
          <EmptyState title="No players connected" />
        ) : (
          <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                    <th className="py-2.5 pl-4 pr-3">Player</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell">Tag</th>
                    <th className="py-2.5 px-3 w-16">Tier</th>
                    <th className="py-2.5 px-3">Location</th>
                    <th className="py-2.5 pl-3 pr-4 text-right w-20">Ping</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232833] text-xs">
                  {connectedPlayers.map((player, idx) => {
                    const showTag =
                      Boolean(player.tag) &&
                      player.tag!.toLowerCase() !== player.name.toLowerCase();
                    const clickable = Boolean(player.account_id && player.account_id !== '***');

                    return (
                      <tr
                        key={`${player.account_id ?? player.name}-${idx}`}
                        onClick={() =>
                          clickable && player.account_id && openPlayerProfile(player.account_id)
                        }
                        className={clickable ? 'hover:bg-[#161a21] cursor-pointer' : ''}
                      >
                        <td className="py-2.5 pl-4 pr-3 font-medium text-[#e6e8ec]">
                          {player.name}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[#8b93a1] hidden sm:table-cell">
                          {showTag ? player.tag : '-'}
                        </td>
                        <td className="py-2.5 px-3">
                          {isTierGrade(player.tier) ? (
                            <TierMark tier={player.tier} />
                          ) : player.tier ? (
                            <span className="font-mono text-[#8b93a1]">{player.tier}</span>
                          ) : (
                            <span className="text-[#8b93a1]">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={player.in_match ? 'text-[#22c55e]' : 'text-[#8b93a1]'}>
                            {player.in_match ? 'In Match' : 'Lobby'}
                          </span>
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-[#8b93a1]">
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
    </section>
  );
}
