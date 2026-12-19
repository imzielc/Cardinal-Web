import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatEnumLabel, isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import type { PlayerProfile } from '../types/cardinal';
import { TierMark, getTierMeta } from './StateBlocks';

export function PlayerProfileModal() {
  const { client, playerProfileRequest, closePlayerProfile } = useCardinal();

  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFoundId, setNotFoundId] = useState<string | null>(null);

  useEffect(() => {
    if (!playerProfileRequest) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePlayerProfile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playerProfileRequest, closePlayerProfile]);

  useEffect(() => {
    if (!playerProfileRequest) {
      setProfile(null);
      setError(null);
      setNotFoundId(null);
      return;
    }

    let cancelled = false;
    const targetId = playerProfileRequest.accountId;

    setLoading(true);
    setError(null);
    setNotFoundId(null);
    setProfile(
      playerProfileRequest.preview
        ? {
            account_id: playerProfileRequest.preview.account_id || targetId,
            name: playerProfileRequest.preview.name,
            tag: playerProfileRequest.preview.tag,
            tier: playerProfileRequest.preview,
            tournaments: [],
            raw: {},
          }
        : null
    );

    client
      .getPlayerProfile(targetId)
      .then((res) => {
        if (cancelled) return;
        const previewRank = playerProfileRequest.preview?.rank;
        if (res.tier && !res.tier.rank && previewRank) {
          res.tier.rank = previewRank;
        }
        setProfile(res);
      })
      .catch((err) => {
        if (cancelled) return;
        if (isNotFoundError(err)) {
          if (!playerProfileRequest.preview) {
            setProfile(null);
            setNotFoundId(targetId);
          }
        } else if (!playerProfileRequest.preview) {
          setProfile(null);
          setError(err instanceof Error ? err.message : `Could not load ${targetId}.`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [client, playerProfileRequest]);

  if (!playerProfileRequest) return null;

  const tier = profile?.tier ?? null;
  const kdText =
    tier?.kd !== undefined
      ? tier.kd.toFixed(2)
      : tier?.kills !== undefined && tier?.deaths !== undefined
        ? tier.deaths > 0
          ? (tier.kills / tier.deaths).toFixed(2)
          : String(tier.kills)
        : undefined;

  return (
    <div
      onClick={closePlayerProfile}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Player Profile"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-lg border border-[#232833] bg-[#111419] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#232833] px-4 py-3 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#8b93a1]">
            <span className="font-semibold text-[#e6e8ec]">Player</span>
            {profile?.tier_season && (
              <>
                <span>·</span>
                <span className="font-mono">Tier Season {profile.tier_season}</span>
              </>
            )}
          </div>
          <button
            type="button"
            aria-label="Close player profile"
            onClick={closePlayerProfile}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8b93a1] hover:bg-[#161a21] hover:text-[#e6e8ec] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {notFoundId ? (
            <div className="py-6 text-center">
              <p className="text-sm font-medium text-[#e6e8ec]">
                No profile for <span className="font-mono">{notFoundId}</span>
              </p>
            </div>
          ) : error ? (
            <p className="py-6 text-xs text-[#ef4444] text-center">{error}</p>
          ) : !profile && loading ? (
            <div className="py-6 space-y-3 animate-pulse">
              <div className="h-5 w-40 rounded bg-[#161a21]" />
              <div className="h-3 w-full rounded bg-[#161a21]" />
              <div className="h-12 w-full rounded bg-[#161a21]" />
            </div>
          ) : profile ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {tier && <TierMark tier={tier.tier} size="lg" />}
                    <h2 className="text-lg font-semibold text-[#e6e8ec] truncate">
                      {profile.name}
                      {profile.tag && (
                        <span className="ml-1.5 font-mono text-xs text-[#8b93a1]">
                          [{profile.tag}]
                        </span>
                      )}
                    </h2>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8b93a1]">
                    <span className="font-mono">{profile.account_id}</span>
                    {tier?.archetype && (
                      <>
                        <span>·</span>
                        <span className="text-[#e6e8ec]">{tier.archetype}</span>
                      </>
                    )}
                    {tier?.streak !== undefined && tier.streak >= 3 && (
                      <>
                        <span>·</span>
                        <span className="text-[#22c55e] font-mono tabular-nums">
                          {tier.streak}W streak
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {tier && (
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-xl font-semibold text-[#e6e8ec]">
                      {tier.rating}
                    </div>
                    {tier.rank && (
                      <div className="font-mono tabular-nums text-xs text-[#8b93a1]">
                        Rank #{tier.rank}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {tier ? (
                <div className="space-y-4">
                  {tier.tier === 'U' ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#8b93a1]">
                        <span>Placement games</span>
                        <span className="font-mono tabular-nums text-[#e6e8ec]">
                          {Math.min(tier.calibration_games ?? tier.games, 5)} / 5
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded bg-[#161a21] overflow-hidden">
                        <div
                          className={`h-full ${getTierMeta(tier.tier).bar}`}
                          style={{
                            width: `${Math.min(100, ((tier.calibration_games ?? tier.games) / 5) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ) : tier.tier !== 'S' &&
                    tier.next_tier &&
                    tier.next_tier_points !== null &&
                    tier.next_tier_points !== undefined ? (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#8b93a1]">
                        <span className="tabular-nums">
                          {Math.round(tier.next_tier_points)} to {tier.next_tier}
                        </span>
                        <span className="font-mono tabular-nums text-[#e6e8ec]">
                          {tier.next_tier_threshold !== null && tier.next_tier_threshold !== undefined
                            ? `${tier.rating} / ${tier.next_tier_threshold}`
                            : tier.rating}
                        </span>
                      </div>
                      {tier.next_tier_threshold !== null &&
                        tier.next_tier_threshold !== undefined &&
                        tier.next_tier_threshold > 0 && (
                          <div className="h-1.5 w-full rounded bg-[#161a21] overflow-hidden">
                            <div
                              className={`h-full ${getTierMeta(tier.tier).bar}`}
                              style={{
                                width: `${Math.min(100, Math.max(4, (tier.rating / tier.next_tier_threshold) * 100))}%`,
                              }}
                            />
                          </div>
                        )}
                    </div>
                  ) : null}

                  <dl className="grid grid-cols-3 gap-x-4 gap-y-3 border-t border-[#232833] pt-4 text-xs">
                    <div>
                      <dt className="text-[#8b93a1]">Best Tier</dt>
                      <dd className="mt-1 font-mono text-sm font-medium text-[#e6e8ec]">
                        {tier.best_tier ?? tier.tier}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8b93a1]">Games</dt>
                      <dd className="mt-1 font-mono tabular-nums text-sm font-medium text-[#e6e8ec]">
                        {tier.games}
                        {tier.wins !== undefined && tier.losses !== undefined && (
                          <span className="ml-1.5 text-[11px] font-normal text-[#8b93a1]">
                            {tier.wins}W-{tier.losses}L
                          </span>
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8b93a1]">Win %</dt>
                      <dd className="mt-1 font-mono tabular-nums text-sm font-medium text-[#e6e8ec]">
                        {tier.win_rate !== undefined ? `${tier.win_rate}%` : '-'}
                      </dd>
                    </div>
                    {kdText !== undefined && (
                      <div>
                        <dt className="text-[#8b93a1]">K/D</dt>
                        <dd className="mt-1 font-mono tabular-nums text-sm font-medium text-[#e6e8ec]">
                          {kdText}
                        </dd>
                      </div>
                    )}
                    {tier.kills !== undefined && (
                      <div>
                        <dt className="text-[#8b93a1]">Kills / Deaths</dt>
                        <dd className="mt-1 font-mono tabular-nums text-sm font-medium text-[#e6e8ec]">
                          {tier.kills} / {tier.deaths ?? 0}
                        </dd>
                      </div>
                    )}
                    {tier.clutches !== undefined && (
                      <div>
                        <dt className="text-[#8b93a1]">Clutches</dt>
                        <dd className="mt-1 font-mono tabular-nums text-sm font-medium text-[#e6e8ec]">
                          {tier.clutches}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              ) : (
                <p className="text-xs text-[#8b93a1] border-t border-[#232833] pt-3">
                  No tier record yet.
                </p>
              )}

              <div className="border-t border-[#232833] pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-[#8b93a1]">
                    Tournaments
                  </h3>
                  {loading && <span className="text-[11px] text-[#8b93a1]">Loading...</span>}
                </div>

                {profile.tournaments.length === 0 ? (
                  <p className="text-xs text-[#8b93a1]">
                    {loading ? 'Loading records...' : 'No tournament history.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#232833] border-t border-[#232833]">
                    {profile.tournaments.map((t, idx) => (
                      <div
                        key={`${t.season_id}-${idx}`}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-medium text-[#e6e8ec]">
                            <span>Season {t.season_id}</span>
                            {t.placement ? (
                              <span className="font-mono tabular-nums text-[#3b82f6]">
                                #{t.placement}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[#8b93a1] truncate">
                            {[
                              t.team || 'Solo',
                              formatEnumLabel(t.type),
                              formatEnumLabel(t.mode),
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>

                        {t.stats && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono tabular-nums text-[#8b93a1] shrink-0">
                            {t.stats.kills !== undefined && (
                              <span>
                                Kills / Deaths: {t.stats.kills}/{t.stats.deaths ?? 0}
                              </span>
                            )}
                            {t.stats.rank !== undefined && (
                              <span className="text-[#3b82f6]">Stat Rank #{t.stats.rank}</span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
