import { useEffect } from 'react';
import { X } from 'lucide-react';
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Match Result"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-lg border border-[#232833] bg-[#111419] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-[#232833] px-4 py-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
            <span className="font-semibold text-[#e6e8ec] truncate">{title}</span>
            <span className="text-[#8b93a1]">·</span>
            <span className={match.raw_status === 'COMPLETED' ? 'text-[#22c55e]' : 'text-[#8b93a1]'}>
              {match.status}
            </span>
          </div>
          <button
            type="button"
            aria-label="Close match details"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8b93a1] hover:bg-[#161a21] hover:text-[#e6e8ec] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {/* Scoreboard */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 pb-4 border-b border-[#232833]">
            <div className="min-w-0">
              {canClickA ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectTeam?.(match.team_a_id || match.team_a);
                  }}
                  className={`text-sm sm:text-base font-semibold hover:text-[#3b82f6] transition-colors truncate max-w-full cursor-pointer text-left ${
                    aWon ? 'text-[#e6e8ec]' : 'text-[#8b93a1]'
                  }`}
                >
                  {match.team_a}
                </button>
              ) : (
                <p className={`text-sm sm:text-base font-semibold truncate ${aWon ? 'text-[#e6e8ec]' : 'text-[#8b93a1]'}`}>
                  {match.team_a}
                </p>
              )}
              {match.winner && (
                <p className={`text-[11px] mt-0.5 ${aWon ? 'text-[#22c55e]' : 'text-[#8b93a1]'}`}>
                  {aWon ? 'Winner' : 'Loss'}
                </p>
              )}
            </div>

            <div className="flex flex-col items-center justify-center px-2">
              <div className="flex items-center gap-2 font-mono tabular-nums text-xl sm:text-2xl font-semibold">
                <span className={aWon ? 'text-[#e6e8ec]' : 'text-[#8b93a1]'}>
                  {hasScore ? match.score_a : hasSeries ? match.series_a : '-'}
                </span>
                <span className="text-sm text-[#8b93a1]">-</span>
                <span className={bWon ? 'text-[#e6e8ec]' : 'text-[#8b93a1]'}>
                  {hasScore ? match.score_b : hasSeries ? match.series_b : '-'}
                </span>
              </div>
              {hasSeries && hasScore && (
                <span className="mt-0.5 font-mono tabular-nums text-[11px] text-[#8b93a1]">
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
                  className={`text-sm sm:text-base font-semibold hover:text-[#3b82f6] transition-colors truncate max-w-full cursor-pointer text-right ${
                    bWon ? 'text-[#e6e8ec]' : 'text-[#8b93a1]'
                  }`}
                >
                  {match.team_b}
                </button>
              ) : (
                <p className={`text-sm sm:text-base font-semibold truncate ${bWon ? 'text-[#e6e8ec]' : 'text-[#8b93a1]'}`}>
                  {match.team_b}
                </p>
              )}
              {match.winner && (
                <p className={`text-[11px] mt-0.5 ${bWon ? 'text-[#22c55e]' : 'text-[#8b93a1]'}`}>
                  {bWon ? 'Winner' : 'Loss'}
                </p>
              )}
            </div>
          </div>

          {match.mvp && (
            <div className="flex items-center justify-between text-xs pb-3 border-b border-[#232833]">
              <span className="text-[#8b93a1] uppercase tracking-wider text-[11px] font-medium">MVP</span>
              <span className="font-semibold text-[#e6e8ec]">{match.mvp}</span>
            </div>
          )}

          {match.box_score && match.box_score.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-medium text-[#8b93a1] uppercase tracking-wider">
                Box Score
              </h3>
              <div className="overflow-x-auto border-t border-[#232833]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#232833] text-[11px] font-medium text-[#8b93a1]">
                      <th className="py-2 pr-3">Player</th>
                      <th className="py-2 px-2 text-right">K</th>
                      <th className="py-2 px-2 text-right">D</th>
                      <th className="py-2 px-2 text-right hidden sm:table-cell">KO</th>
                      <th className="py-2 px-2 text-right hidden sm:table-cell">Obj</th>
                      <th className="py-2 px-2 text-right hidden sm:table-cell">Clutch</th>
                      <th className="py-2 pl-2 text-right">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232833] text-xs">
                    {match.box_score.map((row, idx) => {
                      const clickable = Boolean(
                        onSelectPlayer && row.account_id && row.account_id !== '***'
                      );
                      return (
                        <tr
                          key={`${row.account_id ?? row.name}-${idx}`}
                          onClick={() => clickable && onSelectPlayer?.(row.account_id!)}
                          className={clickable ? 'hover:bg-[#161a21] cursor-pointer' : ''}
                        >
                          <td className="py-2 pr-3 font-medium text-[#e6e8ec] whitespace-nowrap">
                            {row.name}
                            {row.team && (
                              <span className="ml-1.5 text-[11px] font-normal text-[#8b93a1]">
                                {row.team}
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#e6e8ec]">
                            {row.kills}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#8b93a1]">
                            {row.deaths}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#8b93a1] hidden sm:table-cell">
                            {row.kos}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#8b93a1] hidden sm:table-cell">
                            {row.objectives}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#8b93a1] hidden sm:table-cell">
                            {row.clutches}
                          </td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums font-semibold text-[#3b82f6]">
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
            <p className="text-[11px] text-[#8b93a1] font-mono text-right">{match.scheduled_at}</p>
          )}
        </div>
      </div>
    </div>
  );
}
