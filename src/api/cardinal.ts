import type {
  AdminLinksPayload,
  GroupTable,
  HallOfFameEntry,
  HealthResponse,
  LinkRequestResponse,
  MatchBoxScoreRow,
  MatchEntry,
  MyTeamPayload,
  MyWaitlistPayload,
  PlacementEntry,
  PlayerProfile,
  PlayerTournamentHistory,
  RoundEntry,
  SeasonOverviewPayload,
  SeasonSummary,
  SeasonsPayload,
  ServerStatus,
  TeamMember,
  TeamRecord,
  TeamSummary,
  TierGrade,
  TierPlayer,
  TierSeasonData,
  TierSeasonSummary,
  TierSeasonsPayload,
  TournamentPlayerStat,
  WaitlistEntry,
  WhoAmI,
} from '../types/cardinal';

const ENUM_LABELS: Record<string, string> = {
  COMPLETED: 'Completed',
  IN_PROGRESS: 'In Progress',
  REGISTRATION: 'Registration Open',
  NONE: 'Draft / Upcoming',
  PENDING: 'Pending',
  SCHEDULED: 'Scheduled',
  ACTIVE: 'Active',
  CANCELLED: 'Cancelled',
  SOLO: 'Solo',
  DUO: 'Duo',
  TRIO: 'Trio',
  SQUAD: 'Squad',
  SINGLE_ELIMINATION: 'Single Elimination',
  DOUBLE_ELIMINATION: 'Double Elimination',
  ROUND_ROBIN: 'Round Robin',
  SWISS: 'Swiss',
  BEST_OF_1: 'Best of 1',
  BEST_OF_3: 'Best of 3',
  BEST_OF_5: 'Best of 5',
  BEST_OF_7: 'Best of 7',
  READY: 'Ready',
  ELIMINATED: 'Eliminated',
  CONFIRMED: 'Confirmed',
};

export function formatEnumLabel(value: unknown, fallback = ''): string {
  const raw = typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';
  if (!raw) return fallback;
  const upper = raw.toUpperCase();
  if (ENUM_LABELS[upper]) return ENUM_LABELS[upper];
  const boMatch = upper.match(/^BEST_OF_(\d+)$/);
  if (boMatch) return `Best of ${boMatch[1]}`;
  if (/^[A-Z0-9_]+$/.test(raw)) {
    return raw
      .toLowerCase()
      .split('_')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  return raw;
}

export function formatMatchStatus(value: unknown, hasWinner = false): string {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return hasWinner ? 'Completed' : 'Scheduled';
  return formatEnumLabel(raw, hasWinner ? 'Completed' : 'Scheduled');
}

export function formatSeasonFormat(
  type?: unknown,
  mode?: unknown,
  series?: unknown
): string | undefined {
  const parts = [series, type, mode]
    .map((part) => formatEnumLabel(part))
    .filter(Boolean);
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export function isDiscordSnowflake(value: unknown): boolean {
  return typeof value === 'string' && /^\d{15,22}$/.test(value.trim());
}

export function formatGroupLabel(groupKey: string): string {
  const clean = (groupKey || '').trim();
  const match = clean.match(/^group[_\-\s]*(\d+|[a-z])$/i);
  if (match) {
    return `Group ${match[1].toUpperCase()}`;
  }
  return formatEnumLabel(clean, 'Group');
}

export function formatMatchLabel(matchKey: string, stage?: string, round?: string, explicitLabel?: string): string {
  const label = (explicitLabel || '').trim();
  if (label) return label;
  const cleaned = (matchKey || '').trim();
  if (/third[_\-\s]*place/i.test(cleaned)) return '3rd Place';
  if (/^finals$/i.test(cleaned)) return 'Final';
  const mainStageMatch = cleaned.match(/^main-stage[:\-_](round-of-16|quarter-finals|semi-finals|finals)[:\-_](.+)$/i);
  if (mainStageMatch) {
    const roundSlug = mainStageMatch[1].toLowerCase();
    const matchTail = mainStageMatch[2];
    if (/third/i.test(matchTail)) return '3rd Place';
    if (/^finals?$/i.test(matchTail)) return 'Final';
    const rLabel =
      roundSlug === 'round-of-16'
        ? 'Round of 16'
        : roundSlug === 'quarter-finals'
          ? 'Quarter-Finals'
          : roundSlug === 'semi-finals'
            ? 'Semi-Finals'
            : 'Final';
    const numMatch = matchTail.match(/^m?(\d+)$/i);
    return numMatch ? `${rLabel} · Match ${numMatch[1]}` : rLabel;
  }
  const match = cleaned.match(/^(grand-final|winners|losers)[:\-_](\d+)[:\-_](\d+)$/i);
  if (match) {
    const bracket = match[1].toLowerCase();
    const roundNum = match[2];
    const matchNum = match[3];
    if (bracket === 'grand-final') {
      return `Grand Final · Match ${matchNum}`;
    }
    if (bracket === 'winners') {
      return `Winners R${roundNum} · Match ${matchNum}`;
    }
    if (bracket === 'losers') {
      return `Losers R${roundNum} · Match ${matchNum}`;
    }
  }
  const groupMatch = cleaned.match(/^(group[_\-\s]*\w+)[:\-_](round\s*\d+)[:\-_]m?(\d+)$/i);
  if (groupMatch) {
    const gLabel = formatGroupLabel(groupMatch[1]);
    const rNum = groupMatch[2].replace(/[^0-9]/g, '');
    return `${gLabel} · Round ${rNum} · Match ${groupMatch[3]}`;
  }
  if (round && matchKey) {
    const tail = matchKey.split(/[:\-_]/).pop();
    if (tail && /^m?(\d+)$/i.test(tail)) {
      const n = tail.replace(/^m/i, '');
      return `${round} · Match ${n}`;
    }
  }
  if (round) return round;
  if (stage) return formatEnumLabel(stage);
  return cleaned || 'Match';
}

export class CardinalApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'CardinalApiError';
    this.status = status;
    this.details = details;
  }
}

export function isNotFoundError(err: unknown): boolean {
  return err instanceof CardinalApiError && err.status === 404;
}

export function isNetworkError(err: unknown): boolean {
  return err instanceof CardinalApiError && err.status === 0;
}

export function pickDefaultSeasonId(data: SeasonsPayload): string {
  const active = data.active_season?.trim();
  if (active && active !== '0' && data.seasons.some((s) => s.id === active)) {
    return active;
  }
  if (data.seasons.length === 0) return '';
  const sorted = [...data.seasons].sort((a, b) => {
    const na = Number(a.id);
    const nb = Number(b.id);
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) {
      return nb - na;
    }
    return b.id.localeCompare(a.id, undefined, { numeric: true });
  });
  return sorted[0]?.id ?? '';
}

