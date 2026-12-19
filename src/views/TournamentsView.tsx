import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, RefreshCw, Search, X } from 'lucide-react';
import {
  formatMatchLabel,
  isDiscordSnowflake,
  isNetworkError,
  isNotFoundError,
  pickDefaultSeasonId,
} from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { BracketView } from '../components/BracketView';
import { MatchResultModal } from '../components/MatchResultModal';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
import type {
  GroupTable,
  MatchEntry,
  PlacementEntry,
  RoundEntry,
  SeasonSummary,
  TeamRecord,
  TeamSummary,
  TournamentPlayerStat,
  WaitlistEntry,
} from '../types/cardinal';

type SeasonTab = 'matches' | 'group-stage' | 'teams' | 'placements' | 'stats' | 'waitlist';

const SEASON_TABS: Array<{ id: SeasonTab; label: string }> = [
  { id: 'matches', label: 'Matches' },
  { id: 'group-stage', label: 'Groups' },
  { id: 'teams', label: 'Teams' },
  { id: 'placements', label: 'Placements' },
  { id: 'stats', label: 'Stats' },
  { id: 'waitlist', label: 'Waitlist' },
];

type StatSortKey = 'score' | 'kills' | 'kd' | 'objectives' | 'multi_kills' | 'matches';

export function TournamentsView({
  initialSeasonId,
  onSeasonChange,
}: {
  initialSeasonId?: string;
  onSeasonChange?: (seasonId: string) => void;
}) {
  const { client, cache, openPlayerProfile } = useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>(cache.current.seasons?.seasons ?? []);
  const [activeSeasonId, setActiveSeasonId] = useState<string>(
    cache.current.seasons?.active_season ?? ''
  );
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>(() => {
    if (initialSeasonId && initialSeasonId !== 'seasons' && initialSeasonId !== 'active') {
      return initialSeasonId;
    }
    return cache.current.seasons ? pickDefaultSeasonId(cache.current.seasons) : '';
  });
  const [seasonDetail, setSeasonDetail] = useState<SeasonSummary | null>(() => {
    if (!selectedSeasonId) return null;
    return cache.current.overviews[selectedSeasonId]?.season ?? null;
  });
  const [seasonsLoading, setSeasonsLoading] = useState(!cache.current.seasons);
  const [seasonsError, setSeasonsError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<SeasonTab>('matches');
  const [matchLayout, setMatchLayout] = useState<'bracket' | 'table'>('bracket');
  const [selectedMatch, setSelectedMatch] = useState<MatchEntry | null>(null);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  const cachedOverview = selectedSeasonId ? cache.current.overviews[selectedSeasonId] : undefined;
  const [rounds, setRounds] = useState<RoundEntry[]>(cachedOverview?.rounds ?? []);
  const [matches, setMatches] = useState<MatchEntry[]>(cachedOverview?.matches ?? []);
  const [groups, setGroups] = useState<GroupTable[]>(cachedOverview?.group_stage ?? []);
  const [teams, setTeams] = useState<TeamSummary[]>(cachedOverview?.teams ?? []);
  const [placements, setPlacements] = useState<PlacementEntry[]>(cachedOverview?.placements ?? []);
  const [stats, setStats] = useState<TournamentPlayerStat[]>(cachedOverview?.stats ?? []);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(cachedOverview?.waitlist ?? []);

  const [searchQuery, setSearchQuery] = useState('');
  const [roundFilter, setRoundFilter] = useState<string>('all');
  const [statSort, setStatSort] = useState<{ key: StatSortKey; dir: 'desc' | 'asc' }>({
    key: 'score',
    dir: 'desc',
  });

  // Team detail drawer state
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [teamDetail, setTeamDetail] = useState<TeamSummary | null>(null);
  const [teamRecord, setTeamRecord] = useState<TeamRecord | null>(null);
  const [teamDetailLoading, setTeamDetailLoading] = useState(false);
  const [teamDetailError, setTeamDetailError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSeasonId && initialSeasonId !== 'seasons' && initialSeasonId !== 'active') {
      setSelectedSeasonId(initialSeasonId);
    }
  }, [initialSeasonId]);

  useEffect(() => {
    if (selectedSeasonId && onSeasonChange) {
      onSeasonChange(selectedSeasonId);
    }
  }, [selectedSeasonId, onSeasonChange]);

  const applyOverview = useCallback((overview: typeof cachedOverview) => {
    if (!overview) return;
    setSeasonDetail(overview.season);
    setRounds(overview.rounds);
    setMatches(overview.matches);
    setGroups(overview.group_stage);
    setTeams(overview.teams);
    setPlacements(overview.placements);
    setStats(overview.stats);
    setWaitlist(overview.waitlist);
  }, []);

  const loadSeasons = useCallback(
    async (force = false) => {
      if (!client.isConfigured) return;
      if (!force && cache.current.seasons) {
        const data = cache.current.seasons;
        setSeasons(data.seasons);
        setActiveSeasonId(data.active_season);
        setSelectedSeasonId((prev) => {
          if (prev && prev !== 'seasons' && prev !== 'active' && data.seasons.some((s) => s.id === prev)) {
            return prev;
          }
          return pickDefaultSeasonId(data);
        });
        setSeasonsLoading(false);
        return;
      }

      setSeasonsLoading(true);
      setSeasonsError(null);
      try {
        const data = await client.getSeasonsData();
        cache.current.seasons = data;
        setSeasons(data.seasons);
        setActiveSeasonId(data.active_season);
        setSelectedSeasonId((prev) => {
          if (prev && prev !== 'seasons' && prev !== 'active' && data.seasons.some((s) => s.id === prev)) {
            return prev;
          }
          return pickDefaultSeasonId(data);
        });
      } catch (err) {
        if (isNotFoundError(err)) {
          setSeasons([]);
          setActiveSeasonId('');
          setSelectedSeasonId('');
        } else if (isNetworkError(err)) {
          setSeasonsError(err instanceof Error ? err.message : 'Unable to reach API.');
        } else {
          setSeasonsError(err instanceof Error ? err.message : 'Failed to load seasons.');
        }
      } finally {
        setSeasonsLoading(false);
      }
    },
    [client, cache]
  );

  useEffect(() => {
    void loadSeasons(false);
  }, [loadSeasons]);

  const loadSeasonOverview = useCallback(
    async (force = false) => {
      if (
        !client.isConfigured ||
        !selectedSeasonId ||
        selectedSeasonId === 'seasons' ||
        selectedSeasonId === 'active'
      ) {
        setSeasonDetail(null);
        setRounds([]);
        setMatches([]);
        setGroups([]);
        setTeams([]);
        setPlacements([]);
        setStats([]);
        setWaitlist([]);
        return;
      }

      if (!force && cache.current.overviews[selectedSeasonId]) {
        setTabError(null);
        setTabLoading(false);
        applyOverview(cache.current.overviews[selectedSeasonId]);
        return;
      }

      const fallbackSeason = seasons.find((s) => s.id === selectedSeasonId) ?? null;
      if (fallbackSeason) setSeasonDetail(fallbackSeason);

      setTabLoading(true);
      setTabError(null);
      try {
        const overview = await client.getSeasonOverview(selectedSeasonId);
        cache.current.overviews[selectedSeasonId] = overview;
        applyOverview(overview);
      } catch (err) {
        if (isNotFoundError(err)) {
          setSeasonDetail(fallbackSeason);
          setRounds([]);
          setMatches([]);
          setGroups([]);
          setTeams([]);
          setPlacements([]);
          setStats([]);
          setWaitlist([]);
        } else {
          setTabError(err instanceof Error ? err.message : 'Unable to load season overview.');
        }
      } finally {
        setTabLoading(false);
      }
    },
    [client, cache, selectedSeasonId, seasons, applyOverview]
  );

  useEffect(() => {
    setSearchQuery('');
    setRoundFilter('all');
    setSelectedTeamId(null);
    setSelectedMatch(null);
    void loadSeasonOverview(false);
  }, [selectedSeasonId, loadSeasonOverview]);

  const visibleTabs = useMemo(
    () =>
      SEASON_TABS.filter((t) => {
        if (t.id === 'group-stage') return groups.length > 0;
        if (t.id === 'waitlist') return waitlist.length > 0 || Boolean(seasonDetail?.registration_open);
        return true;
      }),
    [groups.length, waitlist.length, seasonDetail?.registration_open]
  );

  useEffect(() => {
    if (!tabLoading && !visibleTabs.some((t) => t.id === activeTab)) {
      setActiveTab('matches');
    }
  }, [tabLoading, visibleTabs, activeTab]);

  const openTeamDetail = async (teamIdOrName: string) => {
    if (!selectedSeasonId) return;
    const matchedTeam =
      teams.find((t) => t.id === teamIdOrName || t.name === teamIdOrName) ?? null;
    const resolvedId = matchedTeam?.id ?? teamIdOrName;
    setSelectedTeamId(resolvedId);
    setTeamDetail(matchedTeam);
    setTeamRecord(null);
    setTeamDetailLoading(true);
    setTeamDetailError(null);
    try {
      const [detailRes, recordRes] = await Promise.allSettled([
        client.getTeamDetail(selectedSeasonId, resolvedId),
        client.getTeamRecord(selectedSeasonId, resolvedId),
      ]);
      if (detailRes.status === 'fulfilled') {
        setTeamDetail(detailRes.value);
      } else if (!matchedTeam && !isNotFoundError(detailRes.reason)) {
        setTeamDetailError(
          detailRes.reason instanceof Error
            ? detailRes.reason.message
            : 'Failed to load team details.'
        );
      }
      setTeamRecord(recordRes.status === 'fulfilled' ? recordRes.value : null);
    } finally {
      setTeamDetailLoading(false);
    }
  };

  const roundNames = useMemo(() => {
    const set = new Set<string>();
    rounds.forEach((r) => set.add(r.name));
    matches.forEach((m) => {
      if (m.round) set.add(m.round);
    });
    return Array.from(set);
  }, [rounds, matches]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (roundFilter !== 'all' && m.round !== roundFilter) return false;
      if (!q) return true;
      return (
        m.team_a.toLowerCase().includes(q) ||
        m.team_b.toLowerCase().includes(q) ||
        m.key.toLowerCase().includes(q) ||
        (m.round ?? '').toLowerCase().includes(q)
      );
    });
  }, [matches, roundFilter, searchQuery]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        (t.tag ?? '').toLowerCase().includes(q) ||
        t.mains.some((m) => m.name.toLowerCase().includes(q)) ||
        t.bench.some((m) => m.name.toLowerCase().includes(q))
    );
  }, [teams, searchQuery]);

  const hasAnyObjectives = useMemo(() => stats.some((s) => s.objectives > 0), [stats]);

  const sortedStats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? stats.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            (s.team ?? '').toLowerCase().includes(q) ||
            (s.account_id ?? '').toLowerCase().includes(q)
        )
      : [...stats];

    list.sort((a, b) => {
      const av = a[statSort.key];
      const bv = b[statSort.key];
      return statSort.dir === 'desc' ? bv - av : av - bv;
    });
    return list;
  }, [stats, searchQuery, statSort]);

  const statLeaders = useMemo(() => {
    if (stats.length === 0) return null;
    const topScore = [...stats].sort((a, b) => b.score - a.score)[0];
    const topKills = [...stats].sort((a, b) => b.kills - a.kills)[0];
    const topKd = [...stats].sort((a, b) => b.kd - a.kd)[0];
    const items = [
      { label: 'Top Score', player: topScore.name, accountId: topScore.account_id, value: String(topScore.score) },
      { label: 'Top Kills', player: topKills.name, accountId: topKills.account_id, value: String(topKills.kills) },
      { label: 'Top K/D', player: topKd.name, accountId: topKd.account_id, value: topKd.kd.toFixed(2) },
    ];
    if (hasAnyObjectives) {
      const topObj = [...stats].sort((a, b) => b.objectives - a.objectives)[0];
      items.push({
        label: 'Top Objectives',
        player: topObj.name,
        accountId: topObj.account_id,
        value: String(topObj.objectives),
      });
    }
    return items;
  }, [stats, hasAnyObjectives]);

  const toggleSort = (key: StatSortKey) => {
    setStatSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { key, dir: 'desc' }
    );
  };

  const championName =
    seasonDetail?.champion ||
    (seasonDetail?.raw_status === 'COMPLETED' ? placements.find((p) => p.place === 1)?.team_name : undefined);

  return (
    <section className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">
            {seasonDetail?.name ?? 'Tournaments'}
          </h1>
          {seasonDetail?.started_at && (
            <p className="text-xs text-[#8b93a1] font-mono tabular-nums mt-0.5">
              Started {seasonDetail.started_at}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="season-select" className="sr-only">
            Season
          </label>
          <select
            id="season-select"
            value={selectedSeasonId}
            onChange={(e) => setSelectedSeasonId(e.target.value)}
            disabled={seasonsLoading || seasons.length === 0}
            className="h-9 min-w-[150px] rounded-md border border-[#232833] bg-[#111419] px-3 py-0 text-sm leading-normal text-[#e6e8ec] focus:border-[#3b82f6]"
          >
            {seasons.length === 0 ? (
              <option value="">No seasons</option>
            ) : (
              seasons.map((s) => {
                const isActive = Boolean(
                  activeSeasonId && activeSeasonId !== '0' && s.id === activeSeasonId
                );
                return (
                  <option key={s.id} value={s.id}>
                    {isActive ? `${s.name} (Active)` : s.name}
                  </option>
                );
              })
            )}
          </select>

          <button
            type="button"
            aria-label="Refresh"
            onClick={() => {
              void loadSeasons(true);
              void loadSeasonOverview(true);
            }}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#232833] bg-[#111419] text-[#8b93a1] hover:text-[#e6e8ec] hover:bg-[#161a21] shrink-0 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${seasonsLoading || tabLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Flat Metadata Strip */}
      {seasonDetail && (
        <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-3 rounded-lg border border-[#232833] bg-[#111419] px-4 py-3 text-xs">
          <div>
            <dt className="text-[#8b93a1]">Status</dt>
            <dd className={`mt-0.5 font-medium ${seasonDetail.raw_status === 'COMPLETED' ? 'text-[#22c55e]' : 'text-[#e6e8ec]'}`}>
              {seasonDetail.status}
            </dd>
          </div>
          <div>
            <dt className="text-[#8b93a1]">Series</dt>
            <dd className="mt-0.5 font-medium text-[#e6e8ec]">{seasonDetail.series ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-[#8b93a1]">Mode</dt>
            <dd className="mt-0.5 font-medium text-[#e6e8ec]">{seasonDetail.mode ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-[#8b93a1]">Type</dt>
            <dd className="mt-0.5 font-medium text-[#e6e8ec]">{seasonDetail.type ?? '-'}</dd>
          </div>
          <div>
            <dt className="text-[#8b93a1]">Teams</dt>
            <dd className="mt-0.5 font-mono tabular-nums font-medium text-[#e6e8ec]">
              {seasonDetail.team_count ?? teams.length}
            </dd>
          </div>
          <div>
            <dt className="text-[#8b93a1]">Champion</dt>
            <dd className="mt-0.5 font-medium text-[#e6e8ec] truncate">
              {championName ?? '-'}
            </dd>
          </div>
        </dl>
      )}

      {seasonsError ? (
        <ErrorState message={seasonsError} onRetry={() => void loadSeasons(true)} />
      ) : seasonsLoading && seasons.length === 0 ? (
        <TableSkeleton rows={5} cols={4} />
      ) : seasons.length === 0 ? (
        <EmptyState title="No tournaments yet" />
      ) : (
        <>
          {/* Sub-tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#232833]">
            <div className="flex flex-wrap items-center gap-5">
              {visibleTabs.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`relative pb-2.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive ? 'text-[#e6e8ec]' : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                    }`}
                  >
                    {t.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-[#3b82f6]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 pb-2 sm:pb-1.5">
              {activeTab === 'matches' && (
                <div className="inline-flex rounded-md border border-[#232833] bg-[#111419] p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setMatchLayout('bracket')}
                    className={`px-2.5 py-1 rounded-sm cursor-pointer ${
                      matchLayout === 'bracket'
                        ? 'bg-[#161a21] text-[#e6e8ec] font-medium'
                        : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                    }`}
                  >
                    Bracket
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatchLayout('table')}
                    className={`px-2.5 py-1 rounded-sm cursor-pointer ${
                      matchLayout === 'table'
                        ? 'bg-[#161a21] text-[#e6e8ec] font-medium'
                        : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                    }`}
                  >
                    Table
                  </button>
                </div>
              )}

              {((activeTab === 'matches' && matchLayout === 'table') ||
                activeTab === 'teams' ||
                activeTab === 'stats') && (
                <div className="relative flex-1 sm:w-52">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8b93a1]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeTab === 'matches'
                        ? 'Filter matches...'
                        : activeTab === 'teams'
                          ? 'Search teams...'
                          : 'Search players...'
                    }
                    className="h-8 w-full rounded-md border border-[#232833] bg-[#111419] pl-8 pr-2.5 text-xs text-[#e6e8ec] placeholder:text-[#8b93a1] focus:border-[#3b82f6]"
                  />
                </div>
              )}
            </div>
          </div>

          {tabError ? (
            <ErrorState message={tabError} onRetry={() => void loadSeasonOverview(true)} />
          ) : tabLoading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : (
            <>
              {/* MATCHES */}
              {activeTab === 'matches' && (
                <div className="space-y-4">
                  {matchLayout === 'table' && roundNames.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRoundFilter('all')}
                        className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                          roundFilter === 'all'
                            ? 'border-[#3b82f6] bg-[#3b82f6]/10 text-[#e6e8ec]'
                            : 'border-[#232833] bg-[#111419] text-[#8b93a1] hover:text-[#e6e8ec]'
                        }`}
                      >
                        All Rounds
                      </button>
                      {roundNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setRoundFilter(name)}
                          className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                            roundFilter === name
                              ? 'border-[#3b82f6] bg-[#3b82f6]/10 text-[#e6e8ec]'
                              : 'border-[#232833] bg-[#111419] text-[#8b93a1] hover:text-[#e6e8ec]'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}

                  {matches.length === 0 ? (
                    <EmptyState title="No matches yet" />
                  ) : matchLayout === 'bracket' ? (
                    <BracketView rounds={rounds} onSelectMatch={setSelectedMatch} />
                  ) : filteredMatches.length === 0 ? (
                    <EmptyState title="No matches found" />
                  ) : (
                    <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                              <th className="py-2.5 pl-4 pr-3">Match</th>
                              <th className="py-2.5 px-3 hidden sm:table-cell">Round</th>
                              <th className="py-2.5 px-3">Matchup</th>
                              <th className="py-2.5 px-3 text-right">Score</th>
                              <th className="py-2.5 pl-3 pr-4 text-right hidden md:table-cell">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#232833] text-sm">
                            {filteredMatches.map((m) => {
                              const aWon = Boolean(
                                m.winner && (m.winner === m.team_a || m.winner_idx === 0 || m.winner === m.team_a_id)
                              );
                              const bWon = Boolean(
                                m.winner && (m.winner === m.team_b || m.winner_idx === 1 || m.winner === m.team_b_id)
                              );
                              const sA = m.score_a ?? m.series_a;
                              const sB = m.score_b ?? m.series_b;
                              return (
                                <tr
                                  key={m.key}
                                  onClick={() => setSelectedMatch(m)}
                                  className="hover:bg-[#161a21] cursor-pointer"
                                >
                                  <td className="py-2.5 pl-4 pr-3 text-xs text-[#8b93a1] whitespace-nowrap">
                                    {formatMatchLabel(m.key, m.stage, m.round, m.label)}
                                  </td>
                                  <td className="py-2.5 px-3 text-xs text-[#8b93a1] whitespace-nowrap hidden sm:table-cell">
                                    {m.round || m.group || '-'}
                                  </td>
                                  <td className="py-2.5 px-3 text-xs sm:text-sm">
                                    <span className={aWon ? 'font-medium text-[#e6e8ec]' : 'text-[#8b93a1]'}>
                                      {m.team_a}
                                    </span>
                                    <span className="mx-1.5 text-[#8b93a1]">vs</span>
                                    <span className={bWon ? 'font-medium text-[#e6e8ec]' : 'text-[#8b93a1]'}>
                                      {m.team_b}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-[#e6e8ec] whitespace-nowrap">
                                    {sA !== null && sA !== undefined && sB !== null && sB !== undefined
                                      ? `${sA} - ${sB}`
                                      : '-'}
                                  </td>
                                  <td className="py-2.5 pl-3 pr-4 text-right text-xs whitespace-nowrap hidden md:table-cell">
                                    <span className={m.winner ? 'text-[#22c55e]' : 'text-[#8b93a1]'}>
                                      {m.status}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* GROUPS */}
              {activeTab === 'group-stage' && (() => {
                const advanceCount = groups.find(
                  (g) => (g.winning_teams_per_group ?? 0) > 0
                )?.winning_teams_per_group;

                return (
                  <div className="space-y-4">
                    {advanceCount && advanceCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-[#8b93a1]">
                        <span aria-hidden="true" className="h-3 w-0.5 bg-[#22c55e]" />
                        <span>Top {advanceCount} advance</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {groups.map((group) => {
                        const cutoff = group.winning_teams_per_group ?? advanceCount;
                        return (
                          <div key={group.name} className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                            <div className="border-b border-[#232833] px-4 py-2.5 flex items-center justify-between">
                              <h2 className="text-sm font-semibold text-[#e6e8ec]">{group.name}</h2>
                              <span className="text-xs font-mono tabular-nums text-[#8b93a1]">
                                {group.rows.length} teams
                              </span>
                            </div>

                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="border-b border-[#232833] text-[11px] font-medium text-[#8b93a1]">
                                    <th className="py-2 pl-4 pr-2 w-9">#</th>
                                    <th className="py-2 px-2">Team</th>
                                    <th className="py-2 px-2 text-right">P</th>
                                    <th className="py-2 px-2 text-right">W</th>
                                    <th className="py-2 px-2 text-right">L</th>
                                    <th className="py-2 px-2 text-right">Pts</th>
                                    <th className="py-2 pl-2 pr-4 text-right">Diff</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#232833] text-xs">
                                  {group.rows.map((row) => {
                                    const advances = Boolean(
                                      row.qualified ?? (cutoff && cutoff > 0 && row.rank <= cutoff)
                                    );
                                    return (
                                      <tr
                                        key={`${group.name}-${row.team_name}-${row.rank}`}
                                        className="hover:bg-[#161a21]"
                                      >
                                        <td
                                          className={`py-2 pl-3.5 pr-2 font-mono tabular-nums border-l-2 ${
                                            advances
                                              ? 'border-[#22c55e] text-[#22c55e] font-semibold'
                                              : 'border-transparent text-[#8b93a1]'
                                          }`}
                                        >
                                          {row.rank}
                                        </td>
                                        <td className="py-2 px-2 font-medium text-[#e6e8ec]">
                                          <button
                                            type="button"
                                            onClick={() => openTeamDetail(row.team_id || row.team_name)}
                                            className="hover:text-[#3b82f6] cursor-pointer text-left"
                                          >
                                            {row.team_name}
                                          </button>
                                        </td>
                                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#8b93a1]">
                                          {row.played}
                                        </td>
                                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#e6e8ec]">
                                          {row.wins}
                                        </td>
                                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#8b93a1]">
                                          {row.losses}
                                        </td>
                                        <td className="py-2 px-2 text-right font-mono tabular-nums font-semibold text-[#3b82f6]">
                                          {row.points}
                                        </td>
                                        <td className="py-2 pl-2 pr-4 text-right font-mono tabular-nums text-[#8b93a1]">
                                          {row.diff !== undefined ? (row.diff > 0 ? `+${row.diff}` : row.diff) : '-'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>

                            {group.rounds && group.rounds.length > 0 && (
                              <div className="border-t border-[#232833] divide-y divide-[#232833]">
                                {group.rounds.map((round) => (
                                  <div key={`${group.name}-${round.name}`} className="px-4 py-2.5 space-y-1.5">
                                    <p className="text-[11px] font-medium text-[#8b93a1]">
                                      {round.name}
                                    </p>
                                    <div className="divide-y divide-[#232833]/60">
                                      {round.matches.map((m) => {
                                        const aWon = Boolean(
                                          m.winner && (m.winner === m.team_a || m.winner_idx === 0)
                                        );
                                        const bWon = Boolean(
                                          m.winner && (m.winner === m.team_b || m.winner_idx === 1)
                                        );
                                        const sA = m.score_a ?? m.series_a;
                                        const sB = m.score_b ?? m.series_b;
                                        return (
                                          <button
                                            key={m.key}
                                            type="button"
                                            onClick={() => setSelectedMatch(m)}
                                            className="w-full py-1.5 flex items-center justify-between gap-2 text-xs hover:bg-[#161a21] px-1 -mx-1 rounded text-left cursor-pointer"
                                          >
                                            <span className="truncate">
                                              <span className={aWon ? 'font-medium text-[#e6e8ec]' : 'text-[#8b93a1]'}>
                                                {m.team_a}
                                              </span>
                                              <span className="mx-1.5 text-[#8b93a1]">vs</span>
                                              <span className={bWon ? 'font-medium text-[#e6e8ec]' : 'text-[#8b93a1]'}>
                                                {m.team_b}
                                              </span>
                                            </span>
                                            <span className="font-mono tabular-nums text-[#e6e8ec] shrink-0">
                                              {sA !== null && sA !== undefined && sB !== null && sB !== undefined
                                                ? `${sA}-${sB}`
                                                : '-'}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* TEAMS */}
              {activeTab === 'teams' && (
                filteredTeams.length === 0 ? (
                  <EmptyState title="No teams found" />
                ) : (
                  <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                            <th className="py-2.5 pl-4 pr-3">Team</th>
                            <th className="py-2.5 px-3 hidden sm:table-cell">Roster</th>
                            <th className="py-2.5 px-3 text-right hidden md:table-cell">Bench</th>
                            <th className="py-2.5 pl-3 pr-4 text-right">Record</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#232833] text-sm">
                          {filteredTeams.map((team) => (
                            <tr
                              key={team.id}
                              onClick={() => openTeamDetail(team.id)}
                              className="hover:bg-[#161a21] cursor-pointer"
                            >
                              <td className="py-2.5 pl-4 pr-3">
                                <span className="font-medium text-[#e6e8ec]">{team.name}</span>
                                {team.tag && (
                                  <span className="ml-1.5 font-mono text-xs text-[#8b93a1]">
                                    [{team.tag}]
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-xs text-[#8b93a1] hidden sm:table-cell">
                                {team.mains.length > 0
                                  ? team.mains.map((m) => m.name).join(', ')
                                  : '-'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-[#8b93a1] hidden md:table-cell">
                                {team.bench.length}
                              </td>
                              <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-xs text-[#e6e8ec] whitespace-nowrap">
                                {team.wins !== undefined || team.losses !== undefined
                                  ? `${team.wins ?? 0} - ${team.losses ?? 0}`
                                  : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              )}

              {/* PLACEMENTS */}
              {activeTab === 'placements' && (
                placements.length === 0 ? (
                  <EmptyState title="No placements yet" />
                ) : (
                  <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                          <th className="py-2.5 pl-4 pr-3 w-16">Place</th>
                          <th className="py-2.5 px-3">Team</th>
                          <th className="py-2.5 px-3 hidden sm:table-cell">Members</th>
                          <th className="py-2.5 pl-3 pr-4 text-right">Record</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#232833] text-sm">
                        {placements.map((p) => (
                          <tr
                            key={`${p.place}-${p.team_name}`}
                            onClick={() => openTeamDetail(p.team_id || p.team_name)}
                            className="hover:bg-[#161a21] cursor-pointer"
                          >
                            <td
                              className={`py-2.5 pl-4 pr-3 font-mono tabular-nums text-xs font-semibold ${
                                p.place === 1 ? 'text-[#3b82f6]' : 'text-[#8b93a1]'
                              }`}
                            >
                              #{p.place}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-[#e6e8ec]">
                              {p.team_name}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-[#8b93a1] hidden sm:table-cell">
                              {p.members && p.members.length > 0 ? p.members.join(', ') : '-'}
                            </td>
                            <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-xs text-[#8b93a1] whitespace-nowrap">
                              {p.record || p.prize || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {/* STATS */}
              {activeTab === 'stats' && (
                sortedStats.length === 0 ? (
                  <EmptyState title="No stats yet" />
                ) : (
                  <div className="space-y-4">
                    {statLeaders && (
                      <dl
                        className={`grid grid-cols-2 ${
                          statLeaders.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                        } gap-4 rounded-lg border border-[#232833] bg-[#111419] px-4 py-3 text-xs`}
                      >
                        {statLeaders.map((leader) => (
                          <div key={leader.label} className="min-w-0">
                            <dt className="text-[#8b93a1]">{leader.label}</dt>
                            <dd className="mt-0.5 flex items-baseline gap-2 min-w-0">
                              <span className="font-mono tabular-nums text-sm font-semibold text-[#e6e8ec]">
                                {leader.value}
                              </span>
                              <span className="truncate text-[#8b93a1]">{leader.player}</span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    )}

                    <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                              <th className="py-2.5 pl-4 pr-2 w-10">#</th>
                              <th className="py-2.5 px-3">Player</th>
                              <th className="py-2.5 px-3 hidden sm:table-cell">Team</th>
                              {(
                                [
                                  ['kills', 'Kills', ''],
                                  ['kd', 'K/D', ''],
                                  ...(hasAnyObjectives
                                    ? [['objectives', 'Obj', 'hidden md:table-cell']]
                                    : []),
                                  ['multi_kills', 'Multi', 'hidden lg:table-cell'],
                                  ['matches', 'M', 'hidden sm:table-cell'],
                                  ['score', 'Score', ''],
                                ] as Array<[StatSortKey, string, string]>
                              ).map(([key, label, cls]) => (
                                <th key={key} className={`py-2.5 px-2.5 text-right whitespace-nowrap ${cls}`}>
                                  <button
                                    type="button"
                                    onClick={() => toggleSort(key)}
                                    className={`inline-flex items-center gap-1 hover:text-[#e6e8ec] cursor-pointer ${
                                      statSort.key === key ? 'text-[#3b82f6]' : ''
                                    }`}
                                  >
                                    {label}
                                    <ArrowUpDown className="h-3 w-3" />
                                  </button>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#232833] text-xs">
                            {sortedStats.map((s, idx) => {
                              const profileId =
                                s.account_id && s.account_id !== '***'
                                  ? s.account_id
                                  : s.player_id.startsWith('a-')
                                    ? s.player_id
                                    : undefined;
                              return (
                                <tr
                                  key={s.player_id}
                                  onClick={() => profileId && openPlayerProfile(profileId)}
                                  className={profileId ? 'hover:bg-[#161a21] cursor-pointer' : ''}
                                >
                                  <td className="py-2.5 pl-4 pr-2 font-mono tabular-nums text-[#8b93a1]">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium text-[#e6e8ec] whitespace-nowrap">
                                    {s.name}
                                  </td>
                                  <td className="py-2.5 px-3 text-[#8b93a1] hidden sm:table-cell truncate max-w-[160px]">
                                    {s.team ?? '-'}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#e6e8ec]">
                                    {s.kills}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#8b93a1]">
                                    {s.kd.toFixed(2)}
                                  </td>
                                  {hasAnyObjectives && (
                                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#8b93a1] hidden md:table-cell">
                                      {s.objectives}
                                    </td>
                                  )}
                                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#8b93a1] hidden lg:table-cell">
                                    {s.multi_kills}
                                  </td>
                                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#8b93a1] hidden sm:table-cell">
                                    {s.matches}
                                  </td>
                                  <td className="py-2.5 pl-2.5 pr-4 text-right font-mono tabular-nums font-semibold text-[#3b82f6]">
                                    {s.score}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* WAITLIST */}
              {activeTab === 'waitlist' && (
                waitlist.length === 0 ? (
                  <EmptyState title="Waitlist is empty" />
                ) : (
                  <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                            <th className="py-2.5 pl-4 pr-3">Team</th>
                            <th className="py-2.5 px-3 hidden sm:table-cell">Account</th>
                            <th className="py-2.5 px-3">Note</th>
                            <th className="py-2.5 pl-3 pr-4 text-right hidden sm:table-cell">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#232833] text-xs">
                          {waitlist.map((entry, idx) => (
                            <tr key={`${entry.discord_id}-${idx}`} className="hover:bg-[#161a21]">
                              <td className="py-2.5 pl-4 pr-3 font-medium text-[#e6e8ec]">
                                {isDiscordSnowflake(entry.name) ? 'Waitlist Team' : entry.name}
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[#8b93a1] hidden sm:table-cell">
                                {entry.account_id || '-'}
                              </td>
                              <td className="py-2.5 px-3 text-[#8b93a1]">{entry.note || '-'}</td>
                              <td className="py-2.5 pl-3 pr-4 text-right font-mono tabular-nums text-[#8b93a1] hidden sm:table-cell whitespace-nowrap">
                                {entry.joined_at || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              )}
            </>
          )}
        </>
      )}

      {/* Team Detail Slide-over Drawer */}
      {selectedTeamId && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/75"
          onClick={() => setSelectedTeamId(null)}
        >
          <aside
            aria-label="Team details"
            className="w-full max-w-md bg-[#111419] border-l border-[#232833] h-full overflow-y-auto p-5 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#232833] pb-3">
              <div>
                <h2 className="text-base font-semibold text-[#e6e8ec]">
                  {teamDetail?.name ?? 'Team'}
                </h2>
                {teamDetail && (
                  <p className="mt-0.5 text-xs text-[#8b93a1] font-mono tabular-nums">
                    {teamDetail.seed !== undefined ? `Seed #${teamDetail.seed}` : `ID ${teamDetail.id}`}
                    {teamRecord ? ` · ${teamRecord.wins}W-${teamRecord.losses}L` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedTeamId(null)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8b93a1] hover:bg-[#161a21] hover:text-[#e6e8ec] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {teamDetailLoading ? (
              <TableSkeleton rows={4} cols={2} />
            ) : teamDetailError ? (
              <ErrorState
                message={teamDetailError}
                onRetry={() => openTeamDetail(selectedTeamId)}
              />
            ) : teamDetail ? (
              (() => {
                const isSeasonInProgress = seasonDetail?.raw_status === 'IN_PROGRESS';
                const teamHasPendingMatch = Boolean(
                  teamRecord?.matches.some((m) => m.raw_status === 'PENDING') ||
                    matches.some(
                      (m) =>
                        m.raw_status === 'PENDING' &&
                        (m.team_a_id === teamDetail.id ||
                          m.team_b_id === teamDetail.id ||
                          m.team_a === teamDetail.name ||
                          m.team_b === teamDetail.name)
                    )
                );
                const mainCount = teamDetail.mains.filter(
                  (m) => m.role === 'main' || m.role === 'captain'
                ).length;
                const teamSizeForReady = seasonDetail?.team_size ?? mainCount;
                const showReadyHint =
                  isSeasonInProgress && teamHasPendingMatch && teamSizeForReady > 0;

                return (
                  <div className="space-y-5">
                    <div>
                      <h3 className="text-xs font-medium text-[#8b93a1] mb-2">
                        Roster ({teamDetail.mains.length})
                        {showReadyHint && (
                          <span className="ml-2 font-mono">
                            · Needs {Math.max(1, teamSizeForReady - 1)} /ready
                          </span>
                        )}
                      </h3>
                      <div className="divide-y divide-[#232833] border-y border-[#232833]">
                        {teamDetail.mains.length === 0 ? (
                          <p className="py-2.5 text-xs text-[#8b93a1]">No players listed.</p>
                        ) : (
                          teamDetail.mains.map((m, i) => {
                            const validAccount = m.account_id && m.account_id !== '***' ? m.account_id : undefined;
                            return (
                              <div key={`${m.discord_id ?? m.name}-${i}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                                {validAccount ? (
                                  <button
                                    type="button"
                                    onClick={() => openPlayerProfile(validAccount)}
                                    className="font-medium text-[#e6e8ec] hover:text-[#3b82f6] cursor-pointer text-left"
                                  >
                                    {m.name}
                                  </button>
                                ) : (
                                  <span className="font-medium text-[#e6e8ec]">{m.name}</span>
                                )}
                                <span className="text-[#8b93a1]">
                                  {m.role === 'captain' ? 'Captain' : 'Main'}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {teamDetail.bench.length > 0 && (
                      <div>
                        <h3 className="text-xs font-medium text-[#8b93a1] mb-2">
                          Bench ({teamDetail.bench.length})
                        </h3>
                        <div className="divide-y divide-[#232833] border-y border-[#232833]">
                          {teamDetail.bench.map((m, i) => {
                            const validAccount = m.account_id && m.account_id !== '***' ? m.account_id : undefined;
                            return (
                              <div key={`${m.discord_id ?? m.name}-${i}`} className="py-2 flex items-center justify-between gap-2 text-xs">
                                {validAccount ? (
                                  <button
                                    type="button"
                                    onClick={() => openPlayerProfile(validAccount)}
                                    className="text-[#e6e8ec] hover:text-[#3b82f6] cursor-pointer text-left"
                                  >
                                    {m.name}
                                  </button>
                                ) : (
                                  <span className="text-[#e6e8ec]">{m.name}</span>
                                )}
                                <span className="text-[#8b93a1]">Bench</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {teamRecord && (
                      <div>
                        <h3 className="text-xs font-medium text-[#8b93a1] mb-2">
                          Matches ({teamRecord.wins}W-{teamRecord.losses}L)
                        </h3>
                        {teamRecord.matches.length === 0 ? (
                          <p className="text-xs text-[#8b93a1]">No matches yet.</p>
                        ) : (
                          <div className="divide-y divide-[#232833] border-y border-[#232833]">
                            {teamRecord.matches.map((m) => {
                              const hasScore =
                                m.score_a !== null &&
                                m.score_a !== undefined &&
                                m.score_b !== null &&
                                m.score_b !== undefined;
                              const hasSeries =
                                m.series_a !== null &&
                                m.series_a !== undefined &&
                                m.series_b !== null &&
                                m.series_b !== undefined;
                              return (
                                <button
                                  key={m.key}
                                  type="button"
                                  onClick={() => setSelectedMatch(m)}
                                  className="w-full py-2.5 flex items-center justify-between gap-3 text-xs text-left hover:bg-[#161a21] px-1 -mx-1 rounded cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <p className="text-[#e6e8ec] truncate">
                                      {m.team_a} vs {m.team_b}
                                    </p>
                                    <p className="text-[#8b93a1]">
                                      {formatMatchLabel(m.key, m.stage, m.round, m.label)} · {m.status}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0 font-mono tabular-nums">
                                    {(hasScore || hasSeries) && (
                                      <p className="text-[#e6e8ec] font-medium">
                                        {hasScore ? `${m.score_a}-${m.score_b}` : `${m.series_a}-${m.series_b}`}
                                      </p>
                                    )}
                                    {m.winner && (
                                      <p className="text-[#22c55e] text-[11px]">{m.winner}</p>
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()
            ) : null}
          </aside>
        </div>
      )}

      <MatchResultModal
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
        onSelectTeam={(teamIdOrName) => void openTeamDetail(teamIdOrName)}
        onSelectPlayer={(accountId) => openPlayerProfile(accountId)}
      />
    </section>
  );
}
