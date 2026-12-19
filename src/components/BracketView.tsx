import { useState } from 'react';
import { ChevronDown, Trophy } from 'lucide-react';
import { formatMatchLabel } from '../api/cardinal';
import type { MatchEntry, RoundEntry } from '../types/cardinal';

function isSideWinner(match: MatchEntry, side: 'a' | 'b'): boolean {
  if (!match.winner) return false;
  if (side === 'a') {
    return (
      match.winner === match.team_a ||
      match.winner_idx === 0 ||
      Boolean(match.team_a_id && match.winner === match.team_a_id)
    );
  }
  return (
    match.winner === match.team_b ||
    match.winner_idx === 1 ||
    Boolean(match.team_b_id && match.winner === match.team_b_id)
  );
}

function MatchNode({
  match,
  highlightGold = false,
  subtitle,
  fullWidth = false,
  onSelect,
}: {
  match: MatchEntry;
  highlightGold?: boolean;
  subtitle?: string;
  fullWidth?: boolean;
  onSelect: (m: MatchEntry) => void;
}) {
  const aWon = isSideWinner(match, 'a');
  const bWon = isSideWinner(match, 'b');
  const scoreA = match.score_a ?? match.series_a;
  const scoreB = match.score_b ?? match.series_b;
  const label = subtitle ?? formatMatchLabel(match.key, match.stage, match.round, match.label);

  return (
    <button
      type="button"
      onClick={() => onSelect(match)}
      className={`group ${fullWidth ? 'w-full' : 'w-[224px]'} shrink-0 rounded-xl border text-left transition-all cursor-pointer overflow-hidden ${
        highlightGold
          ? 'border-gold-400/45 bg-gradient-to-br from-[#16274f]/92 via-[#0d1730]/94 to-[#091124]/94 shadow-[0_10px_28px_-14px_rgba(242,201,107,0.4)] hover:border-gold-400/75'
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

function GrandFinalFeatured({
  matches,
  onSelectMatch,
  compact = false,
}: {
  matches: MatchEntry[];
  onSelectMatch: (match: MatchEntry) => void;
  compact?: boolean;
}) {
  const primary = matches[0];
  if (!primary) return null;

  return (
    <div
      className={`cardinal-stage specular-edge rounded-2xl border border-gold-400/30 ${
        compact ? 'p-4' : 'p-5'
      } flex flex-col gap-3.5`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gold-400/15 border border-gold-400/30 text-gold-300 shrink-0">
            <Trophy className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-gold-300 leading-tight">
              Grand Final
            </h3>
            <p className="text-[11px] text-silver-400 truncate">
              {primary.status}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {matches.map((match, idx) => {
          const aWon = isSideWinner(match, 'a');
          const bWon = isSideWinner(match, 'b');
          const scoreA = match.score_a ?? match.series_a;
          const scoreB = match.score_b ?? match.series_b;
          const matchLabel = matches.length > 1 ? `Grand Final · M${idx + 1}` : undefined;

          return (
            <button
              key={match.key}
              type="button"
              onClick={() => onSelectMatch(match)}
              className="group w-full rounded-xl border border-gold-400/40 bg-gradient-to-br from-[#16274f]/95 via-[#0d1730]/95 to-[#091124]/95 p-3.5 text-left transition-all hover:border-gold-400/75 shadow-[0_12px_32px_-16px_rgba(242,201,107,0.45)] cursor-pointer"
            >
              {matchLabel && (
                <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-gold-300/80">
                  {matchLabel}
                </div>
              )}

              <div className="space-y-2">
                <div
                  className={`flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 ${
                    aWon
                      ? 'bg-gold-400/12 text-silver-100 font-semibold border border-gold-400/25'
                      : 'bg-navy-900/60 text-silver-300 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 text-sm">
                    {aWon && <Trophy className="h-3.5 w-3.5 text-gold-300 shrink-0" />}
                    <span className="truncate">{match.team_a}</span>
                  </span>
                  <span
                    className={`font-mono tabular-nums text-sm shrink-0 ${
                      aWon ? 'text-gold-300 font-semibold' : 'text-silver-500'
                    }`}
                  >
                    {scoreA !== null && scoreA !== undefined ? scoreA : '-'}
                  </span>
                </div>

                <div
                  className={`flex items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 ${
                    bWon
                      ? 'bg-gold-400/12 text-silver-100 font-semibold border border-gold-400/25'
                      : 'bg-navy-900/60 text-silver-300 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0 text-sm">
                    {bWon && <Trophy className="h-3.5 w-3.5 text-gold-300 shrink-0" />}
                    <span className="truncate">{match.team_b}</span>
                  </span>
                  <span
                    className={`font-mono tabular-nums text-sm shrink-0 ${
                      bWon ? 'text-gold-300 font-semibold' : 'text-silver-500'
                    }`}
                  >
                    {scoreB !== null && scoreB !== undefined ? scoreB : '-'}
                  </span>
                </div>
              </div>

              {(match.winner || match.mvp) && (
                <div className="mt-3 pt-2.5 border-t border-silver-300/10 flex items-center justify-between gap-2 text-[11px]">
                  <span className={match.winner ? 'text-gold-300 font-medium truncate' : 'text-silver-400'}>
                    {match.winner ? `Champion: ${match.winner}` : match.status}
                  </span>
                  {match.mvp && (
                    <span className="text-silver-300 shrink-0">
                      MVP: <span className="text-gold-300 font-medium">{match.mvp}</span>
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-[11px] text-silver-500 text-center">
        Click for match details
      </p>
    </div>
  );
}

/**
 * Pure CSS/HTML left-to-right knockout bracket columns with crisp border connector lines.
 * Each match slot uses equal flex-1 vertical tracks with zero outer gap so pair connectors
 * meet strictly at the exact midpoint of the next round's card.
 */
function BracketColumns({
  title,
  accentClass = 'text-cobalt-300',
  columns,
  thirdPlaceMatch,
  showTrailingConnector = false,
  onSelectMatch,
}: {
  title?: string;
  accentClass?: string;
  columns: Array<{ id: string; title: string; matches: MatchEntry[]; isFinal?: boolean }>;
  thirdPlaceMatch?: MatchEntry | null;
  showTrailingConnector?: boolean;
  onSelectMatch: (match: MatchEntry) => void;
}) {
  if (columns.length === 0) return null;

  const canOverlayThirdPlace = Boolean(
    thirdPlaceMatch && (columns[0]?.matches.length ?? 0) >= 4
  );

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

                  <div className="relative flex-1 flex flex-col">
                    {col.matches.map((match, mIdx) => {
                      const isPairTop = pairsIntoNext && mIdx % 2 === 0;
                      const isPairBottom = pairsIntoNext && mIdx % 2 === 1;
                      return (
                        <div key={match.key} className="relative flex-1 flex items-center py-2">
                          {/* Incoming stub */}
                          {colIdx > 0 && (
                            <span
                              aria-hidden="true"
                              className="h-px w-4 bg-silver-300/24 shrink-0"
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
                                className="h-px w-6 bg-silver-300/24 block"
                              />
                              {pairsIntoNext && (
                                <span
                                  aria-hidden="true"
                                  className={`absolute right-0 w-px bg-silver-300/24 ${
                                    isPairTop
                                      ? 'top-1/2 bottom-0'
                                      : isPairBottom
                                        ? 'top-0 bottom-1/2'
                                        : 'hidden'
                                  }`}
                                />
                              )}
                              {directIntoNext && (
                                <span
                                  aria-hidden="true"
                                  className="absolute right-0 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-cobalt-400/55"
                                />
                              )}
                            </div>
                          )}

                          {/* Optional trailing feed dot leading into docked Grand Final */}
                          {!hasNext && showTrailingConnector && (
                            <div className="relative w-6 flex items-center shrink-0">
                              <span
                                aria-hidden="true"
                                className="h-px w-5 bg-gold-400/35 block"
                              />
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-gold-400/70 shrink-0"
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Detached standalone 3rd Place card directly underneath Final (no connector lines) */}
                    {col.isFinal && thirdPlaceMatch && canOverlayThirdPlace && (
                      <div className="absolute left-4 top-[calc(50%+68px)] z-10">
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

        {/* Fallback for compact single-elim brackets (< 4 first-round matches) */}
        {thirdPlaceMatch && !canOverlayThirdPlace && (
          <div className="mt-4 pt-4 border-t border-silver-300/10 flex justify-end">
            <MatchNode
              match={thirdPlaceMatch}
              subtitle="3rd Place"
              onSelect={onSelectMatch}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function CollapsibleBracketSection({
  title,
  accentClass,
  columns,
  defaultOpen = true,
  onSelectMatch,
}: {
  title: string;
  accentClass: string;
  columns: Array<{ id: string; title: string; matches: MatchEntry[]; isFinal?: boolean }>;
  defaultOpen?: boolean;
  onSelectMatch: (match: MatchEntry) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="cardinal-surface rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer hover:bg-navy-850/40 transition-colors"
      >
        <h3 className={`font-display text-sm font-semibold uppercase tracking-wider ${accentClass}`}>
          {title}
        </h3>
        <ChevronDown
          className={`h-4 w-4 text-silver-400 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && (
        <div className="px-5 pb-5 border-t border-silver-300/10 pt-3">
          <BracketColumns
            columns={columns}
            onSelectMatch={onSelectMatch}
          />
        </div>
      )}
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
      <>
        {/* Mobile & Tablet: Grand Final hero card first, then collapsible scrollable brackets */}
        <div className="space-y-5 xl:hidden">
          {gfMatches.length > 0 && (
            <GrandFinalFeatured
              matches={gfMatches}
              onSelectMatch={onSelectMatch}
              compact
            />
          )}

          {winnersCols.length > 0 && (
            <CollapsibleBracketSection
              title="Winners Bracket"
              accentClass="text-cobalt-300"
              columns={winnersCols}
              defaultOpen
              onSelectMatch={onSelectMatch}
            />
          )}

          {losersCols.length > 0 && (
            <CollapsibleBracketSection
              title="Losers Bracket"
              accentClass="text-silver-300"
              columns={losersCols}
              defaultOpen
              onSelectMatch={onSelectMatch}
            />
          )}
        </div>

        {/* Desktop: Winners & Losers on the left, Grand Final docked in prominent right column */}
        <div className="hidden xl:grid xl:grid-cols-[minmax(0,1fr)_280px] gap-6 items-stretch">
          <div className="min-w-0 space-y-6">
            {winnersCols.length > 0 && (
              <div className="cardinal-surface specular-edge rounded-2xl p-6 min-w-0">
                <BracketColumns
                  title="Winners Bracket"
                  accentClass="text-cobalt-300"
                  columns={winnersCols}
                  showTrailingConnector={gfMatches.length > 0}
                  onSelectMatch={onSelectMatch}
                />
              </div>
            )}

            {losersCols.length > 0 && (
              <div className="cardinal-surface rounded-2xl p-6 min-w-0">
                <BracketColumns
                  title="Losers Bracket"
                  accentClass="text-silver-300"
                  columns={losersCols}
                  showTrailingConnector={gfMatches.length > 0}
                  onSelectMatch={onSelectMatch}
                />
              </div>
            )}
          </div>

          {gfMatches.length > 0 && (
            <div className="relative flex flex-col justify-center">
              {/* Subtle vertical merge rail showing both brackets feed into Grand Final */}
              {winnersCols.length > 0 && losersCols.length > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-3 top-[22%] bottom-[22%] w-3 flex items-center"
                >
                  <span className="h-full w-px bg-gradient-to-b from-cobalt-400/30 via-gold-400/50 to-silver-400/30 block" />
                  <span className="h-px w-3 bg-gold-400/50 block" />
                </div>
              )}
              <div className="sticky top-24">
                <GrandFinalFeatured
                  matches={gfMatches}
                  onSelectMatch={onSelectMatch}
                />
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  // Single Elimination (e.g. main-stage: Round of 16 -> Quarter-Finals -> Semi-Finals -> Final + detached 3rd Place)
  let thirdPlaceMatch: MatchEntry | null = null;
  const singleCols = rounds
    .map((r) => {
      const lowerId = r.id.toLowerCase();
      const lowerName = r.name.toLowerCase();
      const isFinalRound =
        lowerId.includes('final') && !lowerId.includes('quarter') && !lowerId.includes('semi');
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
        title: lowerName.includes('round of 16')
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
