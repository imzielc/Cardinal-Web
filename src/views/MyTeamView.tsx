import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Link2, RefreshCw, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { pickDefaultSeasonId } from '../api/cardinal';
import { DiscordAvatar } from '../components/CardinalEmblem';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
import type {
  LinkRequestResponse,
  MyTeamPayload,
  MyWaitlistPayload,
  SeasonSummary,
} from '../types/cardinal';

export function MyTeamView() {
  const { client, user, openAuthModal } = useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>([]);
  const [activeSeasonIdFromApi, setActiveSeasonIdFromApi] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const [myTeam, setMyTeam] = useState<MyTeamPayload | null>(null);
  const [myWaitlist, setMyWaitlist] = useState<MyWaitlistPayload | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Create team form
  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');

  // Invite player form
  const [inviteTarget, setInviteTarget] = useState('');
  const [inviteRole, setInviteRole] = useState<'main' | 'bench'>('main');

  // Inline dissolve / leave confirmation
  const [confirmAction, setConfirmAction] = useState<'leave' | 'dissolve' | null>(null);

  // Link request
  const [linkCode, setLinkCode] = useState<LinkRequestResponse | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const isLoggedIn = Boolean(user?.logged_in);

  const loadData = useCallback(async (targetSeason?: string) => {
    if (!client.isConfigured || !isLoggedIn) return;
    setLoading(true);
    setError(null);
    try {
      const seasonsPayload = await client.getSeasonsData().catch(() => ({
        active_season: '',
        seasons: [],
      }));
      setSeasons(seasonsPayload.seasons);
      setActiveSeasonIdFromApi(seasonsPayload.active_season);

      const activeApiSeason =
        seasonsPayload.active_season && seasonsPayload.active_season !== '0'
          ? seasonsPayload.active_season
          : '';
      const cleanTarget =
        targetSeason && targetSeason !== 'seasons' && targetSeason !== 'active' && targetSeason !== '0'
          ? targetSeason
          : '';
      const querySeason = cleanTarget || activeApiSeason || undefined;
      const effectiveSeason = querySeason || pickDefaultSeasonId(seasonsPayload);
      if (effectiveSeason) {
        setSeasonId(effectiveSeason);
      }

      const [teamRes, waitlistRes] = await Promise.allSettled([
        client.getMyTeam(querySeason),
        client.getMyWaitlist(querySeason),
      ]);
      setMyTeam(
        teamRes.status === 'fulfilled'
          ? teamRes.value
          : { active: false, has_team: false, team: null, invites: [], raw: {} }
      );
      setMyWaitlist(
        waitlistRes.status === 'fulfilled'
          ? waitlistRes.value
          : { active: false, in_waitlist: false, on_waitlist: false, raw: {} }
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load team details.');
    } finally {
      setLoading(false);
    }
  }, [client, isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn) {
      void loadData();
    } else {
      setMyTeam(null);
      setMyWaitlist(null);
    }
  }, [isLoggedIn, loadData]);

  const activeSeasonId = myTeam?.team?.season_id || myTeam?.season_id || seasonId;

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seasonId || !teamName.trim()) return;
    setActionBusy(true);
    setNotice(null);
    try {
      await client.createTeam(seasonId, {
        name: teamName.trim(),
        ...(teamTag.trim() ? { tag: teamTag.trim() } : {}),
      });
      setTeamName('');
      setTeamTag('');
      setNotice({ kind: 'ok', text: 'Team created and registered.' });
      await loadData(seasonId);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to create team.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleInviteAction = async (teamId: string, action: 'accept' | 'decline', invSeasonId?: string) => {
    const sid = invSeasonId || activeSeasonId;
    if (!sid) return;
    setActionBusy(true);
    setNotice(null);
    try {
      await client.teamAction(sid, teamId, action);
      setNotice({
        kind: 'ok',
        text: action === 'accept' ? 'Invitation accepted.' : 'Invitation declined.',
      });
      await loadData(sid);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : `Failed to ${action} invitation.`,
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleInvitePlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myTeam?.team || !activeSeasonId || !inviteTarget.trim()) return;
    setActionBusy(true);
    setNotice(null);
    try {
      await client.teamAction(activeSeasonId, myTeam.team.id, 'invite', {
        discord_id: inviteTarget.trim(),
        player: inviteTarget.trim(),
        role: inviteRole,
      });
      setInviteTarget('');
      setNotice({ kind: 'ok', text: 'Player invitation sent.' });
      await loadData(activeSeasonId);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to invite player.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleKickMember = async (memberId: string, memberName: string) => {
    if (!myTeam?.team || !activeSeasonId) return;
    setActionBusy(true);
    setNotice(null);
    try {
      await client.teamAction(activeSeasonId, myTeam.team.id, 'kick', {
        discord_id: memberId,
        player: memberId,
      });
      setNotice({ kind: 'ok', text: `Removed ${memberName} from the roster.` });
      await loadData(activeSeasonId);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to remove player.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleLeaveOrDissolve = async (action: 'leave' | 'dissolve') => {
    if (!myTeam?.team || !activeSeasonId) return;
    setActionBusy(true);
    setNotice(null);
    try {
      await client.teamAction(activeSeasonId, myTeam.team.id, action);
      setConfirmAction(null);
      setNotice({
        kind: 'ok',
        text: action === 'dissolve' ? 'Team dissolved.' : 'You have left the team.',
      });
      await loadData(activeSeasonId);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : `Unable to ${action} team.`,
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleLeaveWaitlist = async (targetSeasonId: string) => {
    setActionBusy(true);
    setNotice(null);
    try {
      await client.leaveWaitlist(targetSeasonId);
      setNotice({ kind: 'ok', text: 'Removed from season waitlist.' });
      await loadData(targetSeasonId);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to leave waitlist.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestLink = async () => {
    setActionBusy(true);
    setNotice(null);
    try {
      const res = await client.requestLinkCode();
      setLinkCode(res);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to generate link code.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  if (!isLoggedIn || !user) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-7"
      >
        <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
            My Team
          </h1>
          <p className="mt-1.5 text-sm text-silver-400">
            Sign in with Discord to create a team or manage invites.
          </p>
        </div>

        <EmptyState
          title="Sign in needed"
          description="Sign in with Discord to view your team and waitlist."
          action={
            <button
              type="button"
              onClick={openAuthModal}
              className="btn-cardinal-primary px-5 py-2.5 text-sm font-medium text-white rounded-lg cursor-pointer"
            >
              Sign In with Discord
            </button>
          }
        />
      </motion.section>
    );
  }

  const team = myTeam?.team ?? null;
  const activeSeasonMeta = seasons.find((s) => s.id === activeSeasonId);
  const tournamentActive = Boolean(
    (myTeam?.active ?? false) || (myWaitlist?.active ?? false)
  );
  const showMyTeamReadyHint =
    tournamentActive &&
    activeSeasonMeta?.raw_status === 'IN_PROGRESS' &&
    Boolean(team && (activeSeasonMeta.team_size ?? team.mains.length) > 0);
  const myTeamReadyNeeded = team
    ? Math.max(1, (activeSeasonMeta?.team_size ?? team.mains.filter((m) => m.role === 'main' || m.role === 'captain').length) - 1)
    : 1;
  const isCaptain = Boolean(
    team && user.discord_id && team.captain_id && team.captain_id === user.discord_id
  );
  const displayName = user.display_name || user.discord_name || user.username || 'Player';
  const avatarUrl = user.discord_avatar || user.avatar;
  const isLinked = Boolean(user.linked);

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <DiscordAvatar src={avatarUrl} name={displayName} size="md" />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight silver-sheen">
              My Team
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-silver-400">
              <span className="text-silver-200 font-medium">{displayName}</span>
              {isLinked ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-xs text-cobalt-300">
                    {user.account_id || 'Linked'}
                  </span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-gold-300">BombSquad account not linked</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {tournamentActive && seasons.length > 0 && (
            <select
              aria-label="Season context"
              value={seasonId}
              onChange={(e) => {
                setSeasonId(e.target.value);
                void loadData(e.target.value);
              }}
              className="h-10 rounded-lg border border-silver-300/20 bg-navy-900 px-3 py-0 text-sm leading-normal text-silver-100 focus:border-cobalt-400"
            >
              {seasons.map((s) => {
                const suffix =
                  activeSeasonIdFromApi && activeSeasonIdFromApi !== '0' && s.id === activeSeasonIdFromApi
                    ? 'Active'
                    : s.status.trim();
                return (
                  <option key={s.id} value={s.id}>
                    {suffix ? `${s.name} (${suffix})` : s.name}
                  </option>
                );
              })}
            </select>
          )}
          <button
            type="button"
            aria-label="Refresh team state"
            onClick={() => loadData(seasonId)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-silver-300/20 bg-navy-900 text-silver-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            notice.kind === 'ok'
              ? 'border-cobalt-400/30 bg-cobalt-500/10 text-silver-100'
              : 'border-red-400/30 bg-red-500/10 text-red-200'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Account Link Prompt if unlinked */}
      {!isLinked && (
        <div className="cardinal-surface rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-silver-100">
              Link BombSquad Account
            </h2>
            <p className="text-xs text-silver-400">
              Get a code and type <span className="font-mono text-silver-200">/link &lt;code&gt;</span> in game chat.
            </p>
            {linkCode && (
              <div className="pt-2 flex items-center gap-3">
                <span className="font-mono text-sm text-cobalt-400">{linkCode.command}</span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(linkCode.command);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 1600);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1 text-xs text-silver-300 hover:text-white cursor-pointer"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-cobalt-400" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={actionBusy}
            onClick={handleRequestLink}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-silver-100 border border-silver-300/20 hover:border-cobalt-400/50 bg-navy-850 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" />
            Get Code
          </button>
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={() => loadData(seasonId)} />
      ) : loading && !myTeam ? (
        <TableSkeleton rows={5} cols={4} />
      ) : !tournamentActive ? (
        <EmptyState
          title="No active tournament right now"
          description="Team registration and waitlists open when the next tournament season begins."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Primary Column: Active Team or Create Team */}
          <div className="lg:col-span-2 space-y-6">
            {team ? (
              <div className="cardinal-surface rounded-xl overflow-hidden">
                <div className="border-b border-silver-300/12 px-6 py-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-silver-100">
                      {team.name}
                      {team.tag && (
                        <span className="ml-2 font-mono text-sm text-silver-400">[{team.tag}]</span>
                      )}
                    </h2>
                    <p className="mt-1 text-xs text-silver-400">
                      Season {activeSeasonId || '-'}
                      {showMyTeamReadyHint && (
                        <>
                          {' '}
                          · Needs <span className="font-mono text-silver-200">{myTeamReadyNeeded}</span> /ready
                        </>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {confirmAction ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-silver-300">
                          Confirm {confirmAction}?
                        </span>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleLeaveOrDissolve(confirmAction)}
                          className="px-3 py-1.5 font-medium text-red-100 bg-red-600 hover:bg-red-700 rounded-md cursor-pointer"
                        >
                          Yes, {confirmAction}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction(null)}
                          className="px-3 py-1.5 text-silver-300 hover:text-white border border-silver-300/15 rounded-md cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        {!isCaptain && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => setConfirmAction('leave')}
                            className="px-3.5 py-2 text-xs font-medium text-silver-200 border border-silver-300/20 hover:border-red-400/40 hover:text-red-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Leave Team
                          </button>
                        )}
                        {isCaptain && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => setConfirmAction('dissolve')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-200 border border-red-400/25 hover:bg-red-500/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Dissolve Team
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Roster List */}
                <div className="divide-y divide-silver-300/10">
                  {[...team.mains, ...team.bench, ...team.pending].length === 0 ? (
                    <div className="px-6 py-8 text-sm text-silver-400">
                      No roster members loaded for this team.
                    </div>
                  ) : (
                    [...team.mains, ...team.bench, ...team.pending].map((member, idx) => {
                      const canKick =
                        isCaptain &&
                        member.discord_id &&
                        member.discord_id !== user.discord_id;
                      return (
                        <div
                          key={`${member.discord_id ?? member.name}-${idx}`}
                          className="px-6 py-3.5 flex items-center justify-between gap-4 text-sm"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                              <span className="font-medium text-silver-100 truncate">
                                {member.name}
                              </span>
                              <span className="text-xs text-silver-400 capitalize">
                                {member.role}
                              </span>
                              {member.uuid_flagged && (
                                <span className="text-xs text-amber-300">· UUID flagged</span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 font-mono text-xs text-silver-500">
                              {member.discord_id && <span>{member.discord_id}</span>}
                              {member.discord_id && member.account_id && <span>·</span>}
                              {member.account_id && <span>{member.account_id}</span>}
                            </div>
                          </div>

                          {canKick && (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleKickMember(member.discord_id!, member.name)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs text-silver-300 hover:text-red-200 border border-silver-300/15 hover:border-red-400/30 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                              Kick
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Invite Form */}
                <form
                  onSubmit={handleInvitePlayer}
                  className="border-t border-silver-300/12 bg-navy-950/60 px-6 py-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
                >
                  <input
                    type="text"
                    value={inviteTarget}
                    onChange={(e) => setInviteTarget(e.target.value)}
                    placeholder="Discord ID to invite..."
                    className="h-10 flex-1 rounded-lg border border-silver-300/15 bg-navy-900 px-3.5 text-sm font-mono text-silver-100 placeholder:font-sans placeholder:text-silver-500 focus:border-cobalt-400"
                  />
                  <select
                    aria-label="Invite role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'main' | 'bench')}
                    className="h-10 rounded-lg border border-silver-300/15 bg-navy-900 px-3 py-0 text-sm leading-normal text-silver-200 focus:border-cobalt-400"
                  >
                    <option value="main">Main Roster</option>
                    <option value="bench">Bench</option>
                  </select>
                  <button
                    type="submit"
                    disabled={actionBusy || !inviteTarget.trim()}
                    className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    Invite
                  </button>
                </form>
              </div>
            ) : (
              <form
                onSubmit={handleCreateTeam}
                className="cardinal-surface rounded-xl p-6 space-y-5"
              >
                <div>
                  <h2 className="font-display text-xl font-semibold text-silver-100">
                    Create a Team
                  </h2>
                  <p className="mt-1 text-sm text-silver-400">
                    Start a team for this season and invite teammates.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="new-team-name" className="block text-xs font-medium text-silver-300">
                      Team Name
                    </label>
                    <input
                      id="new-team-name"
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Enter team name"
                      className="mt-1.5 h-10 w-full rounded-lg border border-silver-300/15 bg-navy-950/75 px-3.5 text-sm text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-team-tag" className="block text-xs font-medium text-silver-300">
                      Tag (optional)
                    </label>
                    <input
                      id="new-team-tag"
                      type="text"
                      maxLength={6}
                      value={teamTag}
                      onChange={(e) => setTeamTag(e.target.value)}
                      placeholder="CRD"
                      className="mt-1.5 h-10 w-full rounded-lg border border-silver-300/15 bg-navy-950/75 px-3.5 text-sm font-mono text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionBusy || !seasonId || !teamName.trim()}
                    className="btn-cardinal-primary px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    {actionBusy ? 'Creating...' : 'Create Team'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-6">
            <div className="cardinal-surface rounded-xl overflow-hidden">
              <div className="border-b border-silver-300/12 px-5 py-4">
                <h2 className="font-display text-base font-semibold text-silver-100">
                  Invites
                </h2>
              </div>
              <div className="divide-y divide-silver-300/10">
                {!myTeam || myTeam.invites.length === 0 ? (
                  <p className="px-5 py-6 text-sm text-silver-400">
                    No invites right now.
                  </p>
                ) : (
                  myTeam.invites.map((inv) => (
                    <div key={inv.id} className="px-5 py-4 space-y-3">
                      <div>
                        <p className="font-medium text-silver-100">{inv.name}</p>
                        <p className="text-xs text-silver-400 mt-0.5">
                          Season {inv.season_id || activeSeasonId || '-'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleInviteAction(inv.id, 'accept', inv.season_id)}
                          className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 rounded-md transition-colors cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleInviteAction(inv.id, 'decline', inv.season_id)}
                          className="flex-1 px-3 py-1.5 text-xs font-medium text-silver-300 border border-silver-300/15 hover:bg-navy-800 rounded-md transition-colors cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="cardinal-surface rounded-xl overflow-hidden">
              <div className="border-b border-silver-300/12 px-5 py-4">
                <h2 className="font-display text-base font-semibold text-silver-100">
                  Waitlist
                </h2>
              </div>
              <div className="px-5 py-5 space-y-3">
                {myWaitlist?.on_waitlist ? (
                  <>
                    <p className="text-sm text-silver-200">
                      On waitlist{myWaitlist.season_id ? ` for Season ${myWaitlist.season_id}` : ''}.
                    </p>
                    <button
                      type="button"
                      disabled={actionBusy || !(myWaitlist.season_id || seasonId)}
                      onClick={() => handleLeaveWaitlist(myWaitlist.season_id || seasonId)}
                      className="w-full px-3.5 py-2 text-xs font-medium text-red-200 border border-red-400/25 hover:bg-red-500/15 rounded-lg transition-colors cursor-pointer"
                    >
                      Leave Waitlist
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-silver-400">
                    Not on a waitlist.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
}
