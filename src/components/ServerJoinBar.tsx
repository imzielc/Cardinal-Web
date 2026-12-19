import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

export const CARDINAL_SERVER_IP = 'play.thecardinal.in';
export const CARDINAL_SERVER_PORT = '43210';

async function copyText(value: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall through to legacy textarea copy
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', 'true');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

export function ServerJoinBar({ className = '' }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyText(CARDINAL_SERVER_IP);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`rounded-lg border border-[#1f2636] bg-[#080a0f]/80 overflow-hidden ${className}`}
    >
      {/* Row 1: Server IP on the left with Copy button right beside it */}
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="text-[11px] text-[#8a94a6] leading-none">Server IP</p>
          <p className="mt-1.5 font-mono text-sm sm:text-[15px] font-medium text-[#eef1f6] truncate">
            {CARDINAL_SERVER_IP}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={`Copy server IP ${CARDINAL_SERVER_IP}`}
          className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-md border border-[#2c364c] bg-[#151b26] px-3.5 text-xs font-medium text-[#eef1f6] hover:bg-[#1d2534] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer transition-all duration-150"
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

      {/* Row 2: Port cleanly underneath */}
      <div className="flex items-center justify-between gap-3 border-t border-[#1f2636] px-4 py-2.5">
        <span className="text-xs text-[#8a94a6]">Port</span>
        <span className="font-mono text-xs sm:text-sm font-medium text-[#eef1f6] tabular-nums">
          {CARDINAL_SERVER_PORT}
        </span>
      </div>
    </div>
  );
}
