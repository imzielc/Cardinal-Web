import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import { pickDefaultSeasonId } from '../api/cardinal';
import { useCardinal } from '../context/CardinalContext';
import { EmptyState, ErrorState, TableSkeleton } from '../components/StateBlocks';
import type { AdminLinkRecord, MatchEntry, SeasonSummary } from '../types/cardinal';

export function AdminView() {
  const { client, user, cache, openAuthModal } = useCardinal();

  const [seasons, setSeasons] = useState<SeasonSummary[]>(() => cache.current.seasons?.seasons ?? []);
  const [activeSeasonId, setActiveSeasonId] = useState(
    () => cache.current.seasons?.active_season ?? ''
  );
  const [selectedSeasonId, setSelectedSeasonId] = useState(() =>
    cache.current.seasons ? pickDefaultSeasonId(cache.current.seasons) : ''
  );
  const [matches, setMatches] = useState<MatchEntry[]>([]);

  const [links, setLinks] = useState<AdminLinkRecord[]>([]);
  const [pendingCodes, setPendingCodes] = useState(0);
  const [linksLoading, setLinksLoading] = useState(false);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [linkSearch, setLinkSearch] = useState('');

  const [matchKey, setMatchKey] = useState('');
  const [winnerIdx, setWinnerIdx] = useState<0 | 1>(0);
  const [matchBusy, setMatchBusy] = useState(false);
  const [matchFeedback, setMatchFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [uuidDiscordId, setUuidDiscordId] = useState('');
  const [uuidValue, setUuidValue] = useState('');
  const [uuidMode, setUuidMode] = useState<'set' | 'approve' | 'reset'>('approve');
  const [uuidBusy, setUuidBusy] = useState(false);
  const [uuidFeedback, setUuidFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [confirmRestart, setConfirmRestart] = useState(false);
  const [restartBusy, setRestartBusy] = useState(false);
  const [restartFeedback, setRestartFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const isAdmin = Boolean(user?.logged_in && user?.is_admin);

  const loadAdminData = useCallback(
    async (forceSeasons = false) => {
      if (!client.isConfigured || !isAdmin) return;
      setLinksLoading(true);
      setLinksError(null);
      try {
        const shouldFetchSeasons = forceSeasons || !cache.current.seasons;
        const [linksRes, seasonsRes] = await Promise.allSettled([
          client.getAdminLinks(),
          shouldFetchSeasons ? client.getSeasonsData() : Promise.resolve(cache.current.seasons!),
        ]);

        if (linksRes.status === 'fulfilled') {
          setLinks(linksRes.value.links);
          setPendingCodes(linksRes.value.pending_codes);
        } else {
          setLinksError(
            linksRes.reason instanceof Error ? linksRes.reason.message : 'Failed to load admin links.'
          );
        }

        if (seasonsRes.status === 'fulfilled' && seasonsRes.value) {
          cache.current.seasons = seasonsRes.value;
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
    },
    [client, cache, isAdmin]
  );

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
        text: `Recorded winner slot ${winnerIdx} for ${matchKey.trim()}.`,
      });
      const updated = await client.getSeasonMatches(selectedSeasonId).catch(() => matches);
      setMatches(updated);
    } catch (err) {
      setMatchFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to record match winner.',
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
        text: `Updated UUID for Discord ${uuidDiscordId.trim()}.`,
      });
      await loadAdminData();
    } catch (err) {
      setUuidFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to update UUID.',
      });
    } finally {
      setUuidBusy(false);
    }
  };

  const handleRestartApi = async () => {
    setRestartBusy(true);
    setRestartFeedback(null);
    try {
      await client.restartApi();
      setConfirmRestart(false);
      setRestartFeedback({ kind: 'ok', text: 'API restart requested.' });
    } catch (err) {
      setRestartFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to restart API.',
      });
    } finally {
      setRestartBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <section className="space-y-5">
        <div className="border-b border-[#232833] pb-4">
          <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">Admin</h1>
          <p className="mt-1 text-sm text-[#8b93a1]">Restricted to administrators.</p>
        </div>

        <EmptyState
          title="Admin access required"
          description={
            user
              ? `Signed in as ${user.display_name || user.username}. Switch to an admin account to continue.`
              : 'Sign in with an admin Discord account to access this page.'
          }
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

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#232833] pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#e6e8ec]">Admin</h1>
          <p className="mt-0.5 text-xs text-[#8b93a1]">
            {user?.role || 'Admin'} / Match results, device UUIDs, linked accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {seasons.length > 0 && (
            <select
              aria-label="Target season"
              value={selectedSeasonId}
              onChange={(e) => setSelectedSeasonId(e.target.value)}
              className="h-9 rounded-md border border-[#232833] bg-[#111419] px-3 py-0 text-sm leading-none text-[#e6e8ec] focus:border-[#3b82f6] focus:outline-none"
            >
              {seasons.map((s) => {
                const isActive =
                  activeSeasonId && activeSeasonId !== '0' && s.id === activeSeasonId;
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
            aria-label="Refresh admin data"
            onClick={() => void loadAdminData(true)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#232833] bg-[#111419] text-[#8b93a1] hover:bg-[#161a21] hover:text-[#e6e8ec] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${linksLoading ? 'animate-spin' : ''}`} />
          </button>

          {confirmRestart ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#8b93a1]">Confirm restart?</span>
              <button
                type="button"
                disabled={restartBusy}
                onClick={() => void handleRestartApi()}
                className="h-9 px-3 font-medium text-white bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-50 rounded-md whitespace-nowrap cursor-pointer"
              >
                {restartBusy ? 'Restarting...' : 'Yes, Restart'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="h-9 px-2.5 text-[#8b93a1] hover:text-[#e6e8ec] border border-[#232833] rounded-md cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setRestartFeedback(null);
                setConfirmRestart(true);
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-[#ef4444] border border-[#ef4444]/30 bg-[#111419] hover:bg-[#ef4444]/10 rounded-md whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart API
            </button>
          )}
        </div>
      </div>

      {restartFeedback && (
        <div
          className={`rounded-md border px-3.5 py-2.5 text-sm ${
            restartFeedback.kind === 'ok'
              ? 'border-[#22c55e]/30 bg-[#111419] text-[#22c55e]'
              : 'border-[#ef4444]/30 bg-[#111419] text-[#ef4444]'
          }`}
        >
          {restartFeedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleRecordWin}
          className="rounded-lg border border-[#232833] bg-[#111419] p-4 sm:p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-[#e6e8ec]">Set Match Winner</h2>

          {matchFeedback && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                matchFeedback.kind === 'ok'
                  ? 'border-[#22c55e]/30 bg-[#0b0d10] text-[#22c55e]'
                  : 'border-[#ef4444]/30 bg-[#0b0d10] text-[#ef4444]'
              }`}
            >
              {matchFeedback.text}
            </div>
          )}

          {matches.length > 0 && (
            <div>
              <label htmlFor="admin-match-select" className="block text-xs font-medium text-[#8b93a1]">
                Match
              </label>
              <select
                id="admin-match-select"
                value={matchKey}
                onChange={(e) => setMatchKey(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-[#232833] bg-[#0b0d10] px-3 py-0 text-sm leading-none text-[#e6e8ec] focus:border-[#3b82f6] focus:outline-none"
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
            <label htmlFor="admin-match-key" className="block text-xs font-medium text-[#8b93a1]">
              Match Key
            </label>
            <input
              id="admin-match-key"
              type="text"
              required
              value={matchKey}
              onChange={(e) => setMatchKey(e.target.value)}
              placeholder="winners:1:1"
              className="mt-1.5 h-9 w-full rounded-md border border-[#232833] bg-[#0b0d10] px-3 text-sm font-mono text-[#e6e8ec] placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#8b93a1] mb-1.5">Winning Side</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWinnerIdx(0)}
                className={`h-9 px-3 text-xs font-medium rounded-md border truncate cursor-pointer ${
                  winnerIdx === 0
                    ? 'border-[#3b82f6] bg-[#3b82f6]/15 text-[#e6e8ec]'
                    : 'border-[#232833] bg-[#0b0d10] text-[#8b93a1] hover:text-[#e6e8ec]'
                }`}
              >
                {selectedMatch ? `0: ${selectedMatch.team_a}` : 'Slot 0 (Team A)'}
              </button>
              <button
                type="button"
                onClick={() => setWinnerIdx(1)}
                className={`h-9 px-3 text-xs font-medium rounded-md border truncate cursor-pointer ${
                  winnerIdx === 1
                    ? 'border-[#3b82f6] bg-[#3b82f6]/15 text-[#e6e8ec]'
                    : 'border-[#232833] bg-[#0b0d10] text-[#8b93a1] hover:text-[#e6e8ec]'
                }`}
              >
                {selectedMatch ? `1: ${selectedMatch.team_b}` : 'Slot 1 (Team B)'}
              </button>
            </div>
          </div>

          {isMatchLocked && (
            <div className="rounded-md border border-[#232833] bg-[#0b0d10] px-3 py-2 text-xs text-[#8b93a1]">
              {selectedSeason?.raw_status === 'COMPLETED'
                ? 'Season is completed. Match winners cannot be changed.'
                : 'Match is already completed.'}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={matchBusy || isMatchLocked || !selectedSeasonId || !matchKey.trim()}
              className="h-9 px-4 text-sm font-medium text-white bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed rounded-md whitespace-nowrap cursor-pointer"
            >
              {matchBusy ? 'Recording...' : 'Record Winner'}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleUpdateUuid}
          className="rounded-lg border border-[#232833] bg-[#111419] p-4 sm:p-5 space-y-4"
        >
          <div>
            <h2 className="text-sm font-semibold text-[#e6e8ec]">Device UUID</h2>
            <p className="mt-0.5 text-xs text-[#8b93a1]">
              Approve, set, or reset a player device UUID.
            </p>
          </div>

          {uuidFeedback && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                uuidFeedback.kind === 'ok'
                  ? 'border-[#22c55e]/30 bg-[#0b0d10] text-[#22c55e]'
                  : 'border-[#ef4444]/30 bg-[#0b0d10] text-[#ef4444]'
              }`}
            >
              {uuidFeedback.text}
            </div>
          )}

          <div>
            <label htmlFor="admin-uuid-discord" className="block text-xs font-medium text-[#8b93a1]">
              Player Discord ID
            </label>
            <input
              id="admin-uuid-discord"
              type="text"
              required
              value={uuidDiscordId}
              onChange={(e) => setUuidDiscordId(e.target.value)}
              placeholder="Select a row below or paste ID"
              className="mt-1.5 h-9 w-full rounded-md border border-[#232833] bg-[#0b0d10] px-3 text-sm font-mono text-[#e6e8ec] placeholder:font-sans placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-md border border-[#232833] bg-[#0b0d10] p-1">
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
                className={`h-8 text-xs font-medium rounded-sm whitespace-nowrap cursor-pointer ${
                  uuidMode === m.id
                    ? 'bg-[#161a21] text-[#e6e8ec]'
                    : 'text-[#8b93a1] hover:text-[#e6e8ec]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {uuidMode !== 'reset' && (
            <div>
              <label htmlFor="admin-uuid-val" className="block text-xs font-medium text-[#8b93a1]">
                Device UUID {uuidMode === 'approve' ? '(optional override)' : '(required)'}
              </label>
              <input
                id="admin-uuid-val"
                type="text"
                required={uuidMode === 'set'}
                value={uuidValue}
                onChange={(e) => setUuidValue(e.target.value)}
                placeholder="Public device UUID"
                className="mt-1.5 h-9 w-full rounded-md border border-[#232833] bg-[#0b0d10] px-3 text-sm font-mono text-[#e6e8ec] placeholder:font-sans placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uuidBusy || !selectedSeasonId || !uuidDiscordId.trim()}
              className="h-9 px-4 text-sm font-medium text-white bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 rounded-md whitespace-nowrap cursor-pointer"
            >
              {uuidBusy ? 'Updating...' : 'Update UUID'}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-[#e6e8ec]">Linked Accounts</h2>
              <span className="rounded-md border border-[#232833] bg-[#111419] px-2 py-0.5 text-xs font-mono text-[#8b93a1] tabular-nums">
                {pendingCodes} pending {pendingCodes === 1 ? 'code' : 'codes'}
              </span>
            </div>
            <p className="text-xs text-[#8b93a1] mt-0.5">
              Click a row to fill the Discord ID above.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8b93a1]" />
            <input
              type="search"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              placeholder="Search Discord or a-XXX"
              className="h-9 w-full rounded-md border border-[#232833] bg-[#111419] pl-9 pr-3 text-sm text-[#e6e8ec] placeholder:text-[#8b93a1] focus:border-[#3b82f6] focus:outline-none"
            />
          </div>
        </div>

        {linksError ? (
          <ErrorState message={linksError} onRetry={() => void loadAdminData()} />
        ) : linksLoading && links.length === 0 ? (
          <TableSkeleton rows={6} cols={5} />
        ) : filteredLinks.length === 0 ? (
          <EmptyState
            title="No linked accounts"
            description="No entries matched your search."
          />
        ) : (
          <div className="rounded-lg border border-[#232833] bg-[#111419] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#232833] text-xs font-medium text-[#8b93a1]">
                    <th className="py-2.5 pl-4 pr-3">Discord</th>
                    <th className="py-2.5 px-3">Account ID</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell">In-Game Name</th>
                    <th className="py-2.5 px-3 hidden md:table-cell">Device UUID</th>
                    <th className="py-2.5 pl-3 pr-4 text-right hidden sm:table-cell">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232833] text-sm">
                  {filteredLinks.map((row, idx) => (
                    <tr
                      key={`${row.discord_id}-${row.account_id}-${idx}`}
                      onClick={() => {
                        setUuidDiscordId(row.discord_id);
                        if (row.uuid) setUuidValue(row.uuid);
                      }}
                      className="hover:bg-[#161a21] cursor-pointer"
                    >
                      <td className="py-2.5 pl-4 pr-3">
                        <div className="font-medium text-[#e6e8ec] truncate max-w-[180px] sm:max-w-none">
                          {row.discord_name || row.discord_id}
                        </div>
                        {row.discord_name && (
                          <div className="font-mono text-xs text-[#8b93a1] tabular-nums">
                            {row.discord_id}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#3b82f6] whitespace-nowrap tabular-nums">
                        {row.account_id || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-[#8b93a1] hidden sm:table-cell">
                        {row.in_game_name || '-'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-[#8b93a1] max-w-[200px] truncate hidden md:table-cell">
                        {row.uuid || '-'}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right text-xs whitespace-nowrap hidden sm:table-cell tabular-nums">
                        {row.uuid_flagged ? (
                          <span className="text-[#ef4444] font-medium">Flagged</span>
                        ) : (
                          <span className="text-[#8b93a1]">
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
    </section>
  );
}