function asObj(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asStr(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return fallback;
}

function asOptStr(value: unknown): string | undefined {
  const s = asStr(value).trim();
  return s.length > 0 ? s : undefined;
}

function asNum(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asOptNum(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function pickArray(payload: unknown, keys: string[]): unknown[] {
  if (Array.isArray(payload)) return payload;
  const obj = asObj(payload);
  for (const key of keys) {
    if (Array.isArray(obj[key])) return obj[key] as unknown[];
  }
  if (obj.data) {
    if (Array.isArray(obj.data)) return obj.data as unknown[];
    const nested = asObj(obj.data);
    for (const key of keys) {
      if (Array.isArray(nested[key])) return nested[key] as unknown[];
    }
  }
  return [];
}

function normalizeTierGrade(val: unknown): TierGrade {
  const upper = asStr(val, 'U').trim().replace(/[\[\]]/g, '').toUpperCase();
  if (upper === 'S' || upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D' || upper === 'U') {
    return upper;
  }
  return 'U';
}

function formatTimestamp(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    const ms = value > 1e12 ? value : value * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      return formatTimestamp(Number(trimmed));
    }
    const isoMatch = trimmed.match(/^(\d{4}-\d{2}-\d{2})T/);
    if (isoMatch) return isoMatch[1];
    return trimmed;
  }
  return undefined;
}

function normalizeSeason(rawInput: unknown, fallbackId = ''): SeasonSummary {
  const raw = asObj(rawInput);
  const id = asStr(raw.id ?? raw.season_id ?? raw.slug, fallbackId);
  const rawStatusStr = asStr(raw.status ?? raw.stage ?? raw.state ?? raw.phase, 'ACTIVE').trim();
  const compositeFormat = formatSeasonFormat(raw.type, raw.mode, raw.series);
  const rawFormat = asOptStr(raw.format ?? raw.bracket_type);
  const formattedRawFormat = rawFormat
    ? rawFormat
        .split('·')
        .map((p) => formatEnumLabel(p.trim()))
        .filter(Boolean)
        .join(' · ')
    : undefined;

  return {
    id,
    name: asStr(raw.name ?? raw.title, id ? `Season ${id}` : 'Unnamed Season'),
    status: formatEnumLabel(rawStatusStr, 'Active'),
    raw_status: rawStatusStr.toUpperCase(),
    format: compositeFormat ?? formattedRawFormat,
    series: formatEnumLabel(raw.series) || undefined,
    mode: formatEnumLabel(raw.mode ?? raw.bracket_type) || undefined,
    type: formatEnumLabel(raw.type ?? raw.team_type) || undefined,
    registration_open:
      typeof raw.registration_open === 'boolean'
        ? raw.registration_open
        : typeof raw.registrations_open === 'boolean'
          ? raw.registrations_open
          : undefined,
    team_size: asOptNum(raw.team_size ?? raw.roster_size ?? raw.mains_count),
    max_teams: asOptNum(raw.max_teams ?? raw.team_limit),
    team_count: asOptNum(raw.team_count ?? raw.teams_count ?? (Array.isArray(raw.teams) ? raw.teams.length : undefined)),
    started_at: formatTimestamp(raw.started_at ?? raw.start_date ?? raw.created_at),
    ended_at: formatTimestamp(raw.ended_at ?? raw.end_date ?? raw.completed_at),
    champion: (() => {
      const c = asOptStr(raw.champion);
      return c && !isDiscordSnowflake(c) ? c : undefined;
    })(),
    description: asOptStr(raw.description),
    raw,
  };
}

function normalizeMember(input: unknown, defaultRole: string): TeamMember {
  if (typeof input === 'string') {
    const clean = input.trim();
    const isId = isDiscordSnowflake(clean);
    return {
      name: isId ? 'Player' : clean || 'Player',
      discord_id: isId ? clean : undefined,
      role: defaultRole,
    };
  }
  const obj = asObj(input);
  const discordId = asOptStr(obj.discord_id ?? obj.user_id ?? obj.id);
  const accountId = asOptStr(obj.account_id ?? obj.pb_id ?? obj.ba_id);
  const explicitName = asOptStr(obj.display_name ?? obj.username ?? obj.name ?? obj.in_game_name);
  const safeName =
    explicitName && !isDiscordSnowflake(explicitName)
      ? explicitName
      : accountId && accountId !== '***'
        ? accountId
        : 'Player';
  return {
    discord_id: discordId,
    account_id: accountId,
    name: safeName,
    role: asStr(obj.role, defaultRole),
    status: asOptStr(obj.status),
    uuid_flagged: Boolean(obj.uuid_flagged ?? obj.flagged),
  };
}

function normalizeTeam(rawInput: unknown, fallbackId = ''): TeamSummary {
  const raw = asObj(rawInput);
  const id = asStr(raw.id ?? raw.team_id ?? raw.slug, fallbackId);
  const captainId = asOptStr(raw.captain_id ?? raw.leader_id ?? raw.owner_id ?? asObj(raw.captain).discord_id);
  const mainsRaw = Array.isArray(raw.mains)
    ? raw.mains
    : Array.isArray(raw.roster)
      ? raw.roster
      : Array.isArray(raw.members)
        ? raw.members
        : Array.isArray(raw.players)
          ? raw.players
          : [];
  const benchRaw = Array.isArray(raw.bench)
    ? raw.bench
    : Array.isArray(raw.subs)
      ? raw.subs
      : Array.isArray(raw.substitutes)
        ? raw.substitutes
        : [];
  const pendingRaw = Array.isArray(raw.pending)
    ? raw.pending
    : Array.isArray(raw.invites)
      ? raw.invites
      : Array.isArray(raw.pending_invites)
        ? raw.pending_invites
        : [];

  const mains = mainsRaw.map((m) => {
    const member = normalizeMember(m, 'main');
    if (captainId && member.discord_id === captainId) {
      member.role = 'captain';
    }
    return member;
  });

  const rawTeamStatus = asOptStr(raw.status ?? raw.state);

  return {
    id,
    name: asStr(raw.name ?? raw.team_name, id || 'Unnamed Team'),
    tag: asOptStr(raw.tag ?? raw.short_name),
    season_id: asOptStr(raw.season_id),
    captain_id: captainId,
    captain_name: asOptStr(raw.captain_name ?? asObj(raw.captain).name ?? asObj(raw.captain).username),
    status: rawTeamStatus ? formatEnumLabel(rawTeamStatus) : undefined,
    seed: asOptNum(raw.seed),
    mains,
    bench: benchRaw.map((m) => normalizeMember(m, 'bench')),
    pending: pendingRaw.map((m) => normalizeMember(m, 'invited')),
    wins: asOptNum(raw.wins ?? asObj(raw.record).wins),
    losses: asOptNum(raw.losses ?? asObj(raw.record).losses),
    points: asOptNum(raw.points ?? asObj(raw.record).points),
    raw,
  };
}

function parseBoxScore(input: unknown): MatchBoxScoreRow[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => {
      const r = asObj(item);
      const accountId = asOptStr(r.account_id ?? r.pb_id ?? r.id);
      const name = asStr(r.name ?? r.player_name ?? r.display_name ?? accountId, 'Player');
      return {
        account_id: accountId,
        name,
        team: asOptStr(r.team ?? r.team_name),
        kills: asNum(r.kills, 0),
        deaths: asNum(r.deaths, 0),
        kos: asNum(r.kos ?? r.ko ?? r.knockouts, 0),
        objectives: asNum(r.objectives ?? r.goals ?? r.flags ?? r.caps, 0),
        clutches: asNum(r.clutches, 0),
        score: asNum(r.score ?? r.points, 0),
      };
    })
    .sort((a, b) => b.score - a.score);
}

function normalizeMatch(rawInput: unknown, fallbackKey = ''): MatchEntry {
  const raw = asObj(rawInput);
  const teamsArr = Array.isArray(raw.teams) ? raw.teams : [];
  const scoresArr = Array.isArray(raw.scores)
    ? raw.scores
    : Array.isArray(raw.score)
      ? raw.score
      : [];
  const seriesArr = Array.isArray(raw.series) ? raw.series : [];

  const teamAObj = asObj(raw.team_a ?? raw.team1 ?? raw.team_0 ?? teamsArr[0]);
  const teamBObj = asObj(raw.team_b ?? raw.team2 ?? raw.team_1 ?? teamsArr[1]);

  const teamA =
    typeof raw.team_a === 'string' && raw.team_a.trim()
      ? raw.team_a
      : typeof raw.team1 === 'string' && raw.team1.trim()
        ? raw.team1
        : typeof teamsArr[0] === 'string' && teamsArr[0].trim()
          ? teamsArr[0]
          : asStr(teamAObj.name ?? teamAObj.team_name ?? raw.team_a_name ?? raw.home, 'TBD');

  const teamB =
    typeof raw.team_b === 'string' && raw.team_b.trim()
      ? raw.team_b
      : typeof raw.team2 === 'string' && raw.team2.trim()
        ? raw.team2
        : typeof teamsArr[1] === 'string' && teamsArr[1].trim()
          ? teamsArr[1]
          : asStr(teamBObj.name ?? teamBObj.team_name ?? raw.team_b_name ?? raw.away, 'TBD');

  const scoreA = asOptNum(raw.score_a ?? raw.score1 ?? raw.score_0 ?? scoresArr[0] ?? teamAObj.score) ?? null;
  const scoreB = asOptNum(raw.score_b ?? raw.score2 ?? raw.score_1 ?? scoresArr[1] ?? teamBObj.score) ?? null;
  const seriesA = asOptNum(raw.series_a ?? seriesArr[0] ?? teamAObj.series) ?? null;
  const seriesB = asOptNum(raw.series_b ?? seriesArr[1] ?? teamBObj.series) ?? null;

  const winnerIdx = asOptNum(raw.winner_idx ?? raw.winner_index) ?? null;
  const winnerRaw = asOptStr(raw.winner ?? raw.winner_name ?? raw.winner_id);
  const winner =
    winnerRaw ??
    (winnerIdx === 0 ? teamA : winnerIdx === 1 ? teamB : null);

  const rawStatusStr = asStr(raw.status ?? raw.state, winner ? 'COMPLETED' : 'SCHEDULED').trim();
  const mvp = asOptStr(raw.mvp) ?? null;
  const boxScore = parseBoxScore(raw.box_score);

  return {
    key: asStr(raw.key ?? raw.match_key ?? raw.id, fallbackKey),
    match_id: asOptStr(raw.match_id),
    label: asOptStr(raw.label),
    round: asOptStr(raw.round ?? raw.round_name),
    round_id: asOptStr(raw.round_id),
    stage: asOptStr(raw.stage ?? raw.bracket),
    bracket: asOptStr(raw.bracket),
    group: asOptStr(raw.group ?? raw.group_name),
    group_id: asOptStr(raw.group_id),
    match_number: asOptNum(raw.match_number ?? raw.number),
    team_a: teamA,
    team_b: teamB,
    team_a_id: asOptStr(raw.team_a_id ?? raw.team1_id ?? teamAObj.id ?? teamAObj.team_id),
    team_b_id: asOptStr(raw.team_b_id ?? raw.team2_id ?? teamBObj.id ?? teamBObj.team_id),
    team_a_source: asOptStr(teamAObj.source) ?? null,
    team_b_source: asOptStr(teamBObj.source) ?? null,
    score_a: scoreA,
    score_b: scoreB,
    series_a: seriesA,
    series_b: seriesB,
    winner,
    winner_idx: winnerIdx,
    is_bye: Boolean(raw.is_bye),
    mvp,
    box_score: boxScore.length > 0 ? boxScore : undefined,
    status: formatMatchStatus(rawStatusStr, Boolean(winner)),
    raw_status: rawStatusStr.toUpperCase(),
    scheduled_at: formatTimestamp(raw.scheduled_at ?? raw.time ?? raw.played_at),
    raw,
  };
}

