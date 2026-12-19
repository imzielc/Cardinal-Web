import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, Award, RefreshCw, Search, Trophy, X } from 'lucide-react';
import {
  formatMatchLabel,
  isDiscordSnowflake,
  isNetworkError,
  isNotFoundError,
  pickDefaultSeasonId,
} from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import { BracketView } from '../components/BracketView';
import { CardinalLogo, ChampionCrest } from '../components/CardinalEmblem';
import { MatchResultModal } from '../components/MatchResultModal';
import { CardGridSkeleton, EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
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

  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [teamDetail, setTeamDetail] = useState<TeamSummary | null>(null);
  const [teamRecord, setTeamRecord] = useState<TeamRecord | null>(null);
  const [teamDetailLoading, setTeamDetailLoading] = useState(false);
  const [teamDetailError, setTeamDetailError] = useState<string | null>(null);
  useBodyScrollLock(Boolean(selectedTeamId));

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
          if (
            prev &&
            prev !== 'seasons' &&
            prev !== 'active' &&
            data.seasons.some((s) => s.id === prev)
          ) {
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
          if (
            prev &&
            prev !== 'seasons' &&
            prev !== 'active' &&
            data.seasons.some((s) => s.id === prev)
          ) {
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
        if (t.id === 'waitlist')
          return waitlist.length > 0 || Boolean(seasonDetail?.registration_open);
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
      {
        label: 'Top Score',
        player: topScore.name,
        team: topScore.team,
        accountId: topScore.account_id,
        value: String(topScore.score),
      },
      {
        label: 'Top Kills',
        player: topKills.name,
        team: topKills.team,
        accountId: topKills.account_id,
        value: String(topKills.kills),
      },
      {
        label: 'Top K/D',
        player: topKd.name,
        team: topKd.team,
        accountId: topKd.account_id,
        value: topKd.kd.toFixed(2),
      },
    ];
    if (hasAnyObjectives) {
      const topObj = [...stats].sort((a, b) => b.objectives - a.objectives)[0];
      items.push({
        label: 'Top Objectives',
        player: topObj.name,
        team: topObj.team,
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
    (seasonDetail?.raw_status === 'COMPLETED'
      ? placements.find((p) => p.place === 1)?.team_name
      : undefined);

  const podium = placements.filter((p) => p.place >= 1 && p.place <= 3).slice(0, 3);
  const restPlacements = placements.filter((p) => p.place > 3);

  return (
    <section className="space-y-5">
      {/* Crafted Season Header Card */}
      <div className="anim-rise surface-banner rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <CardinalLogo size="md" className="hidden sm:block" />
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-cardinal leading-tight truncate">
                {seasonDetail?.name ?? 'Tournaments'}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8a94a6]">
                {seasonDetail?.status && (
                  <span
                    className={`font-medium ${
                      seasonDetail.raw_status === 'COMPLETED'
                        ? 'text-[#22c55e]'
                        : seasonDetail.raw_status === 'IN_PROGRESS'
                          ? 'text-[#60a5fa]'
                          : 'text-[#eef1f6]'
                    }`}
                  >
                    {seasonDetail.status}
                  </span>
                )}
                {seasonDetail?.started_at && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Started {seasonDetail.started_at}</span>
                  </>
                )}
                {championName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#e8c16f] font-medium">
                      <Trophy className="h-3 w-3" />
                      {championName}
                    </span>
                  </>
                )}
              </div>
            </div>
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
              className="h-10 sm:h-9 flex-1 sm:flex-initial sm:min-w-[160px] rounded-lg border border-[#2c364c] bg-[#0f131b] px-3 py-0 text-sm leading-none text-[#eef1f6] focus:border-[#3b82f6]"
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
              className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#2c364c] bg-[#0f131b] text-[#8a94a6] hover:text-[#eef1f6] hover:bg-[#151b26] shrink-0 cursor-pointer"
            >
              <RefreshCw
                className={`h-4 w-4 ${seasonsLoading || tabLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Metadata Bar */}
        {seasonDetail && (
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-x-4 gap-y-3 border-t border-[#1f2636] pt-4 text-xs">
            <div>
              <dt className="text-[#8a94a6]">Status</dt>
              <dd
                className={`mt-1 font-semibold ${
                  seasonDetail.raw_status === 'COMPLETED' ? 'text-[#22c55e]' : 'text-[#eef1f6]'
                }`}
              >
                {seasonDetail.status}
              </dd>
            </div>
            <div>
              <dt className="text-[#8a94a6]">Series</dt>
              <dd className="mt-1 font-semibold text-[#eef1f6]">{seasonDetail.series ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-[#8a94a6]">Mode</dt>
              <dd className="mt-1 font-semibold text-[#eef1f6]">{seasonDetail.mode ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-[#8a94a6]">Type</dt>
              <dd className="mt-1 font-semibold text-[#eef1f6]">{seasonDetail.type ?? '-'}</dd>
            </div>
            <div>
              <dt className="text-[#8a94a6]">Teams</dt>
              <dd className="mt-1 font-mono tabular-nums font-semibold text-[#eef1f6]">
                {seasonDetail.team_count ?? teams.length}
              </dd>
            </div>
            <div>
              <dt className="text-[#8a94a6]">Champion</dt>
              <dd
                className={`mt-1 font-semibold truncate ${
                  championName ? 'text-[#e8c16f]' : 'text-[#8a94a6]'
                }`}
              >
                {championName ?? '-'}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {seasonsError ? (
        <ErrorState message={seasonsError} onRetry={() => void loadSeasons(true)} />
      ) : seasonsLoading && seasons.length === 0 ? (
        <CardGridSkeleton count={4} />
      ) : seasons.length === 0 ? (
        <EmptyState title="No tournaments yet" />
      ) : (
        <>
          {/* Sub-tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#1f2636]">
            <div className="flex items-center gap-5 overflow-x-auto pb-0 -mb-px">
              {visibleTabs.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`relative pb-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive ? 'text-[#eef1f6]' : 'text-[#8a94a6] hover:text-[#eef1f6]'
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

            <div className="flex items-center gap-2 pb-2.5 sm:pb-2">
              {activeTab === 'matches' && (
                <div className="inline-flex rounded-lg border border-[#1f2636] bg-[#0f131b] p-0.5 text-xs shrink-0">
                  <button
                    type="button"
                    onClick={() => setMatchLayout('bracket')}
                    className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                      matchLayout === 'bracket'
                        ? 'bg-[#151b26] text-[#eef1f6] font-semibold'
                        : 'text-[#8a94a6] hover:text-[#eef1f6]'
                    }`}
                  >
                    Bracket
                  </button>
                  <button
                    type="button"
                    onClick={() => setMatchLayout('table')}
                    className={`px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
                      matchLayout === 'table'
                        ? 'bg-[#151b26] text-[#eef1f6] font-semibold'
                        : 'text-[#8a94a6] hover:text-[#eef1f6]'
                    }`}
                  >
                    Table
                  </button>
                </div>
              )}

              {((activeTab === 'matches' && matchLayout === 'table') ||
                activeTab === 'teams' ||
                activeTab === 'stats') && (
                <div className="relative flex-1 sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8a94a6]" />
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
                    className="h-9 w-full rounded-lg border border-[#1f2636] bg-[#0f131b] pl-9 pr-3 text-xs text-[#eef1f6] placeholder:text-[#8a94a6] focus:border-[#3b82f6]"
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
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      <button
                        type="button"
                        onClick={() => setRoundFilter('all')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                          roundFilter === 'all'
                            ? 'border-[#3b82f6]/60 bg-[#3b82f6]/15 text-[#eef1f6]'
                            : 'border-[#1f2636] bg-[#0f131b] text-[#8a94a6] hover:text-[#eef1f6]'
                        }`}
                      >
                        All Rounds
                      </button>
                      {roundNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setRoundFilter(name)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                            roundFilter === name
                              ? 'border-[#3b82f6]/60 bg-[#3b82f6]/15 text-[#eef1f6]'
                              : 'border-[#1f2636] bg-[#0f131b] text-[#8a94a6] hover:text-[#eef1f6]'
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
                    <>
                      {/* Mobile match cards */}
                      <div className="sm:hidden space-y-2.5">
                        {filteredMatches.map((m) => {
                          const aWon = Boolean(
                            m.winner &&
                              (m.winner === m.team_a ||
                                m.winner_idx === 0 ||
                                m.winner === m.team_a_id)
                          );
                          const bWon = Boolean(
                            m.winner &&
                              (m.winner === m.team_b ||
                                m.winner_idx === 1 ||
                                m.winner === m.team_b_id)
                          );
                          const sA = m.score_a ?? m.series_a;
                          const sB = m.score_b ?? m.series_b;
                          return (
                            <button
                              key={m.key}
                              type="button"
                              onClick={() => setSelectedMatch(m)}
                              className="w-full surface-card surface-card-hover rounded-xl p-3.5 text-left space-y-2 cursor-pointer"
                            >
                              <div className="flex items-center justify-between text-[11px] text-[#8a94a6]">
                                <span>{formatMatchLabel(m.key, m.stage, m.round, m.label)}</span>
                                <span className={m.winner ? 'text-[#22c55e]' : ''}>
                                  {m.status}
                                </span>
                              </div>
                              <div className="space-y-1 text-sm">
                                <div className="flex items-center justify-between">
                                  <span
                                    className={
                                      aWon ? 'font-semibold text-[#eef1f6]' : 'text-[#8a94a6]'
                                    }
                                  >
                                    {m.team_a}
                                  </span>
                                  <span
                                    className={`font-mono tabular-nums font-semibold ${
                                      aWon ? 'text-[#60a5fa]' : 'text-[#5f6b7e]'
                                    }`}
                                  >
                                    {sA ?? '-'}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between">
                                  <span
                                    className={
                                      bWon ? 'font-semibold text-[#eef1f6]' : 'text-[#8a94a6]'
                                    }
                                  >
                                    {m.team_b}
                                  </span>
                                  <span
                                    className={`font-mono tabular-nums font-semibold ${
                                      bWon ? 'text-[#60a5fa]' : 'text-[#5f6b7e]'
                                    }`}
                                  >
                                    {sB ?? '-'}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Desktop table */}
                      <div className="hidden sm:block surface-card rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-[#1f2636] text-xs font-medium text-[#8a94a6]">
                                <th className="py-3 pl-5 pr-3">Match</th>
                                <th className="py-3 px-3">Round</th>
                                <th className="py-3 px-3">Matchup</th>
                                <th className="py-3 px-3 text-right">Score</th>
                                <th className="py-3 pl-3 pr-5 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1f2636] text-sm">
                              {filteredMatches.map((m) => {
                                const aWon = Boolean(
                                  m.winner &&
                                    (m.winner === m.team_a ||
                                      m.winner_idx === 0 ||
                                      m.winner === m.team_a_id)
                                );
                                const bWon = Boolean(
                                  m.winner &&
                                    (m.winner === m.team_b ||
                                      m.winner_idx === 1 ||
                                      m.winner === m.team_b_id)
                                );
                                const sA = m.score_a ?? m.series_a;
                                const sB = m.score_b ?? m.series_b;
                                return (
                                  <tr
                                    key={m.key}
                                    onClick={() => setSelectedMatch(m)}
                                    className="hover:bg-[#151b26] cursor-pointer transition-colors"
                                  >
                                    <td className="py-3 pl-5 pr-3 text-xs text-[#8a94a6] whitespace-nowrap">
                                      {formatMatchLabel(m.key, m.stage, m.round, m.label)}
                                    </td>
                                    <td className="py-3 px-3 text-xs text-[#8a94a6] whitespace-nowrap">
                                      {m.round || m.group || '-'}
                                    </td>
                                    <td className="py-3 px-3 text-sm">
                                      <span
                                        className={
                                          aWon ? 'font-semibold text-[#eef1f6]' : 'text-[#8a94a6]'
                                        }
                                      >
                                        {m.team_a}
                                      </span>
                                      <span className="mx-2 text-[#5f6b7e]">vs</span>
                                      <span
                                        className={
                                          bWon ? 'font-semibold text-[#eef1f6]' : 'text-[#8a94a6]'
                                        }
                                      >
                                        {m.team_b}
                                      </span>
                                    </td>
                                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-[#eef1f6] whitespace-nowrap">
                                      {sA !== null && sA !== undefined && sB !== null && sB !== undefined
                                        ? `${sA} - ${sB}`
                                        : '-'}
                                    </td>
                                    <td className="py-3 pl-3 pr-5 text-right text-xs whitespace-nowrap">
                                      <span className={m.winner ? 'text-[#22c55e]' : 'text-[#8a94a6]'}>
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
                    </>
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
                      <div className="flex items-center gap-2 text-xs text-[#8a94a6]">
                        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm bg-[#22c55e]/30 border border-[#22c55e]/60" />
                        <span>Top {advanceCount} advance to knockout stage</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      {groups.map((group) => {
                        const cutoff = group.winning_teams_per_group ?? advanceCount;
                        return (
                          <div key={group.name} className="surface-card rounded-xl overflow-hidden">
                            <div className="border-b border-[#1f2636] bg-[#121722] px-4 py-3 flex items-center justify-between">
                              <h2 className="font-display text-sm font-bold text-[#eef1f6]">
                                {group.name}
                              </h2>
                              <span className="text-xs font-mono tabular-nums text-[#8a94a6]">
                                {group.rows.length} teams
                              </span>
                            </div>

                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="border-b border-[#1f2636] text-[11px] font-medium text-[#8a94a6]">
                                    <th className="py-2.5 pl-4 pr-2 w-9">#</th>
                                    <th className="py-2.5 px-2">Team</th>
                                    <th className="py-2.5 px-2 text-right">P</th>
                                    <th className="py-2.5 px-2 text-right">W</th>
                                    <th className="py-2.5 px-2 text-right">L</th>
                                    <th className="py-2.5 px-2 text-right">Pts</th>
                                    <th className="py-2.5 pl-2 pr-4 text-right">Diff</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1f2636] text-xs">
                                  {group.rows.map((row) => {
                                    const advances = Boolean(
                                      row.qualified ??
                                        (cutoff && cutoff > 0 && row.rank <= cutoff)
                                    );
                                    return (
                                      <tr
                                        key={`${group.name}-${row.team_name}-${row.rank}`}
                                        className={`hover:bg-[#151b26] transition-colors ${
                                          advances ? 'bg-[#22c55e]/[0.05]' : ''
                                        }`}
                                      >
                                        <td
                                          className={`py-2.5 pl-4 pr-2 font-mono tabular-nums ${
                                            advances
                                              ? 'text-[#22c55e] font-semibold'
                                              : 'text-[#8a94a6]'
                                          }`}
                                        >
                                          {row.rank}
                                        </td>
                                        <td className="py-2.5 px-2 font-semibold text-[#eef1f6]">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openTeamDetail(row.team_id || row.team_name)
                                            }
                                            className="hover:text-[#60a5fa] cursor-pointer text-left"
                                          >
                                            {row.team_name}
                                          </button>
                                        </td>
                                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#8a94a6]">
                                          {row.played}
                                        </td>
                                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#eef1f6]">
                                          {row.wins}
                                        </td>
                                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#8a94a6]">
                                          {row.losses}
                                        </td>
                                        <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold text-[#60a5fa]">
                                          {row.points}
                                        </td>
                                        <td className="py-2.5 pl-2 pr-4 text-right font-mono tabular-nums text-[#8a94a6]">
                                          {row.diff !== undefined
                                            ? row.diff > 0
                                              ? `+${row.diff}`
                                              : row.diff
                                            : '-'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>

                            {group.rounds && group.rounds.length > 0 && (
                              <div className="border-t border-[#1f2636] divide-y divide-[#1f2636]">
                                {group.rounds.map((round) => (
                                  <div
                                    key={`${group.name}-${round.name}`}
                                    className="px-4 py-3 space-y-1.5"
                                  >
                                    <p className="text-[11px] font-semibold text-[#8a94a6]">
                                      {round.name}
                                    </p>
                                    <div className="divide-y divide-[#1f2636]/70">
                                      {round.matches.map((m) => {
                                        const aWon = Boolean(
                                          m.winner &&
                                            (m.winner === m.team_a || m.winner_idx === 0)
                                        );
                                        const bWon = Boolean(
                                          m.winner &&
                                            (m.winner === m.team_b || m.winner_idx === 1)
                                        );
                                        const sA = m.score_a ?? m.series_a;
                                        const sB = m.score_b ?? m.series_b;
                                        return (
                                          <button
                                            key={m.key}
                                            type="button"
                                            onClick={() => setSelectedMatch(m)}
                                            className="w-full py-2 flex items-center justify-between gap-2 text-xs hover:bg-[#151b26] px-2 -mx-2 rounded-md text-left cursor-pointer transition-colors"
                                          >
                                            <span className="truncate">
                                              <span
                                                className={
                                                  aWon
                                                    ? 'font-semibold text-[#eef1f6]'
                                                    : 'text-[#8a94a6]'
                                                }
                                              >
                                                {m.team_a}
                                              </span>
                                              <span className="mx-1.5 text-[#5f6b7e]">vs</span>
                                              <span
                                                className={
                                                  bWon
                                                    ? 'font-semibold text-[#eef1f6]'
                                                    : 'text-[#8a94a6]'
                                                }
                                              >
                                                {m.team_b}
                                              </span>
                                            </span>
                                            <span className="font-mono tabular-nums font-medium text-[#eef1f6] shrink-0">
                                              {sA !== null &&
                                              sA !== undefined &&
                                              sB !== null &&
                                              sB !== undefined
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

              {/* TEAMS CARD GRID */}
              {activeTab === 'teams' &&
                (filteredTeams.length === 0 ? (
                  <EmptyState title="No teams found" />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredTeams.map((team) => (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => void openTeamDetail(team.id)}
                        className="surface-card surface-card-hover rounded-xl p-4 text-left space-y-3 cursor-pointer flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-display text-base font-bold text-[#eef1f6] truncate">
                              {team.name}
                            </h3>
                            <p className="mt-0.5 text-xs text-[#8a94a6] font-mono tabular-nums">
                              {[
                                team.tag ? `[${team.tag}]` : null,
                                team.seed !== undefined ? `Seed #${team.seed}` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || `${team.mains.length} players`}
                            </p>
                          </div>
                          {(team.wins !== undefined || team.losses !== undefined) && (
                            <span className="font-mono tabular-nums text-xs font-semibold text-[#60a5fa] shrink-0">
                              {team.wins ?? 0}-{team.losses ?? 0}
                            </span>
                          )}
                        </div>

                        <div className="border-t border-[#1f2636] pt-2.5 flex items-center justify-between gap-2 text-xs text-[#8a94a6]">
                          <span className="truncate">
                            {team.mains.length > 0
                              ? team.mains.map((m) => m.name).join(' · ')
                              : 'No roster'}
                          </span>
                          {team.bench.length > 0 && (
                            <span className="font-mono tabular-nums shrink-0 text-[#5f6b7e]">
                              +{team.bench.length}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                ))}

              {/* PLACEMENTS PODIUM + STANDINGS */}
              {activeTab === 'placements' &&
                (placements.length === 0 ? (
                  <EmptyState title="No placements yet" />
                ) : (
                  <div className="space-y-4">
                    {podium.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {podium.map((p) => {
                          const isFirst = p.place === 1;
                          const isSecond = p.place === 2;
                          return (
                            <button
                              key={`${p.place}-${p.team_name}`}
                              type="button"
                              onClick={() => void openTeamDetail(p.team_id || p.team_name)}
                              className={`sheen-card rounded-xl p-5 text-left space-y-2.5 cursor-pointer ${
                                isFirst
                                  ? 'surface-champion sheen-gold hover:border-[#d9a441]/60'
                                  : isSecond
                                    ? 'surface-silver sheen-silver hover:border-[#cbd5e1]/45'
                                    : 'surface-bronze sheen-bronze hover:border-[#c89266]/45'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`font-display text-lg font-bold tabular-nums ${
                                    isFirst
                                      ? 'text-[#e8c16f]'
                                      : isSecond
                                        ? 'text-[#cbd5e1]'
                                        : 'text-[#b59272]'
                                  }`}
                                >
                                  #{p.place}
                                </span>
                                {isFirst ? (
                                  <ChampionCrest className="h-4 w-4 shrink-0" />
                                ) : (
                                  <Award className="h-4 w-4 text-[#8a94a6]" />
                                )}
                              </div>
                              <div>
                                <h3
                                  className={`font-display text-lg font-bold truncate ${
                                    isFirst ? 'text-champion' : 'text-[#eef1f6]'
                                  }`}
                                >
                                  {p.team_name}
                                </h3>
                                {p.members && p.members.length > 0 && (
                                  <p className="mt-0.5 text-xs text-[#8a94a6] truncate">
                                    {p.members.join(' · ')}
                                  </p>
                                )}
                              </div>
                              {(p.record || p.prize) && (
                                <p className="font-mono tabular-nums text-xs text-[#8a94a6] pt-1 border-t border-[#1f2636]">
                                  {p.record || p.prize}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {restPlacements.length > 0 && (
                      <div className="surface-card rounded-xl overflow-hidden">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#1f2636] text-xs font-medium text-[#8a94a6]">
                              <th className="py-3 pl-5 pr-3 w-16">Place</th>
                              <th className="py-3 px-3">Team</th>
                              <th className="py-3 px-3 hidden sm:table-cell">Members</th>
                              <th className="py-3 pl-3 pr-5 text-right">Record</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1f2636] text-sm">
                            {restPlacements.map((p) => (
                              <tr
                                key={`${p.place}-${p.team_name}`}
                                onClick={() => void openTeamDetail(p.team_id || p.team_name)}
                                className="hover:bg-[#151b26] cursor-pointer transition-colors"
                              >
                                <td className="py-3 pl-5 pr-3 font-mono tabular-nums text-xs font-semibold text-[#8a94a6]">
                                  #{p.place}
                                </td>
                                <td className="py-3 px-3 font-semibold text-[#eef1f6]">
                                  {p.team_name}
                                </td>
                                <td className="py-3 px-3 text-xs text-[#8a94a6] hidden sm:table-cell">
                                  {p.members && p.members.length > 0 ? p.members.join(' · ') : '-'}
                                </td>
                                <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums text-xs text-[#8a94a6] whitespace-nowrap">
                                  {p.record || p.prize || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}

              {/* STATS LEADERS + TABLE */}
              {activeTab === 'stats' &&
                (sortedStats.length === 0 ? (
                  <EmptyState title="No stats yet" />
                ) : (
                  <div className="space-y-4">
                    {statLeaders && (
                      <div
                        className={`grid grid-cols-2 ${
                          statLeaders.length === 4 ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
                        } gap-3.5`}
                      >
                        {statLeaders.map((leader) => {
                          const canOpen = Boolean(leader.accountId && leader.accountId !== '***');
                          return (
                            <button
                              key={leader.label}
                              type="button"
                              disabled={!canOpen}
                              onClick={() => canOpen && openPlayerProfile(leader.accountId!)}
                              className={`surface-card rounded-xl p-4 text-left space-y-1.5 ${
                                canOpen ? 'surface-card-hover cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              <p className="text-xs text-[#8a94a6]">{leader.label}</p>
                              <p className="font-display tabular-nums text-2xl font-bold text-[#eef1f6] leading-none">
                                {leader.value}
                              </p>
                              <p className="text-xs font-medium text-[#60a5fa] truncate pt-0.5">
                                {leader.player}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="surface-card rounded-xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#1f2636] text-xs font-medium text-[#8a94a6]">
                              <th className="py-3 pl-4 pr-2 w-10">#</th>
                              <th className="py-3 px-3">Player</th>
                              <th className="py-3 px-3 hidden sm:table-cell">Team</th>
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
                                <th
                                  key={key}
                                  className={`py-3 px-2.5 text-right whitespace-nowrap ${cls}`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleSort(key)}
                                    className={`inline-flex items-center gap-1 hover:text-[#eef1f6] cursor-pointer ${
                                      statSort.key === key ? 'text-[#60a5fa]' : ''
                                    }`}
                                  >
                                    {label}
                                    <ArrowUpDown className="h-3 w-3" />
                                  </button>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#1f2636] text-xs">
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
                                  className={
                                    profileId ? 'hover:bg-[#151b26] cursor-pointer transition-colors' : ''
                                  }
                                >
                                  <td className="py-3 pl-4 pr-2 font-mono tabular-nums text-[#8a94a6]">
                                    {idx + 1}
                                  </td>
                                  <td className="py-3 px-3 font-semibold text-[#eef1f6] whitespace-nowrap">
                                    {s.name}
                                  </td>
                                  <td className="py-3 px-3 text-[#8a94a6] hidden sm:table-cell truncate max-w-[160px]">
                                    {s.team ?? '-'}
                                  </td>
                                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[#eef1f6]">
                                    {s.kills}
                                  </td>
                                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[#8a94a6]">
                                    {s.kd.toFixed(2)}
                                  </td>
                                  {hasAnyObjectives && (
                                    <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[#8a94a6] hidden md:table-cell">
                                      {s.objectives}
                                    </td>
                                  )}
                                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[#8a94a6] hidden lg:table-cell">
                                    {s.multi_kills}
                                  </td>
                                  <td className="py-3 px-2.5 text-right font-mono tabular-nums text-[#8a94a6] hidden sm:table-cell">
                                    {s.matches}
                                  </td>
                                  <td className="py-3 pl-2.5 pr-4 text-right font-mono tabular-nums font-semibold text-[#60a5fa]">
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
                ))}

              {/* WAITLIST */}
              {activeTab === 'waitlist' &&
                (waitlist.length === 0 ? (
                  <EmptyState title="Waitlist is empty" />
                ) : (
                  <div className="surface-card rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#1f2636] text-xs font-medium text-[#8a94a6]">
                            <th className="py-3 pl-5 pr-3">Team</th>
                            <th className="py-3 px-3 hidden sm:table-cell">Account</th>
                            <th className="py-3 px-3">Note</th>
                            <th className="py-3 pl-3 pr-5 text-right hidden sm:table-cell">
                              Joined
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1f2636] text-xs">
                          {waitlist.map((entry, idx) => (
                            <tr
                              key={`${entry.discord_id}-${idx}`}
                              className="hover:bg-[#151b26] transition-colors"
                            >
                              <td className="py-3 pl-5 pr-3 font-semibold text-[#eef1f6]">
                                {isDiscordSnowflake(entry.name) ? 'Waitlist Team' : entry.name}
                              </td>
                              <td className="py-3 px-3 font-mono text-[#8a94a6] hidden sm:table-cell">
                                {entry.account_id || '-'}
                              </td>
                              <td className="py-3 px-3 text-[#8a94a6]">{entry.note || '-'}</td>
                              <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums text-[#8a94a6] hidden sm:table-cell whitespace-nowrap">
                                {entry.joined_at || '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
            </>
          )}
        </>
      )}

      {/* Team Detail Sheet (bottom sheet on mobile, slide-over on desktop) */}
      {selectedTeamId && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-stretch sm:justify-end bg-black/75 overscroll-contain anim-fade"
          onClick={() => setSelectedTeamId(null)}
        >
          <aside
            aria-label="Team details"
            className="w-full sm:max-w-md max-h-[88vh] sm:max-h-none surface-banner rounded-t-2xl sm:rounded-none sm:border-l sm:border-y-0 sm:border-r-0 sm:border-[#1f2636] sm:h-full overflow-y-auto overscroll-contain p-5 space-y-5 anim-sheet pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1f2636] pb-3.5">
              <div>
                <h2 className="font-display text-lg font-bold text-[#eef1f6]">
                  {teamDetail?.name ?? 'Team'}
                </h2>
                {teamDetail && (
                  <p className="mt-0.5 text-xs text-[#8a94a6] font-mono tabular-nums">
                    {teamDetail.seed !== undefined
                      ? `Seed #${teamDetail.seed}`
                      : `ID ${teamDetail.id}`}
                    {teamRecord ? ` · ${teamRecord.wins}W-${teamRecord.losses}L` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedTeamId(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8a94a6] hover:bg-[#151b26] hover:text-[#eef1f6] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {teamDetailLoading ? (
              <TableSkeleton rows={4} cols={2} />
            ) : teamDetailError ? (
              <ErrorState
                message={teamDetailError}
                onRetry={() => void openTeamDetail(selectedTeamId)}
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
                      <h3 className="font-display text-xs font-semibold text-[#8a94a6] mb-2">
                        Roster ({teamDetail.mains.length})
                        {showReadyHint && (
                          <span className="ml-2 font-mono text-[#eef1f6]">
                            · Needs {Math.max(1, teamSizeForReady - 1)} /ready
                          </span>
                        )}
                      </h3>
                      <div className="divide-y divide-[#1f2636] border-y border-[#1f2636]">
                        {teamDetail.mains.length === 0 ? (
                          <p className="py-3 text-xs text-[#8a94a6]">No players listed.</p>
                        ) : (
                          teamDetail.mains.map((m, i) => {
                            const validAccount =
                              m.account_id && m.account_id !== '***' ? m.account_id : undefined;
                            return (
                              <div
                                key={`${m.discord_id ?? m.name}-${i}`}
                                className="py-2.5 flex items-center justify-between gap-2 text-xs"
                              >
                                {validAccount ? (
                                  <button
                                    type="button"
                                    onClick={() => openPlayerProfile(validAccount)}
                                    className="font-semibold text-[#eef1f6] hover:text-[#60a5fa] cursor-pointer text-left"
                                  >
                                    {m.name}
                                  </button>
                                ) : (
                                  <span className="font-semibold text-[#eef1f6]">{m.name}</span>
                                )}
                                <span className="text-[#8a94a6]">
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
                        <h3 className="font-display text-xs font-semibold text-[#8a94a6] mb-2">
                          Bench ({teamDetail.bench.length})
                        </h3>
                        <div className="divide-y divide-[#1f2636] border-y border-[#1f2636]">
                          {teamDetail.bench.map((m, i) => {
                            const validAccount =
                              m.account_id && m.account_id !== '***' ? m.account_id : undefined;
                            return (
                              <div
                                key={`${m.discord_id ?? m.name}-${i}`}
                                className="py-2.5 flex items-center justify-between gap-2 text-xs"
                              >
                                {validAccount ? (
                                  <button
                                    type="button"
                                    onClick={() => openPlayerProfile(validAccount)}
                                    className="text-[#eef1f6] hover:text-[#60a5fa] cursor-pointer text-left"
                                  >
                                    {m.name}
                                  </button>
                                ) : (
                                  <span className="text-[#eef1f6]">{m.name}</span>
                                )}
                                <span className="text-[#8a94a6]">Bench</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {teamRecord && (
                      <div>
                        <h3 className="font-display text-xs font-semibold text-[#8a94a6] mb-2">
                          Matches ({teamRecord.wins}W-{teamRecord.losses}L)
                        </h3>
                        {teamRecord.matches.length === 0 ? (
                          <p className="text-xs text-[#8a94a6]">No matches yet.</p>
                        ) : (
                          <div className="divide-y divide-[#1f2636] border-y border-[#1f2636]">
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
                                  className="w-full py-3 flex items-center justify-between gap-3 text-xs text-left hover:bg-[#151b26] px-2 -mx-2 rounded-md cursor-pointer transition-colors"
                                >
                                  <div className="min-w-0">
                                    <p className="font-medium text-[#eef1f6] truncate">
                                      {m.team_a} vs {m.team_b}
                                    </p>
                                    <p className="text-[#8a94a6] mt-0.5">
                                      {formatMatchLabel(m.key, m.stage, m.round, m.label)} ·{' '}
                                      {m.status}
                                    </p>
                                  </div>
                                  <div className="text-right shrink-0 font-mono tabular-nums">
                                    {(hasScore || hasSeries) && (
                                      <p className="text-[#eef1f6] font-semibold">
                                        {hasScore
                                          ? `${m.score_a}-${m.score_b}`
                                          : `${m.series_a}-${m.series_b}`}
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
