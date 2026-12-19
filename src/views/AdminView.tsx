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
        <div className="anim-rise surface-banner rounded-xl p-5 sm:p-6">
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-cardinal inline-block">
            Admin
          </h1>
          <p className="mt-1 text-xs text-[#8a94a6]">Restricted to administrators.</p>
        </div>

        <EmptyState
          title="Admin access required"
          action={
            <button
              type="button"
              onClick={openAuthModal}
              className="h-10 px-5 text-sm font-semibold text-white bg-[#3b82f6] hover:bg-[#2563eb] rounded-lg cursor-pointer"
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
      <div className="anim-rise surface-banner rounded-xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-cardinal leading-tight inline-block">
            Admin
          </h1>
          <p className="mt-1 text-xs text-[#8a94a6]">
            {user?.role || 'Admin'} · Match results, device UUIDs, links
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {seasons.length > 0 && (
            <select
              aria-label="Target season"
              value={selectedSeasonId}
              onChange={(e) => setSelectedSeasonId(e.target.value)}
              className="h-10 sm:h-9 rounded-lg border border-[#2c364c] bg-[#0f131b] px-3 py-0 text-sm leading-none text-[#eef1f6] focus:border-[#3b82f6]"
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
            className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[#2c364c] bg-[#0f131b] text-[#8a94a6] hover:bg-[#151b26] hover:text-[#eef1f6] cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${linksLoading ? 'animate-spin' : ''}`} />
          </button>

          {confirmRestart ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[#8a94a6]">Confirm?</span>
              <button
                type="button"
                disabled={restartBusy}
                onClick={() => void handleRestartApi()}
                className="h-10 sm:h-9 px-3 font-semibold text-white bg-[#ef4444] hover:bg-[#dc2626] disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
              >
                {restartBusy ? 'Restarting...' : 'Yes, Restart'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="h-10 sm:h-9 px-3 text-[#8a94a6] hover:text-[#eef1f6] border border-[#2c364c] rounded-lg cursor-pointer"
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
              className="inline-flex items-center gap-1.5 h-10 sm:h-9 px-3.5 text-xs font-semibold text-[#ef4444] border border-[#ef4444]/35 bg-[#0f131b] hover:bg-[#ef4444]/10 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart API
            </button>
          )}
        </div>
      </div>

      {restartFeedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            restartFeedback.kind === 'ok'
              ? 'border-[#22c55e]/35 bg-[#0f131b] text-[#22c55e]'
              : 'border-[#ef4444]/35 bg-[#0f131b] text-[#ef4444]'
          }`}
        >
          {restartFeedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={handleRecordWin} className="surface-card rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#eef1f6]">Set Match Winner</h2>

          {matchFeedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                matchFeedback.kind === 'ok'
                  ? 'border-[#22c55e]/35 bg-[#080a0f] text-[#22c55e]'
                  : 'border-[#ef4444]/35 bg-[#080a0f] text-[#ef4444]'
              }`}
            >
              {matchFeedback.text}
            </div>
          )}

          {matches.length > 0 && (
            <div>
              <label htmlFor="admin-match-select" className="block text-xs font-medium text-[#8a94a6]">
                Match
              </label>
              <select
                id="admin-match-select"
                value={matchKey}
                onChange={(e) => setMatchKey(e.target.value)}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#2c364c] bg-[#080a0f] px-3 py-0 text-sm leading-none text-[#eef1f6] focus:border-[#3b82f6]"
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
            <label htmlFor="admin-match-key" className="block text-xs font-medium text-[#8a94a6]">
              Match Key
            </label>
            <input
              id="admin-match-key"
              type="text"
              required
              value={matchKey}
              onChange={(e) => setMatchKey(e.target.value)}
              placeholder="winners:1:1"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#2c364c] bg-[#080a0f] px-3 text-sm font-mono text-[#eef1f6] placeholder:text-[#5f6b7e] focus:border-[#3b82f6]"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#8a94a6] mb-1.5">Winning Side</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setWinnerIdx(0)}
                className={`h-10 px-3 text-xs font-semibold rounded-lg border truncate cursor-pointer transition-colors ${
                  winnerIdx === 0
                    ? 'border-[#3b82f6] bg-[#3b82f6]/15 text-[#eef1f6]'
                    : 'border-[#2c364c] bg-[#080a0f] text-[#8a94a6] hover:text-[#eef1f6]'
                }`}
              >
                {selectedMatch ? `0: ${selectedMatch.team_a}` : 'Slot 0 (Team A)'}
              </button>
              <button
                type="button"
                onClick={() => setWinnerIdx(1)}
                className={`h-10 px-3 text-xs font-semibold rounded-lg border truncate cursor-pointer transition-colors ${
                  winnerIdx === 1
                    ? 'border-[#3b82f6] bg-[#3b82f6]/15 text-[#eef1f6]'
                    : 'border-[#2c364c] bg-[#080a0f] text-[#8a94a6] hover:text-[#eef1f6]'
                }`}
              >
                {selectedMatch ? `1: ${selectedMatch.team_b}` : 'Slot 1 (Team B)'}
              </button>
            </div>
          </div>

          {isMatchLocked && (
            <div className="rounded-lg border border-[#2c364c] bg-[#080a0f] px-3.5 py-2.5 text-xs text-[#8a94a6]">
              {selectedSeason?.raw_status === 'COMPLETED'
                ? 'Season is completed. Winners are locked.'
                : 'Match is already completed.'}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={matchBusy || isMatchLocked || !selectedSeasonId || !matchKey.trim()}
              className="h-10 px-5 text-sm font-semibold text-white bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed rounded-lg whitespace-nowrap cursor-pointer"
            >
              {matchBusy ? 'Recording...' : 'Record Winner'}
            </button>
          </div>
        </form>

        <form onSubmit={handleUpdateUuid} className="surface-card rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-bold text-[#eef1f6]">Device UUID</h2>

          {uuidFeedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                uuidFeedback.kind === 'ok'
                  ? 'border-[#22c55e]/35 bg-[#080a0f] text-[#22c55e]'
                  : 'border-[#ef4444]/35 bg-[#080a0f] text-[#ef4444]'
              }`}
            >
              {uuidFeedback.text}
            </div>
          )}

          <div>
            <label htmlFor="admin-uuid-discord" className="block text-xs font-medium text-[#8a94a6]">
              Player Discord ID
            </label>
            <input
              id="admin-uuid-discord"
              type="text"
              required
              value={uuidDiscordId}
              onChange={(e) => setUuidDiscordId(e.target.value)}
              placeholder="Select a row below or paste ID"
              className="mt-1.5 h-10 w-full rounded-lg border border-[#2c364c] bg-[#080a0f] px-3 text-sm font-mono text-[#eef1f6] placeholder:font-sans placeholder:text-[#5f6b7e] focus:border-[#3b82f6]"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#1f2636] bg-[#080a0f] p-1">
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
                className={`h-9 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer transition-colors ${
                  uuidMode === m.id
                    ? 'bg-[#151b26] text-[#eef1f6]'
                    : 'text-[#8a94a6] hover:text-[#eef1f6]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {uuidMode !== 'reset' && (
            <div>
              <label htmlFor="admin-uuid-val" className="block text-xs font-medium text-[#8a94a6]">
                Device UUID {uuidMode === 'approve' ? '(optional override)' : '(required)'}
              </label>
              <input
                id="admin-uuid-val"
                type="text"
                required={uuidMode === 'set'}
                value={uuidValue}
                onChange={(e) => setUuidValue(e.target.value)}
                placeholder="Public device UUID"
                className="mt-1.5 h-10 w-full rounded-lg border border-[#2c364c] bg-[#080a0f] px-3 text-sm font-mono text-[#eef1f6] placeholder:font-sans placeholder:text-[#5f6b7e] focus:border-[#3b82f6]"
              />
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={uuidBusy || !selectedSeasonId || !uuidDiscordId.trim()}
              className="h-10 px-5 text-sm font-semibold text-white bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {uuidBusy ? 'Updating...' : 'Update UUID'}
            </button>
          </div>
        </form>
      </div>

      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h2 className="font-display text-base font-bold text-[#eef1f6]">Linked Accounts</h2>
            <span className="font-mono text-xs text-[#8a94a6] tabular-nums">
              {pendingCodes} pending {pendingCodes === 1 ? 'code' : 'codes'}
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8a94a6]" />
            <input
              type="search"
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
              placeholder="Search Discord or a-XXX"
              className="h-10 sm:h-9 w-full rounded-lg border border-[#1f2636] bg-[#0f131b] pl-9 pr-3 text-sm text-[#eef1f6] placeholder:text-[#8a94a6] focus:border-[#3b82f6]"
            />
          </div>
        </div>

        {linksError ? (
          <ErrorState message={linksError} onRetry={() => void loadAdminData()} />
        ) : linksLoading && links.length === 0 ? (
          <TableSkeleton rows={6} cols={5} />
        ) : filteredLinks.length === 0 ? (
          <EmptyState title="No linked accounts" />
        ) : (
          <div className="surface-card rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1f2636] text-xs font-medium text-[#8a94a6]">
                    <th className="py-3 pl-5 pr-3">Discord</th>
                    <th className="py-3 px-3">Account ID</th>
                    <th className="py-3 px-3 hidden sm:table-cell">In-Game Name</th>
                    <th className="py-3 px-3 hidden md:table-cell">Device UUID</th>
                    <th className="py-3 pl-3 pr-5 text-right hidden sm:table-cell">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1f2636] text-sm">
                  {filteredLinks.map((row, idx) => (
                    <tr
                      key={`${row.discord_id}-${row.account_id}-${idx}`}
                      onClick={() => {
                        setUuidDiscordId(row.discord_id);
                        if (row.uuid) setUuidValue(row.uuid);
                      }}
                      className="hover:bg-[#151b26] cursor-pointer transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="font-semibold text-[#eef1f6] truncate max-w-[180px] sm:max-w-none">
                          {row.discord_name || row.discord_id}
                        </div>
                        {row.discord_name && (
                          <div className="font-mono text-xs text-[#8a94a6] tabular-nums">
                            {row.discord_id}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#60a5fa] whitespace-nowrap tabular-nums">
                        {row.account_id || '-'}
                      </td>
                      <td className="py-3 px-3 text-[#8a94a6] hidden sm:table-cell">
                        {row.in_game_name || '-'}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-[#8a94a6] max-w-[200px] truncate hidden md:table-cell">
                        {row.uuid || '-'}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right text-xs whitespace-nowrap hidden sm:table-cell tabular-nums">
                        {row.uuid_flagged ? (
                          <span className="text-[#ef4444] font-semibold">Flagged</span>
                        ) : (
                          <span className="text-[#8a94a6]">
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
