import { useRef, useState } from 'react';
import { Award, ChevronDown } from 'lucide-react';
import { formatMatchLabel } from '../api/cardinal';
import { ChampionCrest } from './CardinalEmblem';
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
  gold = false,
  fullWidth = false,
  onSelect,
}: {
  match: MatchEntry;
  subtitle?: string;
  highlight?: boolean;
  gold?: boolean;
  fullWidth?: boolean;
  onSelect: (m: MatchEntry) => void;
}) {
  const aWon = isSideWinner(match, 'a');
  const bWon = isSideWinner(match, 'b');
  const scoreA = match.score_a ?? match.series_a;
  const scoreB = match.score_b ?? match.series_b;
  const label = subtitle ?? formatMatchLabel(match.key, match.stage, match.round, match.label);

  const surfaceClass = gold
    ? 'sheen-card sheen-gold surface-champion hover:border-[#d9a441]/60'
    : highlight
      ? 'sheen-card surface-featured hover:border-[#3b82f6]/65'
      : 'surface-card surface-card-hover';

  return (
    <button
      type="button"
      onClick={() => onSelect(match)}
      className={`${
        fullWidth ? 'w-full' : 'w-[218px]'
      } shrink-0 rounded-lg text-left cursor-pointer overflow-hidden transition-colors ${surfaceClass}`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#1f2636] px-3 py-1.5 text-[11px] font-medium text-[#8a94a6]">
        <span className="truncate">{label}</span>
        {match.mvp && (
          <span className="inline-flex items-center gap-1 text-[#e8c16f] shrink-0">
            <Award className="h-3 w-3" />
            MVP
          </span>
        )}
      </div>

      <div className="divide-y divide-[#1f2636]">
        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            aWon ? 'bg-[#3b82f6]/10 text-[#eef1f6] font-semibold' : 'text-[#8a94a6]'
          }`}
        >
          <span className="truncate">{match.team_a}</span>
          <span
            className={`font-mono tabular-nums text-xs shrink-0 min-w-[20px] text-right ${
              aWon ? (gold ? 'text-[#e8c16f] font-semibold' : 'text-[#60a5fa] font-semibold') : 'text-[#5f6b7e]'
            }`}
          >
            {scoreA !== null && scoreA !== undefined ? scoreA : '-'}
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
            bWon ? 'bg-[#3b82f6]/10 text-[#eef1f6] font-semibold' : 'text-[#8a94a6]'
          }`}
        >
          <span className="truncate">{match.team_b}</span>
          <span
            className={`font-mono tabular-nums text-xs shrink-0 min-w-[20px] text-right ${
              bWon ? (gold ? 'text-[#e8c16f] font-semibold' : 'text-[#60a5fa] font-semibold') : 'text-[#5f6b7e]'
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
    <div className="sheen-card sheen-gold surface-champion rounded-xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-display font-bold text-champion">
          <ChampionCrest className="h-3.5 w-3.5 shrink-0" />
          Grand Final
        </span>
        <span className="text-[#8a94a6]">{matches[0].status}</span>
      </div>

      <div className="space-y-2.5">
        {matches.map((match, idx) => (
          <MatchNode
            key={match.key}
            match={match}
            gold
            fullWidth
            subtitle={matches.length > 1 ? `Grand Final M${idx + 1}` : 'Championship Match'}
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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title && (
          <h3 className="font-display text-sm font-semibold text-[#eef1f6]">{title}</h3>
        )}
        {showRoundJumps && columns.length > 1 && (
          <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5">
            {columns.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => jumpToColumn(col.id)}
                className="rounded-md border border-[#1f2636] bg-[#0f131b] px-2.5 py-1 text-[11px] font-medium text-[#8a94a6] hover:text-[#eef1f6] hover:border-[#2c364c] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {col.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <div ref={scrollRef} className="overflow-x-auto pb-3 bracket-scroll">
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
                  <div className="mb-2.5 px-1 text-[11px] font-semibold text-[#8a94a6]">
                    {col.title}
                  </div>

                  <div className="relative flex-1 flex flex-col">
                    {col.matches.map((match, mIdx) => {
                      const isPairTop = pairsIntoNext && mIdx % 2 === 0;
                      const isPairBottom = pairsIntoNext && mIdx % 2 === 1;
                      return (
                        <div key={match.key} className="relative flex-1 flex items-center py-2">
                          {colIdx > 0 && (
                            <span
                              aria-hidden="true"
                              className="h-px w-4 bg-[#2c364c] shrink-0"
                            />
                          )}

                          <MatchNode
                            match={match}
                            gold={Boolean(col.isFinal)}
                            subtitle={col.isFinal ? 'Final' : `${col.title} · M${mIdx + 1}`}
                            onSelect={onSelectMatch}
                          />

                          {hasNext && (
                            <div className="relative w-5 self-stretch flex items-center shrink-0">
                              <span
                                aria-hidden="true"
                                className="h-px w-5 bg-[#2c364c] block"
                              />
                              {pairsIntoNext && (
                                <span
                                  aria-hidden="true"
                                  className={`absolute right-0 w-px bg-[#2c364c] ${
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
                                  className="absolute right-0 top-1/2 -translate-y-1/2 h-1.5 w-1.5 rounded-full bg-[#3b82f6]/70"
                                />
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Detached standalone 3rd Place card directly below Final with NO connector lines */}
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

        {thirdPlaceMatch && !canOverlayThirdPlace && (
          <div className="mt-4 pt-4 border-t border-[#1f2636] flex justify-end">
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
    <div id={id} className="surface-card rounded-xl px-4 py-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between text-left py-1 font-display text-sm font-semibold text-[#eef1f6] cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#8a94a6] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      {open && <div className="pt-3">{children}</div>}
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
      <div className="space-y-4">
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
        <div className="hidden lg:grid lg:grid-cols-[minmax(0,1fr)_272px] gap-5 items-start">
          <div className="min-w-0 space-y-5">
            {winnersCols.length > 0 && (
              <div className="surface-card rounded-xl p-5 min-w-0">
                <BracketColumns
                  title="Winners Bracket"
                  columns={winnersCols}
                  showRoundJumps
                  onSelectMatch={onSelectMatch}
                />
              </div>
            )}

            {losersCols.length > 0 && (
              <div className="surface-card rounded-xl p-5 min-w-0">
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
            <div className="sticky top-20">
              <GrandFinalPanel matches={gfMatches} onSelectMatch={onSelectMatch} />
            </div>
          )}
        </div>
      </div>
    );
  }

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
    <div className="surface-card rounded-xl p-4 sm:p-5">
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
