import { useEffect } from 'react';
import { Award, X } from 'lucide-react';
import { formatMatchLabel } from '../api/cardinal';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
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
  useBodyScrollLock(Boolean(match));
  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match, onClose]);

  if (!match) return null;

  const title = formatMatchLabel(match.key, match.stage, match.round, match.label);
  const aWon = Boolean(
    match.winner &&
      (match.winner === match.team_a || match.winner_idx === 0 || match.winner === match.team_a_id)
  );
  const bWon = Boolean(
    match.winner &&
      (match.winner === match.team_b || match.winner_idx === 1 || match.winner === match.team_b_id)
  );
  const hasSeries =
    match.series_a !== null &&
    match.series_a !== undefined &&
    match.series_b !== null &&
    match.series_b !== undefined;
  const hasScore =
    match.score_a !== null &&
    match.score_a !== undefined &&
    match.score_b !== null &&
    match.score_b !== undefined;

  const canClickA = Boolean(onSelectTeam && match.team_a && match.team_a !== 'TBD');
  const canClickB = Boolean(onSelectTeam && match.team_b && match.team_b !== 'TBD');

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 overscroll-contain anim-fade"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Match Result"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-2xl max-h-[90vh] flex flex-col rounded-t-2xl sm:rounded-xl surface-banner overflow-hidden anim-pop pb-safe"
      >
        <div className="flex items-center justify-between border-b border-[#1f2636] px-5 py-3.5 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
            <span className="font-display font-semibold text-[#eef1f6] truncate">{title}</span>
            <span className="text-[#5f6b7e]">·</span>
            <span className={match.raw_status === 'COMPLETED' ? 'text-[#22c55e]' : 'text-[#8a94a6]'}>
              {match.status}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close match details"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8a94a6] hover:bg-[#151b26] hover:text-[#eef1f6] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto overscroll-contain space-y-5">
          {/* Scoreboard */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 pb-5 border-b border-[#1f2636]">
            <div className="min-w-0">
              {canClickA ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTeam?.(match.team_a_id || match.team_a);
                  }}
                  className={`font-display text-base sm:text-lg font-bold hover:text-[#60a5fa] transition-colors truncate max-w-full cursor-pointer text-left ${
                    aWon ? 'text-[#eef1f6]' : 'text-[#8a94a6]'
                  }`}
                >
                  {match.team_a}
                </button>
              ) : (
                <p
                  className={`font-display text-base sm:text-lg font-bold truncate ${
                    aWon ? 'text-[#eef1f6]' : 'text-[#8a94a6]'
                  }`}
                >
                  {match.team_a}
                </p>
              )}
              {match.winner && (
                <p className={`text-[11px] font-medium mt-0.5 ${aWon ? 'text-[#22c55e]' : 'text-[#5f6b7e]'}`}>
                  {aWon ? 'Winner' : 'Loss'}
                </p>
              )}
            </div>

            <div className="flex flex-col items-center justify-center px-3">
              <div className="flex items-center gap-2.5 font-display tabular-nums text-2xl sm:text-3xl font-bold leading-none">
                <span className={aWon ? 'text-[#eef1f6]' : 'text-[#8a94a6]'}>
                  {hasScore ? match.score_a : hasSeries ? match.series_a : '-'}
                </span>
                <span className="text-base text-[#5f6b7e]">:</span>
                <span className={bWon ? 'text-[#eef1f6]' : 'text-[#8a94a6]'}>
                  {hasScore ? match.score_b : hasSeries ? match.series_b : '-'}
                </span>
              </div>
              {hasSeries && hasScore && (
                <span className="mt-1.5 font-mono tabular-nums text-[11px] text-[#8a94a6]">
                  Series {match.series_a}-{match.series_b}
                </span>
              )}
            </div>

            <div className="text-right min-w-0">
              {canClickB ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTeam?.(match.team_b_id || match.team_b);
                  }}
                  className={`font-display text-base sm:text-lg font-bold hover:text-[#60a5fa] transition-colors truncate max-w-full cursor-pointer text-right ${
                    bWon ? 'text-[#eef1f6]' : 'text-[#8a94a6]'
                  }`}
                >
                  {match.team_b}
                </button>
              ) : (
                <p
                  className={`font-display text-base sm:text-lg font-bold truncate ${
                    bWon ? 'text-[#eef1f6]' : 'text-[#8a94a6]'
                  }`}
                >
                  {match.team_b}
                </p>
              )}
              {match.winner && (
                <p className={`text-[11px] font-medium mt-0.5 ${bWon ? 'text-[#22c55e]' : 'text-[#5f6b7e]'}`}>
                  {bWon ? 'Winner' : 'Loss'}
                </p>
              )}
            </div>
          </div>

          {match.mvp && (
            <div className="flex items-center justify-between text-xs pb-4 border-b border-[#1f2636]">
              <span className="inline-flex items-center gap-1.5 text-[#e8c16f] font-medium">
                <Award className="h-3.5 w-3.5" />
                MVP
              </span>
              <span className="font-display font-semibold text-[#eef1f6]">{match.mvp}</span>
            </div>
          )}

          {match.box_score && match.box_score.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="font-display text-xs font-semibold text-[#eef1f6]">Box Score</h3>
              <div className="overflow-x-auto border-t border-[#1f2636]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1f2636] text-[11px] font-medium text-[#8a94a6]">
                      <th className="py-2.5 pr-3">Player</th>
                      <th className="py-2.5 px-2 text-right">K</th>
                      <th className="py-2.5 px-2 text-right">D</th>
                      <th className="py-2.5 px-2 text-right hidden sm:table-cell">KO</th>
                      <th className="py-2.5 px-2 text-right hidden sm:table-cell">Obj</th>
                      <th className="py-2.5 px-2 text-right hidden sm:table-cell">Clutch</th>
                      <th className="py-2.5 pl-2 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1f2636] text-xs">
                    {match.box_score.map((row, idx) => {
                      const clickable = Boolean(
                        onSelectPlayer && row.account_id && row.account_id !== '***'
                      );
                      return (
                        <tr
                          key={`${row.account_id ?? row.name}-${idx}`}
                          onClick={() => clickable && onSelectPlayer?.(row.account_id!)}
                          className={clickable ? 'hover:bg-[#151b26] cursor-pointer' : ''}
                        >
                          <td className="py-2.5 pr-3 font-medium text-[#eef1f6] whitespace-nowrap">
                            {row.name}
                            {row.team && (
                              <span className="ml-1.5 text-[11px] font-normal text-[#8a94a6]">
                                {row.team}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#eef1f6]">
                            {row.kills}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#8a94a6]">
                            {row.deaths}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#8a94a6] hidden sm:table-cell">
                            {row.kos}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#8a94a6] hidden sm:table-cell">
                            {row.objectives}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#8a94a6] hidden sm:table-cell">
                            {row.clutches}
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-[#60a5fa]">
                            {row.score}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {match.scheduled_at && (
            <p className="text-[11px] text-[#8a94a6] font-mono tabular-nums text-right">
              {match.scheduled_at}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
