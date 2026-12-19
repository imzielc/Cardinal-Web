import { useEffect, useState } from 'react';
import { ArrowRight, Award, Trophy } from 'lucide-react';
import { useCardinal } from '../context/CardinalContext';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { ChampionCrest } from '../components/CardinalEmblem';
import { TierMark } from '../components/StateBlocks';
import type {
  HallOfFameEntry,
  SeasonSummary,
  TierPlayer,
} from '../types/cardinal';

function AnimatedCount({
  value,
  fallback = '-',
  className = '',
}: {
  value: number | undefined;
  fallback?: string;
  className?: string;
}) {
  const animated = useAnimatedNumber(value, 700);
  if (animated === undefined) return <span className={className}>{fallback}</span>;
  return <span className={className}>{animated}</span>;
}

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
  const [topThree, setTopThree] = useState<TierPlayer[]>(() => {
    const cached =
      cache.current.tiers['active|ALL||100'] ?? cache.current.tiers['active|ALL||3'];
    return cached?.players.slice(0, 3) ?? [];
  });
  const [rankedCount, setRankedCount] = useState<number | undefined>(() => {
    if (serverStatus?.ranked_players !== undefined) return serverStatus.ranked_players;
    const cached =
      cache.current.tiers['active|ALL||100'] ?? cache.current.tiers['active|ALL||3'];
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

  const capacityRatio =
    serverStatus && serverStatus.max_players > 0
      ? Math.min(1, serverStatus.player_count / serverStatus.max_players)
      : 0;

  const mapModeLabel =
    serverStatus?.online && (serverStatus.map || serverStatus.mode)
      ? [serverStatus.map, serverStatus.mode].filter(Boolean).join(' · ')
      : 'Idle in lobby';

  const totalSeasonsValue = seasons.length > 0 ? seasons.length : loading ? undefined : 0;
  const animatedPlayers = useAnimatedNumber(serverStatus?.player_count, 580);
  const animatedRanked = useAnimatedNumber(rankedCount, 720);

  return (
    <div className="space-y-7 sm:space-y-9">
      {/* 1. Welcome Greeting Hero (no logo, no title card lockup, no IP/port) */}
      <section className="pt-3 sm:pt-7 pb-1 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div className="max-w-2xl mx-auto sm:mx-0">
            <h1 className="welcome-headline font-display font-bold tracking-tight leading-[1.03] text-[clamp(2.2rem,5.2vw,3.55rem)]">
              Welcome to Cardinals
            </h1>
            <p className="anim-rise delay-1 mt-3 text-sm sm:text-base text-[#8a94a6] leading-relaxed">
              Live server action, tournament champions, and ranked standings.
            </p>
          </div>

          <div className="anim-rise delay-2 flex justify-center sm:justify-end shrink-0">
            <button
              type="button"
              onClick={onOpenTournaments}
              className="sheen-card inline-flex h-11 sm:h-10 items-center justify-center gap-2 rounded-lg bg-[#3b82f6] hover:bg-[#2563eb] px-5 text-sm font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              <span>View Tournaments</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. Live Server Spotlight */}
      <section className="anim-rise delay-2">
        <article
          className={`sheen-card sheen-intro rounded-xl p-5 sm:p-6 ${
            serverStatus?.online ? 'surface-featured' : 'surface-card'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#8a94a6]">Live Server</span>
                <span aria-hidden="true" className="text-[#2c364c]">·</span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      serverStatus?.online
                        ? 'bg-[#22c55e]'
                        : serverStatus
                          ? 'bg-[#ef4444]'
                          : 'bg-[#5f6b7e]'
                    }`}
                  />
                  <span
                    className={
                      serverStatus?.online
                        ? 'text-[#22c55e]'
                        : serverStatus
                          ? 'text-[#ef4444]'
                          : 'text-[#8a94a6]'
                    }
                  >
                    {serverStatus
                      ? serverStatus.online
                        ? 'Online'
                        : 'Offline'
                      : 'Checking'}
                  </span>
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#eef1f6] truncate leading-tight">
                {serverStatus?.party_name || 'Cardinal'}
              </h2>
              <p className="text-xs sm:text-sm text-[#8a94a6] truncate">{mapModeLabel}</p>
            </div>

            <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 shrink-0 pt-3 sm:pt-0 border-t sm:border-t-0 border-[#1f2636]">
              <div className="sm:text-right">
                <p className="text-[11px] text-[#8a94a6] leading-none">Players Online</p>
                <p className="mt-1.5 font-display tabular-nums text-3xl sm:text-4xl font-bold text-[#eef1f6] leading-none">
                  {serverStatus ? animatedPlayers ?? serverStatus.player_count : '-'}
                  {serverStatus && serverStatus.max_players > 0 && (
                    <span className="text-base sm:text-lg font-medium text-[#8a94a6]">
                      /{serverStatus.max_players}
                    </span>
                  )}
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenServer}
                className="inline-flex h-10 sm:h-8 items-center gap-1.5 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>Open Server</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {serverStatus && serverStatus.max_players > 0 && (
            <div className="mt-4 h-1.5 w-full rounded-full bg-[#151b26] overflow-hidden">
              <div
                className={`h-full w-full origin-left rounded-full transition-transform duration-700 ease-out ${
                  serverStatus.online ? 'bg-[#3b82f6]' : 'bg-[#5f6b7e]'
                }`}
                style={{ transform: `scaleX(${capacityRatio})` }}
              />
            </div>
          )}

          {serverStatus?.online && serverStatus.active_match && (
            <div className="mt-4 border-t border-[#1f2636] pt-3.5 flex items-center gap-2 text-xs">
              <Trophy className="h-3.5 w-3.5 text-[#60a5fa] shrink-0" />
              <span className="font-medium text-[#eef1f6] truncate">
                {serverStatus.active_match}
              </span>
            </div>
          )}
        </article>
      </section>

      {/* 3. Legacy Row: Total Seasons + Hall of Fame Champions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Total Seasons Counter Card */}
        <article className="anim-rise delay-3 sheen-card surface-card rounded-xl p-5 sm:p-6 lg:col-span-4 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-[#8a94a6]">Total Seasons</p>
            <p className="font-display tabular-nums text-5xl sm:text-6xl font-bold tracking-tight text-[#eef1f6] leading-none pt-1">
              <AnimatedCount value={totalSeasonsValue} fallback="-" />
            </p>
          </div>

          <p className="text-xs text-[#8a94a6] border-t border-[#1f2636] pt-3">
            Recorded tournament seasons
          </p>
        </article>

        {/* Hall of Fame Recent Champions */}
        <div className="anim-rise delay-3 lg:col-span-8 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#eef1f6]">
              Hall of Fame
            </h2>
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex h-8 items-center gap-1 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] whitespace-nowrap cursor-pointer transition-colors"
            >
              <span>View Archive</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {recentChampions.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
              {recentChampions.map((entry, idx) => {
                const missing =
                  !entry.champion_team ||
                  entry.champion_team.toLowerCase() === 'no champion recorded';
                return (
                  <button
                    key={`${entry.season_id}-${idx}`}
                    type="button"
                    onClick={() => onOpenSeason(entry.season_id)}
                    className={`sheen-card rounded-xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer min-h-[128px] ${
                      missing
                        ? 'surface-card surface-card-hover'
                        : 'surface-champion sheen-gold hover:border-[#d9a441]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-[#8a94a6]">
                      <span className="truncate">
                        {[entry.season_name, entry.date].filter(Boolean).join(' · ')}
                      </span>
                      {!missing && (
                        <ChampionCrest className="h-4 w-4 shrink-0" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`font-display text-xl font-bold truncate leading-snug ${
                          missing ? 'text-[#8a94a6]' : 'text-champion'
                        }`}
                      >
                        {missing ? 'No champion recorded' : entry.champion_team}
                      </p>
                      {entry.mvp && (
                        <p className="mt-1 text-xs text-[#8a94a6] truncate">
                          MVP {entry.mvp}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="surface-card rounded-xl p-6 flex-1 flex items-center justify-center text-xs text-[#8a94a6]">
              {loading ? 'Loading champions...' : 'No completed seasons recorded yet.'}
            </div>
          )}
        </div>
      </section>

      {/* 4. Top Ranked Tier & Tier Season */}
      {topThree.length > 0 && (
        <section className="anim-rise delay-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="font-display text-base sm:text-lg font-bold text-[#eef1f6]">
                Top Ranked
              </h2>
              {(activeTierSeason || rankedCount !== undefined) && (
                <div className="flex items-center gap-2 text-xs text-[#8a94a6] tabular-nums">
                  {activeTierSeason && <span>Tier Season #{activeTierSeason}</span>}
                  {activeTierSeason && rankedCount !== undefined && (
                    <span aria-hidden="true" className="text-[#2c364c]">·</span>
                  )}
                  {rankedCount !== undefined && (
                    <span>{animatedRanked ?? rankedCount} ranked</span>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenTiers}
              className="inline-flex h-8 items-center gap-1 text-xs font-semibold text-[#60a5fa] hover:text-[#93c5fd] whitespace-nowrap cursor-pointer transition-colors"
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
                ? 'surface-champion sheen-gold hover:border-[#d9a441]/60 md:order-2 md:py-6'
                : isSecond
                  ? 'surface-silver sheen-silver hover:border-[#cbd5e1]/45 md:order-1'
                  : 'surface-bronze sheen-bronze hover:border-[#c89266]/45 md:order-3';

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
                  className={`sheen-card w-full rounded-xl p-4 sm:p-5 text-left flex flex-col justify-between gap-4 cursor-pointer min-h-[116px] ${surfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-display text-sm font-bold tabular-nums ${rankAccent}`}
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
                      <p className={`font-display text-base font-bold truncate ${isFirst ? 'text-cardinal' : 'text-[#eef1f6]'}`}>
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
                    <AnimatedCount
                      value={p.rating}
                      fallback="-"
                      className={`font-display tabular-nums font-bold leading-none shrink-0 ${
                        isFirst ? 'text-3xl text-champion' : 'text-2xl text-[#eef1f6]'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
