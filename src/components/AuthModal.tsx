import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Link2, LogOut, RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCardinal } from '../context/CardinalContext';
import type { LinkRequestResponse } from '../types/cardinal';
import { DiscordAvatar } from './CardinalEmblem';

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
      setFeedback({ kind: 'ok', text: 'Updated.' });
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
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          key="auth-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setAuthModalOpen(false)}
        >
          <motion.div
            key="auth-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cardinal-modal-title"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }}
            className="w-full max-w-md rounded-2xl cardinal-stage specular-edge shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="flex items-center justify-between border-b border-silver-300/12 px-6 py-4">
          <h2 id="cardinal-modal-title" className="font-display text-lg font-semibold silver-sheen">
            {isLoggedIn ? 'Account' : 'Sign In'}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => setAuthModalOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800/70 hover:text-silver-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {feedback && (
            <div
              className={`rounded-lg border px-4 py-2.5 text-sm ${
                feedback.kind === 'ok'
                  ? 'border-cobalt-400/30 bg-cobalt-500/12 text-silver-100'
                  : 'border-red-400/30 bg-red-500/12 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {isLoggedIn && user ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-silver-300/12 bg-navy-950/60 p-4 flex items-center gap-3.5">
                <DiscordAvatar src={avatarUrl} name={displayName} size="md" />
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-silver-100 truncate">
                    {displayName}
                  </p>
                  <p className="mt-0.5 text-xs text-silver-400 font-mono truncate">
                    {isLinked
                      ? user.account_id
                        ? `Linked ${user.account_id}`
                        : 'BombSquad account linked'
                      : 'BombSquad account not linked'}
                  </p>
                </div>
              </div>

              {!isLinked && (
                <div className="border-t border-silver-300/12 pt-4 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-silver-100">Link BombSquad Account</h3>
                      <p className="text-xs text-silver-400 mt-0.5">
                        Get a code and type it in game chat.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleGenerateLinkCode}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-silver-100 border border-silver-300/20 hover:border-gold-400/45 hover:bg-navy-800/70 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      Get Code
                    </button>
                  </div>

                  {linkResult && (
                    <div className="rounded-lg border border-cobalt-400/25 bg-navy-950/75 p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-silver-400">Type in chat:</p>
                        <p className="mt-0.5 font-mono text-sm text-cobalt-300 truncate">
                          {linkResult.command}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyCommand}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-silver-200 border border-silver-300/15 hover:bg-navy-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedLink ? <Check className="h-3.5 w-3.5 text-gold-300" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedLink ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="border-t border-silver-300/12 pt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={busy || authLoading}
                  onClick={handleRefreshSession}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-silver-300 hover:text-white border border-silver-300/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-200 border border-red-400/25 hover:bg-red-500/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-silver-300 leading-relaxed">
                Sign in with Discord to manage your team and link your account.
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleDiscordSignIn}
                className="btn-cardinal-primary w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50 rounded-lg cursor-pointer"
              >
                <ExternalLink className="h-4 w-4" />
                {busy ? 'Opening Discord...' : 'Continue with Discord'}
              </button>
            </div>
          )}
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
