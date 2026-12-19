import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Link2, RefreshCw, Trash2, UserMinus, UserPlus } from 'lucide-react';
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
  const { client, user, cache, openAuthModal } = useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>(() => cache.current.seasons?.seasons ?? []);
  const [activeSeasonIdFromApi, setActiveSeasonIdFromApi] = useState(
    () => cache.current.seasons?.active_season ?? ''
  );
  const [seasonId, setSeasonId] = useState('');
  const [myTeam, setMyTeam] = useState<MyTeamPayload | null>(null);
  const [myWaitlist, setMyWaitlist] = useState<MyWaitlistPayload | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [inviteTarget, setInviteTarget] = useState('');
  const [inviteRole, setInviteRole] = useState<'main' | 'bench'>('main');
  const [confirmAction, setConfirmAction] = useState<'leave' | 'dissolve' | null>(null);

  const [linkCode, setLinkCode] = useState<LinkRequestResponse | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const isLoggedIn = Boolean(user?.logged_in);

  const loadData = useCallback(
    async (targetSeason?: string, forceSeasons = false) => {
      if (!client.isConfigured || !isLoggedIn) return;
      setLoading(true);
      setError(null);
      try {
        let seasonsPayload = cache.current.seasons;
        if (!seasonsPayload || forceSeasons) {
          seasonsPayload = await client.getSeasonsData().catch(() => ({
            active_season: '',
            seasons: [],
          }));
          if (seasonsPayload.seasons.length > 0) {
            cache.current.seasons = seasonsPayload;
          }
        }
        setSeasons(seasonsPayload.seasons);
        setActiveSeasonIdFromApi(seasonsPayload.active_season);

        const activeApiSeason =
          seasonsPayload.active_season && seasonsPayload.active_season !== '0'
            ? seasonsPayload.active_season
            : '';
        const cleanTarget =
          targetSeason &&
          targetSeason !== 'seasons' &&
          targetSeason !== 'active' &&
          targetSeason !== '0'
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
    },
    [client, cache, isLoggedIn]
  );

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
      setNotice({ kind: 'ok', text: 'Team created.' });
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

  const handleInviteAction = async (
    teamId: string,
    action: 'accept' | 'decline',
    invSeasonId?: string
  ) => {
    const sid = invSeasonId || activeSeasonId;
    if (!sid) return;
    setActionBusy(true);
    setNotice(null);
    try {
      await client.teamAction(sid, teamId, action);
      setNotice({
        kind: 'ok',
        text: action === 'accept' ? 'Invite accepted.' : 'Invite declined.',
      });
      await loadData(sid);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : `Failed to ${action} invite.`,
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
      setNotice({ kind: 'ok', text: 'Invite sent.' });
      await loadData(activeSeasonId);
    } catch (err) {
      setNotice({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to send invite.',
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
      setNotice({ kind: 'ok', text: `Removed ${memberName}.` });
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
        text: action === 'dissolve' ? 'Team dissolved.' : 'Left team.',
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
      setNotice({ kind: 'ok', text: 'Left waitlist.' });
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
        text: err instanceof Error ? err.message : 'Unable to get link code.',
      });
    } finally {
      setActionBusy(false);
    }
  };

  if (!isLoggedIn || !user) {
    return (
      <section className="space-y-5">
        <div className="border-b border-[#232833] pb-4">
          <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">My Team</h1>
          <p className="mt-1 text-sm text-[#8b93a1]">
            Sign in with Discord to manage your team or waitlist.
          </p>
        </div>

        <EmptyState
          title="Sign in required"
          description="Sign in with Discord to view your roster and invites."
          action={
            <button
              type="button"
              onClick={openAuthModal}
              className="h-9 px-4 text-sm font-medium text-white bg-[#3b82f6] hover:bg-[#2563eb] rounded-md cursor-pointer"
            >
              Sign in with Discord
            </button>
          }
        />
      </section>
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
    ? Math.max(
        1,
        (activeSeasonMeta?.team_size ??
          team.mains.filter((m) => m.role === 'main' || m.role === 'captain').length) - 1
      )
    : 1;
  const isCaptain = Boolean(
    team && user.discord_id && team.captain_id && team.captain_id === user.discord_id
  );
  const displayName = user.display_name || user.discord_name || user.username || 'Player';
  const avatarUrl = user.discord_avatar || user.avatar;
  const isLinked = Boolean(user.linked);

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#232833] pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <DiscordAvatar src={avatarUrl} name={displayName} size="md" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">My Team</h1>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#8b93a1]">
              <span className="text-[#e6e8ec] font-medium truncate">{displayName}</span>
              <span aria-hidden="true">/</span>
              {isLinked ? (
                <span className="font-mono text-[#3b82f6] tabular-nums">
                  {user.account_id || 'Linked'}
                </span>
              ) : (
                <span className="text-[#8b93a1]">Account not linked</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {tournamentActive && seasons.length > 0 && (
            <select
              aria-label="Season context"
              value={seasonId}
              onChange={(e) => {
                setSeasonId(e.target.value);
                void loadData(e.target.value);
              }}
              className="h-9 rounded-md border border-[#232833] bg-[#111419] px-3 py-0 text-sm leading-none text-[#e6e8ec] focus:border-[#3b82f6] focus:outline-none"
            >
              {seasons.map((s) => {
                const isActive =
                  activeSeasonIdFromApi &&
                  activeSeasonIdFromApi !== '0' &&
                  s.id === activeSeasonIdFromApi;
                return (
                  <option key={s.id} value={s.id}>
                    {isActive ? `${s.name} (Active)` : s.name}
                  </option>
                );
              })}
            </select>
          )}
          <button
            type="button"
            aria-label="Refresh team state"
            onClick={() => void loadData(seasonId, true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#232833] bg-[#111419] text-[#8b93a1] hover:bg-[#161a21] hover:text-[#e6e8ec] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-md border px-3.5 py-2.5 text-sm ${
            notice.kind === 'ok'
              ? 'border-[#22c55e]/30 bg-[#111419] text-[#22c55e]'
              : 'border-[#ef4444]/30 bg-[#111419] text-[#ef4444]'
          }`}
        >
          {notice.text}
        </div>
      )}

      {!isLinked && (
        <div className="rounded-lg border border-[#232833] bg-[#111419] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-medium text-[#e6e8ec]">Link BombSquad Account</h2>
            <p className="text-xs text-[#8b93a1]">
              Get a code and type <span className="font-mono text-[#e6e8ec]">/link &lt;code&gt;</span> in game chat.
            </p>
            {linkCode && (
              <div className="pt-1 flex items-center gap-3">
                <span className="font-mono text-sm text-[#3b82f6] tabular-nums">
                  {linkCode.command}
                </span>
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
                  className="inline-flex items-center gap-1 text-xs text-[#8b93a1] hover:text-[#e6e8ec] cursor-pointer"
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5 text-[#22c55e]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={actionBusy}
            onClick={handleRequestLink}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-medium text-[#e6e8ec] border border-[#232833] hover:bg-[#161a21] disabled:opacity-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Link2 className="h-3.5 w-3.5" />
            Get Code
          </button>
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={() => void loadData(seasonId)} />
      ) : loading && !myTeam ? (
        <TableSkeleton rows={5} cols={4} />
      ) : !tournamentActive ? (
        <div className="rounded-lg border border-[#232833] bg-[#111419] px-4 py-4 text-sm text-[#8b93a1]">
          No active tournament right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2">
            {team ? (
              <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
                <div className="border-b border-[#232833] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[#e6e8ec] truncate">
                      {team.name}
                      {team.tag && (
                        <span className="ml-2 font-mono text-xs font-normal text-[#8b93a1]">
                          [{team.tag}]
                        </span>
                      )}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#8b93a1] tabular-nums">
                      Season {activeSeasonId || '-'}
                      {showMyTeamReadyHint && (
                        <>
                          {' '}
                          · Needs <span className="font-mono text-[#e6e8ec]">{myTeamReadyNeeded}</span> /ready
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {confirmAction ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[#8b93a1]">Confirm {confirmAction}?</span>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleLeaveOrDissolve(confirmAction)}
                          className="h-8 px-2.5 font-medium text-white bg-[#ef4444] hover:bg-[#dc2626] rounded-md cursor-pointer"
                        >
                          Yes, {confirmAction}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction(null)}
                          className="h-8 px-2.5 text-[#8b93a1] hover:text-[#e6e8ec] border border-[#232833] rounded-md cursor-pointer"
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
                            className="h-8 px-3 text-xs font-medium text-[#8b93a1] hover:text-[#ef4444] border border-[#232833] hover:border-[#ef4444]/40 rounded-md whitespace-nowrap cursor-pointer"
                          >
                            Leave Team
                          </button>
                        )}
                        {isCaptain && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => setConfirmAction('dissolve')}
                            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-medium text-[#ef4444] border border-[#ef4444]/30 hover:bg-[#ef4444]/10 rounded-md whitespace-nowrap cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Dissolve
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#232833]">
                  {[...team.mains, ...team.bench, ...team.pending].length === 0 ? (
                    <div className="px-4 py-6 text-sm text-[#8b93a1]">
                      No roster members loaded.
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
                          className="px-4 py-3 flex items-center justify-between gap-3 text-sm hover:bg-[#161a21]"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-medium text-[#e6e8ec] truncate">
                                {member.name}
                              </span>
                              <span className="text-xs text-[#8b93a1] capitalize">
                                {member.role}
                              </span>
                              {member.uuid_flagged && (
                                <span className="text-xs text-[#ef4444]">UUID flagged</span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-xs text-[#8b93a1] tabular-nums">
                              {member.discord_id && <span>{member.discord_id}</span>}
                              {member.account_id && <span>{member.account_id}</span>}
                            </div>
                          </div>

                          {canKick && (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => void handleKickMember(member.discord_id!, member.name)}
                              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs text-[#8b93a1] hover:text-[#ef4444] border border-[#232833] hover:border-[#ef4444]/40 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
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

                <form
                  onSubmit={handleInvitePlayer}
                  className="border-t border-[#232833] bg-[#0b0d10] px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                >
                  <input
                    type="text"
                    value={inviteTarget}
                    onChange={(e) => setInviteTarget(e.target.value)}
                    placeholder="Discord ID to invite"
                    className="h-9 flex-1 rounded-md border border-[#232833] bg-[#111419] px-3 text-sm font-mono text-[#e6e8ec] placeholder:font-sans placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
                  />
                  <select
                    aria-label="Invite role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'main' | 'bench')}
                    className="h-9 rounded-md border border-[#232833] bg-[#111419] px-3 py-0 text-sm leading-none text-[#e6e8ec] focus:border-[#3b82f6] focus:outline-none"
                  >
                    <option value="main">Main Roster</option>
                    <option value="bench">Bench</option>
                  </select>
                  <button
                    type="submit"
                    disabled={actionBusy || !inviteTarget.trim()}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-sm font-medium text-white bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    Invite
                  </button>
                </form>
              </div>
            ) : (
              <form
                onSubmit={handleCreateTeam}
                className="rounded-lg border border-[#232833] bg-[#111419] p-4 sm:p-5 space-y-4"
              >
                <div>
                  <h2 className="text-base font-semibold text-[#e6e8ec]">Create a Team</h2>
                  <p className="mt-0.5 text-xs text-[#8b93a1]">
                    Register a team for Season {activeSeasonId || seasonId}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label htmlFor="new-team-name" className="block text-xs font-medium text-[#8b93a1]">
                      Team Name
                    </label>
                    <input
                      id="new-team-name"
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="Enter team name"
                      className="mt-1.5 h-9 w-full rounded-md border border-[#232833] bg-[#0b0d10] px-3 text-sm text-[#e6e8ec] placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-team-tag" className="block text-xs font-medium text-[#8b93a1]">
                      Tag (optional)
                    </label>
                    <input
                      id="new-team-tag"
                      type="text"
                      maxLength={6}
                      value={teamTag}
                      onChange={(e) => setTeamTag(e.target.value)}
                      placeholder="CRD"
                      className="mt-1.5 h-9 w-full rounded-md border border-[#232833] bg-[#0b0d10] px-3 text-sm font-mono text-[#e6e8ec] placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={actionBusy || !seasonId || !teamName.trim()}
                    className="h-9 px-4 text-sm font-medium text-white bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 rounded-md whitespace-nowrap cursor-pointer"
                  >
                    {actionBusy ? 'Creating...' : 'Create Team'}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
              <div className="border-b border-[#232833] px-4 py-3">
                <h2 className="text-sm font-semibold text-[#e6e8ec]">Invites</h2>
              </div>
              <div className="divide-y divide-[#232833]">
                {!myTeam || myTeam.invites.length === 0 ? (
                  <p className="px-4 py-4 text-sm text-[#8b93a1]">No invites right now.</p>
                ) : (
                  myTeam.invites.map((inv) => (
                    <div key={inv.id} className="px-4 py-3.5 space-y-2.5">
                      <div>
                        <p className="text-sm font-medium text-[#e6e8ec]">{inv.name}</p>
                        <p className="text-xs text-[#8b93a1] mt-0.5 tabular-nums">
                          Season {inv.season_id || activeSeasonId || '-'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleInviteAction(inv.id, 'accept', inv.season_id)}
                          className="flex-1 h-8 px-3 text-xs font-medium text-white bg-[#3b82f6] hover:bg-[#2563eb] rounded-md cursor-pointer"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handleInviteAction(inv.id, 'decline', inv.season_id)}
                          className="flex-1 h-8 px-3 text-xs font-medium text-[#8b93a1] border border-[#232833] hover:bg-[#161a21] hover:text-[#e6e8ec] rounded-md cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
              <div className="border-b border-[#232833] px-4 py-3">
                <h2 className="text-sm font-semibold text-[#e6e8ec]">Waitlist</h2>
              </div>
              <div className="px-4 py-4 space-y-3">
                {myWaitlist?.on_waitlist ? (
                  <>
                    <p className="text-sm text-[#e6e8ec] tabular-nums">
                      On waitlist{myWaitlist.season_id ? ` for Season ${myWaitlist.season_id}` : ''}.
                    </p>
                    <button
                      type="button"
                      disabled={actionBusy || !(myWaitlist.season_id || seasonId)}
                      onClick={() => void handleLeaveWaitlist(myWaitlist.season_id || seasonId)}
                      className="w-full h-8 px-3 text-xs font-medium text-[#ef4444] border border-[#ef4444]/30 hover:bg-[#ef4444]/10 rounded-md cursor-pointer"
                    >
                      Leave Waitlist
                    </button>
                  </>
                ) : (
                  <p className="text-sm text-[#8b93a1]">Not on a waitlist.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