function normalizeTierPlayer(rawInput: unknown, index?: number): TierPlayer {
  const raw = asObj(rawInput);
  const games = asNum(raw.games ?? raw.matches ?? raw.games_played, 0);
  const wins = asOptNum(raw.wins);
  const losses = asOptNum(raw.losses);
  const draws = asOptNum(raw.draws);
  const winRate =
    asOptNum(raw.win_rate ?? raw.winrate) ??
    (wins !== undefined && games > 0 ? Math.round((wins / games) * 1000) / 10 : undefined);

  const tier = normalizeTierGrade(raw.tier ?? raw.grade ?? raw.rank_tier);
  const bestTierRaw = asOptStr(raw.best_tier ?? raw.peak_tier);
  const best_tier = bestTierRaw ? normalizeTierGrade(bestTierRaw) : undefined;
  const calibrationGames = asOptNum(raw.calibration_games ?? raw.cal_games) ?? (tier === 'U' ? games : undefined);

  const kills = asOptNum(raw.kills);
  const deaths = asOptNum(raw.deaths);
  const kd =
    asOptNum(raw.kd ?? raw.kdr) ??
    (kills !== undefined && deaths !== undefined
      ? deaths > 0
        ? Math.round((kills / deaths) * 100) / 100
        : kills
      : undefined);

  const nextTierRaw = raw.next_tier;
  const next_tier =
    typeof nextTierRaw === 'string' && nextTierRaw.trim().length > 0
      ? nextTierRaw.trim().toUpperCase()
      : null;
  const next_tier_threshold =
    raw.next_tier_threshold === null || raw.next_tier_threshold === undefined
      ? null
      : (asOptNum(raw.next_tier_threshold) ?? null);
  const next_tier_points =
    raw.next_tier_points === null || raw.next_tier_points === undefined
      ? null
      : (asOptNum(raw.next_tier_points) ?? null);

  return {
    rank: asOptNum(raw.rank ?? raw.position) ?? (index !== undefined ? index + 1 : undefined),
    account_id: asStr(raw.account_id ?? raw.id ?? raw.pb_id, ''),
    name: asStr(raw.name ?? raw.display_name ?? raw.display_string ?? raw.player_name ?? raw.account_id, 'Unknown'),
    tag: asOptStr(raw.tag),
    tier,
    best_tier,
    rating: Math.round(asNum(raw.rating ?? raw.elo ?? raw.mmr ?? raw.score, 0)),
    peak_rating: asOptNum(raw.peak_rating ?? raw.peak),
    next_tier,
    next_tier_threshold,
    next_tier_points,
    games,
    wins,
    losses,
    draws,
    win_rate: winRate,
    kd,
    archetype: asOptStr(raw.archetype ?? raw.style ?? raw.playstyle),
    streak: asOptNum(raw.streak ?? raw.hot_streak ?? raw.win_streak),
    kills,
    deaths,
    punch_kos: asOptNum(raw.punch_kos),
    throw_kos: asOptNum(raw.throw_kos),
    multi_kills: asOptNum(raw.multi_kills),
    objectives: asOptNum(raw.objectives),
    clutches: asOptNum(raw.clutches),
    calibration_games: calibrationGames,
    calibrated: typeof raw.calibrated === 'boolean' ? raw.calibrated : tier !== 'U',
    decay_days: asOptNum(raw.decay_days ?? raw.inactive_days),
    in_hysteresis: Boolean(raw.in_hysteresis ?? raw.demotion_shield),
    last_played: formatTimestamp(
      raw.last_appearance ??
        raw.last_played ??
        raw.last_played_at ??
        raw.last_seen ??
        raw.last_seen_at ??
        raw.last_match_at ??
        raw.updated_at
    ),
    raw,
  };
}

function parseTeamsPayload(payload: unknown): TeamSummary[] {
  const arr = pickArray(payload, ['teams', 'items', 'registrations']);
  if (arr.length > 0) return arr.map((t) => normalizeTeam(t));
  const obj = asObj(payload);
  const entries = Object.entries(obj).filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v));
  return entries.map(([id, val]) => normalizeTeam(val, id));
}

function stageSortWeight(stage?: string): number {
  const s = (stage ?? '').toLowerCase();
  if (s.includes('group')) return 0;
  if (s.includes('winner')) return 1;
  if (s.includes('loser')) return 2;
  if (s.includes('grand')) return 3;
  return 4;
}

function formatMainStageRoundName(roundKey: string, fallbackNum?: number): string {
  const lower = roundKey.toLowerCase();
  if (lower === 'round-of-16' || lower === 'r16') return 'Round of 16';
  if (lower === 'quarter-finals' || lower === 'qf') return 'Quarter-Finals';
  if (lower === 'semi-finals' || lower === 'sf') return 'Semi-Finals';
  if (lower === 'finals' || lower === 'final') return 'Final';
  return fallbackNum !== undefined ? `Round ${fallbackNum}` : formatEnumLabel(roundKey, 'Round');
}

function sortRoundsChronologically(rounds: RoundEntry[]): RoundEntry[] {
  return [...rounds].sort((a, b) => {
    const wa = stageSortWeight(a.stage ?? a.name);
    const wb = stageSortWeight(b.stage ?? b.name);
    if (wa !== wb) return wa - wb;
    const na = a.number ?? Number.MAX_SAFE_INTEGER;
    const nb = b.number ?? Number.MAX_SAFE_INTEGER;
    if (na !== nb) return na - nb;
    return a.name.localeCompare(b.name, undefined, { numeric: true });
  });
}

