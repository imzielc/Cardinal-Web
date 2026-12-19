import { useEffect, useState } from 'react';
import { ArrowRight, Award, Trophy } from 'lucide-react';
import { pickDefaultSeasonId } from '../api/cardinal';
import { CardinalLogo } from '../components/CardinalEmblem';
import { ServerJoinBar } from '../components/ServerJoinBar';
import { TierMark } from '../components/StateBlocks';
import { useCardinal } from '../context/CardinalContext';
import type {
  HallOfFameEntry,
  SeasonSummary,
  TierPlayer,
} from '../types/cardinal';

export function HomeView({
  onOpenTournaments,
  onOpenSeason,
  onOpenTiers,
  onOpenArchive,
  onOpenServer,
}: {
  onOpenTournaments: () => void;
  onOpenSeason: (seasonId: string) => void;
  onOpenTiers: () => void;
  onOpenArchive: () => void;
  onOpenServer: () => void;
}) {
  const { client, cache, serverStatus, updateServerStatus, openPlayerProfile } =
    useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>(
    () => cache.current.seasons?.seasons ?? []
  );
  const [activeSeasonId, setActiveSeasonId] = useState<string>(
    () => cache.current.seasons?.active_season ?? ''
  );
  const [topThree, setTopThree] = useState<TierPlayer[]>(() => {
    const cached = cache.current.tiers['active|ALL||100'] ?? cache.current.tiers['active|ALL||3'];
    return cached?.players.slice(0, 3) ?? [];
  });
  const [rankedCount, setRankedCount] = useState<number | undefined>(() => {
    if (serverStatus?.ranked_players !== undefined) return serverStatus.ranked_players;
    const cached = cache.current.tiers['active|ALL||100'] ?? cache.current.tiers['active|ALL||3'];
    return cached?.total_players;
  });
  const [activeTierSeason, setActiveTierSeason] = useState<string>(
    () => serverStatus?.active_tier_season || cache.current.tierSeasons?.active_season || ''
  );
  const [recentChampions, setRecentChampions] = useState<HallOfFameEntry[]>(
    () => cache.current.hallOfFame?.slice(0, 2) ?? []
  );
  const [loading, setLoading] = useState(
    !cache.current.seasons || !cache.current.hallOfFame
  );

  useEffect(() => {
    if (serverStatus?.ranked_players !== undefined) {
      setRankedCount(serverStatus.ranked_players);
    }
    if (serverStatus?.active_tier_season) {
      setActiveTierSeason(serverStatus.active_tier_season);
    }
  }, [serverStatus]);

  useEffect(() => {
    if (!client.isConfigured) return;
    let cancelled = false;

    const tasks: Array<Promise<unknown>> = [];

    if (!cache.current.seasons) {
      tasks.push(
        client
          .getSeasonsData()
          .then((data) => {
            if (cancelled) return;
            cache.current.seasons = data;
            setSeasons(data.seasons);
            setActiveSeasonId(data.active_season);
          })
          .catch(() => undefined)
      );
    }

    const cachedTiers =
      cache.current.tiers['active|ALL||100'] ?? cache.current.tiers['active|ALL||3'];
    if (!cachedTiers) {
      tasks.push(
        client
          .getTiers({ limit: 3, tier: 'ALL', search: '' })
          .then((data) => {
            if (cancelled) return;
            cache.current.tiers['active|ALL||3'] = data;
            setTopThree(data.players.slice(0, 3));
            if (data.total_players !== undefined) {
              setRankedCount((prev) => prev ?? data.total_players);
            }
          })
          .catch(() => undefined)
      );
    }

    if (!cache.current.hallOfFame) {
      tasks.push(
        client
          .getHallOfFame()
          .then((data) => {
            if (cancelled) return;
            cache.current.hallOfFame = data;
            setRecentChampions(data.slice(0, 2));
          })
          .catch(() => undefined)
      );
    }

    if (!serverStatus) {
      tasks.push(
        client
          .getServerStatus()
          .then((data) => {
            if (cancelled) return;
            updateServerStatus(data);
          })
          .catch(() => undefined)
      );
    }

    if (tasks.length === 0) {
      setLoading(false);
      return;
    }

    void Promise.allSettled(tasks).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [client, cache, serverStatus, updateServerStatus]);

  const featuredSeasonId = cache.current.seasons
    ? pickDefaultSeasonId(cache.current.seasons)
    : seasons[0]?.id ?? '';
  const featuredSeason =
    seasons.find((s) => s.id === featuredSeasonId) ?? seasons[0] ?? null;
  const isFeaturedActive = Boolean(
    featuredSeason &&
      activeSeasonId &&
      activeSeasonId !== '0' &&
      featuredSeason.id === activeSeasonId
  );

  const capacityPct =
    serverStatus && serverStatus.max_players > 0
      ? Math.min(100, (serverStatus.player_count / serverStatus.max_players) * 100)
      : 0;

  const mapModeLabel =
    serverStatus?.online && (serverStatus.map || serverStatus.mode)
      ? [serverStatus.map, serverStatus.mode].filter(Boolean).join(' · ')
      : 'Idle in lobby';

  return (
    <div className="space-y-6">
      {/* 1. Hero + One-Tap Server Join Strip */}
      <section className="surface-banner rounded-xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            <CardinalLogo size="lg" />
            <div className="min-w-0">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#eef1f6] leading-none">
                Cardinal
              </h1>
              <p className="mt-1.5 text-sm text-[#8a94a6]">
                Competitive BombSquad tournaments and ranked tiers
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenTournaments}
              className="flex-1 sm:flex-initial h-10 px-4 rounded-lg bg-[#3b82f6] hover:bg-[#2563eb] text-sm font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              View Tournaments
            </button>
            <button
              type="button"
              onClick={onOpenTiers}
              className="flex-1 sm:flex-initial h-10 px-4 rounded-lg border border-[#2c364c] bg-[#0f131b] hover:bg-[#151b26] text-sm font-medium text-[#eef1f6] whitespace-nowrap cursor-pointer transition-colors"
            >
              Tier Ladder
            </button>
          </div>
        </div>

        <ServerJoinBar />
      </section>

      {/* 2. Unique Overview Metrics (never repeated elsewhere on Home) */}
      <section aria-label="Overview" className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="surface-card rounded-xl p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs text-[#8a94a6]">Total Seasons</p>
          <p className="mt-1 font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#eef1f6] leading-none">
            {seasons.length > 0 ? seasons.length : loading ? '-' : '0'}
          </p>
        </div>

        <div className="surface-card rounded-xl p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs text-[#8a94a6]">Ranked Players</p>
          <p className="mt-1 font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#eef1f6] leading-none">
            {rankedCount !== undefined ? rankedCount : loading ? '-' : '0'}
          </p>
        </div>

        <div className="surface-card rounded-xl p-3.5 sm:p-5">
          <p className="text-[11px] sm:text-xs text-[#8a94a6]">Tier Season</p>
          <p className="mt-1 font-display tabular-nums text-2xl sm:text-3xl font-bold text-[#60a5fa] leading-none">
            {activeTierSeason ? `#${activeTierSeason}` : '-'}
          </p>
        </div>
      </section>

      {/* 3. Featured Season + Live Server (2-col on desktop, stacked on mobile) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Featured Tournament Card */}
        <article
          className={`rounded-xl p-5 flex flex-col justify-between gap-4 ${
            isFeaturedActive ? 'surface-featured' : 'surface-card'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#8a94a6]">
                {isFeaturedActive ? 'Active Tournament' : 'Latest Tournament'}
              </span>
              {featuredSeason && (
                <span
                  className={`font-medium ${
                    featuredSeason.raw_status === 'COMPLETED'
                      ? 'text-[#22c55e]'
                      : isFeaturedActive
                        ? 'text-[#60a5fa]'
                        : 'text-[#8a94a6]'
                  }`}
                >
                  {featuredSeason.status}
                </span>
              )}
            </div>

            {featuredSeason ? (
              <>
                <div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#eef1f6] tracking-tight">
                    {featuredSeason.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#8a94a6]">
                    {[
                      featuredSeason.series,
                      featuredSeason.mode,
                      featuredSeason.type,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Tournament bracket'}
                  </p>
                </div>

                {featuredSeason.team_count !== undefined && (
                  <p className="font-mono tabular-nums text-xs text-[#8a94a6] border-t border-[#1f2636] pt-3">
                    {featuredSeason.team_count} teams competing
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-[#8a94a6]">
                {loading ? 'Loading tournament...' : 'No tournament recorded yet.'}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end border-t border-[#1f2636] pt-3">
            <button
              type="button"
              onClick={() =>
                featuredSeason ? onOpenSeason(featuredSeason.id) : onOpenTournaments()
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] cursor-pointer"
            >
              <span>{featuredSeason ? 'Continue to Season' : 'Browse Tournaments'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>

        {/* Live Server Card */}
        <article className="surface-card rounded-xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#8a94a6]">Live Server</span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    serverStatus?.online ? 'bg-[#22c55e]' : 'bg-[#ef4444]'
                  }`}
                />
                <span
                  className={serverStatus?.online ? 'text-[#22c55e]' : 'text-[#ef4444]'}
                >
                  {serverStatus ? (serverStatus.online ? 'Online' : 'Offline') : 'Checking'}
                </span>
              </span>
            </div>

            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#eef1f6] tracking-tight truncate">
                  {serverStatus?.party_name || 'Cardinal'}
                </h2>
                <p className="mt-1 text-xs text-[#8a94a6] truncate">{mapModeLabel}</p>
              </div>

              {serverStatus && (
                <p className="font-display tabular-nums text-xl font-bold text-[#eef1f6] shrink-0">
                  {serverStatus.player_count}
                  {serverStatus.max_players > 0 && (
                    <span className="text-sm font-medium text-[#8a94a6]">
                      /{serverStatus.max_players}
                    </span>
                  )}
                </p>
              )}
            </div>

            {serverStatus && serverStatus.max_players > 0 && (
              <div className="h-1.5 w-full rounded-full bg-[#151b26] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    serverStatus.online ? 'bg-[#3b82f6]' : 'bg-[#5f6b7e]'
                  }`}
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            )}

            {serverStatus?.online && serverStatus.active_match && (
              <div className="rounded-lg border border-[#3b82f6]/35 bg-[#3b82f6]/10 px-3 py-2 flex items-center gap-2 text-xs">
                <Trophy className="h-3.5 w-3.5 text-[#60a5fa] shrink-0" />
                <span className="font-medium text-[#eef1f6] truncate">
                  {serverStatus.active_match}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end border-t border-[#1f2636] pt-3">
            <button
              type="button"
              onClick={onOpenServer}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] cursor-pointer"
            >
              <span>Open Server</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </article>
      </section>

      {/* 4. Top 3 Ranked Preview */}
      {topThree.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#eef1f6]">
              Top Ranked
            </h2>
            <button
              type="button"
              onClick={onOpenTiers}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] cursor-pointer"
            >
              <span>Full Ladder</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch md:items-end">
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

              const surfaceClass = isFirst
                ? 'surface-champion hover:border-[#d9a441]/60 md:order-2 md:py-5'
                : isSecond
                  ? 'surface-silver hover:border-[#cbd5e1]/45 md:order-1'
                  : 'surface-bronze hover:border-[#c89266]/45 md:order-3';

              const rankAccent = isFirst
                ? 'text-[#e8c16f]'
                : isSecond
                  ? 'text-[#d2dbe8]'
                  : 'text-[#c89870]';

              return (
                <button
                  key={`${p.account_id}-home-${rank}`}
                  type="button"
                  onClick={() => openPlayerProfile(p.account_id, { ...p, rank })}
                  className={`w-full rounded-xl p-4 text-left flex flex-col justify-between gap-3 cursor-pointer transition-colors ${surfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-display text-sm font-bold tabular-nums ${rankAccent}`}
                    >
                      {isFirst ? (
                        <Trophy className="h-4 w-4 shrink-0" />
                      ) : (
                        <Award className="h-4 w-4 shrink-0" />
                      )}
                      #{rank}
                    </span>
                    <TierMark tier={p.tier} size={isFirst ? 'lg' : 'sm'} />
                  </div>

                  <div className="flex items-end justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-base font-bold text-[#eef1f6] truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-[#8a94a6] mt-0.5">
                        {p.wins !== undefined || p.losses !== undefined
                          ? `${p.wins ?? 0}-${p.losses ?? 0}`
                          : `${p.games}G`}
                        {p.win_rate !== undefined ? ` · ${p.win_rate}%` : ''}
                        {` · K/D ${kdText}`}
                      </p>
                    </div>
                    <span
                      className={`font-display tabular-nums font-bold leading-none shrink-0 ${
                        isFirst ? 'text-2xl text-[#e8c16f]' : 'text-xl text-[#eef1f6]'
                      }`}
                    >
                      {p.rating}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Recent Champions */}
      {recentChampions.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-[#eef1f6]">
              Recent Champions
            </h2>
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] cursor-pointer"
            >
              <span>View Archive</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recentChampions.map((entry, idx) => {
              const missing =
                !entry.champion_team ||
                entry.champion_team.toLowerCase() === 'no champion recorded';
              return (
                <button
                  key={`${entry.season_id}-${idx}`}
                  type="button"
                  onClick={() => onOpenSeason(entry.season_id)}
                  className={`rounded-xl p-4 sm:p-5 text-left flex items-center justify-between gap-4 cursor-pointer transition-colors ${
                    missing
                      ? 'surface-card surface-card-hover'
                      : 'surface-champion hover:border-[#d9a441]/60'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs text-[#8a94a6]">
                      {[entry.season_name, entry.date].filter(Boolean).join(' · ')}
                    </p>
                    <p
                      className={`font-display text-lg font-bold truncate ${
                        missing ? 'text-[#8a94a6]' : 'text-[#e8c16f]'
                      }`}
                    >
                      {missing ? 'No champion recorded' : entry.champion_team}
                    </p>
                    {entry.mvp && (
                      <p className="text-xs text-[#8a94a6] truncate">MVP {entry.mvp}</p>
                    )}
                  </div>

                  {!missing && (
                    <Trophy className="h-5 w-5 text-[#e8c16f] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
