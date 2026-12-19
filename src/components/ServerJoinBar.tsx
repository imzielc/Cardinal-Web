import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export const CARDINAL_SERVER_IP = 'play.thecardinal.in';
export const CARDINAL_SERVER_PORT = '43210';

export function ServerJoinBar({ className = '' }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CARDINAL_SERVER_IP);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-[#1f2636] bg-[#080a0f]/75 px-3.5 py-2.5 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
        <span className="font-mono text-xs sm:text-sm font-medium text-[#eef1f6] truncate">
          {CARDINAL_SERVER_IP}
        </span>
        <span aria-hidden="true" className="text-[#2c364c] hidden min-[380px]:inline">
          |
        </span>
        <span className="font-mono text-xs text-[#8a94a6] tabular-nums whitespace-nowrap">
          Port {CARDINAL_SERVER_PORT}
        </span>
      </div>

      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={`Copy server IP ${CARDINAL_SERVER_IP}`}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#2c364c] bg-[#151b26] px-2.5 text-xs font-medium text-[#eef1f6] hover:bg-[#1d2534] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-[#22c55e]" />
            <span className="text-[#22c55e]">Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5 text-[#8a94a6]" />
            <span>Copy IP</span>
          </>
        )}
      </button>
    </div>
  );
}