function parseRoundsPayload(payload: unknown): RoundEntry[] {
  if (!payload || typeof payload !== 'object') return [];
  const arr = pickArray(payload, ['rounds', 'items']);
  if (arr.length > 0) {
    return sortRoundsChronologically(
      arr.map((r, i) => {
        const raw = asObj(r);
        const matchesRaw = pickArray(raw, ['matches', 'games']);
        const stage = asOptStr(raw.stage ?? raw.bracket);
        const roundName = asStr(raw.name ?? raw.title, `Round ${asStr(raw.number ?? i + 1)}`);
        return {
          id: asStr(raw.id ?? raw.round_id ?? raw.name, `round-${i + 1}`),
          name: roundName,
          number: asOptNum(raw.number ?? raw.round_number) ?? i + 1,
          stage,
          status: asOptStr(raw.status ?? raw.state),
          match_count: asOptNum(raw.match_count) ?? (matchesRaw.length || undefined),
          matches: matchesRaw.length
            ? matchesRaw.map((m, idx) => {
                const nm = normalizeMatch(m, `${i}-${idx}`);
                if (!nm.round) nm.round = roundName;
                if (!nm.stage && stage) nm.stage = stage;
                return nm;
              })
            : undefined,
          raw,
        };
      })
    );
  }

  const obj = asObj(payload);
  const roundsObj = asObj(obj.rounds && typeof obj.rounds === 'object' && !Array.isArray(obj.rounds) ? obj.rounds : obj);
  const result: RoundEntry[] = [];

  for (const [bracketKey, bracketVal] of Object.entries(roundsObj)) {
    if (!bracketVal || typeof bracketVal !== 'object' || Array.isArray(bracketVal)) continue;
    const bObj = asObj(bracketVal);
    if (bObj.matches && typeof bObj.matches === 'object') {
      const matchEntries = Array.isArray(bObj.matches)
        ? bObj.matches.map((m, idx) => normalizeMatch(m, `${bracketKey}-${idx}`))
        : Object.entries(asObj(bObj.matches)).map(([mk, mv]) => normalizeMatch(mv, `${bracketKey}:${mk}`));
      result.push({
        id: bracketKey,
        name: asStr(bObj.name, bracketKey),
        number: asOptNum(bObj.number),
        stage: asOptStr(bObj.stage ?? bObj.bracket) ?? bracketKey,
        status: asOptStr(bObj.status),
        match_count: matchEntries.length,
        matches: matchEntries,
        raw: bObj,
      });
      continue;
    }

    const isGrandFinal = bracketKey.toLowerCase() === 'grand-final';
    const isMainStage = bracketKey.toLowerCase() === 'main-stage';
    const bracketLabel = bracketKey
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    const roundEntries = Object.entries(bObj).filter(
      ([, roundVal]) => roundVal && typeof roundVal === 'object' && !Array.isArray(roundVal)
    );

    for (const [roundKey, roundVal] of roundEntries) {
      const rObj = asObj(roundVal);
      if (!rObj.matches && rObj.number === undefined) continue;
      const roundNumber = asOptNum(rObj.number) ?? asOptNum(roundKey);
      const roundName = isGrandFinal && roundEntries.length === 1
        ? 'Grand Final'
        : isMainStage
          ? asStr(rObj.name, formatMainStageRoundName(roundKey, roundNumber))
          : `${bracketLabel} · Round ${asStr(rObj.number ?? roundKey)}`;
      const matchesObj = asObj(rObj.matches);
      const parsedMatches = Array.isArray(rObj.matches)
        ? rObj.matches.map((m, idx) => {
            const nm = normalizeMatch(m, `${bracketKey}:${roundKey}:${idx + 1}`);
            if (!nm.round) nm.round = roundName;
            if (!nm.stage) nm.stage = bracketKey;
            if (!nm.round_id) nm.round_id = roundKey;
            return nm;
          })
        : Object.entries(matchesObj).map(([mk, mv]) => {
            const nm = normalizeMatch(mv, `${bracketKey}:${roundKey}:${mk}`);
            if (!nm.round) nm.round = roundName;
            if (!nm.stage) nm.stage = bracketKey;
            if (!nm.round_id) nm.round_id = roundKey;
            if (!nm.match_id) nm.match_id = mk;
            return nm;
          });

      result.push({
        id: `${bracketKey}-${roundKey}`,
        name: roundName,
        number: roundNumber,
        stage: bracketKey,
        status: asOptStr(rObj.status),
        match_count: parsedMatches.length,
        matches: parsedMatches,
        raw: rObj,
      });
    }
  }

  return sortRoundsChronologically(result);
}

function parseGroupStagePayload(payload: unknown): GroupTable[] {
  if (!payload || typeof payload !== 'object') return [];
  const obj = asObj(payload);
  const winningTeamsPerGroup = asOptNum(obj.winning_teams_per_group);
  const tables: GroupTable[] = [];

  const parseRows = (rowsRaw: unknown[], advanceLimit?: number) =>
    rowsRaw.map((row, idx) => {
      const r = asObj(row);
      const wins = asNum(r.wins ?? r.w, 0);
      const losses = asNum(r.losses ?? r.l, 0);
      const draws = asOptNum(r.draws ?? r.d);
      const rank = asOptNum(r.rank ?? r.position ?? r.pos) ?? idx + 1;
      return {
        rank,
        team_id: asOptStr(r.team_id ?? r.id),
        team_name: asStr(r.team_name ?? r.team ?? r.name, 'Team'),
        played: asOptNum(r.played ?? r.matches ?? r.mp) ?? wins + losses + (draws ?? 0),
        wins,
        losses,
        draws,
        score_for: asOptNum(r.score_for ?? r.sf),
        score_against: asOptNum(r.score_against ?? r.sa),
        diff: asOptNum(r.diff ?? r.score_diff ?? r.pd),
        points: asNum(r.points ?? r.pts ?? wins * 3, 0),
        qualified:
          typeof r.qualified === 'boolean'
            ? r.qualified
            : advanceLimit && advanceLimit > 0
              ? rank <= advanceLimit
              : undefined,
      };
    });

  const parseGroupRounds = (roundsVal: unknown, groupKey: string) => {
    const rObj = asObj(roundsVal);
    const out: Array<{ name: string; number: number; matches: MatchEntry[] }> = [];
    for (const [roundKey, roundVal] of Object.entries(rObj)) {
      if (!roundVal || typeof roundVal !== 'object' || Array.isArray(roundVal)) continue;
      const rv = asObj(roundVal);
      const matchesVal = rv.matches ?? rv;
      const numMatch = roundKey.match(/(\d+)/);
      const roundNum = asOptNum(rv.number) ?? (numMatch ? Number(numMatch[1]) : out.length + 1);
      const roundName = `Round ${roundNum}`;
      const matchList: MatchEntry[] = [];
      if (Array.isArray(matchesVal)) {
        matchesVal.forEach((mv, idx) => {
          const nm = normalizeMatch(mv, `${groupKey}:${roundKey}:m${idx + 1}`);
          nm.round = `${formatGroupLabel(groupKey)} · ${roundName}`;
          nm.stage = 'group-stage';
          nm.group = formatGroupLabel(groupKey);
          if (!nm.label) nm.label = `${formatGroupLabel(groupKey)} · ${roundName}`;
          matchList.push(nm);
        });
      } else {
        for (const [mk, mv] of Object.entries(asObj(matchesVal))) {
          if (!mv || typeof mv !== 'object') continue;
          const nm = normalizeMatch(mv, `${groupKey}:${roundKey}:${mk}`);
          nm.round = `${formatGroupLabel(groupKey)} · ${roundName}`;
          nm.stage = 'group-stage';
          nm.group = formatGroupLabel(groupKey);
          if (!nm.label) nm.label = `${formatGroupLabel(groupKey)} · ${roundName}`;
          matchList.push(nm);
        }
      }
      if (matchList.length > 0) {
        out.push({ name: roundName, number: roundNum, matches: matchList });
      }
    }
    return out.sort((a, b) => a.number - b.number);
  };

  const groupsArr = pickArray(payload, ['groups', 'tables', 'standings']);
  if (groupsArr.length > 0) {
    const first = asObj(groupsArr[0]);
    if (
      Array.isArray(first.standings_sorted) ||
      Array.isArray(first.standings) ||
      Array.isArray(first.rows) ||
      Array.isArray(first.teams)
    ) {
      for (let i = 0; i < groupsArr.length; i++) {
        const g = asObj(groupsArr[i]);
        const gId = asStr(g.id ?? g.group, `group_${i + 1}`);
        const groupAdvance = asOptNum(g.winning_teams_per_group) ?? winningTeamsPerGroup;
        const rowsRaw = pickArray(g, ['standings_sorted', 'standings', 'rows', 'teams']);
        tables.push({
          id: gId,
          name: formatGroupLabel(asStr(g.name ?? g.group ?? g.id, gId)),
          rows: parseRows(rowsRaw, groupAdvance),
          rounds: g.rounds ? parseGroupRounds(g.rounds, gId) : undefined,
          winning_teams_per_group: groupAdvance,
        });
      }
    } else {
      tables.push({
        id: 'standings',
        name: 'Group Standings',
        rows: parseRows(groupsArr, winningTeamsPerGroup),
        winning_teams_per_group: winningTeamsPerGroup,
      });
    }
    return tables;
  }

  const groupsObj = asObj(obj.groups ?? obj);
  for (const [key, val] of Object.entries(groupsObj)) {
    if (Array.isArray(val)) {
      tables.push({
        id: key,
        name: formatGroupLabel(key),
        rows: parseRows(val, winningTeamsPerGroup),
        winning_teams_per_group: winningTeamsPerGroup,
      });
    } else if (val && typeof val === 'object') {
      const gObj = asObj(val);
      const groupAdvance = asOptNum(gObj.winning_teams_per_group) ?? winningTeamsPerGroup;
      const inner = Array.isArray(gObj.standings_sorted)
        ? gObj.standings_sorted
        : pickArray(gObj, ['standings', 'rows', 'teams']);
      const rounds = gObj.rounds ? parseGroupRounds(gObj.rounds, key) : undefined;
      if (inner.length > 0 || (rounds && rounds.length > 0)) {
        tables.push({
          id: key,
          name: formatGroupLabel(asStr(gObj.name, key)),
          rows: parseRows(inner, groupAdvance),
          rounds,
          winning_teams_per_group: groupAdvance,
        });
      }
    }
  }
  return tables.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
}

