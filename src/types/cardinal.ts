export type AuthorityName = 'USER' | 'WHITELIST' | 'ADMIN' | 'LEADER' | 'HOST';

export const AUTHORITY_LEVEL: Record<AuthorityName, number> = {
  USER: 0,
  WHITELIST: 1,
  ADMIN: 2,
  LEADER: 3,
  HOST: 10,
};

export type TierGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'U';

export type PlayerArchetype =
  | 'All-Rounder'
  | 'Brawler'
  | 'Demolitionist'
  | 'Clutch'
  | 'Playmaker'
  | string;

export interface HealthResponse {
  status?: string;
  ok?: boolean;
  version?: string;
  uptime?: number;
  [key: string]: unknown;
}

export interface ServerPlayer {
  account_id?: string;
  name: string;
  tag?: string;
  tier?: TierGrade | string;
  in_match?: boolean;
  ping?: number;
}

export interface ServerStatus {
  online: boolean;
  active_tournament: string;
  tiers_enabled: boolean;
  active_tier_season: string;
  ranked_players: number;
  party_name: string;
  max_players: number;
  player_count: number;
  players: ServerPlayer[];
  map: string;
  mode: string;
  active_match: string;
  updated_at: number;
}

export interface WhoAmI {
  logged_in: boolean;
  authenticated: boolean;
  kind?: string;
  linked?: boolean;
  discord_id?: string | null;
  discord_name?: string | null;
  discord_avatar?: string | null;
  username?: string;
  display_name?: string;
  avatar?: string | null;
  account_id?: string | null;
  expires_at?: number;
  authority?: number;
  role?: string;
  is_admin: boolean;
  is_master?: boolean;
  raw?: Record<string, unknown>;
}

export interface LinkRequestResponse {
  code: string;
  command: string;
  expires_in?: number;
  expires_at?: string;
  raw?: Record<string, unknown>;
}

export interface SeasonSummary {
  id: string;
  name: string;
  status: string;
  raw_status?: string;
  is_active?: boolean;
  format?: string;
  series?: string;
  mode?: string;
  type?: string;
  registration_open?: boolean;
  team_size?: number;
  max_teams?: number;
  team_count?: number;
  started_at?: string;
  ended_at?: string;
  champion?: string;
  description?: string;
  raw: Record<string, unknown>;
}

export interface SeasonsPayload {
  active_season: string;
  seasons: SeasonSummary[];
}

export interface TeamMember {
  discord_id?: string;
  account_id?: string;
  name: string;
  role: 'captain' | 'main' | 'bench' | 'invited' | string;
  status?: string;
  uuid_flagged?: boolean;
}

export interface TeamSummary {
  id: string;
  name: string;
  tag?: string;
  season_id?: string;
  captain_id?: string;
  captain_name?: string;
  status?: string;
  seed?: number;
  mains: TeamMember[];
  bench: TeamMember[];
  pending: TeamMember[];
  wins?: number;
  losses?: number;
  points?: number;
  raw: Record<string, unknown>;
}

export interface TeamRecord {
  team_id: string;
  wins: number;
  losses: number;
  draws?: number;
  points?: number;
  matches: MatchEntry[];
  raw: Record<string, unknown>;
}

export interface RoundEntry {
  id: string;
  name: string;
  number?: number;
  stage?: string;
  status?: string;
  match_count?: number;
  matches?: MatchEntry[];
  raw: Record<string, unknown>;
}

export interface MatchBoxScoreRow {
  account_id?: string;
  name: string;
  team?: string;
  kills: number;
  deaths: number;
  kos: number;
  objectives: number;
  clutches: number;
  score: number;
}

export interface MatchEntry {
  key: string;
  match_id?: string;
  label?: string;
  round?: string;
  round_id?: string;
  stage?: string;
  bracket?: string;
  group?: string;
  group_id?: string;
  match_number?: number;
  team_a: string;
  team_b: string;
  team_a_id?: string;
  team_b_id?: string;
  team_a_source?: string | null;
  team_b_source?: string | null;
  score_a?: number | null;
  score_b?: number | null;
  series_a?: number | null;
  series_b?: number | null;
  winner?: string | null;
  winner_idx?: number | null;
  is_bye?: boolean;
  mvp?: string | null;
  box_score?: MatchBoxScoreRow[];
  status: string;
  raw_status?: string;
  scheduled_at?: string;
  raw: Record<string, unknown>;
}

export interface GroupStandingRow {
  rank: number;
  team_id?: string;
  team_name: string;
  played: number;
  wins: number;
  losses: number;
  draws?: number;
  score_for?: number;
  score_against?: number;
  diff?: number;
  points: number;
  qualified?: boolean;
}

