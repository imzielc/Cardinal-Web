import React, { useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { useCardinal } from '../context/CardinalContext';
import { CardinalCompassArtwork } from './CardinalEmblem';
import type { NavSection } from './TopBar';

const CARDINAL_COMMANDS = [
  { cmd: '/stats', desc: 'Your public tier rating & season stats' },
  { cmd: '/rank [cid]', desc: 'Inspect any player in the lobby' },
  { cmd: '/top', desc: 'Top public tier standings' },
  { cmd: '/ready', desc: 'Confirm team readiness for match start' },
  { cmd: '/mpause', desc: 'Request tournament match pause' },
  { cmd: '/link <code>', desc: 'Bind your BombSquad a-XXX account to Discord' },
];

export function CardinalLandingStage({
  onNavigate,
}: {
  onNavigate: (section: NavSection) => void;
}) {
  const { setApiUrl, checkConnection, checkingHealth, openAuthModal } = useCardinal();
  const [quickUrl, setQuickUrl] = useState('');
  const [connectError, setConnectError] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleQuickConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickUrl.trim().replace(/\/+$/, '');
    setConnectError(null);
    if (!cleaned) {
      openAuthModal();
      return;
    }
    try {
      new URL(cleaned);
    } catch {
      setConnectError('Enter a full server URL starting with https:// or http://');
      return;
    }
    setApiUrl(cleaned);
    try {
      await checkConnection(cleaned);
    } catch (err) {
      setConnectError(
        err instanceof Error ? err.message : 'Unable to reach /v1/health on that server.'
      );
    }
  };

  const handleCopy = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1500);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Hero Split Frame */}
      <div className="cardinal-stage specular-edge rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left: Editorial Display & Direct API Connect */}
          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-silver-400">
                <span className="text-cobalt-400">Ballistica Protocol 36</span>
                <span aria-hidden="true">·</span>
                <span>BombSquad 1.7.61</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Cardinal /v1 API</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-semibold tracking-tight leading-[1.06] silver-sheen max-w-xl">
                Competitive arena control for Cardinal.
              </h1>

              <p className="text-sm sm:text-base text-silver-300/90 leading-relaxed max-w-xl">
                Live tournament brackets, group stage tables, 60-day public tier rankings, roster management, and admin verification—connected directly to your Cardinal server.
              </p>
            </div>

            {/* Inline Quick-Connect Bar */}
            <div className="space-y-2.5 max-w-xl">
              <form
                onSubmit={handleQuickConnect}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
              >
                <label htmlFor="quick-connect-url" className="sr-only">
                  Cardinal API URL
                </label>
                <input
                  id="quick-connect-url"
                  type="url"
                  value={quickUrl}
                  onChange={(e) => {
                    setQuickUrl(e.target.value);
                    if (connectError) setConnectError(null);
                  }}
                  placeholder="https://your-cardinal-tunnel.trycloudflare.com"
                  className="h-11 flex-1 rounded-lg border border-silver-300/20 bg-[#050914]/90 px-4 text-sm font-mono text-silver-100 placeholder:font-sans placeholder:text-silver-500 focus:border-cobalt-400"
                />
                <button
                  type="submit"
                  disabled={checkingHealth}
                  className="btn-cardinal-primary h-11 px-5 text-sm font-medium text-white rounded-lg inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {checkingHealth ? 'Connecting...' : 'Connect Server'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              {connectError ? (
                <p className="text-xs text-red-300">{connectError}</p>
              ) : (
                <p className="text-xs text-silver-500">
                  Verifies <span className="font-mono text-silver-400">GET /v1/health</span> and supports Discord OAuth cookies, HS256 JWT, and Master Tokens.
                </p>
              )}
            </div>
          </div>

          {/* Right: Geometric Silver & Cobalt Cardinal Compass Showcase */}
          <div className="lg:col-span-5 relative flex items-center justify-center p-8 lg:p-10 border-t lg:border-t-0 lg:border-l border-silver-300/12 bg-gradient-to-b from-navy-850/40 to-navy-950/60">
            <CardinalCompassArtwork className="w-64 h-64 sm:w-72 sm:h-72 lg:w-80 lg:h-80" />
          </div>
        </div>
      </div>

      {/* 4-Column Full-Width Subsystem Navigation Rail */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {(
          [
            {
              num: '01',
              title: 'Tournaments',
              meta: 'Seasons · Brackets · Stats',
              desc: 'Rounds, head-to-head matches, group tables, final placements, and per-season player stats.',
              section: 'tournaments' as NavSection,
            },
            {
              num: '02',
              title: 'Public Tiers',
              meta: '[S] to [U] · 60-Day Rollover',
              desc: 'Casual lobby rating ladder, direct a-XXX account lookup, archetypes, and hot streaks.',
              section: 'tiers' as NavSection,
            },
            {
              num: '03',
              title: 'My Team',
              meta: 'Rosters · Invites · Waitlist',
              desc: 'Register teams, invite mains or bench subs, manage invitations, and generate /link codes.',
              section: 'my-team' as NavSection,
            },
            {
              num: '04',
              title: 'Admin Console',
              meta: 'Links · Match Wins · UUID',
              desc: 'Audit linked Discord accounts, override match winners, and resolve device UUID flags.',
              section: 'admin' as NavSection,
            },
          ]
        ).map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => {
              if (item.section === 'tournaments') {
                openAuthModal();
              } else {
                onNavigate(item.section);
              }
            }}
            className="cardinal-surface cardinal-interactive rounded-xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-silver-500">
                <span>{item.num}</span>
                <span className="text-cobalt-400">{item.meta}</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-silver-100">
                {item.title}
              </h2>
              <p className="text-xs leading-relaxed text-silver-400">
                {item.desc}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-silver-200">
              {item.section === 'tournaments' ? 'Connect API' : `Open ${item.title}`}
              <ArrowRight className="h-3.5 w-3.5 text-cobalt-400" />
            </span>
          </button>
        ))}
      </div>

      {/* In-Game BombSquad Commands Quick Strip */}
      <div className="cardinal-surface rounded-xl overflow-hidden">
        <div className="border-b border-silver-300/12 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-silver-100">
              In-Game Server Chat Commands
            </h2>
            <p className="text-xs text-silver-400 mt-0.5">
              Unmodified BombSquad clients interact with Cardinal through lobby chat commands. Click any command to copy.
            </p>
          </div>
          <span className="text-xs font-mono text-silver-500 shrink-0">
            Click to copy
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px bg-silver-300/10">
          {CARDINAL_COMMANDS.map((item) => {
            const isCopied = copiedCmd === item.cmd;
            return (
              <button
                key={item.cmd}
                type="button"
                onClick={() => handleCopy(item.cmd)}
                className="bg-[#0A1324] hover:bg-[#0F1C35] transition-colors px-5 py-4 text-left flex items-start justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-mono text-sm font-medium text-cobalt-400">
                    {item.cmd}
                  </p>
                  <p className="mt-1 text-xs text-silver-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
                <span className="text-silver-500 pt-0.5 shrink-0">
                  {isCopied ? (
                    <Check className="h-3.5 w-3.5 text-cobalt-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