function parsePlacementsPayload(payload: unknown): PlacementEntry[] {
  const items = pickArray(payload, ['placements', 'standings', 'results', 'rankings']);
  return items.map((item, idx) => {
    const raw = asObj(item);
    const members = Array.isArray(raw.members)
      ? raw.members.map((m) => (typeof m === 'string' ? m : asStr(asObj(m).name ?? asObj(m).username, ''))).filter(Boolean)
      : undefined;
    return {
      place: asOptNum(raw.place ?? raw.placement ?? raw.rank ?? raw.position) ?? idx + 1,
      label: asOptStr(raw.label ?? raw.tier),
      team_id: asOptStr(raw.team_id ?? raw.id),
      team_name: asStr(raw.team_name ?? raw.team ?? raw.name, 'Team'),
      members,
      record: asOptStr(raw.record),
      prize: asOptStr(raw.prize ?? raw.reward),
      raw,
    };
  });
}

function parseStatsPayload(payload: unknown): TournamentPlayerStat[] {
  if (!payload || typeof payload !== 'object') return [];
  let items = pickArray(payload, ['stats', 'players', 'leaderboard', 'entries']);
  if (items.length === 0 && !Array.isArray(payload)) {
    const obj = asObj(payload);
    items = Object.entries(obj)
      .filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v))
      .map(([k, v]) => ({
        player_id: k,
        account_id: k.startsWith('a-') ? k : undefined,
        ...asObj(v),
      }));
  }

  return items.map((item, idx) => {
    const raw = asObj(item);
    const kills = asNum(raw.kills, 0);
    const deaths = asNum(raw.deaths, 0);
    const kd = asOptNum(raw.kd ?? raw.kdr) ?? (deaths > 0 ? Math.round((kills / deaths) * 100) / 100 : kills);
    const playerId = asStr(raw.player_id ?? raw.account_id ?? raw.discord_id ?? raw.id, `p-${idx}`);
    const accountId = asOptStr(raw.account_id ?? raw.pb_id) ?? (playerId.startsWith('a-') ? playerId : undefined);
    return {
      player_id: playerId,
      account_id: accountId,
      name: asStr(raw.name ?? raw.display_name ?? raw.player_name ?? accountId ?? playerId, 'Player'),
      team: asOptStr(raw.team ?? raw.team_name),
      kills,
      deaths,
      kd,
      objectives: asNum(raw.objectives ?? raw.flags ?? raw.goals ?? raw.caps, 0),
      multi_kills: asNum(raw.multi_kills ?? raw.multikills ?? raw.max_multi_kill, 0),
      matches: asNum(raw.matches ?? raw.games ?? raw.matches_played, 0),
      score: asNum(raw.score ?? raw.points, 0),
      raw,
    };
  });
}

function parseWaitlistPayload(payload: unknown): WaitlistEntry[] {
  const items = pickArray(payload, ['waitlist', 'players', 'entries', 'items']);
  return items.map((item) => {
    if (typeof item === 'string') {
      const clean = item.trim();
      const isId = isDiscordSnowflake(clean);
      return {
        discord_id: isId ? clean : '',
        name: isId ? 'Waitlist Team' : clean || 'Waitlist Team',
        raw: {},
      };
    }
    const raw = asObj(item);
    const discordId = asStr(raw.discord_id ?? raw.captain_discord_id ?? raw.user_id ?? raw.id, '');
    const invitedCount = Array.isArray(raw.invited_member_ids) ? raw.invited_member_ids.length : 0;
    const rawName = asOptStr(raw.team_name ?? raw.name ?? raw.display_name ?? raw.username);
    const safeName = rawName && !isDiscordSnowflake(rawName) ? rawName : 'Waitlist Team';
    return {
      discord_id: discordId,
      account_id: asOptStr(raw.account_id),
      name: safeName,
      joined_at: formatTimestamp(raw.joined_at ?? raw.created_at ?? raw.timestamp ?? raw.added_at),
      note: asOptStr(raw.note ?? raw.message) ?? (invitedCount > 0 ? `${invitedCount} invited` : undefined),
      tier: asOptStr(raw.tier),
      raw,
    };
  });
}

export interface CardinalClientConfig {
  baseUrl: string;
  bearerToken?: string;
}

export class CardinalClient {
  private baseUrl: string;
  private bearerToken?: string;
  private inFlightGets = new Map<string, Promise<unknown>>();

  constructor(config: CardinalClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.bearerToken = config.bearerToken?.trim() || undefined;
  }

  get isConfigured(): boolean {
    return this.baseUrl.length > 0;
  }