export interface GroupRoundMatches {
  name: string;
  number: number;
  matches: MatchEntry[];
}

export interface GroupTable {
  id?: string;
  name: string;
  rows: GroupStandingRow[];
  rounds?: GroupRoundMatches[];
  winning_teams_per_group?: number;
}

export interface PlacementEntry {
  place: number;
  label?: string;
  team_id?: string;
  team_name: string;
  members?: string[];
  record?: string;
  prize?: string;
  raw: Record<string, unknown>;
}

export interface TournamentPlayerStat {
  player_id: string;
  account_id?: string;
  name: string;
  team?: string;
  kills: number;
  deaths: number;
  kd: number;
  objectives: number;
  multi_kills: number;
  matches: number;
  score: number;
  raw: Record<string, unknown>;
}

export interface WaitlistEntry {
  discord_id: string;
  account_id?: string;
  name: string;
  joined_at?: string;
  note?: string;
  tier?: string;
  raw: Record<string, unknown>;
}

export interface SeasonOverviewPayload {
  season: SeasonSummary;
  teams: TeamSummary[];
  rounds: RoundEntry[];
  matches: MatchEntry[];
  group_stage: GroupTable[];
  placements: PlacementEntry[];
  stats: TournamentPlayerStat[];
  waitlist: WaitlistEntry[];
}

export interface TierPlayer {
  rank?: number;
  account_id: string;
  name: string;
  tag?: string;
  tier: TierGrade;
  best_tier?: TierGrade;
  rating: number;
  peak_rating?: number;
  next_tier?: TierGrade | string | null;
  next_tier_threshold?: number | null;
  next_tier_points?: number | null;
  games: number;
  wins?: number;
  losses?: number;
  draws?: number;
  win_rate?: number;
  kd?: number;
  archetype?: PlayerArchetype;
  streak?: number;
  kills?: number;
  deaths?: number;
  punch_kos?: number;
  throw_kos?: number;
  multi_kills?: number;
  objectives?: number;
  clutches?: number;
  calibration_games?: number;
  calibrated?: boolean;
  decay_days?: number;
  in_hysteresis?: boolean;
  last_played?: string;
  raw: Record<string, unknown>;
}

export interface TierSeasonData {
  season_id?: string;
  season_name?: string;
  starts_at?: string;
  ends_at?: string;
  enabled?: boolean;
  total_players?: number;
  players: TierPlayer[];
  raw: Record<string, unknown>;
}

export interface TierSeasonSummary {
  season_id: string;
  started_at?: string;
  ends_at?: string;
  player_count?: number;
  is_active: boolean;
}

export interface TierSeasonsPayload {
  active_season: string;
  seasons: TierSeasonSummary[];
}

export interface PlayerTournamentHistory {
  season_id: string;
  stage?: string;
  type?: string;
  mode?: string;
  team?: string | null;
  placement?: number | null;
  stats?: {
    name?: string;
    score?: number;
    kills?: number;
    deaths?: number;
    games?: number;
    rank?: number;
  } | null;
}

export interface PlayerProfile {
  account_id: string;
  name: string;
  tag?: string;
  tier_season?: string | null;
  last_appearance?: string;
  tier: TierPlayer | null;
  tournaments: PlayerTournamentHistory[];
  raw: Record<string, unknown>;
}

export interface HallOfFameEntry {
  season_id: string;
  season_name: string;
  champion_team: string;
  champion_members: string[];
  runner_up?: string;
  third_place?: string;
  mvp?: string;
  date?: string;
  raw: Record<string, unknown>;
}

export interface AdminLinkRecord {
  discord_id: string;
  discord_name?: string;
  account_id: string;
  in_game_name?: string;
  uuid?: string;
  uuid_changes?: number;
  uuid_flagged?: boolean;
  linked_at?: string;
  authority?: number;
  raw: Record<string, unknown>;
}

export interface AdminLinksPayload {
  links: AdminLinkRecord[];
  pending_codes: number;
}

export interface MyTeamPayload {
  active: boolean;
  has_team: boolean;
  team: TeamSummary | null;
  invites: TeamSummary[];
  season_id?: string;
  raw: Record<string, unknown>;
}

export interface MyWaitlistPayload {
  active: boolean;
  in_waitlist: boolean;
  on_waitlist: boolean;
  season_id?: string;
  entry?: WaitlistEntry | null;
  entries?: Array<{ season_id: string; joined_at?: string; note?: string }>;
  raw: Record<string, unknown>;
}
