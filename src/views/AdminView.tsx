import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { pickDefaultSeasonId } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
import type { AdminLinkRecord, MatchEntry, SeasonSummary } from '../types/cardinal';

export function AdminView() {
  const { client, user, openAuthModal } = useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>([]);
  const [activeSeasonId, setActiveSeasonId] = useState('');
  const [selectedSeasonId, setSelectedSeasonId] = useState('');
  const [matches, setMatches] = useState<MatchEntry[]>([]);

  const [links, setLinks] = useState<AdminLinkRecord[]>([]);
  const [pendingCodes, setPendingCodes] = useState(0);
  const [linksLoading, setLinksLoading] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [linkSearch, setLinkSearch] = useState('');

  // Match win override form
  const [matchKey, setMatchKey] = useState('');
  const [winnerIdx, setWinnerIdx] = useState<0 | 1>(0);
  const [matchBusy, setMatchBusy] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Player UUID update form
  const [uuidDiscordId, setUuidDiscordId] = useState('');
  const [uuidValue, setUuidValue] = useState('');
  const [uuidMode, setUuidMode] = useState<'set' | 'approve' | 'reset'>('approve');
  const [uuidBusy, setUuidBusy] = useState(false);
  const [uuidFeedback, setUuidFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const isAdmin = Boolean(user?.logged_in && user?.is_admin);

  const loadAdminData = useCallback(async () => {
    if (!client.isConfigured || !isAdmin) return;
    setLinksLoading(true);
    setLinksError(null);
    try {
      const [linksRes, seasonsRes] = await Promise.allSettled([
        client.getAdminLinks(),
        client.getSeasonsData(),
      ]);

      if (linksRes.status === 'fulfilled') {
        setLinks(linksRes.value.links);
        setPendingCodes(linksRes.value.pending_codes);
      } else {
        setLinksError(
          linksRes.reason instanceof Error ? linksRes.reason.message : 'Failed to load admin links.'
        );
      }

      if (seasonsRes.status === 'fulfilled') {
        setSeasons(seasonsRes.value.seasons);
        setActiveSeasonId(seasonsRes.value.active_season);
        setSelectedSeasonId((prev) =>
          prev && seasonsRes.value.seasons.some((s) => s.id === prev)
            ? prev
            : pickDefaultSeasonId(seasonsRes.value)
        );
      }
    } finally {
      setLinksLoading(false);
    }
  }, [client, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    } else {
      setLinks([]);
      setMatches([]);
    }
  }, [isAdmin, loadAdminData]);

  useEffect(() => {
    if (!client.isConfigured || !isAdmin || !selectedSeasonId) {
      setMatches([]);
      return;
    }
    let cancelled = false;
    client
      .getSeasonMatches(selectedSeasonId)
      .then((list) => {
        if (!cancelled) setMatches(list);
      })
      .catch(() => {
        if (!cancelled) setMatches([]);
      });
    return () => {
      cancelled = true;
    };
  }, [client, isAdmin, selectedSeasonId]);

  const selectedSeason = useMemo(
    () => seasons.find((s) => s.id === selectedSeasonId) ?? null,
    [seasons, selectedSeasonId]
  );

  const selectedMatch = useMemo(
    () => matches.find((m) => m.key === matchKey) ?? null,
    [matches, matchKey]
  );

  const isMatchLocked =
    selectedSeason?.raw_status === 'COMPLETED' || selectedMatch?.raw_status === 'COMPLETED';

  const filteredLinks = useMemo(() => {
    const q = linkSearch.trim().toLowerCase();
    if (!q) return links;
    return links.filter(
      (l) =>
        l.discord_id.toLowerCase().includes(q) ||
        l.account_id.toLowerCase().includes(q) ||
        (l.discord_name ?? '').toLowerCase().includes(q) ||
        (l.in_game_name ?? '').toLowerCase().includes(q) ||
        (l.uuid ?? '').toLowerCase().includes(q)
    );
  }, [links, linkSearch]);

  const handleRecordWin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeasonId || !matchKey.trim() || isMatchLocked) return;
    setMatchBusy(true);
    setMatchFeedback(null);
    try {
      await client.recordMatchWin(selectedSeasonId, matchKey.trim(), winnerIdx);
      setMatchFeedback({
        kind: 'ok',
        text: `Recorded winner slot ${winnerIdx} for match ${matchKey.trim()}.`,
      });
      const updated = await client.getSeasonMatches(selectedSeasonId).catch(() => matches);
      setMatches(updated);
    } catch (err) {
      setMatchFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to record match win.',
      });
    } finally {
      setMatchBusy(false);
    }
  };

  const handleUpdateUuid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSeasonId || !uuidDiscordId.trim()) return;
    setUuidBusy(true);
    setUuidFeedback(null);
    try {
      const body =
        uuidMode === 'set'
          ? { uuid: uuidValue.trim() }
          : uuidMode === 'approve'
            ? { approve: true, ...(uuidValue.trim() ? { uuid: uuidValue.trim() } : {}) }
            : { reset: true };
      await client.updatePlayerUuid(selectedSeasonId, uuidDiscordId.trim(), body);
      setUuidFeedback({
        kind: 'ok',
        text: `Updated UUID record for Discord ${uuidDiscordId.trim()}.`,
      });
      await loadAdminData();
    } catch (err) {
      setUuidFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to update player UUID.',
      });
    } finally {
      setUuidBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-7"
      >
        <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-medium text-cobalt-400">Authority ≥ ADMIN · require_admin</p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
            Admin Console
          </h1>
          <p className="mt-2 text-sm sm:text-base text-silver-400 max-w-2xl leading-relaxed">
            Protected administrative routes gated by <span className="font-mono text-silver-300">require_admin</span> (Authority level ADMIN, LEADER, HOST, or Master Token).
          </p>
        </div>

        <EmptyState
          title={user ? 'Admin authority required' : 'Admin sign-in required'}
          description={
            user
              ? `Signed in as ${user.display_name || user.username} (${user.role ?? 'USER'}). Elevate with an Admin JWT or Master Token to access admin endpoints.`
              : 'Sign in with Discord (Admin role), secret code login, or a Master Bearer token.'
          }
          action={
            <button
              type="button"
              onClick={openAuthModal}
              className="btn-cardinal-primary px-5 py-2.5 text-sm font-medium text-white rounded-lg cursor-pointer"
            >
              Open Authentication
            </button>
          }
        />
      </motion.section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-7"
    >
      <div className="cardinal-stage specular-edge rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight silver-sheen">
            Admin
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-sm text-silver-400">
            <span className="inline-flex items-center gap-1.5 text-gold-300 font-medium">
              <ShieldCheck className="h-4 w-4" />
              {user?.role || 'Admin'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Matches &amp; linked accounts</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {seasons.length > 0 && (
            <select
              aria-label="Target season"
              value={selectedSeasonId}
              onChange={(e) => setSelectedSeasonId(e.target.value)}
              className="h-10 rounded-lg border border-silver-300/20 bg-navy-900 px-3 py-0 text-sm leading-normal text-silver-100 focus:border-cobalt-400"
            >
              {seasons.map((s) => {
                const suffix =
                  activeSeasonId && activeSeasonId !== '0' && s.id === activeSeasonId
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
            aria-label="Reload admin data"
            onClick={loadAdminData}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-silver-300/20 bg-navy-900 text-silver-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${linksLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Operational Forms Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Record Match Winner */}
        <form onSubmit={handleRecordWin} className="cardinal-surface rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-silver-100">
              Set Match Winner
            </h2>
          </div>

          {matchFeedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                matchFeedback.kind === 'ok'
                  ? 'border-cobalt-400/30 bg-cobalt-500/10 text-silver-100'
                  : 'border-red-400/30 bg-red-500/10 text-red-200'
              }`}
            >
              {matchFeedback.text}
            </div>
          )}

          {matches.length > 0 && (
            <div>
              <label htmlFor="admin-match-select" className="block text-xs font-medium text-silver-300">
                Match
              </label>
              <select
                id="admin-match-select"
                value={matchKey}
                onChange={(e) => setMatchKey(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3 py-0 text-sm leading-normal text-silver-100 focus:border-cobalt-400"
              >
                <option value="">Pick a match...</option>
                {matches.map((m) => (
                  <option key={m.key} value={m.key}>
                    {`${m.key} - ${m.team_a} vs ${m.team_b} (${m.status.trim()})`}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="admin-match-key" className="block text-xs font-medium text-silver-300">
              Match Key
            </label>
            <input
              id="admin-match-key"
              type="text"
              required
              value={matchKey}
              onChange={(e) => setMatchKey(e.target.value)}
              placeholder="e.g. winners:1:1"
              className="mt-1.5 h-10 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3.5 text-sm font-mono text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-silver-300 mb-1.5">
              Winning Side
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWinnerIdx(0)}
                className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors truncate cursor-pointer ${
                  winnerIdx === 0
                    ? 'border-cobalt-400 bg-cobalt-500/20 text-silver-100'
                    : 'border-silver-300/15 bg-navy-950 text-silver-400 hover:text-silver-200'
                }`}
              >
                {selectedMatch ? `0 · ${selectedMatch.team_a}` : 'Slot 0 (Team A)'}
              </button>
              <button
                type="button"
                onClick={() => setWinnerIdx(1)}
                className={`px-3 py-2.5 text-xs font-medium rounded-lg border transition-colors truncate cursor-pointer ${
                  winnerIdx === 1
                    ? 'border-cobalt-400 bg-cobalt-500/20 text-silver-100'
                    : 'border-silver-300/15 bg-navy-950 text-silver-400 hover:text-silver-200'
                }`}
              >
                {selectedMatch ? `1 · ${selectedMatch.team_b}` : 'Slot 1 (Team B)'}
              </button>
            </div>
          </div>

          {isMatchLocked && (
            <div className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
              {selectedSeason?.raw_status === 'COMPLETED'
                ? 'This season is already completed. Match winners cannot be changed.'
                : 'This match is already completed.'}
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={matchBusy || isMatchLocked || !selectedSeasonId || !matchKey.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {matchBusy ? 'Recording...' : 'Record Winner'}
            </button>
          </div>
        </form>

        {/* Update Player Device UUID */}
        <form onSubmit={handleUpdateUuid} className="cardinal-surface rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-silver-100">
              Device UUID
            </h2>
            <p className="mt-1 text-xs text-silver-400">
              Approve, set, or reset a player&apos;s device UUID.
            </p>
          </div>

          {uuidFeedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                uuidFeedback.kind === 'ok'
                  ? 'border-cobalt-400/30 bg-cobalt-500/10 text-silver-100'
                  : 'border-red-400/30 bg-red-500/10 text-red-200'
              }`}
            >
              {uuidFeedback.text}
            </div>
          )}

          <div>
            <label htmlFor="admin-uuid-discord" className="block text-xs font-medium text-silver-300">
              Player Discord ID
            </label>
            <input
              id="admin-uuid-discord"
              type="text"
              required
              value={uuidDiscordId}
              onChange={(e) => setUuidDiscordId(e.target.value)}
              placeholder="Select from linked accounts below or paste Discord ID"
              className="mt-1.5 h-10 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3.5 text-sm font-mono text-silver-100 placeholder:font-sans placeholder:text-silver-500 focus:border-cobalt-400"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-lg bg-navy-950 p-1 border border-silver-300/10">
            {(
              [
                { id: 'approve', label: 'Approve Flag' },
                { id: 'set', label: 'Set UUID' },
                { id: 'reset', label: 'Reset UUID' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setUuidMode(m.id)}
                className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  uuidMode === m.id
                    ? 'bg-navy-800 text-silver-100'
                    : 'text-silver-400 hover:text-silver-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {uuidMode !== 'reset' && (
            <div>
              <label htmlFor="admin-uuid-val" className="block text-xs font-medium text-silver-300">
                Device UUID {uuidMode === 'approve' ? '(optional override)' : '(required)'}
              </label>
              <input
                id="admin-uuid-val"
                type="text"
                required={uuidMode === 'set'}
                value={uuidValue}
                onChange={(e) => setUuidValue(e.target.value)}
                placeholder="Public device UUID"
                className="mt-1.5 h-10 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3.5 text-sm font-mono text-silver-100 placeholder:font-sans placeholder:text-silver-500 focus:border-cobalt-400"
              />
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={uuidBusy || !selectedSeasonId || !uuidDiscordId.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {uuidBusy ? 'Updating...' : 'Update UUID'}
            </button>
          </div>
        </form>
      </div>

      {/* Linked Accounts Table (/v1/admin/links) */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-semibold text-silver-100">
                Linked Accounts Directory
              </h2>
              <span className="inline-flex items-center rounded-md border border-silver-300/15 bg-navy-950/70 px-2 py-0.5 text-[11px] font-mono text-silver-300">
                {pendingCodes} pending {pendingCodes === 1 ? 'code' : 'codes'}
              </span>
            </div>
            <p className="text-xs text-silver-400 mt-0.5">
              Click any row to populate the Player Discord ID in the Device UUID form above.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-silver-500" />
            <input
              type="search"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              placeholder="Search Discord or a-XXX..."
              className="h-9 w-full rounded-lg border border-silver-300/15 bg-navy-900 pl-9 pr-3 text-sm text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
            />
          </div>
        </div>

        {linksError ? (
          <ErrorState message={linksError} onRetry={loadAdminData} />
        ) : linksLoading && links.length === 0 ? (
          <TableSkeleton rows={6} cols={5} />
        ) : filteredLinks.length === 0 ? (
          <EmptyState
            title="No linked accounts found"
            description="No entries matched your filter in linked.json."
          />
        ) : (
          <div className="cardinal-surface rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-silver-300/12 text-xs font-medium text-silver-400">
                    <th className="py-3 pl-5 pr-3">Discord</th>
                    <th className="py-3 px-3">Account ID</th>
                    <th className="py-3 px-3">In-Game Name</th>
                    <th className="py-3 px-3">Device UUID</th>
                    <th className="py-3 pl-3 pr-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-300/10 text-sm">
                  {filteredLinks.map((row, idx) => (
                    <tr
                      key={`${row.discord_id}-${row.account_id}-${idx}`}
                      onClick={() => {
                        setUuidDiscordId(row.discord_id);
                        if (row.uuid) setUuidValue(row.uuid);
                      }}
                      className="hover:bg-navy-850/75 transition-colors cursor-pointer"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-medium text-silver-100">
                          {row.discord_name || row.discord_id}
                        </div>
                        {row.discord_name && (
                          <div className="font-mono text-xs text-silver-500">{row.discord_id}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-cobalt-400 whitespace-nowrap">
                        {row.account_id || '-'}
                      </td>
                      <td className="py-3 px-3 text-silver-300">
                        {row.in_game_name || '-'}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-silver-400 max-w-[200px] truncate">
                        {row.uuid || '-'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right text-xs whitespace-nowrap">
                        {row.uuid_flagged ? (
                          <span className="text-amber-300 font-medium">Flagged</span>
                        ) : (
                          <span className="text-silver-400">
                            {row.uuid_changes !== undefined ? `${row.uuid_changes} changes` : 'Verified'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </motion.section>
  );
}
