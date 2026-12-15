"use client";

import { stroopsToDisplay, truncateAddress } from "@/lib/stellar/config";
import type { SplitRule } from "@/lib/stellar/types";

const PALETTE = [
  { bg: "bg-indigo-600", dot: "bg-indigo-600", soft: "bg-indigo-50 text-indigo-700" },
  { bg: "bg-emerald-500", dot: "bg-emerald-500", soft: "bg-emerald-50 text-emerald-700" },
  { bg: "bg-sky-500", dot: "bg-sky-500", soft: "bg-sky-50 text-sky-700" },
  { bg: "bg-amber-500", dot: "bg-amber-500", soft: "bg-amber-50 text-amber-700" },
  { bg: "bg-violet-500", dot: "bg-violet-500", soft: "bg-violet-50 text-violet-700" },
  { bg: "bg-teal-500", dot: "bg-teal-500", soft: "bg-teal-50 text-teal-700" },
  { bg: "bg-rose-500", dot: "bg-rose-500", soft: "bg-rose-50 text-rose-700" },
  { bg: "bg-slate-700", dot: "bg-slate-700", soft: "bg-slate-100 text-slate-700" },
];

export function SplitFlowBar({
  splits,
  amountStroops,
  tokenSymbol = "XLM",
  compact = false,
}: {
  splits: SplitRule[];
  amountStroops?: bigint | null;
  tokenSymbol?: string;
  compact?: boolean;
}) {
  // Compute exact zero-loss preview matching Rust split.rs
  let calculatedShares: bigint[] = [];
  if (amountStroops && amountStroops > 0n && splits.length > 0) {
    let allocated = 0n;
    const base = splits.map((s) => {
      const share = (amountStroops * BigInt(s.bps)) / 10000n;
      allocated += share;
      return share;
    });
    const remainder = amountStroops - allocated;
    calculatedShares = base.map((val, idx) => (idx === 0 ? val + remainder : val));
  }

  return (
    <div className="space-y-3">
      {/* Segmented proportion bar */}
      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex gap-0.5 p-0.5">
        {splits.map((s, idx) => {
          const pct = Math.max(0, Math.min(100, s.bps / 100));
          const color = PALETTE[idx % PALETTE.length];
          return (
            <div
              key={`${s.label}-${idx}`}
              style={{ width: `${pct}%` }}
              className={`${color.bg} rounded-full transition-all duration-300`}
              title={`${s.label}: ${pct.toFixed(2)}%`}
            />
          );
        })}
      </div>

      {/* Breakdown rows */}
      <div className={compact ? "space-y-1.5" : "space-y-2"}>
        {splits.map((s, idx) => {
          const color = PALETTE[idx % PALETTE.length];
          const pct = (s.bps / 100).toFixed(s.bps % 100 === 0 ? 0 : 2);
          const share = calculatedShares[idx];
          return (
            <div
              key={`${s.recipient}-${idx}`}
              className="flex items-center justify-between gap-2 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className={`h-2 w-2 rounded-full shrink-0 ${color.dot}`} />
                <span className="font-medium text-slate-800 truncate">
                  {s.label || `Recipient ${idx + 1}`}
                </span>
                {s.recipient && (
                  <span className="font-mono text-[11px] text-slate-400 hidden sm:inline">
                    {truncateAddress(s.recipient, 4, 4)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0 tabular-nums">
                {share !== undefined && (
                  <span className="font-mono font-semibold text-slate-900">
                    {stroopsToDisplay(share)} {tokenSymbol}
                  </span>
                )}
                <span
                  className={`font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded-md ${color.soft}`}
                >
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
