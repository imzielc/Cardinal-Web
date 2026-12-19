import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpDown, ChevronRight, GitBranch, LayoutGrid, List, RefreshCw, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  formatMatchLabel,
  isDiscordSnowflake,
  isNetworkError,
  isNotFoundError,
  pickDefaultSeasonId,
} from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { BracketView } from '../components/BracketView';
import { CardinalLogo, TrophyCrest } from '../components/CardinalEmblem';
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
  const { client, openPlayerProfile } = useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>([]);
  const [activeSeasonId, setActiveSeasonId] = useState<string>('');
  const [selectedSeasonId, setSelectedSeasonId] = useState<string>(
    initialSeasonId && initialSeasonId !== 'seasons' && initialSeasonId !== 'active'
      ? initialSeasonId
      : ''
  );
  const [seasonDetail, setSeasonDetail] = useState<SeasonSummary | null>(null);
  const [seasonsLoading, setSeasonsLoading] = useState(false);
  const [seasonsError, setSeasonsError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<SeasonTab>('matches');
  const [matchLayout, setMatchLayout] = useState<'bracket' | 'cards' | 'table'>('bracket');
  const [selectedMatch, setSelectedMatch] = useState<MatchEntry | null>(null);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  const [rounds, setRounds] = useState<RoundEntry[]>([]);
  const [matches, setMatches] = useState<MatchEntry[]>([]);
  const [groups, setGroups] = useState<GroupTable[]>([]);
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [placements, setPlacements] = useState<PlacementEntry[]>([]);
  const [stats, setStats] = useState<TournamentPlayerStat[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>([]);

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

  const loadSeasons = useCallback(async () => {
    if (!client.isConfigured) return;
    setSeasonsLoading(true);
    setSeasonsError(null);
    try {
      const data = await client.getSeasonsData();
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
        setSeasonsError(err instanceof Error ? err.message : 'Unable to reach Cardinal API.');
      } else {
        setSeasonsError(err instanceof Error ? err.message : 'Failed to load seasons.');
      }
    } finally {
      setSeasonsLoading(false);
    }
  }, [client]);

  useEffect(() => {
    void loadSeasons();
  }, [loadSeasons]);

  const loadSeasonOverview = useCallback(async () => {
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

    const fallbackSeason = seasons.find((s) => s.id === selectedSeasonId) ?? null;
    if (fallbackSeason) {
      setSeasonDetail(fallbackSeason);
    }

    setTabLoading(true);
    setTabError(null);
    try {
      const overview = await client.getSeasonOverview(selectedSeasonId);
      setSeasonDetail(overview.season);
      setRounds(overview.rounds);
      setMatches(overview.matches);
      setGroups(overview.group_stage);
      setTeams(overview.teams);
      setPlacements(overview.placements);
      setStats(overview.stats);
      setWaitlist(overview.waitlist);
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
        setTabError(
          err instanceof Error ? err.message : 'Unable to load season overview.'
        );
      }
    } finally {
      setTabLoading(false);
    }
  }, [client, selectedSeasonId, seasons]);

  useEffect(() => {
    setSearchQuery('');
    setRoundFilter('all');
    setSelectedTeamId(null);
    setSelectedMatch(null);
    void loadSeasonOverview();
  }, [loadSeasonOverview]);

  useEffect(() => {
    if (!tabLoading && groups.length === 0 && activeTab === 'group-stage') {
      setActiveTab('matches');
    }
  }, [tabLoading, groups.length, activeTab]);

  const visibleTabs = useMemo(
    () => SEASON_TABS.filter((t) => t.id !== 'group-stage' || groups.length > 0),
    [groups.length]
  );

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
    const hasObjectives = stats.some((s) => s.objectives > 0);
    const items = [
      { label: 'Score Leader', player: topScore.name, accountId: topScore.account_id, value: String(topScore.score) },
      { label: 'Most Kills', player: topKills.name, accountId: topKills.account_id, value: String(topKills.kills) },
      { label: 'Highest K/D', player: topKd.name, accountId: topKd.account_id, value: topKd.kd.toFixed(2) },
    ];
    if (hasObjectives) {
      const topObj = [...stats].sort((a, b) => b.objectives - a.objectives)[0];
      items.push({
        label: 'Top Objectives',
        player: topObj.name,
        accountId: topObj.account_id,
        value: String(topObj.objectives),
      });
    }
    return items;
  }, [stats]);

  const toggleSort = (key: StatSortKey) => {
    setStatSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'desc' ? 'asc' : 'desc' }
        : { key, dir: 'desc' }
    );
  };

  const podiumTop3 = placements.slice(0, 3);
  const remainingPlacements = placements.slice(3);

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      {/* Season Hero Banner */}
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 space-y-6 overflow-hidden">
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-center gap-5 min-w-0">
            <div className="hidden sm:block shrink-0">
              <CardinalLogo size="lg" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-silver-400">
                <span className="text-gold-300">Tournaments</span>
                {seasonDetail?.id && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Season {seasonDetail.id}</span>
                  </>
                )}
                {seasonDetail?.started_at && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{seasonDetail.started_at}</span>
                  </>
                )}
              </div>
              <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
                {seasonDetail?.name ?? 'Tournaments'}
              </h1>
              {seasonDetail?.description && (
                <p className="mt-1.5 text-sm text-silver-300/90 max-w-xl">
                  {seasonDetail.description}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="season-select" className="sr-only">
              Season
            </label>
            <select
              id="season-select"
              value={selectedSeasonId}
              onChange={(e) => setSelectedSeasonId(e.target.value)}
              disabled={seasonsLoading || seasons.length === 0}
              className="h-10 min-w-[210px] rounded-lg border border-silver-300/20 bg-navy-950/75 backdrop-blur-md px-3.5 py-0 text-sm leading-normal text-silver-100 focus:border-cobalt-400"
            >
              {seasons.length === 0 ? (
                <option value="">No tournaments yet</option>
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
                void loadSeasons();
                void loadSeasonOverview();
              }}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-silver-300/20 bg-navy-950/75 backdrop-blur-md text-silver-300 hover:border-gold-400/50 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${seasonsLoading || tabLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {seasonDetail && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 border-t border-silver-300/12 pt-5">
            <div>
              <p className="text-xs text-silver-500">Status</p>
              <p className="mt-1 text-sm font-semibold text-cobalt-300">{seasonDetail.status}</p>
            </div>
            <div>
              <p className="text-xs text-silver-500">Series</p>
              <p className="mt-1 text-sm font-medium text-silver-100">
                {seasonDetail.series ?? '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-silver-500">Mode</p>
              <p className="mt-1 text-sm font-medium text-silver-100">
                {seasonDetail.mode ?? '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-silver-500">Type</p>
              <p className="mt-1 text-sm font-medium text-silver-100">
                {seasonDetail.type ?? '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-silver-500">Teams</p>
              <p className="mt-1 font-mono tabular-nums text-sm font-medium text-silver-100">
                {seasonDetail.team_count !== undefined
                  ? seasonDetail.max_teams
                    ? `${seasonDetail.team_count} / ${seasonDetail.max_teams}`
                    : String(seasonDetail.team_count)
                  : '-'}
              </p>
            </div>
            <div>
              <p className="text-xs text-silver-500">Signups</p>
              <p className="mt-1 text-sm font-medium text-silver-200">
                {seasonDetail.registration_open === undefined
                  ? '-'
                  : seasonDetail.registration_open
                    ? 'Open'
                    : 'Closed'}
              </p>
            </div>
          </div>
        )}
      </div>

      {seasonsError ? (
        <ErrorState message={seasonsError} onRetry={loadSeasons} />
      ) : seasonsLoading && seasons.length === 0 ? (
        <TableSkeleton rows={5} cols={4} />
      ) : seasons.length === 0 ? (
        <EmptyState
          title="No tournaments yet"
          description="No seasons created yet."
        />
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-navy-900/65 backdrop-blur-md p-1 border border-silver-300/14">
              {visibleTabs.map((t) => {
                const isActive = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'btn-cardinal-primary text-white'
                        : 'text-silver-400 hover:text-silver-100'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {activeTab === 'matches' && (
                <div className="flex items-center rounded-lg bg-navy-900 p-1 border border-silver-300/12">
                  <button
                    type="button"
                    aria-label="Bracket view"
                    title="Bracket view"
                    onClick={() => setMatchLayout('bracket')}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                      matchLayout === 'bracket'
                        ? 'bg-navy-800 text-cobalt-400'
                        : 'text-silver-400 hover:text-silver-100'
                    }`}
                  >
                    <GitBranch className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Match cards view"
                    title="Cards view"
                    onClick={() => setMatchLayout('cards')}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                      matchLayout === 'cards'
                        ? 'bg-navy-800 text-cobalt-400'
                        : 'text-silver-400 hover:text-silver-100'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Match table view"
                    title="Table view"
                    onClick={() => setMatchLayout('table')}
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                      matchLayout === 'table'
                        ? 'bg-navy-800 text-cobalt-400'
                        : 'text-silver-400 hover:text-silver-100'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              )}

              {((activeTab === 'matches' && matchLayout !== 'bracket') || activeTab === 'teams' || activeTab === 'stats') && (
                <div className="relative w-full md:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-500" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      activeTab === 'matches'
                        ? 'Filter matches or keys...'
                        : activeTab === 'teams'
                          ? 'Search teams or players...'
                          : 'Search players or teams...'
                    }
                    className="h-10 w-full rounded-lg border border-silver-300/15 bg-navy-900 pl-9 pr-3 text-sm text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
                  />
                </div>
              )}
            </div>
          </div>

          {tabError ? (
            <ErrorState message={tabError} onRetry={loadSeasonOverview} />
          ) : tabLoading ? (
            <TableSkeleton rows={6} cols={5} />
          ) : (
            <>
              {/* MATCHES & ROUNDS */}
              {activeTab === 'matches' && (
                <div className="space-y-4">
                  {matchLayout !== 'bracket' && roundNames.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setRoundFilter('all')}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          roundFilter === 'all'
                            ? 'border-cobalt-400/50 bg-cobalt-500/15 text-silver-100'
                            : 'border-silver-300/12 bg-navy-900 text-silver-400 hover:text-silver-200'
                        }`}
                      >
                        All Rounds
                      </button>
                      {roundNames.map((name) => (
                        <button
                          key={name}
                          type="button"
                          onClick={() => setRoundFilter(name)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            roundFilter === name
                              ? 'border-cobalt-400/50 bg-cobalt-500/15 text-silver-100'
                              : 'border-silver-300/12 bg-navy-900 text-silver-400 hover:text-silver-200'
                          }`}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  )}

                  {matches.length === 0 ? (
                    <EmptyState
                      title="No matches yet"
                      description="Matches will show up here once rounds start."
                    />
                  ) : matchLayout === 'bracket' ? (
                    <BracketView rounds={rounds} onSelectMatch={setSelectedMatch} />
                  ) : filteredMatches.length === 0 ? (
                    <EmptyState
                      title="No matches match your filter"
                      description="Try clearing the search or picking another round."
                    />
                  ) : matchLayout === 'cards' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {filteredMatches.map((m) => {
                        const aWon = Boolean(
                          m.winner && (m.winner === m.team_a || m.winner_idx === 0 || m.winner === m.team_a_id)
                        );
                        const bWon = Boolean(
                          m.winner && (m.winner === m.team_b || m.winner_idx === 1 || m.winner === m.team_b_id)
                        );
                        const matchTitle = formatMatchLabel(m.key, m.stage, m.round, m.label);
                        const displayScoreA = m.score_a ?? m.series_a ?? '-';
                        const displayScoreB = m.score_b ?? m.series_b ?? '-';
                        return (
                          <article
                            key={m.key}
                            onClick={() => setSelectedMatch(m)}
                            className="cardinal-surface cardinal-interactive rounded-xl p-5 flex flex-col justify-between gap-4 cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-silver-400">
                              <span className="font-medium text-silver-300 truncate">{matchTitle}</span>
                              <span className="shrink-0">{m.status}</span>
                            </div>

                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between gap-3">
                                <span
                                  className={`text-base truncate ${
                                    aWon
                                      ? 'font-semibold text-silver-100'
                                      : 'font-medium text-silver-300'
                                  }`}
                                >
                                  {m.team_a}
                                </span>
                                <span
                                  className={`font-mono tabular-nums text-base ${
                                    aWon ? 'font-semibold text-cobalt-400' : 'text-silver-400'
                                  }`}
                                >
                                  {displayScoreA}
                                </span>
                              </div>
                              <div className="h-px bg-silver-300/10" />
                              <div className="flex items-center justify-between gap-3">
                                <span
                                  className={`text-base truncate ${
                                    bWon
                                      ? 'font-semibold text-silver-100'
                                      : 'font-medium text-silver-300'
                                  }`}
                                >
                                  {m.team_b}
                                </span>
                                <span
                                  className={`font-mono tabular-nums text-base ${
                                    bWon ? 'font-semibold text-cobalt-400' : 'text-silver-400'
                                  }`}
                                >
                                  {displayScoreB}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-silver-300/10 pt-3 text-xs">
                              <span className={m.winner ? 'text-cobalt-400 font-medium' : 'text-silver-400'}>
                                {m.winner ? `Winner: ${m.winner}` : m.status}
                              </span>
                              {m.mvp ? (
                                <span className="text-gold-300 font-medium truncate">MVP: {m.mvp}</span>
                              ) : m.scheduled_at ? (
                                <span className="font-mono text-silver-500">{m.scheduled_at}</span>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="cardinal-surface rounded-xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                              <th className="py-3 pl-5 pr-3">Match</th>
                              <th className="py-3 px-3">Round</th>
                              <th className="py-3 px-3">Matchup</th>
                              <th className="py-3 px-3 text-right">Score</th>
                              <th className="py-3 pl-3 pr-5 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-silver-300/10 text-sm">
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
                                  className="hover:bg-navy-850/70 transition-colors cursor-pointer"
                                >
                                  <td className="py-3.5 pl-5 pr-3 text-xs font-medium text-silver-300 whitespace-nowrap">
                                    {formatMatchLabel(m.key, m.stage, m.round, m.label)}
                                  </td>
                                  <td className="py-3.5 px-3 text-silver-400 whitespace-nowrap">
                                    {m.round || m.group || '-'}
                                  </td>
                                  <td className="py-3.5 px-3">
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                      <span className={aWon ? 'font-semibold text-silver-100' : 'text-silver-300'}>
                                        {m.team_a}
                                      </span>
                                      <span className="text-xs text-silver-500">vs</span>
                                      <span className={bWon ? 'font-semibold text-silver-100' : 'text-silver-300'}>
                                        {m.team_b}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-3 text-right font-mono tabular-nums text-silver-200 whitespace-nowrap">
                                    {sA !== null && sA !== undefined && sB !== null && sB !== undefined
                                      ? `${sA} - ${sB}`
                                      : '-'}
                                  </td>
                                  <td className="py-3.5 pl-3 pr-5 text-right text-xs whitespace-nowrap">
                                    <span className={m.winner ? 'text-cobalt-400 font-medium' : 'text-silver-400'}>
                                      {m.winner ? `Won by ${m.winner}` : m.status}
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

              {/* GROUP STAGE */}
              {activeTab === 'group-stage' && (() => {
                const advanceCount = groups.find(
                  (g) => (g.winning_teams_per_group ?? 0) > 0
                )?.winning_teams_per_group;

                return (
                  <div className="space-y-4">
                    {advanceCount && advanceCount > 0 && (
                      <div className="flex items-center gap-2 text-xs text-silver-300 px-1">
                        <span
                          aria-hidden="true"
                          className="h-3 w-1 rounded-full bg-emerald-400 shrink-0"
                        />
                        <span>Top {advanceCount} advance to knockout stage</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                      {groups.map((group) => {
                        const cutoff = group.winning_teams_per_group ?? advanceCount;
                        return (
                          <div key={group.name} className="cardinal-surface specular-edge rounded-xl overflow-hidden flex flex-col">
                            <div className="border-b border-silver-300/12 px-5 py-4 flex items-center justify-between">
                              <h2 className="font-display text-base font-semibold text-silver-100">
                                {group.name}
                              </h2>
                              <span className="text-xs text-silver-400 font-mono tabular-nums">
                                {group.rows.length} teams
                              </span>
                            </div>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="border-b border-silver-300/10 text-xs font-medium text-silver-400">
                                    <th className="py-2.5 pl-5 pr-2 w-10">Rank</th>
                                    <th className="py-2.5 px-2">Team</th>
                                    <th className="py-2.5 px-2 text-right">Played</th>
                                    <th className="py-2.5 px-2 text-right">W</th>
                                    <th className="py-2.5 px-2 text-right">L</th>
                                    <th className="py-2.5 px-2 text-right">Pts</th>
                                    <th className="py-2.5 pl-2 pr-5 text-right">Diff</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-silver-300/10 text-sm">
                                  {group.rows.map((row, rowIdx) => {
                                    const advances = Boolean(
                                      row.qualified ?? (cutoff && cutoff > 0 && row.rank <= cutoff)
                                    );
                                    const nextRow = group.rows[rowIdx + 1];
                                    const nextAdvances = nextRow
                                      ? Boolean(
                                          nextRow.qualified ??
                                            (cutoff && cutoff > 0 && nextRow.rank <= cutoff)
                                        )
                                      : false;
                                    const isCutoffRow = advances && nextRow && !nextAdvances;

                                    return (
                                      <tr
                                        key={`${group.name}-${row.team_name}-${row.rank}`}
                                        className={`transition-colors ${
                                          advances
                                            ? 'bg-emerald-500/[0.06] hover:bg-emerald-500/[0.11]'
                                            : 'hover:bg-navy-850/70'
                                        } ${isCutoffRow ? 'border-b border-emerald-400/25' : ''}`}
                                      >
                                        <td
                                          className={`py-3 pl-4 pr-2 font-mono tabular-nums text-xs border-l-2 ${
                                            advances
                                              ? 'border-emerald-400 text-emerald-300 font-semibold'
                                              : 'border-transparent text-silver-400'
                                          }`}
                                        >
                                          #{row.rank}
                                        </td>
                                        <td className="py-3 px-2 font-medium text-silver-100">
                                          <button
                                            type="button"
                                            onClick={() => openTeamDetail(row.team_id || row.team_name)}
                                            className="hover:text-cobalt-400 transition-colors cursor-pointer text-left"
                                          >
                                            {row.team_name}
                                          </button>
                                        </td>
                                        <td className="py-3 px-2 text-right font-mono tabular-nums text-silver-300">
                                          {row.played}
                                        </td>
                                        <td className="py-3 px-2 text-right font-mono tabular-nums text-silver-100">
                                          {row.wins}
                                        </td>
                                        <td className="py-3 px-2 text-right font-mono tabular-nums text-silver-400">
                                          {row.losses}
                                        </td>
                                        <td className="py-3 px-2 text-right font-mono tabular-nums font-semibold text-cobalt-400">
                                          {row.points}
                                        </td>
                                        <td className="py-3 pl-2 pr-5 text-right font-mono tabular-nums text-silver-300">
                                          {row.diff !== undefined ? (row.diff > 0 ? `+${row.diff}` : row.diff) : '-'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>

                      {group.rounds && group.rounds.length > 0 && (
                        <div className="border-t border-silver-300/12 bg-navy-950/35 px-5 py-4 space-y-4">
                          {group.rounds.map((round) => (
                            <div key={`${group.name}-${round.name}`} className="space-y-2">
                              <h3 className="text-[11px] font-medium uppercase tracking-wider text-silver-400">
                                {round.name}
                              </h3>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                                      className="rounded-lg border border-silver-300/12 bg-navy-900/70 hover:border-cobalt-400/50 hover:bg-navy-850/80 px-3 py-2 text-left transition-colors cursor-pointer"
                                    >
                                      <div className="flex items-center justify-between gap-2 text-xs">
                                        <span className={`truncate ${aWon ? 'font-semibold text-silver-100' : 'text-silver-300'}`}>
                                          {m.team_a}
                                        </span>
                                        <span className={`font-mono tabular-nums shrink-0 ${aWon ? 'text-cobalt-300 font-semibold' : 'text-silver-500'}`}>
                                          {sA !== null && sA !== undefined ? sA : '-'}
                                        </span>
                                      </div>
                                      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
                                        <span className={`truncate ${bWon ? 'font-semibold text-silver-100' : 'text-silver-300'}`}>
                                          {m.team_b}
                                        </span>
                                        <span className={`font-mono tabular-nums shrink-0 ${bWon ? 'text-cobalt-300 font-semibold' : 'text-silver-500'}`}>
                                          {sB !== null && sB !== undefined ? sB : '-'}
                                        </span>
                                      </div>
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
                  <EmptyState
                    title="No teams found"
                    description="No teams signed up yet."
                  />
                ) : (
                  <div className="cardinal-surface rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                            <th className="py-3 pl-5 pr-3">Team</th>
                            <th className="py-3 px-3">Main Roster</th>
                            <th className="py-3 px-3 text-right">Bench</th>
                            <th className="py-3 px-3 text-right">Record</th>
                            <th className="py-3 pl-3 pr-5 text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-silver-300/10 text-sm">
                          {filteredTeams.map((team) => (
                            <tr
                              key={team.id}
                              onClick={() => openTeamDetail(team.id)}
                              className="hover:bg-navy-850/75 transition-colors cursor-pointer"
                            >
                              <td className="py-3.5 pl-5 pr-3">
                                <div className="font-medium text-silver-100">
                                  {team.name}
                                  {team.tag && (
                                    <span className="ml-2 font-mono text-xs text-silver-400">
                                      [{team.tag}]
                                    </span>
                                  )}
                                </div>
                                {team.status && (
                                  <div className="text-xs text-silver-500 mt-0.5">{team.status}</div>
                                )}
                              </td>
                              <td className="py-3.5 px-3 text-silver-300">
                                {team.mains.length > 0 ? (
                                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                    {team.mains.map((m, mIdx) => {
                                      const clickable = Boolean(m.account_id && m.account_id !== '***');
                                      return (
                                        <span key={`${m.discord_id ?? m.name}-${mIdx}`} className="inline-flex items-center gap-1.5">
                                          {clickable ? (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                openPlayerProfile(m.account_id!);
                                              }}
                                              className="hover:text-cobalt-300 underline-offset-2 hover:underline cursor-pointer"
                                            >
                                              {m.name}
                                            </button>
                                          ) : (
                                            <span>{m.name}</span>
                                          )}
                                          {mIdx < team.mains.length - 1 && (
                                            <span aria-hidden="true" className="text-silver-500">·</span>
                                          )}
                                        </span>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  '-'
                                )}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-silver-400 whitespace-nowrap">
                                {team.bench.length}
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-silver-200 whitespace-nowrap">
                                {team.wins !== undefined || team.losses !== undefined
                                  ? `${team.wins ?? 0} - ${team.losses ?? 0}`
                                  : '-'}
                              </td>
                              <td className="py-3.5 pl-3 pr-5 text-right">
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-cobalt-400">
                                  View
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </span>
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
                  <EmptyState
                    title="No placements yet"
                    description="Final standings show up here after the tournament ends."
                  />
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {podiumTop3.map((p) => (
                        <article
                          key={`${p.place}-${p.team_name}`}
                          className={`rounded-xl p-6 flex flex-col justify-between gap-4 ${
                            p.place === 1
                              ? 'cardinal-stage specular-edge'
                              : 'cardinal-surface'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono tabular-nums text-xs font-semibold ${
                                p.place === 1
                                  ? 'border-gold-400/40 bg-gold-400/10 text-gold-300'
                                  : 'border-silver-300/15 bg-navy-950/60 text-cobalt-400'
                              }`}
                            >
                              #{p.place}
                            </span>
                            <TrophyCrest rank={p.place} className="h-7 w-7" />
                          </div>
                          <div>
                            <h3 className="font-display text-2xl font-semibold text-silver-100">
                              {p.team_name}
                            </h3>
                            {p.members && p.members.length > 0 && (
                              <p className="mt-1.5 text-xs text-silver-400 leading-relaxed">
                                {p.members.join(' · ')}
                              </p>
                            )}
                          </div>
                          {(p.record || p.prize) && (
                            <div className="border-t border-silver-300/10 pt-3 flex items-center justify-between text-xs font-mono tabular-nums text-silver-300">
                              <span>{p.record ?? '-'}</span>
                              {p.prize && <span className="text-gold-300">{p.prize}</span>}
                            </div>
                          )}
                        </article>
                      ))}
                    </div>

                    {remainingPlacements.length > 0 && (
                      <div className="cardinal-surface rounded-xl overflow-hidden">
                        <div className="divide-y divide-silver-300/10">
                          {remainingPlacements.map((p) => (
                            <div
                              key={`${p.place}-${p.team_name}`}
                              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-5 py-4 hover:bg-navy-850/60"
                            >
                              <div className="flex items-baseline gap-4 min-w-0">
                                <span className="inline-flex items-center justify-center rounded-md border border-silver-300/15 bg-navy-950/60 px-2 py-0.5 font-mono tabular-nums text-xs font-semibold min-w-[38px] shrink-0 text-silver-300">
                                  #{p.place}
                                </span>
                                <div className="min-w-0">
                                  <p className="font-medium text-silver-100 truncate">{p.team_name}</p>
                                  {p.members && p.members.length > 0 && (
                                    <p className="text-xs text-silver-400 mt-0.5 truncate">
                                      {p.members.join(' · ')}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-3 text-xs text-silver-400 font-mono tabular-nums shrink-0 pl-14 sm:pl-0">
                                {p.record && <span>{p.record}</span>}
                                {p.prize && (
                                  <>
                                    {p.record && <span aria-hidden="true">·</span>}
                                    <span className="text-silver-200">{p.prize}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              )}

              {/* TOURNAMENT PLAYER STATS */}
              {activeTab === 'stats' && (
                sortedStats.length === 0 ? (
                  <EmptyState
                    title="No stats yet"
                    description="Player stats appear after official matches."
                  />
                ) : (
                  <div className="space-y-5">
                    {statLeaders && (
                      <div
                        className={`grid grid-cols-1 sm:grid-cols-2 ${
                          statLeaders.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
                        } gap-4`}
                      >
                        {statLeaders.map((leader) => (
                          <button
                            key={leader.label}
                            type="button"
                            disabled={!leader.accountId}
                            onClick={() => leader.accountId && openPlayerProfile(leader.accountId)}
                            className={`cardinal-surface rounded-xl px-5 py-4 text-left ${
                              leader.accountId ? 'cardinal-interactive cursor-pointer' : ''
                            }`}
                          >
                            <p className="text-xs text-silver-400">{leader.label}</p>
                            <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold cobalt-silver-sheen">
                              {leader.value}
                            </p>
                            <p className="mt-1 text-xs font-medium text-silver-200 truncate">
                              {leader.player}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="cardinal-surface rounded-xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                              <th className="py-3 pl-5 pr-2 w-10">#</th>
                              <th className="py-3 px-3">Player</th>
                              <th className="py-3 px-3">Team</th>
                              {(
                                [
                                  ['kills', 'Kills'],
                                  ['kd', 'K/D'],
                                  ['objectives', 'Objectives'],
                                  ['multi_kills', 'Multi-Kills'],
                                  ['matches', 'Matches'],
                                  ['score', 'Score'],
                                ] as Array<[StatSortKey, string]>
                              ).map(([key, label]) => (
                                <th key={key} className="py-3 px-3 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => toggleSort(key)}
                                    className={`inline-flex items-center gap-1 hover:text-silver-100 cursor-pointer ${
                                      statSort.key === key ? 'text-cobalt-400' : ''
                                    }`}
                                  >
                                    {label}
                                    <ArrowUpDown className="h-3 w-3" />
                                  </button>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-silver-300/10 text-sm">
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
                                  className={`hover:bg-navy-850/70 transition-colors ${
                                    profileId ? 'cursor-pointer' : ''
                                  }`}
                                >
                                  <td className="py-3 pl-5 pr-2 font-mono tabular-nums text-xs text-silver-500">
                                    {idx + 1}
                                  </td>
                                  <td className="py-3 px-3">
                                    <div className="font-medium text-silver-100">{s.name}</div>
                                    {profileId && (
                                      <div className="font-mono text-xs text-silver-500">{profileId}</div>
                                    )}
                                  </td>
                                  <td className="py-3 px-3 text-silver-300">{s.team ?? '-'}</td>
                                  <td className="py-3 px-3 text-right font-mono tabular-nums text-silver-100">
                                    {s.kills}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono tabular-nums text-silver-200">
                                    {s.kd.toFixed(2)}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono tabular-nums text-silver-300">
                                    {s.objectives}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono tabular-nums text-silver-300">
                                    {s.multi_kills}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono tabular-nums text-silver-400">
                                    {s.matches}
                                  </td>
                                  <td className="py-3 pl-3 pr-5 text-right font-mono tabular-nums font-semibold text-cobalt-400">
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
                  <EmptyState
                    title="Waitlist is empty"
                    description="No players on the waitlist right now."
                  />
                ) : (
                  <div className="cardinal-surface rounded-xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                            <th className="py-3 pl-5 pr-3">Team</th>
                            <th className="py-3 px-3">Account ID</th>
                            <th className="py-3 px-3">Note</th>
                            <th className="py-3 pl-3 pr-5 text-right">Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-silver-300/10 text-sm">
                          {waitlist.map((entry, idx) => (
                            <tr key={`${entry.discord_id}-${idx}`} className="hover:bg-navy-850/70">
                              <td className="py-3.5 pl-5 pr-3 font-medium text-silver-100">
                                {isDiscordSnowflake(entry.name) ? 'Waitlist Team' : entry.name}
                              </td>
                              <td className="py-3.5 px-3 font-mono text-xs text-silver-300">
                                {entry.account_id || '-'}
                              </td>
                              <td className="py-3.5 px-3 text-silver-300">
                                {entry.note || '-'}
                              </td>
                              <td className="py-3.5 pl-3 pr-5 text-right font-mono text-xs text-silver-400 whitespace-nowrap">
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

      {/* Team Detail & Record Slide-over Drawer */}
      {selectedTeamId && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/70 backdrop-blur-xs"
          onClick={() => setSelectedTeamId(null)}
        >
          <motion.aside
            initial={{ x: 24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Team details"
            className="w-full max-w-lg bg-navy-900/92 backdrop-blur-md border-l border-silver-300/15 h-full overflow-y-auto p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-silver-300/12 pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold silver-sheen">
                  {teamDetail?.name ?? 'Team'}
                </h2>
                {teamDetail && (
                  <p className="mt-1 text-xs text-silver-400 font-mono">
                    ID {teamDetail.id}
                    {teamDetail.seed !== undefined ? ` · Seed #${teamDetail.seed}` : ''}
                    {teamRecord ? ` · ${teamRecord.wins}W - ${teamRecord.losses}L` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setSelectedTeamId(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {teamDetailLoading ? (
              <TableSkeleton rows={4} cols={3} />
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
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-xs font-medium text-silver-400 mb-2.5">
                        Roster ({teamDetail.mains.length})
                        {showReadyHint && (
                          <>
                            {' '}
                            · Needs{' '}
                            <span className="font-mono text-silver-200">
                              {Math.max(1, teamSizeForReady - 1)}
                            </span>{' '}
                            /ready
                          </>
                        )}
                      </h3>
                      <div className="divide-y divide-silver-300/10 border-y border-silver-300/10">
                        {teamDetail.mains.length === 0 ? (
                          <p className="py-3 text-sm text-silver-400">No players listed.</p>
                        ) : (
                          teamDetail.mains.map((m, i) => {
                            const validAccount = m.account_id && m.account_id !== '***' ? m.account_id : undefined;
                            return (
                              <div key={`${m.discord_id ?? m.name}-${i}`} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                                <div className="min-w-0">
                                  {validAccount ? (
                                    <button
                                      type="button"
                                      onClick={() => openPlayerProfile(validAccount)}
                                      className="font-medium text-silver-100 hover:text-cobalt-300 transition-colors cursor-pointer text-left"
                                    >
                                      {m.name}
                                      <span className="ml-2 font-mono text-xs text-silver-500">
                                        {validAccount}
                                      </span>
                                    </button>
                                  ) : (
                                    <span className="font-medium text-silver-100">{m.name}</span>
                                  )}
                                </div>
                                <span className="text-xs text-silver-400 shrink-0">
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
                        <h3 className="text-xs font-medium text-silver-400 mb-2.5">
                          Bench ({teamDetail.bench.length})
                        </h3>
                        <div className="divide-y divide-silver-300/10 border-y border-silver-300/10">
                          {teamDetail.bench.map((m, i) => {
                            const validAccount = m.account_id && m.account_id !== '***' ? m.account_id : undefined;
                            return (
                              <div key={`${m.discord_id ?? m.name}-${i}`} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                                {validAccount ? (
                                  <button
                                    type="button"
                                    onClick={() => openPlayerProfile(validAccount)}
                                    className="text-silver-200 hover:text-cobalt-300 transition-colors cursor-pointer text-left"
                                  >
                                    {m.name}
                                  </button>
                                ) : (
                                  <span className="text-silver-200">{m.name}</span>
                                )}
                                <span className="text-xs text-silver-500">Bench</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {teamRecord && (
                      <div>
                        <h3 className="text-xs font-medium text-silver-400 mb-2.5">
                          Match History ({teamRecord.wins}W - {teamRecord.losses}L)
                        </h3>
                        {teamRecord.matches.length === 0 ? (
                          <p className="text-sm text-silver-400">No matches yet.</p>
                        ) : (
                          <div className="divide-y divide-silver-300/10 border-y border-silver-300/10">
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
                                    className="w-full py-3 flex items-center justify-between gap-3 text-sm text-left hover:bg-navy-850/45 px-1.5 -mx-1.5 rounded-lg transition-colors cursor-pointer"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-silver-100 truncate">
                                        {m.team_a} vs {m.team_b}
                                      </p>
                                      <p className="text-xs text-silver-500">
                                        {formatMatchLabel(m.key, m.stage, m.round, m.label)} · {m.status}
                                      </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                      {(hasScore || hasSeries) && (
                                        <p className="font-mono tabular-nums text-xs font-semibold text-silver-200">
                                          {hasScore ? `${m.score_a} - ${m.score_b}` : `${m.series_a} - ${m.series_b}`}
                                          {hasScore && hasSeries && (
                                            <span className="ml-1.5 text-silver-500">
                                              ({m.series_a}-{m.series_b})
                                            </span>
                                          )}
                                        </p>
                                      )}
                                      <p className={`text-xs ${m.winner ? 'text-cobalt-400' : 'text-silver-400'}`}>
                                        {m.winner ? `Winner: ${m.winner}` : m.status}
                                      </p>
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
          </motion.aside>
        </div>
      )}

      <MatchResultModal
        match={selectedMatch}
        onClose={() => setSelectedMatch(null)}
        onSelectTeam={(teamIdOrName) => void openTeamDetail(teamIdOrName)}
        onSelectPlayer={(accountId) => openPlayerProfile(accountId)}
      />
    </motion.section>
  );
}
