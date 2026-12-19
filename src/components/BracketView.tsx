import { Trophy } from 'lucide-react';
import { formatMatchLabel } from '../api/cardinal';
import type { MatchEntry, RoundEntry } from '../types/cardinal';

function MatchNode({
  match,
  highlightGold = false,
  subtitle,
  onSelect,
}: {
  match: MatchEntry;
  highlightGold?: boolean;
  subtitle?: string;
  onSelect: (m: MatchEntry) => void;
}) {
  const aWon = Boolean(
    match.winner &&
      (match.winner === match.team_a || match.winner_idx === 0 || match.winner === match.team_a_id)
  );
  const bWon = Boolean(
    match.winner &&
      (match.winner === match.team_b || match.winner_idx === 1 || match.winner === match.team_b_id)
  );
  const scoreA = match.score_a ?? match.series_a;
  const scoreB = match.score_b ?? match.series_b;
  const label = subtitle ?? formatMatchLabel(match.key, match.stage, match.round, match.label);

  return (
    <button
      type="button"
      onClick={() => onSelect(match)}
      className={`group w-[224px] shrink-0 rounded-xl border text-left transition-all cursor-pointer overflow-hidden ${
        highlightGold
          ? 'border-gold-400/40 bg-gradient-to-br from-[#16274f]/90 via-[#0d1730]/92 to-[#091124]/92 shadow-[0_8px_24px_-12px_rgba(242,201,107,0.35)] hover:border-gold-400/70'
          : 'border-silver-300/15 bg-navy-900/78 hover:border-cobalt-400/55 hover:bg-navy-850/88'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-silver-300/10 px-3 py-1.5 text-[10px] font-medium tracking-wide text-silver-400">
        <span className="truncate">{label}</span>
        {match.mvp && (
          <span className="text-gold-300 font-semibold shrink-0">MVP</span>
        )}
      </div>

      <div className="divide-y divide-silver-300/8">
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            aWon ? 'bg-cobalt-500/12 text-silver-100 font-semibold' : 'text-silver-300'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            {highlightGold && aWon && <Trophy className="h-3 w-3 text-gold-300 shrink-0" />}
            <span className="truncate">{match.team_a}</span>
          </span>
          <span
            className={`font-mono tabular-nums text-xs shrink-0 ${
              aWon ? 'text-cobalt-300 font-semibold' : 'text-silver-500'
            }`}
          >
            {scoreA !== null && scoreA !== undefined ? scoreA : '-'}
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            bWon ? 'bg-cobalt-500/12 text-silver-100 font-semibold' : 'text-silver-300'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            {highlightGold && bWon && <Trophy className="h-3 w-3 text-gold-300 shrink-0" />}
            <span className="truncate">{match.team_b}</span>
          </span>
          <span
            className={`font-mono tabular-nums text-xs shrink-0 ${
              bWon ? 'text-cobalt-300 font-semibold' : 'text-silver-500'
            }`}
          >
            {scoreB !== null && scoreB !== undefined ? scoreB : '-'}
          </span>
        </div>
      </div>
    </button>
  );
}

/**
 * Pure CSS/HTML left-to-right knockout bracket columns with crisp SVG/border connector lines.
 */
function BracketColumns({
  title,
  accentClass = 'text-cobalt-300',
  columns,
  thirdPlaceMatch,
  onSelectMatch,
}: {
  title?: string;
  accentClass?: string;
  columns: Array<{ id: string; title: string; matches: MatchEntry[]; isFinal?: boolean }>;
  thirdPlaceMatch?: MatchEntry | null;
  onSelectMatch: (match: MatchEntry) => void;
}) {
  if (columns.length === 0) return null;

  return (
    <div className="space-y-4">
      {title && (
        <div className="flex items-center gap-3">
          <h3 className={`font-display text-sm font-semibold uppercase tracking-wider ${accentClass}`}>
            {title}
          </h3>
          <div className="h-px flex-1 bg-silver-300/12" />
        </div>
      )}

      <div className="overflow-x-auto pb-3">
        <div className="inline-flex items-stretch gap-0 min-w-max py-2">
          {columns.map((col, colIdx) => {
            const hasNext = colIdx < columns.length - 1;
            const nextCount = hasNext ? columns[colIdx + 1].matches.length : 0;
            const pairsIntoNext = hasNext && col.matches.length === nextCount * 2;
            const directIntoNext = hasNext && col.matches.length === nextCount;

            return (
              <div key={col.id} className="flex items-stretch">
                {/* Column */}
                <div className="flex flex-col">
                  <div className="mb-3 px-1 text-[11px] font-medium uppercase tracking-wider text-silver-400">
                    {col.title}
                  </div>

                  <div className="flex-1 flex flex-col justify-around gap-4">
                    {col.matches.map((match, mIdx) => {
                      const isPairTop = pairsIntoNext && mIdx % 2 === 0;
                      const isPairBottom = pairsIntoNext && mIdx % 2 === 1;
                      return (
                        <div key={match.key} className="relative flex items-center">
                          {/* Incoming stub */}
                          {colIdx > 0 && (
                            <span
                              aria-hidden="true"
                              className="h-px w-4 bg-silver-300/22 shrink-0"
                            />
                          )}

                          <MatchNode
                            match={match}
                            highlightGold={Boolean(col.isFinal)}
                            subtitle={
                              col.isFinal
                                ? 'Final'
                                : `${col.title} · M${mIdx + 1}`
                            }
                            onSelect={onSelectMatch}
                          />

                          {/* Outgoing connector lines */}
                          {hasNext && (
                            <div className="relative w-6 self-stretch flex items-center shrink-0">
                              <span
                                aria-hidden="true"
                                className="h-px w-6 bg-silver-300/22 block"
                              />
                              {pairsIntoNext && (
                                <span
                                  aria-hidden="true"
                                  className={`absolute right-0 w-px bg-silver-300/22 ${
                                    isPairTop
                                      ? 'top-1/2 -bottom-2'
                                      : isPairBottom
                                        ? '-top-2 bottom-1/2'
                                        : 'hidden'
                                  }`}
                                />
                              )}
                              {directIntoNext && (
                                <span
                                  aria-hidden="true"
                                  className="absolute right-0 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-cobalt-400/50"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Separate 3rd Place card underneath Final */}
                    {col.isFinal && thirdPlaceMatch && (
                      <div className="mt-6 pt-5 border-t border-silver-300/12">
                        <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-silver-400">
                          3rd Place
                        </div>
                        <MatchNode
                          match={thirdPlaceMatch}
                          subtitle="3rd Place"
                          onSelect={onSelectMatch}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function BracketView({
  rounds,
  onSelectMatch,
}: {
  rounds: RoundEntry[];
  onSelectMatch: (match: MatchEntry) => void;
}) {
  const winnersRounds = rounds.filter((r) => (r.stage ?? '').toLowerCase() === 'winners');
  const losersRounds = rounds.filter((r) => (r.stage ?? '').toLowerCase() === 'losers');
  const grandFinalRounds = rounds.filter((r) => (r.stage ?? '').toLowerCase() === 'grand-final');
  const isDoubleElim =
    winnersRounds.length > 0 || losersRounds.length > 0 || grandFinalRounds.length > 0;

  if (isDoubleElim) {
    const winnersCols = winnersRounds.map((r) => ({
      id: r.id,
      title: `Round ${r.number ?? 1}`,
      matches: r.matches ?? [],
    }));
    const losersCols = losersRounds.map((r) => ({
      id: r.id,
      title: `Round ${r.number ?? 1}`,
      matches: r.matches ?? [],
    }));
    const gfMatches = grandFinalRounds.flatMap((r) => r.matches ?? []);

    return (
      <div className="space-y-8">
        {winnersCols.length > 0 && (
          <div className="cardinal-surface specular-edge rounded-2xl p-5 sm:p-6">
            <BracketColumns
              title="Winners Bracket"
              accentClass="text-cobalt-300"
              columns={winnersCols}
              onSelectMatch={onSelectMatch}
            />
          </div>
        )}

        {losersCols.length > 0 && (
          <div className="cardinal-surface rounded-2xl p-5 sm:p-6">
            <BracketColumns
              title="Losers Bracket"
              accentClass="text-silver-300"
              columns={losersCols}
              onSelectMatch={onSelectMatch}
            />
          </div>
        )}

        {gfMatches.length > 0 && (
          <div className="cardinal-stage specular-edge rounded-2xl p-5 sm:p-6">
            <BracketColumns
              title="Grand Final"
              accentClass="text-gold-300"
              columns={[
                {
                  id: 'grand-final',
                  title: 'Grand Final',
                  matches: gfMatches,
                  isFinal: true,
                },
              ]}
              onSelectMatch={onSelectMatch}
            />
          </div>
        )}
      </div>
    );
  }

  // Single Elimination (e.g. main-stage: Round of 16 -> Quarter-Finals -> Semi-Finals -> Final + 3rd Place)
  let thirdPlaceMatch: MatchEntry | null = null;
  const singleCols = rounds
    .map((r) => {
      const lowerId = r.id.toLowerCase();
      const lowerName = r.name.toLowerCase();
      const isFinalRound = lowerId.includes('final') && !lowerId.includes('quarter') && !lowerId.includes('semi');
      const allMatches = r.matches ?? [];
      if (isFinalRound) {
        const third = allMatches.find(
          (m) =>
            /third/i.test(m.key) ||
            /third/i.test(m.match_id ?? '') ||
            /3rd/i.test(m.label ?? '')
        );
        if (third) thirdPlaceMatch = third;
        const finalOnly = allMatches.filter((m) => m !== third);
        return {
          id: r.id,
          title: 'Final',
          matches: finalOnly,
          isFinal: true,
        };
      }
      return {
        id: r.id,
        title:
          lowerName.includes('round of 16')
            ? 'Round of 16'
            : lowerName.includes('quarter')
              ? 'Quarter-Finals'
              : lowerName.includes('semi')
                ? 'Semi-Finals'
                : r.name,
        matches: allMatches,
      };
    })
    .filter((c) => c.matches.length > 0);

  return (
    <div className="cardinal-stage specular-edge rounded-2xl p-5 sm:p-6">
      <BracketColumns
        title="Knockout Bracket"
        accentClass="text-gold-300"
        columns={singleCols}
        thirdPlaceMatch={thirdPlaceMatch}
        onSelectMatch={onSelectMatch}
      />
    </div>
  );
}
