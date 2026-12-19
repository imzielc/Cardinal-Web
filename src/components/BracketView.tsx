import { useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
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
  subtitle,
  highlight = false,
  fullWidth = false,
  onSelect,
}: {
  match: MatchEntry;
  subtitle?: string;
  highlight?: boolean;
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
      className={`${fullWidth ? 'w-full' : 'w-[208px]'} shrink-0 rounded-md border text-left transition-colors cursor-pointer overflow-hidden bg-[#111419] hover:bg-[#161a21] ${
        highlight ? 'border-[#3b82f6]/60' : 'border-[#232833] hover:border-[#3b82f6]/50'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#232833] px-2.5 py-1 text-[10px] font-medium text-[#8b93a1]">
        <span className="truncate">{label}</span>
        {match.mvp && <span className="text-[#3b82f6] shrink-0">MVP</span>}
      </div>

      <div className="divide-y divide-[#232833]">
        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs ${
            aWon
              ? 'border-l-2 border-[#3b82f6] bg-[#3b82f6]/[0.08] text-[#e6e8ec] font-medium'
              : 'border-l-2 border-transparent text-[#8b93a1]'
          }`}
        >
          <span className="truncate">{match.team_a}</span>
          <span
            className={`font-mono tabular-nums shrink-0 ${
              aWon ? 'text-[#e6e8ec] font-semibold' : 'text-[#8b93a1]'
            }`}
          >
            {scoreA !== null && scoreA !== undefined ? scoreA : '-'}
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs ${
            bWon
              ? 'border-l-2 border-[#3b82f6] bg-[#3b82f6]/[0.08] text-[#e6e8ec] font-medium'
              : 'border-l-2 border-transparent text-[#8b93a1]'
          }`}
        >
          <span className="truncate">{match.team_b}</span>
          <span
            className={`font-mono tabular-nums shrink-0 ${
              bWon ? 'text-[#e6e8ec] font-semibold' : 'text-[#8b93a1]'
            }`}
          >
            {scoreB !== null && scoreB !== undefined ? scoreB : '-'}
          </span>
        </div>
      </div>
    </button>
  );
}

function GrandFinalPanel({
  matches,
  onSelectMatch,
}: {
  matches: MatchEntry[];
  onSelectMatch: (match: MatchEntry) => void;
}) {
  if (matches.length === 0) return null;

  return (
    <div className="rounded-lg border border-[#3b82f6]/45 bg-[#111419] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#e6e8ec]">Grand Final</span>
        <span className="text-[#8b93a1]">{matches[0].status}</span>
      </div>

      <div className="space-y-2">
        {matches.map((match, idx) => (
          <MatchNode
            key={match.key}
            match={match}
            highlight
            fullWidth
            subtitle={matches.length > 1 ? `Grand Final M${idx + 1}` : 'Grand Final'}
            onSelect={onSelectMatch}
          />
        ))}
      </div>
    </div>
  );
}

function BracketColumns({
  title,
  columns,
  thirdPlaceMatch,
  showRoundJumps = false,
  onSelectMatch,
}: {
  title?: string;
  columns: Array<{ id: string; title: string; matches: MatchEntry[]; isFinal?: boolean }>;
  thirdPlaceMatch?: MatchEntry | null;
  showRoundJumps?: boolean;
  onSelectMatch: (match: MatchEntry) => void;
}) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const colRefs = useRef<Record<string, HTMLDivElement | null>>({});

  if (columns.length === 0) return null;

  const canOverlayThirdPlace = Boolean(
    thirdPlaceMatch && (columns[0]?.matches.length ?? 0) >= 4
  );

  const jumpToColumn = (colId: string) => {
    const scroller = scrollRef.current;
    const target = colRefs.current[colId];
    if (!scroller || !target) return;
    scroller.scrollTo({ left: Math.max(0, target.offsetLeft - 8), behavior: 'smooth' });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title && (
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8b93a1]">
            {title}
          </h3>
        )}
        {showRoundJumps && columns.length > 1 && (
          <div className="flex flex-wrap items-center gap-1">
            {columns.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => jumpToColumn(col.id)}
                className="rounded border border-[#232833] bg-[#111419] px-2 py-0.5 text-[11px] text-[#8b93a1] hover:text-[#e6e8ec] hover:bg-[#161a21] whitespace-nowrap cursor-pointer"
              >
                {col.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-2">
        <div className="inline-flex items-stretch gap-0 min-w-max py-1">
          {columns.map((col, colIdx) => {
            const hasNext = colIdx < columns.length - 1;
            const nextCount = hasNext ? columns[colIdx + 1].matches.length : 0;
            const pairsIntoNext = hasNext && col.matches.length === nextCount * 2;
            const directIntoNext = hasNext && col.matches.length === nextCount;

            return (
              <div
                key={col.id}
                ref={(el) => {
                  colRefs.current[col.id] = el;
                }}
                className="flex items-stretch"
              >
                <div className="flex flex-col">
                  <div className="mb-2 px-0.5 text-[11px] font-medium text-[#8b93a1]">
                    {col.title}
                  </div>

                  <div className="relative flex-1 flex flex-col">
                    {col.matches.map((match, mIdx) => {
                      const isPairTop = pairsIntoNext && mIdx % 2 === 0;
                      const isPairBottom = pairsIntoNext && mIdx % 2 === 1;
                      return (
                        <div key={match.key} className="relative flex-1 flex items-center py-1.5">
                          {colIdx > 0 && (
                            <span
                              aria-hidden="true"
                              className="h-px w-3.5 bg-[#232833] shrink-0"
                            />
                          )}

                          <MatchNode
                            match={match}
                            highlight={Boolean(col.isFinal)}
                            subtitle={col.isFinal ? 'Final' : `${col.title} · M${mIdx + 1}`}
                            onSelect={onSelectMatch}
                          />

                          {hasNext && (
                            <div className="relative w-5 self-stretch flex items-center shrink-0">
                              <span
                                aria-hidden="true"
                                className="h-px w-5 bg-[#232833] block"
                              />
                              {pairsIntoNext && (
                                <span
                                  aria-hidden="true"
                                  className={`absolute right-0 w-px bg-[#232833] ${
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
                                  className="absolute right-0 top-1/2 -translate-y-1/2 h-1 w-1 rounded-full bg-[#3b82f6]/60"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Detached standalone 3rd Place card directly below Final with NO connector lines */}
                    {col.isFinal && thirdPlaceMatch && canOverlayThirdPlace && (
                      <div className="absolute left-3.5 top-[calc(50%+58px)] z-10">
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

        {thirdPlaceMatch && !canOverlayThirdPlace && (
          <div className="mt-3 pt-3 border-t border-[#232833] flex justify-end">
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

function MobileSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  return (
    <div id={id} className="border-t border-[#232833] pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-left py-1 text-xs font-semibold uppercase tracking-wider text-[#8b93a1] hover:text-[#e6e8ec] cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pt-2">{children}</div>}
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
      <div className="space-y-5">
        {/* Mobile & Tablet: Grand Final first, then collapsible Winners & Losers */}
        <div className="space-y-4 lg:hidden">
          {gfMatches.length > 0 && (
            <GrandFinalPanel matches={gfMatches} onSelectMatch={onSelectMatch} />
          )}

          {winnersCols.length > 0 && (
            <MobileSection title="Winners Bracket">
              <BracketColumns
                columns={winnersCols}
                showRoundJumps
                onSelectMatch={onSelectMatch}
              />
            </MobileSection>
          )}

          {losersCols.length > 0 && (
            <MobileSection title="Losers Bracket">
              <BracketColumns
                columns={losersCols}
                showRoundJumps
                onSelectMatch={onSelectMatch}
              />
            </MobileSection>
          )}
        </div>

        {/* Desktop: Grand Final docked top-right beside Winners & Losers */}
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_256px] gap-6 items-start">
          <div className="min-w-0 space-y-6">
            {winnersCols.length > 0 && (
              <div className="min-w-0 border-t border-[#232833] pt-4">
                <BracketColumns
                  title="Winners Bracket"
                  columns={winnersCols}
                  showRoundJumps
                  onSelectMatch={onSelectMatch}
                />
              </div>
            )}

            {losersCols.length > 0 && (
              <div className="min-w-0 border-t border-[#232833] pt-4">
                <BracketColumns
                  title="Losers Bracket"
                  columns={losersCols}
                  showRoundJumps
                  onSelectMatch={onSelectMatch}
                />
              </div>
            )}
          </div>

          {gfMatches.length > 0 && (
            <div className="sticky top-20 pt-4">
              <GrandFinalPanel matches={gfMatches} onSelectMatch={onSelectMatch} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Single Elimination (main-stage: Round of 16 -> Quarter-Finals -> Semi-Finals -> Final + detached 3rd Place)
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
    <div className="border-t border-[#232833] pt-4">
      <BracketColumns
        title="Bracket"
        columns={singleCols}
        thirdPlaceMatch={thirdPlaceMatch}
        showRoundJumps
        onSelectMatch={onSelectMatch}
      />
    </div>
  );
}
