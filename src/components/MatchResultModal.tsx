import { useEffect } from 'react';
import { Award, Trophy, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { formatMatchLabel } from '../api/cardinal';
import type { MatchEntry } from '../types/cardinal';

export function MatchResultModal({
  match,
  onClose,
  onSelectTeam,
  onSelectPlayer,
}: {
  match: MatchEntry | null;
  onClose: () => void;
  onSelectTeam?: (teamNameOrId: string) => void;
  onSelectPlayer?: (accountId: string) => void;
}) {
  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match, onClose]);

  const title = match ? formatMatchLabel(match.key, match.stage, match.round, match.label) : '';
  const aWon = Boolean(
    match?.winner &&
      (match.winner === match.team_a || match.winner_idx === 0 || match.winner === match.team_a_id)
  );
  const bWon = Boolean(
    match?.winner &&
      (match.winner === match.team_b || match.winner_idx === 1 || match.winner === match.team_b_id)
  );
  const hasSeries =
    match?.series_a !== null &&
    match?.series_a !== undefined &&
    match?.series_b !== null &&
    match?.series_b !== undefined;
  const hasScore =
    match?.score_a !== null &&
    match?.score_a !== undefined &&
    match?.score_b !== null &&
    match?.score_b !== undefined;

  const canClickA = Boolean(onSelectTeam && match?.team_a && match.team_a !== 'TBD');
  const canClickB = Boolean(onSelectTeam && match?.team_b && match.team_b !== 'TBD');

  return (
    <AnimatePresence>
      {match && (
        <motion.div
          key="match-result-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-sm p-4"
        >
          <motion.div
            key={match.key}
            role="dialog"
            aria-modal="true"
            aria-label="Match Result"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl cardinal-stage specular-edge shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-silver-300/12 px-6 py-4 shrink-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-silver-400 min-w-0">
                <span className="font-semibold text-silver-200 truncate">{title}</span>
                <span aria-hidden="true">·</span>
                <span className={match.raw_status === 'COMPLETED' ? 'text-cobalt-300' : 'text-silver-400'}>
                  {match.status}
                </span>
              </div>
              <button
                type="button"
                aria-label="Close match details"
                onClick={onClose}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800/75 hover:text-silver-100 transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {/* Winner Banner */}
              {match.winner && (
                <div className="flex items-center gap-2.5 rounded-xl border border-gold-400/30 bg-gold-400/8 px-4 py-2.5 text-sm">
                  <Trophy className="h-4 w-4 text-gold-300 shrink-0" />
                  <span className="text-silver-300">Winner:</span>
                  <span className="font-semibold text-gold-300 truncate">{match.winner}</span>
                </div>
              )}

              {/* Scoreboard */}
              <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-xl border border-silver-300/12 bg-navy-950/60 p-5">
                <div className="text-center sm:text-left min-w-0">
                  {canClickA ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectTeam?.(match.team_a_id || match.team_a);
                      }}
                      className={`font-display text-lg sm:text-xl font-semibold hover:text-cobalt-300 transition-colors truncate max-w-full cursor-pointer ${
                        aWon ? 'text-silver-100' : 'text-silver-300'
                      }`}
                    >
                      {match.team_a}
                    </button>
                  ) : (
                    <p
                      className={`font-display text-lg sm:text-xl font-semibold truncate ${
                        aWon ? 'text-silver-100' : 'text-silver-300'
                      }`}
                    >
                      {match.team_a}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-silver-500">
                    {aWon ? 'Winner' : match.winner ? 'Runner-up' : 'Team 1'}
                  </p>
                </div>

                <div className="flex flex-col items-center justify-center px-3">
                  <div className="flex items-center gap-3 font-mono tabular-nums text-2xl sm:text-3xl font-semibold">
                    <span className={aWon ? 'text-cobalt-300' : 'text-silver-400'}>
                      {hasScore ? match.score_a : hasSeries ? match.series_a : '-'}
                    </span>
                    <span className="text-sm text-silver-500">:</span>
                    <span className={bWon ? 'text-cobalt-300' : 'text-silver-400'}>
                      {hasScore ? match.score_b : hasSeries ? match.series_b : '-'}
                    </span>
                  </div>
                  {hasSeries && hasScore && (
                    <span className="mt-1 font-mono tabular-nums text-[11px] text-silver-400">
                      Series {match.series_a} - {match.series_b}
                    </span>
                  )}
                </div>

                <div className="text-center sm:text-right min-w-0">
                  {canClickB ? (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectTeam?.(match.team_b_id || match.team_b);
                      }}
                      className={`font-display text-lg sm:text-xl font-semibold hover:text-cobalt-300 transition-colors truncate max-w-full cursor-pointer ${
                        bWon ? 'text-silver-100' : 'text-silver-300'
                      }`}
                    >
                      {match.team_b}
                    </button>
                  ) : (
                    <p
                      className={`font-display text-lg sm:text-xl font-semibold truncate ${
                        bWon ? 'text-silver-100' : 'text-silver-300'
                      }`}
                    >
                      {match.team_b}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-silver-500">
                    {bWon ? 'Winner' : match.winner ? 'Runner-up' : 'Team 2'}
                  </p>
                </div>
              </div>

              {(canClickA || canClickB) && (
                <p className="text-[11px] text-silver-500 text-center">
                  Click a team name to open its roster and match history.
                </p>
              )}

              {/* MVP Badge */}
              {match.mvp && (
                <div className="flex items-center justify-between rounded-xl border border-cobalt-400/25 bg-cobalt-500/10 px-4 py-3">
                  <div className="flex items-center gap-2.5 text-sm">
                    <Award className="h-4 w-4 text-gold-300 shrink-0" />
                    <span className="text-xs font-medium uppercase tracking-wider text-silver-400">
                      Match MVP
                    </span>
                  </div>
                  <span className="font-display text-base font-semibold text-silver-100">
                    {match.mvp}
                  </span>
                </div>
              )}

              {/* Box Score Table */}
              {match.box_score && match.box_score.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-medium uppercase tracking-wider text-silver-400">
                    Box Score
                  </h3>
                  <div className="rounded-xl border border-silver-300/12 bg-navy-950/55 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                            <th className="py-2.5 pl-4 pr-3">Player</th>
                            <th className="py-2.5 px-2 text-right">Kills</th>
                            <th className="py-2.5 px-2 text-right">Deaths</th>
                            <th className="py-2.5 px-2 text-right">KOs</th>
                            <th className="py-2.5 px-2 text-right">Objectives</th>
                            <th className="py-2.5 px-2 text-right">Clutches</th>
                            <th className="py-2.5 pl-2 pr-4 text-right">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-silver-300/10 text-xs">
                          {match.box_score.map((row, idx) => {
                            const clickable = Boolean(
                              onSelectPlayer && row.account_id && row.account_id !== '***'
                            );
                            return (
                              <tr
                                key={`${row.account_id ?? row.name}-${idx}`}
                                onClick={() =>
                                  clickable && onSelectPlayer?.(row.account_id!)
                                }
                                className={`hover:bg-navy-850/60 ${
                                  clickable ? 'cursor-pointer' : ''
                                }`}
                              >
                                <td className="py-2.5 pl-4 pr-3 font-medium text-silver-100 whitespace-nowrap">
                                  {row.name}
                                  {row.team && (
                                    <span className="ml-1.5 text-[11px] font-normal text-silver-500">
                                      {row.team}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono tabular-nums text-silver-200">
                                  {row.kills}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono tabular-nums text-silver-400">
                                  {row.deaths}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono tabular-nums text-silver-300">
                                  {row.kos}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono tabular-nums text-silver-300">
                                  {row.objectives}
                                </td>
                                <td className="py-2.5 px-2 text-right font-mono tabular-nums text-silver-300">
                                  {row.clutches}
                                </td>
                                <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums font-semibold text-cobalt-300">
                                  {row.score}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {match.scheduled_at && (
                <p className="text-xs text-silver-500 font-mono text-right">
                  {match.scheduled_at}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
