import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, KeyRound, Link2, LogOut, RefreshCw, Server, X } from 'lucide-react';
import { useCardinal } from '../context/CardinalContext';
import type { LinkRequestResponse } from '../types/cardinal';

type ModalTab = 'account' | 'server';

export function AuthModal() {
  const {
    apiUrl,
    setApiUrl,
    bearerToken,
    setBearerToken,
    client,
    health,
    healthError,
    checkingHealth,
    user,
    authLoading,
    checkConnection,
    refreshSession,
    logout,
    authModalOpen,
    setAuthModalOpen,
  } = useCardinal();

  const [tab, setTab] = useState<ModalTab>(apiUrl ? 'account' : 'server');
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [tokenInput, setTokenInput] = useState(bearerToken);
  const [secretCode, setSecretCode] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginMode, setLoginMode] = useState<'discord' | 'credentials' | 'token'>('discord');

  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [linkResult, setLinkResult] = useState<LinkRequestResponse | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (authModalOpen) {
      setUrlInput(apiUrl);
      setTokenInput(bearerToken);
      setTab(apiUrl ? 'account' : 'server');
      setFeedback(null);
    }
  }, [authModalOpen, apiUrl, bearerToken]);

  useEffect(() => {
    if (!authModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, setAuthModalOpen]);

  if (!authModalOpen) return null;

  const handleSaveServer = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim().replace(/\/+$/, '');
    setFeedback(null);
    if (!trimmed) {
      setApiUrl('');
      setFeedback({ kind: 'ok', text: 'Server URL cleared.' });
      return;
    }
    try {
      new URL(trimmed);
    } catch {
      setFeedback({ kind: 'err', text: 'Enter a valid URL including http:// or https://.' });
      return;
    }

    setApiUrl(trimmed);
    try {
      await checkConnection(trimmed);
      setFeedback({ kind: 'ok', text: 'Connected to Cardinal API (/v1/health verified).' });
      setTab('account');
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to reach /v1/health.',
      });
    }
  };

  const handleDiscordSignIn = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const url = await client.getDiscordAuthUrl();
      window.location.assign(url);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to start Discord OAuth.',
      });
      setBusy(false);
    }
  };

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const payload: Record<string, string> = {};
      if (secretCode.trim()) payload.secret_code = secretCode.trim();
      if (username.trim()) payload.username = username.trim();
      if (password.trim()) payload.password = password.trim();

      const res = await client.login(payload);
      if (res.token) {
        setBearerToken(res.token);
      }
      await refreshSession();
      setSecretCode('');
      setPassword('');
      setFeedback({ kind: 'ok', text: 'Signed in successfully.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Login failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    setBearerToken(tokenInput.trim());
    try {
      await new Promise((r) => setTimeout(r, 40));
      setFeedback({
        kind: 'ok',
        text: tokenInput.trim()
          ? 'Bearer token saved for this browser session.'
          : 'Bearer token cleared.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshJwt = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await client.refresh();
      if (res.token) setBearerToken(res.token);
      await refreshSession();
      setFeedback({ kind: 'ok', text: 'Session refreshed.' });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to refresh session.',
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
        text: err instanceof Error ? err.message : 'Failed to request link code.',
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => setAuthModalOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cardinal-modal-title"
        className="w-full max-w-lg rounded-2xl cardinal-stage specular-edge shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-silver-300/12 px-6 py-4">
          <h2 id="cardinal-modal-title" className="font-display text-lg font-semibold silver-sheen">
            Account &amp; Server Connection
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => setAuthModalOpen(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-silver-400 hover:bg-navy-800 hover:text-silver-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal section switcher */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-navy-950 p-1 border border-silver-300/10">
            <button
              type="button"
              onClick={() => {
                setTab('account');
                setFeedback(null);
              }}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'account'
                  ? 'bg-navy-800 text-silver-100'
                  : 'text-silver-400 hover:text-silver-200'
              }`}
            >
              Authentication
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('server');
                setFeedback(null);
              }}
              className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'server'
                  ? 'bg-navy-800 text-silver-100'
                  : 'text-silver-400 hover:text-silver-200'
              }`}
            >
              Cardinal API Server
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {feedback && (
            <div
              className={`rounded-lg border px-4 py-3 text-sm ${
                feedback.kind === 'ok'
                  ? 'border-cobalt-400/30 bg-cobalt-500/10 text-silver-100'
                  : 'border-red-400/30 bg-red-500/10 text-red-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {tab === 'server' ? (
            <form onSubmit={handleSaveServer} className="space-y-4">
              <div>
                <label htmlFor="cardinal-api-url" className="block text-sm font-medium text-silver-200">
                  API Base URL
                </label>
                <p className="mt-1 text-xs text-silver-400">
                  Your Cardinal aiohttp / cloudflared endpoint. Requests are sent to <span className="font-mono text-silver-300">/v1/*</span> with HttpOnly cookies enabled.
                </p>
                <input
                  id="cardinal-api-url"
                  type="url"
                  placeholder="https://api.cardinal.example"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  className="mt-2.5 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3.5 py-2.5 text-sm font-mono text-silver-100 placeholder:text-silver-500 focus:border-cobalt-400"
                />
              </div>

              <div className="flex items-center justify-between text-xs text-silver-400 border-t border-silver-300/10 pt-3">
                <span>Connection check</span>
                <span className="font-mono text-silver-200">
                  {checkingHealth
                    ? 'Checking /v1/health...'
                    : health
                      ? 'Healthy'
                      : healthError
                        ? 'Unreachable'
                        : apiUrl
                          ? 'Configured'
                          : 'Not configured'}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                {apiUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput('');
                      setApiUrl('');
                      setFeedback({ kind: 'ok', text: 'Disconnected API server.' });
                    }}
                    className="px-4 py-2 text-sm font-medium text-silver-300 hover:text-white border border-silver-300/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Disconnect
                  </button>
                )}
                <button
                  type="submit"
                  disabled={checkingHealth}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Server className="h-4 w-4" />
                  {checkingHealth ? 'Verifying...' : 'Save & Test'}
                </button>
              </div>
            </form>
          ) : !apiUrl ? (
            <div className="py-4 text-center space-y-3">
              <p className="text-sm text-silver-300">
                Configure your Cardinal API server URL first to sign in with Discord, JWT, or Master Token.
              </p>
              <button
                type="button"
                onClick={() => setTab('server')}
                className="px-4 py-2 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 rounded-lg transition-colors cursor-pointer"
              >
                Configure Server URL
              </button>
            </div>
          ) : user ? (
            <div className="space-y-5">
              {/* Signed-in identity details */}
              <div className="rounded-lg border border-silver-300/12 bg-navy-950/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-base font-semibold text-silver-100 truncate">
                    {user.display_name || user.username || 'Authenticated Session'}
                  </span>
                  <span className="text-xs font-mono text-cobalt-400 shrink-0">
                    {user.role || 'USER'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-silver-400">
                  {user.discord_id && (
                    <span className="font-mono">Discord {user.discord_id}</span>
                  )}
                  {user.discord_id && user.account_id && <span aria-hidden="true">·</span>}
                  {user.account_id ? (
                    <span className="font-mono text-silver-200">Linked {user.account_id}</span>
                  ) : (
                    <span>In-game account not linked</span>
                  )}
                </div>
              </div>

              {/* In-game account link request */}
              <div className="border-t border-silver-300/12 pt-4 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-silver-100">Link BombSquad Account</h3>
                    <p className="text-xs text-silver-400 mt-0.5">
                      Generate a one-time code and enter it in BombSquad chat to bind your <span className="font-mono">a-XXX</span> ID.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGenerateLinkCode}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-silver-100 border border-silver-300/20 hover:border-cobalt-400/50 hover:bg-navy-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Generate Code
                  </button>
                </div>

                {linkResult && (
                  <div className="rounded-lg border border-cobalt-400/25 bg-navy-950 p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-silver-400">Run in BombSquad chat:</p>
                      <p className="mt-0.5 font-mono text-sm text-cobalt-400 truncate">
                        {linkResult.command}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-silver-200 border border-silver-300/15 hover:bg-navy-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedLink ? <Check className="h-3.5 w-3.5 text-cobalt-400" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedLink ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>

              {/* Session Actions */}
              <div className="border-t border-silver-300/12 pt-4 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={busy || authLoading}
                  onClick={handleRefreshJwt}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-silver-300 hover:text-white border border-silver-300/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Session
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
              {/* Sign-in method selector */}
              <div className="flex items-center gap-4 border-b border-silver-300/12 text-xs font-medium">
                {(
                  [
                    { id: 'discord', label: 'Discord OAuth' },
                    { id: 'credentials', label: 'Secret Login' },
                    { id: 'token', label: 'Bearer / Master Token' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setLoginMode(m.id);
                      setFeedback(null);
                    }}
                    className={`pb-2.5 -mb-px border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                      loginMode === m.id
                        ? 'border-cobalt-400 text-silver-100'
                        : 'border-transparent text-silver-400 hover:text-silver-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {loginMode === 'discord' && (
                <div className="space-y-4">
                  <p className="text-sm text-silver-300 leading-relaxed">
                    Sign in through Cardinal&apos;s Discord OAuth flow. After authorizing, the server sets your <span className="font-mono text-xs text-silver-200">admin_session</span> cookie and redirects back to this portal.
                  </p>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleDiscordSignIn}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {busy ? 'Redirecting...' : 'Continue with Discord'}
                  </button>
                </div>
              )}

              {loginMode === 'credentials' && (
                <form onSubmit={handleCredentialsLogin} className="space-y-3.5">
                  <div>
                    <label htmlFor="cardinal-secret" className="block text-xs font-medium text-silver-300">
                      Secret Code (from mods_config.json)
                    </label>
                    <input
                      id="cardinal-secret"
                      type="password"
                      value={secretCode}
                      onChange={(e) => setSecretCode(e.target.value)}
                      placeholder="Enter api.secret_code"
                      className="mt-1.5 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3.5 py-2 text-sm font-mono text-silver-100 placeholder:text-silver-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="cardinal-user" className="block text-xs font-medium text-silver-300">
                        Username (optional)
                      </label>
                      <input
                        id="cardinal-user"
                        type="text"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3 py-2 text-sm text-silver-100"
                      />
                    </div>
                    <div>
                      <label htmlFor="cardinal-pass" className="block text-xs font-medium text-silver-300">
                        Password (optional)
                      </label>
                      <input
                        id="cardinal-pass"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3 py-2 text-sm text-silver-100"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || (!secretCode.trim() && !username.trim())}
                    className="w-full px-4 py-2.5 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    {busy ? 'Signing In...' : 'Sign In'}
                  </button>
                </form>
              )}

              {loginMode === 'token' && (
                <form onSubmit={handleSaveToken} className="space-y-3.5">
                  <div>
                    <label htmlFor="cardinal-bearer" className="block text-xs font-medium text-silver-300">
                      Master Token or HS256 JWT
                    </label>
                    <p className="mt-1 text-xs text-silver-400">
                      Stored in <span className="font-mono">sessionStorage</span> only for this tab and sent as <span className="font-mono">Authorization: Bearer</span>.
                    </p>
                    <input
                      id="cardinal-bearer"
                      type="password"
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="Paste master_token or JWT"
                      className="mt-2 w-full rounded-lg border border-silver-300/15 bg-navy-950 px-3.5 py-2 text-sm font-mono text-silver-100 placeholder:text-silver-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-cobalt-500 hover:bg-cobalt-600 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4" />
                    Apply Token
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
