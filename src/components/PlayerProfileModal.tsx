import { useEffect, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
    <AnimatePresence>
      {playerProfileRequest && (
        <motion.div
          key="player-profile-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={closePlayerProfile}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-sm p-4"
        >
          <motion.div
            key={playerProfileRequest.accountId}
            role="dialog"
            aria-modal="true"
            aria-label="Player Profile"
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl max-h-[88vh] flex flex-col rounded-2xl cardinal-stage specular-edge shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-silver-300/12 px-6 py-4 shrink-0">
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-silver-400">
                <span>Player Profile</span>
                {profile?.tier_season && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-gold-300">Tier Season {profile.tier_season}</span>
                  </>
                )}
              </div>
              <button
                type="button"
                aria-label="Close player profile"
                onClick={closePlayerProfile}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800/75 hover:text-silver-100 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {notFoundId ? (
                <div className="py-6 text-center space-y-2">
                  <p className="text-base font-semibold text-silver-100">
                    No profile found for{' '}
                    <span className="font-mono text-cobalt-400">{notFoundId}</span>
                  </p>
                  <p className="text-xs text-silver-400">
                    This player has no public tier or tournament records yet.
                  </p>
                </div>
              ) : error ? (
                <p className="py-6 text-sm text-silver-300 text-center">{error}</p>
              ) : !profile && loading ? (
                <div className="py-8 space-y-4 animate-pulse">
                  <div className="h-7 w-48 rounded bg-navy-800/70" />
                  <div className="h-2.5 w-full rounded bg-navy-800/70" />
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div className="h-14 rounded-lg bg-navy-800/60" />
                    <div className="h-14 rounded-lg bg-navy-800/60" />
                    <div className="h-14 rounded-lg bg-navy-800/60" />
                  </div>
                </div>
              ) : profile ? (
                <>
                  {/* Identity Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        {tier && <TierMark tier={tier.tier} size="lg" />}
                        <h2 className="font-display text-2xl font-semibold text-silver-100 truncate">
                          {profile.name}
                          {profile.tag && (
                            <span className="ml-2 font-mono text-sm text-silver-400">
                              [{profile.tag}]
                            </span>
                          )}
                        </h2>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-silver-400">
                        <span className="font-mono">{profile.account_id}</span>
                        {tier?.archetype && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-silver-200 font-medium">{tier.archetype}</span>
                          </>
                        )}
                        {tier?.streak !== undefined && tier.streak >= 3 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-cobalt-400 font-mono">
                              {tier.streak}W Streak
                            </span>
                          </>
                        )}
                        {tier?.in_hysteresis && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-gold-300">Demotion shield</span>
                          </>
                        )}
                      </div>
                    </div>

                    {tier && (
                      <div className="text-right shrink-0">
                        <div className="font-mono tabular-nums text-2xl font-semibold cobalt-silver-sheen">
                          {tier.rating}
                        </div>
                        <div className="mt-0.5 font-mono tabular-nums text-xs text-gold-300">
                          {tier.rank ? `Rank #${tier.rank}` : 'Ranked'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Public Tier Section */}
                  {tier ? (
                    <div className="space-y-4">
                      {tier.tier === 'U' ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-silver-400">
                            <span>Placement progress (max [B])</span>
                            <span className="font-mono tabular-nums text-silver-200">
                              {Math.min(tier.calibration_games ?? tier.games, 5)} / 5
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-navy-950/90 border border-silver-300/10 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{
                                width: `${Math.min(100, ((tier.calibration_games ?? tier.games) / 5) * 100)}%`,
                              }}
                              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                              className={`h-full rounded-full ${getTierMeta(tier.tier).bar}`}
                            />
                          </div>
                        </div>
                      ) : tier.tier !== 'S' &&
                        tier.next_tier &&
                        tier.next_tier_points !== null &&
                        tier.next_tier_points !== undefined ? (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs text-silver-400">
                            <span className="tabular-nums">
                              {Math.round(tier.next_tier_points)} pts to {tier.next_tier}
                            </span>
                            <span className="font-mono tabular-nums text-silver-200">
                              {tier.next_tier_threshold !== null && tier.next_tier_threshold !== undefined
                                ? `${tier.rating} / ${tier.next_tier_threshold}`
                                : `${tier.rating}`}
                            </span>
                          </div>
                          {tier.next_tier_threshold !== null &&
                            tier.next_tier_threshold !== undefined &&
                            tier.next_tier_threshold > 0 && (
                              <div className="h-2 w-full rounded-full bg-navy-950/90 border border-silver-300/10 overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{
                                    width: `${Math.min(100, Math.max(4, (tier.rating / tier.next_tier_threshold) * 100))}%`,
                                  }}
                                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                                  className={`h-full rounded-full ${getTierMeta(tier.tier).bar}`}
                                />
                              </div>
                            )}
                        </div>
                      ) : null}

                      <div className="grid grid-cols-3 gap-3 border-t border-silver-300/12 pt-4">
                        <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                          <p className="text-[11px] text-silver-400">Best Tier</p>
                          <div className="mt-1">
                            {tier.best_tier ? (
                              <TierMark tier={tier.best_tier} />
                            ) : (
                              <span className="font-mono text-sm text-silver-200">
                                {tier.peak_rating ?? tier.tier}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                          <p className="text-[11px] text-silver-400">Games</p>
                          <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                            {tier.games}
                          </p>
                          {tier.wins !== undefined && tier.losses !== undefined && (
                            <p className="text-[11px] font-mono tabular-nums text-silver-400">
                              {tier.wins}W {tier.losses}L
                              {tier.draws ? ` ${tier.draws}D` : ''}
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                          <p className="text-[11px] text-silver-400">Win Rate</p>
                          <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                            {tier.win_rate !== undefined ? `${tier.win_rate}%` : '-'}
                          </p>
                        </div>

                        {kdText !== undefined && (
                          <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                            <p className="text-[11px] text-silver-400">K / D</p>
                            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                              {kdText}
                            </p>
                            {tier.kills !== undefined && (
                              <p className="text-[11px] font-mono tabular-nums text-silver-400">
                                {tier.kills} / {tier.deaths ?? 0}
                              </p>
                            )}
                          </div>
                        )}

                        {tier.clutches !== undefined && (
                          <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                            <p className="text-[11px] text-silver-400">Clutches</p>
                            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                              {tier.clutches}
                            </p>
                          </div>
                        )}

                        {tier.objectives !== undefined && (
                          <div className="rounded-xl border border-silver-300/10 bg-navy-950/55 p-3">
                            <p className="text-[11px] text-silver-400">Objectives</p>
                            <p className="mt-1 font-mono tabular-nums text-base font-semibold text-silver-100">
                              {tier.objectives}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-silver-400">
                        <span>
                          {tier.punch_kos !== undefined || tier.throw_kos !== undefined
                            ? `Punch KOs ${tier.punch_kos ?? 0} · Throw KOs ${tier.throw_kos ?? 0}`
                            : 'Public tier record'}
                        </span>
                        <span className="font-mono">
                          {tier.decay_days !== undefined
                            ? `${tier.decay_days}d idle`
                            : tier.last_played
                              ? `Played ${tier.last_played}`
                              : 'Active'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-silver-300/10 bg-navy-950/45 px-4 py-3 text-xs text-silver-400">
                      No public tier stats yet.
                    </div>
                  )}

                  {/* Tournament History Section */}
                  <div className="border-t border-silver-300/12 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-medium uppercase tracking-wider text-silver-400">
                        Tournament History
                      </h3>
                      {loading && (
                        <span className="text-[11px] text-silver-500">Loading...</span>
                      )}
                    </div>

                    {profile.tournaments.length === 0 ? (
                      <p className="text-xs text-silver-400">
                        {loading ? 'Checking tournament records...' : 'No tournament history yet.'}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {profile.tournaments.map((t, idx) => (
                          <div
                            key={`${t.season_id}-${idx}`}
                            className="rounded-xl border border-silver-300/12 bg-navy-950/55 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-sm font-medium text-silver-100">
                                <span>Season {t.season_id}</span>
                                {t.placement ? (
                                  <span className="inline-flex items-center gap-1 font-mono text-xs text-gold-300">
                                    <Trophy className="h-3 w-3" />#{t.placement}
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-0.5 text-xs text-silver-400 truncate">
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
                              <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-silver-300 shrink-0 tabular-nums">
                                {t.stats.score !== undefined && (
                                  <span>{t.stats.score} pts</span>
                                )}
                                {t.stats.kills !== undefined && (
                                  <span>
                                    Kills / Deaths: {t.stats.kills}/{t.stats.deaths ?? 0}
                                  </span>
                                )}
                                {t.stats.rank !== undefined && (
                                  <span className="text-cobalt-400">Stat Rank #{t.stats.rank}</span>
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
