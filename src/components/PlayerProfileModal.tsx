import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { formatEnumLabel, isNotFoundError } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { PlayerProfile } from '../types/cardinal';
import { TierMark, getTierMeta } from './StateBlocks';

export function PlayerProfileModal() {
  const { client, playerProfileRequest, closePlayerProfile } = useCardinal();
  useBodyScrollLock(Boolean(playerProfileRequest));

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
  const isSTier = tier?.tier === 'S';
  const kdText =
    tier?.kd !== undefined
      ? tier.kd.toFixed(2)
      : tier?.kills !== undefined && tier?.deaths !== undefined
        ? tier.deaths > 0
          ? (tier.kills / tier.deaths).toFixed(2)
          : String(tier.kills)
        : undefined;

  const lastAppearance = profile?.last_appearance ?? tier?.last_played;

  return (
    <div
      onClick={closePlayerProfile}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 overscroll-contain anim-fade"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Player Profile"
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl overflow-hidden anim-pop pb-safe ${
          isSTier ? 'surface-champion' : 'surface-banner'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#1f2636] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#8a94a6]">
            <span className="font-display font-semibold text-[#eef1f6]">Player Card</span>
            {profile?.tier_season && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Season {profile.tier_season}</span>
              </>
            )}
          </div>
          <button
            type="button"
            aria-label="Close player profile"
            onClick={closePlayerProfile}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8a94a6] hover:bg-[#151b26] hover:text-[#eef1f6] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto overscroll-contain space-y-5">
          {notFoundId ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-[#eef1f6]">
                No profile for <span className="font-mono">{notFoundId}</span>
              </p>
            </div>
          ) : error ? (
            <p className="py-8 text-xs text-[#ef4444] text-center">{error}</p>
          ) : !profile && loading ? (
            <div className="py-6 space-y-3 animate-pulse">
              <div className="h-6 w-44 rounded bg-[#151b26]" />
              <div className="h-3 w-full rounded bg-[#151b26]" />
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="h-14 rounded-lg bg-[#151b26]" />
                <div className="h-14 rounded-lg bg-[#151b26]" />
                <div className="h-14 rounded-lg bg-[#151b26]" />
              </div>
            </div>
          ) : profile ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {tier && <TierMark tier={tier.tier} size="lg" />}
                    <h2 className="font-display text-xl font-bold text-[#eef1f6] truncate">
                      {profile.name}
                    </h2>
                    {profile.tag && (
                      <span className="font-mono text-xs text-[#8a94a6]">[{profile.tag}]</span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8a94a6]">
                    <span className="font-mono tabular-nums">{profile.account_id}</span>
                    {tier?.archetype && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#eef1f6] font-medium">{tier.archetype}</span>
                      </>
                    )}
                    {tier?.streak !== undefined && tier.streak >= 3 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#22c55e] font-mono tabular-nums">
                          {tier.streak}W streak
                        </span>
                      </>
                    )}
                  </div>
                  {lastAppearance && (
                    <p className="mt-1 text-xs text-[#8a94a6] tabular-nums">
                      Last appearance: <span className="font-mono text-[#eef1f6]">{lastAppearance}</span>
                    </p>
                  )}
                </div>

                {tier && (
                  <div className="text-right shrink-0">
                    <div
                      className={`font-display tabular-nums text-2xl font-bold leading-none ${
                        isSTier ? 'text-[#e8c16f]' : 'text-[#eef1f6]'
                      }`}
                    >
                      {tier.rating}
                    </div>
                    {tier.rank && (
                      <div className="mt-1 font-mono tabular-nums text-xs text-[#8a94a6]">
                        Rank #{tier.rank}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {tier ? (
                <div className="space-y-4">
                  {tier.tier === 'U' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#8a94a6]">
                        <span>Placements</span>
                        <span className="font-mono tabular-nums text-[#eef1f6]">
                          {Math.min(tier.calibration_games ?? tier.games, 5)} / 5
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-[#151b26] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${getTierMeta(tier.tier).bar}`}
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
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-[#8a94a6]">
                        <span className="tabular-nums">
                          <span className="font-mono font-medium text-[#eef1f6]">
                            {Math.round(tier.next_tier_points)}
                          </span>{' '}
                          pts to {tier.next_tier}
                        </span>
                        <span className="font-mono tabular-nums text-[#8a94a6]">
                          {tier.next_tier_threshold !== null && tier.next_tier_threshold !== undefined
                            ? `${tier.rating} / ${tier.next_tier_threshold}`
                            : tier.rating}
                        </span>
                      </div>
                      {tier.next_tier_threshold !== null &&
                        tier.next_tier_threshold !== undefined &&
                        tier.next_tier_threshold > 0 && (
                          <div className="h-2 w-full rounded-full bg-[#151b26] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${getTierMeta(tier.tier).bar}`}
                              style={{
                                width: `${Math.min(100, Math.max(4, (tier.rating / tier.next_tier_threshold) * 100))}%`,
                              }}
                            />
                          </div>
                        )}
                    </div>
                  ) : null}

                  <dl className="grid grid-cols-3 gap-x-4 gap-y-4 border-t border-[#1f2636] pt-4 text-xs">
                    <div>
                      <dt className="text-[#8a94a6]">Best Tier</dt>
                      <dd className="mt-1 font-display text-base font-bold text-[#eef1f6]">
                        {tier.best_tier ?? tier.tier}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8a94a6]">Win Rate</dt>
                      <dd className="mt-1 font-mono tabular-nums text-base font-semibold text-[#eef1f6]">
                        {tier.win_rate !== undefined ? `${tier.win_rate}%` : '-'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#8a94a6]">Record</dt>
                      <dd className="mt-1 font-mono tabular-nums text-base font-semibold text-[#eef1f6]">
                        {tier.wins !== undefined && tier.losses !== undefined
                          ? `${tier.wins}-${tier.losses}`
                          : tier.games}
                      </dd>
                    </div>
                    {kdText !== undefined && (
                      <div>
                        <dt className="text-[#8a94a6]">K/D</dt>
                        <dd className="mt-1 font-mono tabular-nums text-base font-semibold text-[#60a5fa]">
                          {kdText}
                        </dd>
                      </div>
                    )}
                    {tier.kills !== undefined && (
                      <div>
                        <dt className="text-[#8a94a6]">Kills / Deaths</dt>
                        <dd className="mt-1 font-mono tabular-nums text-base font-semibold text-[#eef1f6]">
                          {tier.kills}/{tier.deaths ?? 0}
                        </dd>
                      </div>
                    )}
                    {tier.clutches !== undefined && (
                      <div>
                        <dt className="text-[#8a94a6]">Clutches</dt>
                        <dd className="mt-1 font-mono tabular-nums text-base font-semibold text-[#eef1f6]">
                          {tier.clutches}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              ) : (
                <p className="text-xs text-[#8a94a6] border-t border-[#1f2636] pt-3">
                  No tier record yet.
                </p>
              )}

              <div className="border-t border-[#1f2636] pt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xs font-semibold text-[#eef1f6]">
                    Tournaments
                  </h3>
                  {loading && <span className="text-[11px] text-[#8a94a6]">Loading...</span>}
                </div>

                {profile.tournaments.length === 0 ? (
                  <p className="text-xs text-[#8a94a6]">
                    {loading ? 'Loading records...' : 'No tournament history.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#1f2636] border-t border-[#1f2636]">
                    {profile.tournaments.map((t, idx) => (
                      <div
                        key={`${t.season_id}-${idx}`}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-semibold text-[#eef1f6]">
                            <span>Season {t.season_id}</span>
                            {t.placement ? (
                              <span
                                className={`font-mono tabular-nums ${
                                  t.placement === 1 ? 'text-[#e8c16f]' : 'text-[#60a5fa]'
                                }`}
                              >
                                #{t.placement}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[#8a94a6] truncate mt-0.5">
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
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono tabular-nums text-[#8a94a6] shrink-0">
                            {t.stats.kills !== undefined && (
                              <span>
                                K/D {t.stats.kills}/{t.stats.deaths ?? 0}
                              </span>
                            )}
                            {t.stats.rank !== undefined && (
                              <span className="text-[#60a5fa]">Stat Rank #{t.stats.rank}</span>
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
