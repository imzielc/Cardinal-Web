import { useEffect, useState } from 'react';
import { Check, Copy, Link2, LogOut, RefreshCw, X } from 'lucide-react';
import { useCardinal } from '../context/CardinalContext';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import type { LinkRequestResponse } from '../types/cardinal';
import { CardinalLogo, DiscordAvatar } from './CardinalEmblem';

export function AuthModal() {
  const {
    client,
    user,
    authLoading,
    refreshSession,
    logout,
    authModalOpen,
    setAuthModalOpen,
  } = useCardinal();
  useBodyScrollLock(authModalOpen);

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [linkResult, setLinkResult] = useState<LinkRequestResponse | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (authModalOpen) {
      setFeedback(null);
    }
  }, [authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, setAuthModalOpen]);

  if (!authModalOpen) return null;

  const isLoggedIn = Boolean(user?.logged_in);
  const isLinked = Boolean(user?.linked);
  const displayName =
    user?.display_name || user?.discord_name || user?.username || 'Player';
  const avatarUrl = user?.discord_avatar || user?.avatar;

  const handleDiscordSignIn = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const url = await client.getDiscordAuthUrl();
      window.location.assign(url);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not open Discord sign-in.',
      });
      setBusy(false);
    }
  };

  const handleRefreshSession = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      await refreshSession();
      setFeedback({ kind: 'ok', text: 'Session refreshed.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not refresh.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateLinkCode = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await client.requestLinkCode();
      setLinkResult(res);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not create link code.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCommand = async () => {
    if (!linkResult) return;
    try {
      await navigator.clipboard.writeText(linkResult.command);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4 overscroll-contain anim-fade"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cardinal-modal-title"
        className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-xl surface-banner overflow-hidden anim-pop pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#1f2636] px-5 py-3.5">
          <h2 id="cardinal-modal-title" className="font-display text-sm font-semibold text-[#eef1f6]">
            {isLoggedIn ? 'Account' : 'Sign In'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setAuthModalOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#8a94a6] hover:bg-[#151b26] hover:text-[#eef1f6] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {feedback && (
            <div
              className={`rounded-lg border px-3.5 py-2.5 text-xs ${
                feedback.kind === 'ok'
                  ? 'border-[#22c55e]/35 bg-[#22c55e]/10 text-[#22c55e]'
                  : 'border-[#ef4444]/35 bg-[#ef4444]/10 text-[#ef4444]'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {isLoggedIn && user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <DiscordAvatar src={avatarUrl} name={displayName} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#eef1f6] truncate">{displayName}</p>
                  <p className="text-xs text-[#8a94a6] font-mono truncate tabular-nums mt-0.5">
                    {isLinked
                      ? user.account_id || 'Linked'
                      : 'Not linked'}
                  </p>
                </div>
              </div>

              {!isLinked && (
                <div className="border-t border-[#1f2636] pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#eef1f6]">Link BombSquad Account</p>
                      <p className="text-[11px] text-[#8a94a6] mt-0.5">Run in game chat to link.</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGenerateLinkCode}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2c364c] bg-[#151b26] px-3 text-xs font-medium text-[#eef1f6] hover:bg-[#1d2534] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Get Code
                    </button>
                  </div>

                  {linkResult && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1f2636] bg-[#080a0f] px-3 py-2.5">
                      <code className="text-xs font-mono text-[#60a5fa] truncate tabular-nums">
                        {linkResult.command}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyCommand}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-[#2c364c] bg-[#151b26] px-2 text-xs text-[#eef1f6] hover:bg-[#1d2534] shrink-0 cursor-pointer"
                      >
                        {copiedLink ? <Check className="h-3 w-3 text-[#22c55e]" /> : <Copy className="h-3 w-3" />}
                        {copiedLink ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="border-t border-[#1f2636] pt-3.5 flex items-center justify-between gap-2.5">
                <button
                  type="button"
                  disabled={busy || authLoading}
                  onClick={handleRefreshSession}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#2c364c] bg-[#151b26] px-3.5 text-xs font-medium text-[#eef1f6] hover:bg-[#1d2534] cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    await logout();
                    setBusy(false);
                    setFeedback({ kind: 'ok', text: 'Signed out.' });
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/10 px-3.5 text-xs font-medium text-[#ef4444] hover:bg-[#ef4444]/20 cursor-pointer disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CardinalLogo size="md" />
                <div>
                  <p className="font-display text-sm font-semibold text-[#eef1f6]">Cardinal</p>
                  <p className="text-xs text-[#8a94a6]">Teams, invites, account link</p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleDiscordSignIn}
                className="w-full h-11 rounded-lg bg-[#3b82f6] text-sm font-semibold text-white hover:bg-[#2563eb] disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Redirecting...' : 'Continue with Discord'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