  private async request<T>(
    path: string,
    options: {
      method?: 'GET' | 'POST' | 'DELETE';
      body?: unknown;
      query?: Record<string, string | number | undefined>;
    } = {}
  ): Promise<T> {
    if (!this.baseUrl) {
      throw new CardinalApiError('Cardinal API server URL is not configured.', 0);
    }

    const method = options.method ?? 'GET';
    const url = new URL(`${this.baseUrl}${path}`);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v !== undefined && v !== '') {
          url.searchParams.set(k, String(v));
        }
      }
    }

    const key = url.toString();
    if (method === 'GET') {
      const existing = this.inFlightGets.get(key);
      if (existing) return existing as Promise<T>;
    }

    const run = async (): Promise<T> => {
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (this.bearerToken) {
        headers.Authorization = `Bearer ${this.bearerToken}`;
      }
      if (options.body !== undefined) {
        headers['Content-Type'] = 'application/json';
      }

      let response: Response;
      try {
        response = await fetch(key, {
          method,
          headers,
          credentials: 'include',
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        });
      } catch (err) {
        throw new CardinalApiError(
          err instanceof Error
            ? `Unable to reach Cardinal API (${err.message}). Verify the server URL and CORS frontend_url.`
            : 'Unable to reach Cardinal API.',
          0
        );
      }

    const contentType = response.headers.get('content-type') || '';
    let parsed: unknown = null;
    if (contentType.includes('application/json')) {
      try {
        parsed = await response.json();
      } catch {
        parsed = null;
      }
    } else {
      const text = await response.text();
      parsed = text ? { message: text } : null;
    }

    if (!response.ok) {
      const obj = asObj(parsed);
      const message = asStr(
        obj.error ?? obj.detail ?? obj.message,
        `Request failed with HTTP ${response.status}`
      );
      throw new CardinalApiError(message, response.status, parsed);
    }

      return parsed as T;
    };

    if (method === 'GET') {
      const promise = run().finally(() => {
        this.inFlightGets.delete(key);
      });
      this.inFlightGets.set(key, promise);
      return promise;
    }

    return run();
  }

  // --- Health, Status & Auth ---

  async health(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/v1/health');
  }

  async getServerStatus(): Promise<ServerStatus> {
    const raw = asObj(await this.request<unknown>('/v1/server/status'));
    const playersRaw = Array.isArray(raw.players) ? raw.players : [];
    const players = playersRaw
      .map((entry) => {
        if (typeof entry === 'string') {
          return { name: entry.trim() || 'Player' };
        }
        const p = asObj(entry);
        const rawState = asStr(p.status ?? p.state ?? p.location, '').toLowerCase();
        const inMatch =
          typeof p.in_match === 'boolean'
            ? p.in_match
            : typeof p.playing === 'boolean'
              ? p.playing
              : rawState.includes('match') || rawState.includes('game');
        const tierStr = asOptStr(p.tier ?? p.rank_tier)?.trim().toUpperCase();
        const tag = asOptStr(p.tag)?.trim();
        const pingVal = asOptNum(p.ping ?? p.ping_ms ?? p.latency);
        return {
          account_id: asOptStr(p.account_id ?? p.pb_id ?? p.id),
          name: asStr(p.name ?? p.display_name ?? p.display_string ?? p.account_id, 'Player'),
          tag: tag || undefined,
          tier: tierStr && tierStr.length > 0 ? tierStr : undefined,
          in_match: inMatch,
          ping: pingVal,
        };
      })
      .filter((p) => Boolean(p.name));

    return {
      online: Boolean(raw.online ?? false),
      active_tournament: asStr(raw.active_tournament, ''),
      tiers_enabled: Boolean(raw.tiers_enabled ?? true),
      active_tier_season: asStr(raw.active_tier_season, ''),
      ranked_players: asNum(raw.ranked_players, 0),
      party_name: asStr(raw.party_name, ''),
      max_players: asNum(raw.max_players, 0),
      player_count: asNum(raw.player_count, 0),
      players,
      map: asStr(raw.map, ''),
      mode: asStr(raw.mode, ''),
      active_match: asStr(raw.active_match, ''),
      updated_at: asNum(raw.updated_at, 0),
    };
  }

  async whoami(): Promise<WhoAmI> {
    const raw = asObj(await this.request<unknown>('/v1/auth/whoami'));
    const user = asObj(raw.user ?? raw);
    const authority = asNum(user.authority ?? raw.authority ?? user.level, 0);
    const kind = asOptStr(user.kind ?? raw.kind);
    const discordId = asOptStr(user.discord_id ?? raw.discord_id ?? user.sub ?? user.id);
    const discordName = asOptStr(user.discord_name ?? raw.discord_name);

    const loggedIn =
      typeof raw.logged_in === 'boolean'
        ? raw.logged_in
        : typeof raw.authenticated === 'boolean'
          ? raw.authenticated
          : false;

    const isMaster = Boolean(loggedIn && (raw.is_master ?? raw.master ?? user.is_master ?? kind === 'master'));
    const isAdmin = Boolean(
      loggedIn && (raw.is_admin ?? user.is_admin ?? isMaster ?? authority >= 2)
    );
    const role = asOptStr(user.role ?? raw.role) ?? (
      isMaster ? 'MASTER' :
      authority >= 10 ? 'HOST' :
      authority >= 3 ? 'LEADER' :
      isAdmin ? 'ADMIN' :
      authority >= 1 ? 'WHITELIST' : 'USER'
    );
    const accountId = asOptStr(user.account_id ?? raw.account_id ?? user.linked_account);

    const rawAvatar = asOptStr(
      raw.discord_avatar ?? user.discord_avatar ?? raw.avatar_url ?? user.avatar_url ?? raw.avatar ?? user.avatar
    );
    let discordAvatar: string | null = null;
    if (rawAvatar) {
      if (rawAvatar.startsWith('http://') || rawAvatar.startsWith('https://')) {
        discordAvatar = rawAvatar;
      } else if (discordId) {
        const ext = rawAvatar.startsWith('a_') ? 'gif' : 'webp';
        discordAvatar = `https://cdn.discordapp.com/avatars/${encodeURIComponent(discordId)}/${encodeURIComponent(rawAvatar)}.${ext}?size=128`;
      }
    }

    return {
      logged_in: loggedIn,
      authenticated: loggedIn,
      kind,
      linked: typeof raw.linked === 'boolean' ? raw.linked : Boolean(accountId),
      discord_id: discordId ?? null,
      discord_name: discordName ?? null,
      discord_avatar: discordAvatar,
      username: asOptStr(user.username ?? raw.username ?? discordName ?? user.name),
      display_name: asOptStr(user.display_name ?? user.global_name ?? discordName ?? user.username ?? raw.username),
      avatar: discordAvatar,
      account_id: accountId ?? null,
      expires_at: asOptNum(raw.expires_at),
      authority,
      role,
      is_admin: isAdmin,
      is_master: isMaster,
      raw,
    };
  }

  async getDiscordAuthUrl(): Promise<string> {
    const res = asObj(await this.request<unknown>('/v1/auth/discord/url'));
    const url = asStr(res.url ?? res.auth_url ?? res.redirect_url);
    if (!url) {
      throw new CardinalApiError('Discord OAuth URL was not returned by the server.', 500, res);
    }
    return url;
  }

  async login(payload: Record<string, string>): Promise<{ token?: string; raw: Record<string, unknown> }> {
    const raw = asObj(await this.request<unknown>('/v1/auth/login', { method: 'POST', body: payload }));
    return {
      token: asOptStr(raw.token ?? raw.access_token ?? raw.jwt),
      raw,
    };
  }

  async logout(): Promise<void> {
    await this.request<unknown>('/v1/auth/logout', { method: 'POST' });
  }

  async refresh(): Promise<{ token?: string; raw: Record<string, unknown> }> {
    const raw = asObj(await this.request<unknown>('/v1/auth/refresh', { method: 'POST' }));
    return {
      token: asOptStr(raw.token ?? raw.access_token ?? raw.jwt),
      raw,
    };
  }

  async requestLinkCode(): Promise<LinkRequestResponse> {
    const raw = asObj(await this.request<unknown>('/v1/auth/link-request', { method: 'POST' }));
    const code = asStr(raw.code ?? raw.link_code ?? raw.token);
    return {
      code,
      command: asStr(raw.command, code ? `/link ${code}` : '/link <code>'),
      expires_in: asOptNum(raw.expires_in ?? raw.ttl),
      expires_at: asOptStr(raw.expires_at),
      raw,
    };
  }

  // --- Seasons & Tournaments ---

  async getSeasonsData(): Promise<SeasonsPayload> {
    const payload = await this.request<unknown>('/v1/seasons');

    const sortSeasons = (list: SeasonSummary[], activeId: string): SeasonSummary[] =>
      [...list].sort((a, b) => {
        if (activeId && a.id === activeId) return -1;
        if (activeId && b.id === activeId) return 1;
        const na = Number(a.id);
        const nb = Number(b.id);
        if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) {
          return nb - na;
        }
        return b.id.localeCompare(a.id, undefined, { numeric: true });
      });

    if (Array.isArray(payload)) {
      const list = sortSeasons(payload.map((item) => normalizeSeason(item)).filter((s) => s.id && s.id !== 'seasons'), '');
      return { active_season: '', seasons: list };
    }

    const obj = asObj(payload);
    const rawActive = asOptStr(obj.active_season) ?? '';

    let rawList: SeasonSummary[] = [];
    if (Array.isArray(obj.seasons)) {
      rawList = obj.seasons.map((item) => normalizeSeason(item)).filter((s) => s.id && s.id !== 'seasons');
    } else if (obj.seasons && typeof obj.seasons === 'object') {
      rawList = Object.entries(asObj(obj.seasons))
        .filter(([id, v]) => id !== 'seasons' && id !== 'active_season' && v && typeof v === 'object' && !Array.isArray(v))
        .map(([id, val]) => normalizeSeason(val, id));
    } else {
      const arr = pickArray(payload, ['items', 'results']);
      if (arr.length > 0) {
        rawList = arr.map((item) => normalizeSeason(item)).filter((s) => s.id && s.id !== 'seasons');
      }
    }

    const validActive =
      rawActive && rawActive !== '0' && rawList.some((s) => s.id === rawActive) ? rawActive : '';

    const seasons = sortSeasons(
      rawList.map((s) => ({
        ...s,
        is_active: validActive ? s.id === validActive : false,
      })),
      validActive
    );

    return {
      active_season: validActive,
      seasons,
    };
  }

  async getSeasons(): Promise<SeasonSummary[]> {
    const data = await this.getSeasonsData();
    return data.seasons;
  }

  async getSeason(seasonId: string): Promise<SeasonSummary> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}`);
    const obj = asObj(payload);
    return normalizeSeason(obj.season ?? obj, seasonId);
  }

  async getHallOfFame(): Promise<HallOfFameEntry[]> {
    const payload = await this.request<unknown>('/v1/hall-of-fame');
    const items = pickArray(payload, ['hall_of_fame', 'champions', 'seasons', 'entries', 'items']);
    return items.map((item, idx) => {
      const raw = asObj(item);
      const champObj = asObj(raw.champion ?? raw.winner);
      const placementsRaw = Array.isArray(raw.placements) ? raw.placements.map((p) => asObj(p)) : [];
      const place1 = placementsRaw.find((p) => asNum(p.rank ?? p.place, 0) === 1);
      const place2 = placementsRaw.find((p) => asNum(p.rank ?? p.place, 0) === 2);
      const place3 = placementsRaw.find((p) => asNum(p.rank ?? p.place, 0) === 3);

      const membersRaw = Array.isArray(raw.members)
        ? raw.members
        : Array.isArray(raw.roster)
          ? raw.roster
          : Array.isArray(champObj.members)
            ? champObj.members
            : Array.isArray(champObj.roster)
              ? champObj.roster
              : [];

      const champName =
        typeof raw.champion === 'string'
          ? raw.champion.trim()
          : typeof raw.winner === 'string'
            ? raw.winner.trim()
            : asStr(raw.champion_team ?? raw.team_name ?? champObj.name ?? place1?.team ?? place1?.team_name, '').trim();

      return {
        season_id: asStr(raw.season_id ?? raw.id, String(idx + 1)),
        season_name: asStr(raw.season_name ?? raw.season ?? raw.name, `Season ${asStr(raw.season_id ?? idx + 1)}`),
        champion_team: champName || 'No Champion Recorded',
        champion_members: membersRaw
          .map((m) =>
            typeof m === 'string'
              ? isDiscordSnowflake(m)
                ? ''
                : m
              : asStr(asObj(m).name ?? asObj(m).username, '')
          )
          .filter((name) => Boolean(name) && !isDiscordSnowflake(name)),
        runner_up: asOptStr(raw.runner_up ?? raw.second ?? asObj(raw.runner_up).name ?? place2?.team ?? place2?.team_name),
        third_place: asOptStr(raw.third_place ?? raw.third ?? asObj(raw.third_place).name ?? place3?.team ?? place3?.team_name),
        mvp: asOptStr(raw.mvp ?? asObj(raw.mvp).name),
        date: formatTimestamp(raw.date ?? raw.ended_at ?? raw.completed_at ?? raw.created_at),
        raw,
      };
    });
  }

  async getSeasonOverview(seasonId: string): Promise<SeasonOverviewPayload> {
    const payload = asObj(await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/overview`));
    const seasonRaw = asObj(payload.season ?? payload);
    const season = normalizeSeason(seasonRaw, seasonId);
    const teams = parseTeamsPayload(payload.teams ?? []);
    const rounds = parseRoundsPayload(payload.rounds);
    const matches = rounds.flatMap((r) => r.matches ?? []);
    const group_stage = payload.group_stage ? parseGroupStagePayload(payload.group_stage) : [];
    const placementsSource =
      Array.isArray(payload.placements) && payload.placements.length > 0
        ? payload.placements
        : seasonRaw.placements ?? [];
    const placements = parsePlacementsPayload(placementsSource);
    const stats = parseStatsPayload(payload.stats);
    const waitlist = parseWaitlistPayload(payload.waitlist ?? []);

    return {
      season,
      teams,
      rounds,
      matches,
      group_stage,
      placements,
      stats,
      waitlist,
    };
  }

  async getSeasonTeams(seasonId: string): Promise<TeamSummary[]> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/teams`);
    return parseTeamsPayload(payload);
  }

  async getTeamDetail(seasonId: string, teamId: string): Promise<TeamSummary> {
    const payload = await this.request<unknown>(
      `/v1/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}`
    );
    const obj = asObj(payload);
    return normalizeTeam(obj.team ?? obj, teamId);
  }

  async getTeamRecord(seasonId: string, teamId: string): Promise<TeamRecord> {
    const payload = await this.request<unknown>(
      `/v1/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}/record`
    );
    const obj = asObj(payload);
    const matchesRaw = pickArray(obj, ['matches', 'history', 'games']);
    return {
      team_id: teamId,
      wins: asNum(obj.wins ?? asObj(obj.record).wins, 0),
      losses: asNum(obj.losses ?? asObj(obj.record).losses, 0),
      draws: asOptNum(obj.draws ?? asObj(obj.record).draws),
      points: asOptNum(obj.points ?? asObj(obj.record).points),
      matches: matchesRaw.map((m, i) => normalizeMatch(m, `match-${i + 1}`)),
      raw: obj,
    };
  }

  async getSeasonRounds(seasonId: string): Promise<RoundEntry[]> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/rounds`);
    return parseRoundsPayload(payload);
  }

  async getSeasonMatches(seasonId: string): Promise<MatchEntry[]> {
    try {
      const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/matches`);
      const arr = pickArray(payload, ['matches', 'games', 'items']);
      if (arr.length > 0) return arr.map((m, i) => normalizeMatch(m, `m-${i + 1}`));
      const obj = asObj(payload);
      const direct = Object.entries(obj)
        .filter(([, v]) => v && typeof v === 'object' && !Array.isArray(v))
        .map(([key, val]) => normalizeMatch(val, key));
      if (direct.length > 0) return direct;
    } catch (err) {
      if (!isNotFoundError(err)) {
        const rounds = await this.getSeasonRounds(seasonId).catch(() => []);
        const fallbackMatches = rounds.flatMap((r) => r.matches ?? []);
        if (fallbackMatches.length > 0) return fallbackMatches;
        throw err;
      }
    }

    try {
      const rounds = await this.getSeasonRounds(seasonId);
      return rounds.flatMap((r) => r.matches ?? []);
    } catch (err) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  }

  async getGroupStage(seasonId: string): Promise<GroupTable[]> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/group-stage`);
    return parseGroupStagePayload(payload);
  }

  async getPlacements(seasonId: string): Promise<PlacementEntry[]> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/placements`);
    return parsePlacementsPayload(payload);
  }

  async getSeasonStats(seasonId: string): Promise<TournamentPlayerStat[]> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/stats`);
    return parseStatsPayload(payload);
  }

  async getSeasonWaitlist(seasonId: string): Promise<WaitlistEntry[]> {
    const payload = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/waitlist`);
    return parseWaitlistPayload(payload);
  }

  // --- Tiers (Casual / Public) & Unified Players ---

  async getTierSeasons(): Promise<TierSeasonsPayload> {
    const payload = asObj(await this.request<unknown>('/v1/tiers/seasons'));
    const activeSeason = asStr(payload.active_season, '');
    const items = pickArray(payload, ['seasons', 'items']);
    const seasons: TierSeasonSummary[] = items
      .map((item) => {
        const raw = asObj(item);
        const id = asStr(raw.season_id ?? raw.id, '');
        return {
          season_id: id,
          started_at: formatTimestamp(raw.started_at),
          ends_at: formatTimestamp(raw.ends_at),
          player_count: asOptNum(raw.player_count ?? raw.total_players),
          is_active: typeof raw.is_active === 'boolean' ? raw.is_active : id === activeSeason,
        };
      })
      .filter((s) => s.season_id !== '');

    return {
      active_season: activeSeason,
      seasons,
    };
  }

  async getTiers(
    options:
      | number
      | {
          limit?: number;
          tier?: TierGrade | 'ALL';
          search?: string;
          seasonId?: string;
          activeSeasonId?: string;
        } = 100
  ): Promise<TierSeasonData> {
    const opts = typeof options === 'number' ? { limit: options } : options;
    const limit = opts.limit ?? 100;
    const tier = opts.tier && opts.tier !== 'ALL' ? opts.tier : undefined;
    const search = opts.search?.trim() || undefined;
    const isPastSeason = Boolean(
      opts.seasonId && opts.activeSeasonId && opts.seasonId !== opts.activeSeasonId
    );

    const payload = isPastSeason
      ? await this.request<unknown>(`/v1/tiers/seasons/${encodeURIComponent(opts.seasonId!)}`)
      : await this.request<unknown>('/v1/tiers', {
          query: {
            limit,
            tier,
            search,
          },
        });

    const obj = asObj(payload);
    const items = pickArray(payload, ['players', 'leaderboard', 'tiers', 'entries', 'items']);
    let players = items.map((item, idx) => normalizeTierPlayer(item, idx));

    if (isPastSeason) {
      if (tier) {
        players = players.filter((p) => p.tier === tier);
      }
      if (search) {
        const q = search.toLowerCase();
        players = players.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.account_id.toLowerCase().includes(q) ||
            (p.archetype ?? '').toLowerCase().includes(q)
        );
      }
      if (limit > 0) {
        players = players.slice(0, limit);
      }
    }

    return {
      season_id: asOptStr(obj.season_id ?? obj.id ?? asObj(obj.season).id),
      season_name: asOptStr(obj.season_name ?? obj.name ?? asObj(obj.season).name),
      starts_at: formatTimestamp(obj.starts_at ?? obj.started_at ?? asObj(obj.season).starts_at),
      ends_at: formatTimestamp(obj.ends_at ?? obj.rollover_at ?? asObj(obj.season).ends_at),
      enabled: typeof obj.enabled === 'boolean' ? obj.enabled : undefined,
      total_players: asOptNum(obj.total ?? obj.total_players ?? obj.count) ?? items.length,
      players,
      raw: obj,
    };
  }

  async getTierPlayer(accountId: string): Promise<TierPlayer> {
    const payload = await this.request<unknown>(`/v1/tiers/${encodeURIComponent(accountId.trim())}`);
    const obj = asObj(payload);
    const target = asObj(obj.player ?? obj.data ?? obj);
    const normalized = normalizeTierPlayer(target);
    if (!normalized.account_id) {
      normalized.account_id = accountId.trim();
    }
    return normalized;
  }

  async getPlayerProfile(accountId: string): Promise<PlayerProfile> {
    const cleanId = accountId.trim();
    const raw = asObj(await this.request<unknown>(`/v1/players/${encodeURIComponent(cleanId)}`));
    const tierObj = raw.tier && typeof raw.tier === 'object' ? normalizeTierPlayer(raw.tier) : null;
    const tournamentsRaw = Array.isArray(raw.tournaments) ? raw.tournaments : [];
    const tournaments: PlayerTournamentHistory[] = tournamentsRaw.map((entry) => {
      const t = asObj(entry);
      const s = t.stats && typeof t.stats === 'object' ? asObj(t.stats) : null;
      return {
        season_id: asStr(t.season_id ?? t.id, ''),
        stage: asOptStr(t.stage),
        type: asOptStr(t.type),
        mode: asOptStr(t.mode),
        team: asOptStr(t.team) ?? null,
        placement: asOptNum(t.placement ?? t.place ?? t.rank) ?? null,
        stats: s
          ? {
              name: asOptStr(s.name),
              score: asOptNum(s.score),
              kills: asOptNum(s.kills),
              deaths: asOptNum(s.deaths),
              games: asOptNum(s.games),
              rank: asOptNum(s.rank),
            }
          : null,
      };
    });

    const lastAppearance = formatTimestamp(
      raw.last_appearance ??
        raw.last_seen ??
        raw.last_seen_at ??
        raw.last_played ??
        raw.last_played_at ??
        raw.last_match_at ??
        raw.updated_at ??
        tierObj?.last_played
    );

    return {
      account_id: asStr(raw.account_id, cleanId),
      name: asStr(raw.name ?? tierObj?.name, cleanId),
      tag: asOptStr(raw.tag ?? tierObj?.tag),
      tier_season: asOptStr(raw.tier_season) ?? null,
      last_appearance: lastAppearance,
      tier: tierObj,
      tournaments,
      raw,
    };
  }

  // --- Authenticated Team & Waitlist Management ---

  async getMyTeam(seasonId?: string): Promise<MyTeamPayload> {
    const payload = await this.request<unknown>('/v1/me/team', {
      query: seasonId ? { season_id: seasonId } : undefined,
    });
    const obj = asObj(payload);
    const rawSeasonId = asOptStr(obj.season_id ?? (obj.team ? asObj(obj.team).season_id : undefined));
    const active =
      typeof obj.active === 'boolean'
        ? obj.active
        : Boolean(rawSeasonId && rawSeasonId !== '0');
    const teamRaw = obj.team ?? (obj.id || obj.team_id || obj.name ? obj : null);
    const team = teamRaw && typeof teamRaw === 'object' ? normalizeTeam(teamRaw) : null;
    const invitesRaw = pickArray(obj, ['invites', 'pending_invites']);
    const hasTeam =
      typeof obj.has_team === 'boolean' ? obj.has_team : Boolean(team);

    return {
      active,
      has_team: hasTeam,
      team,
      invites: invitesRaw.map((inv) => normalizeTeam(inv)),
      season_id: active && rawSeasonId && rawSeasonId !== '0' ? rawSeasonId : undefined,
      raw: obj,
    };
  }

  async getMyWaitlist(seasonId?: string): Promise<MyWaitlistPayload> {
    const payload = await this.request<unknown>('/v1/me/waitlist', {
      query: seasonId ? { season_id: seasonId } : undefined,
    });
    const obj = asObj(payload);
    const rawSeasonId = asOptStr(obj.season_id ?? asObj(obj.entry).season_id);
    const active =
      typeof obj.active === 'boolean'
        ? obj.active
        : Boolean(rawSeasonId && rawSeasonId !== '0');
    const entriesRaw = pickArray(payload, ['waitlist', 'entries', 'seasons']);
    const inWaitlist =
      typeof obj.in_waitlist === 'boolean'
        ? obj.in_waitlist
        : typeof obj.on_waitlist === 'boolean'
          ? obj.on_waitlist
          : Boolean(obj.entry ?? entriesRaw.length > 0);
    return {
      active,
      in_waitlist: inWaitlist,
      on_waitlist: inWaitlist,
      season_id: active && rawSeasonId && rawSeasonId !== '0' ? rawSeasonId : undefined,
      entry: obj.entry && typeof obj.entry === 'object'
        ? {
            discord_id: asStr(asObj(obj.entry).discord_id, ''),
            name: asStr(asObj(obj.entry).name, 'You'),
            joined_at: asOptStr(asObj(obj.entry).joined_at),
            note: asOptStr(asObj(obj.entry).note),
            raw: asObj(obj.entry),
          }
        : null,
      entries: entriesRaw.map((e) => {
        const r = asObj(e);
        return {
          season_id: asStr(r.season_id ?? r.id ?? e, ''),
          joined_at: asOptStr(r.joined_at),
          note: asOptStr(r.note),
        };
      }),
      raw: obj,
    };
  }

  async createTeam(seasonId: string, body: { name: string; tag?: string }): Promise<TeamSummary> {
    const res = await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/teams`, {
      method: 'POST',
      body,
    });
    const obj = asObj(res);
    return normalizeTeam(obj.team ?? obj);
  }

  async teamAction(
    seasonId: string,
    teamId: string,
    action: 'accept' | 'decline' | 'leave' | 'dissolve' | 'invite' | 'kick',
    body?: Record<string, unknown>
  ): Promise<Record<string, unknown>> {
    return asObj(
      await this.request<unknown>(
        `/v1/seasons/${encodeURIComponent(seasonId)}/teams/${encodeURIComponent(teamId)}/${action}`,
        { method: 'POST', body }
      )
    );
  }

  async leaveWaitlist(seasonId: string): Promise<void> {
    await this.request<unknown>(`/v1/seasons/${encodeURIComponent(seasonId)}/waitlist`, {
      method: 'DELETE',
    });
  }

  // --- Admin Routes ---

  async getAdminLinks(): Promise<AdminLinksPayload> {
    const payload = await this.request<unknown>('/v1/admin/links');
    const obj = asObj(payload);
    const pendingCodes = asNum(obj.pending_codes, 0);

    let items: unknown[] = [];
    if (Array.isArray(obj.links)) {
      items = obj.links;
    } else if (obj.links && typeof obj.links === 'object') {
      items = Object.entries(asObj(obj.links)).map(([k, v]) => {
        if (typeof v === 'string') {
          return { discord_id: k, account_id: v };
        }
        return { discord_id: k, ...asObj(v) };
      });
    } else {
      items = pickArray(payload, ['accounts', 'entries', 'items']);
      if (items.length === 0 && payload && typeof payload === 'object' && !Array.isArray(payload) && !('links' in obj)) {
        items = Object.entries(obj)
          .filter(([k]) => k !== 'pending_codes' && k !== 'links')
          .map(([k, v]) => {
            if (typeof v === 'string') {
              return { discord_id: k, account_id: v };
            }
            return { discord_id: k, ...asObj(v) };
          });
      }
    }

    const links = items.map((item) => {
      const raw = asObj(item);
      return {
        discord_id: asStr(raw.discord_id ?? raw.user_id ?? raw.id, ''),
        discord_name: asOptStr(raw.discord_name ?? raw.username ?? raw.display_name),
        account_id: asStr(raw.account_id ?? raw.pb_id ?? raw.ba_id, ''),
        in_game_name: asOptStr(raw.in_game_name ?? raw.display_string ?? raw.player_name),
        uuid: asOptStr(raw.uuid ?? raw.device_uuid),
        uuid_changes: asOptNum(raw.uuid_changes ?? raw.changes),
        uuid_flagged: Boolean(raw.uuid_flagged ?? raw.flagged),
        linked_at: asOptStr(raw.linked_at ?? raw.created_at),
        authority: asOptNum(raw.authority),
        raw,
      };
    });

    return {
      links,
      pending_codes: pendingCodes,
    };
  }

  async recordMatchWin(seasonId: string, matchKey: string, winnerIdx: 0 | 1): Promise<Record<string, unknown>> {
    return asObj(
      await this.request<unknown>(
        `/v1/seasons/${encodeURIComponent(seasonId)}/matches/${encodeURIComponent(matchKey)}/win/${winnerIdx}`,
        { method: 'POST' }
      )
    );
  }

  async updatePlayerUuid(
    seasonId: string,
    discordId: string,
    body: { uuid?: string; reset?: boolean; approve?: boolean }
  ): Promise<Record<string, unknown>> {
    return asObj(
      await this.request<unknown>(
        `/v1/seasons/${encodeURIComponent(seasonId)}/players/${encodeURIComponent(discordId)}/uuid`,
        { method: 'POST', body }
      )
    );
  }

  async restartApi(): Promise<Record<string, unknown>> {
    return asObj(
      await this.request<unknown>('/v1/admin/restart', { method: 'POST' })
    );
  }
}
